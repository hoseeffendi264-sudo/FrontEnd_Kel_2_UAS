import { db, hash, verify, getSlides, getAbout, MAX_SLIDES } from "../../../lib/db";
import { getSession, setSession, clearSession } from "../../../lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const to = t => ({ to: t });
const photo = async f => {
  if (!f || typeof f === "string" || !f.size) return null;
  const ext = f.name.split(".").pop().toLowerCase();
  if (!["jpg", "jpeg", "png", "webp"].includes(ext) || !f.type.startsWith("image/") || f.size > 3 * 1024 * 1024) return "bad";
  return `data:${f.type};base64,` + Buffer.from(await f.arrayBuffer()).toString("base64");
};
const ST = ["pending", "cooking", "ready", "done", "cancelled"], PS = ["unpaid", "paid", "failed"];
const ADMIN = ["saveMenu", "deleteMenu", "setStatus", "setPay", "saveSlide", "deleteSlide", "moveSlide", "saveAbout"], USER = ["addToCart", "cartOp", "placeOrder"];

export async function POST(req) {
  const fd = await req.formData(), f = String(fd.get("_f")), sub = String(fd.get("_sub") || "");
  const s = await getSession(), admin = s.isLoggedIn && s.role === "admin", user = s.isLoggedIn && !admin, uid = Number(s.userId);
  if ((ADMIN.includes(f) && !admin) || (USER.includes(f) && !user)) return Response.json(to("/Login"), { status: 401 });
  const cartSession = async () => ({ session: await getSession() });

  const H = {
    async login() {
      const email = clean(fd.get("email"), 200).toLowerCase(), u = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
      if (!u || !verify(String(fd.get("password")), u.pass)) return to("/Login?err=1");
      await setSession(u.id); return to(u.role === "admin" ? "/Dashboard" : "/");
    },
    async register() {
      const email = clean(fd.get("email"), 200).toLowerCase(), pass = String(fd.get("password"));
      if (!/^\S+@\S+\.\S+$/.test(email) || pass.length < 6) return to("/Register?err=invalid");
      try { const r = db.prepare("INSERT INTO users (email, pass, role) VALUES (?,?,'user')").run(email, hash(pass)); await setSession(r.lastInsertRowid); return to("/"); }
      catch { return to("/Register?err=exists"); }
    },
    async logout() { await clearSession(); return to("/Login"); },
    async addToCart() {
      const id = Number(fd.get("id")); let q = Math.trunc(Number(fd.get("qty"))) || 1; q = Math.min(Math.max(q, 1), 20);
      if (!db.prepare("SELECT 1 FROM menu WHERE id = ? AND avail = 1").get(id)) return {};
      db.prepare("INSERT INTO cart (userId, menuId, qty) VALUES (?,?,?) ON CONFLICT(userId, menuId) DO UPDATE SET qty = MIN(qty + excluded.qty, 50)").run(uid, id, q);
      return cartSession();
    },
    async cartOp() {
      const id = Number(fd.get("id")), c = db.prepare("SELECT qty FROM cart WHERE userId = ? AND menuId = ?").get(uid, id);
      if (c) {
        const n = sub === "inc" ? Math.min(c.qty + 1, 50) : sub === "dec" ? c.qty - 1 : 0;
        if (n <= 0) db.prepare("DELETE FROM cart WHERE userId = ? AND menuId = ?").run(uid, id);
        else db.prepare("UPDATE cart SET qty = ? WHERE userId = ? AND menuId = ?").run(n, uid, id);
      }
      return to("/Payment");
    },
    async placeOrder() {
      const rows = db.prepare("SELECT c.menuId, c.qty, m.price, m.avail FROM cart c JOIN menu m ON m.id = c.menuId WHERE c.userId = ?").all(uid), e = "/Payment?err=";
      if (!rows.length) return to("/Payment");
      const type = String(fd.get("type")), method = String(fd.get("method")), tbl = clean(fd.get("tbl"), 10), note = clean(fd.get("note"), 200);
      if (!["dine_in", "takeaway"].includes(type)) return to(e + "type");
      if (type === "dine_in" && !tbl) return to(e + "tbl");
      if (!["cash", "qris", "transfer"].includes(method)) return to(e + "method");
      if (rows.some(r => !r.avail)) return to(e + "menu");
      const total = rows.reduce((t, r) => t + r.price * r.qty, 0);
      const id = db.transaction(() => {
        const o = db.prepare("INSERT INTO orders (userId, type, tbl, total, note, createdAt, payMethod, payAmount) VALUES (?,?,?,?,?,?,?,?)").run(uid, type, type === "dine_in" ? tbl : null, total, note, Date.now(), method, total);
        const it = db.prepare("INSERT INTO order_items (orderId, menuId, qty, price) VALUES (?,?,?,?)");
        rows.forEach(r => it.run(o.lastInsertRowid, r.menuId, r.qty, r.price));
        db.prepare("DELETE FROM cart WHERE userId = ?").run(uid); return o.lastInsertRowid;
      })();
      return to("/Payment?order=" + id);
    },
    async saveMenu() {
      const T = "/Dashboard/Menu", id = Number(fd.get("id")) || 0, name = clean(fd.get("name"), 61), cat = String(fd.get("cat")), descr = clean(fd.get("descr"), 200), price = Math.trunc(Number(fd.get("price"))), avail = fd.get("avail") ? 1 : 0;
      if (!["food", "drink"].includes(cat) || !name || name.length > 60) return to(T + "?err=data");
      if (!Number.isFinite(price) || price < 0 || price > 1000000) return to(T + "?err=price");
      const im = await photo(fd.get("foto")); if (im === "bad") return to(T + "?err=foto");
      if (id) {
        if (!db.prepare("SELECT 1 FROM menu WHERE id = ?").get(id)) return to(T + "?err=data");
        db.prepare("UPDATE menu SET name=?, cat=?, descr=?, price=?, avail=? WHERE id=?").run(name, cat, descr, price, avail, id);
        if (im) db.prepare("UPDATE menu SET img=? WHERE id=?").run(im, id);
      } else { if (!im) return to(T + "?err=nofoto"); db.prepare("INSERT INTO menu (name, cat, descr, price, img, avail) VALUES (?,?,?,?,?,?)").run(name, cat, descr, price, im, avail); }
      return to(T + "?ok=saved");
    },
    async deleteMenu() {
      const id = Number(fd.get("id"));
      if (db.prepare("SELECT 1 FROM order_items WHERE menuId = ?").get(id)) return to("/Dashboard/Menu?err=used");
      db.prepare("DELETE FROM menu WHERE id = ?").run(id); return to("/Dashboard/Menu?ok=deleted");
    },
    async setStatus() {
      const st = String(fd.get("status")); if (ST.includes(st)) db.prepare("UPDATE orders SET status = ? WHERE id = ? AND status NOT IN ('done','cancelled')").run(st, Number(fd.get("id")));
      return to("/Dashboard/Orders" + (fd.get("_q") ? "?s=" + fd.get("_q") : ""));
    },
    async setPay() {
      if (PS.includes(sub)) db.prepare("UPDATE orders SET payStatus = ?, paidAt = ? WHERE id = ? AND status != 'cancelled'").run(sub, sub === "paid" ? Date.now() : null, Number(fd.get("id")));
      return to("/Dashboard/Payments" + (fd.get("_q") ? "?s=" + fd.get("_q") : ""));
    },
    async saveSlide() {
      const T = "/Dashboard/Konten", id = String(fd.get("id") || ""), title = clean(fd.get("title"), 80), text = clean(fd.get("text"), 200);
      if (!title) return to(T + "?err=slide#carousel");
      const im = await photo(fd.get("foto")); if (im === "bad") return to(T + "?err=foto#carousel");
      if (id) {
        if (!db.prepare("SELECT 1 FROM slides WHERE id = ?").get(id)) return to(T + "?err=slide#carousel");
        db.prepare("UPDATE slides SET title = ?, text = ? WHERE id = ?").run(title, text, id);
        if (im) db.prepare("UPDATE slides SET img = ? WHERE id = ?").run(im, id);
      } else {
        if (!im) return to(T + "?err=nofoto#carousel");
        if (getSlides().length >= MAX_SLIDES) return to(T + "?err=max#carousel");
        const pos = (db.prepare("SELECT MAX(pos) p FROM slides").get().p || 0) + 1;
        db.prepare("INSERT INTO slides (id, pos, img, title, text) VALUES (?,?,?,?,?)").run(Date.now().toString(36) + Math.random().toString(36).slice(2, 6), pos, im, title, text);
      }
      return to(T + "?ok=saved#carousel");
    },
    async deleteSlide() {
      if (getSlides().length <= 1) return to("/Dashboard/Konten?err=min#carousel");
      db.prepare("DELETE FROM slides WHERE id = ?").run(String(fd.get("id"))); return to("/Dashboard/Konten?ok=deleted#carousel");
    },
    async moveSlide() {
      const sl = db.prepare("SELECT id, pos FROM slides ORDER BY pos").all(), i = sl.findIndex(x => x.id === String(fd.get("id"))), j = i + (fd.get("dir") === "up" ? -1 : 1);
      if (i >= 0 && j >= 0 && j < sl.length) db.transaction(() => { const u = db.prepare("UPDATE slides SET pos = ? WHERE id = ?"); u.run(sl[j].pos, sl[i].id); u.run(sl[i].pos, sl[j].id); })();
      return to("/Dashboard/Konten#carousel");
    },
    async saveAbout() {
      const T = "/Dashboard/Konten", heading = clean(fd.get("heading"), 80), p1 = clean(fd.get("p1"), 600), p2 = clean(fd.get("p2"), 600);
      if (!heading || !p1) return to(T + "?err=about#tentang");
      const im = await photo(fd.get("foto")); if (im === "bad") return to(T + "?err=foto#tentang");
      const stats = [0, 1, 2].map(i => ({ value: clean(fd.get("sv" + i), 10), label: clean(fd.get("sl" + i), 40) }));
      db.prepare("INSERT OR REPLACE INTO about (id, json) VALUES (1, ?)").run(JSON.stringify({ img: im ?? getAbout().img, heading, p1, p2, stats }));
      return to(T + "?ok=about#tentang");
    },
  };
  if (!H[f]) return Response.json({}, { status: 400 });
  return Response.json(await H[f]());
}

import { cookies } from "next/headers";
import crypto from "node:crypto";
import { db } from "./db";

const sign = v => crypto.createHmac("sha256", process.env.KN_SECRET || "ketoprak-dev-secret-change-me").update(v).digest("hex");
export async function setSession(uid) {
  (await cookies()).set("kn_sid", uid + "." + sign(String(uid)), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function clearSession() { (await cookies()).delete("kn_sid"); }
export async function getSession() {
  const out = { isLoggedIn: false, cart: {} };
  const [id, sig] = ((await cookies()).get("kn_sid")?.value || "").split(".");
  if (!id || !sig) return out;
  const exp = sign(id);
  if (sig.length !== exp.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(exp))) return out;
  const u = db.prepare("SELECT id, role FROM users WHERE id = ?").get(Number(id));
  if (!u) return out;
  const cart = {}; for (const r of db.prepare("SELECT menuId, qty FROM cart WHERE userId = ?").all(u.id)) cart[r.menuId] = r.qty;
  return { isLoggedIn: true, userId: String(u.id), role: u.role, cart };
}

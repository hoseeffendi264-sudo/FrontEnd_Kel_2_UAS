import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { SCHEMA } from "./schema";

export const MAX_SLIDES = 8;
export const hash = p => { const salt = crypto.randomBytes(16).toString("hex"); return salt + ":" + crypto.scryptSync(p, salt, 32).toString("hex"); };
export const verify = (p, h) => { const [salt, k] = String(h).split(":"); if (!salt || !k) return false; const a = Buffer.from(k, "hex"), b = crypto.scryptSync(p, salt, 32); return a.length === b.length && crypto.timingSafeEqual(a, b); };

const DEF_SLIDES = [
  ["s1", "/img/carousel1.jpg", "Cita Rasa Nusantara", "Nikmati makanan dan minuman terbaik dari berbagai penjuru Indonesia"],
  ["s2", "/img/carousel2.jpg", "Promo Spesial Bulan Ini", "Diskon 30% untuk semua pembelian lebih dari 2 item"],
  ["s3", "/img/carousel3.jpg", "Bahan-bahan Pilihan", "Dipilih dari tempat-tempat berkualitas tinggi"],
];
export const DEF_ABOUT = {
  img: "/img/about.jpg", heading: "Tentang Ketoprak Nusantara",
  p1: "**Ketoprak** adalah salah satu kuliner khas Indonesia yang lahir dari kesederhanaan dan kaya akan cita rasa. Di Ketoprak Nusantara, kami menghadirkan sajian ini dengan perhatian pada kualitas bahan, keseimbangan rasa, dan pengalaman menikmati makanan.",
  p2: "Mulai dari tahu yang lembut, tauge segar, bihun, lontong, hingga saus kacang khas yang menjadi karakter utama—setiap elemen dipersiapkan untuk menciptakan rasa yang familiar sekaligus berkesan.",
  stats: [{ value: "#1", label: "Resto seluruh Indonesia" }, { value: "50+", label: "Branch" }, { value: "4.8", label: "Rating" }],
};
const FOOD = [["Ketoprak Original", 18000, "ketoprak-original"], ["Ketoprak Jumbo", 23000, "ketoprak-jumbo"], ["Ketoprak Telur", 18000, "ketoprak-telur"], ["Ketoprak Nusantara", 21000, "ketoprak-nusantara"], ["Ketoprak Komplit", 21000, "ketoprak-komplit"]];
const DRINK = [["Air Mineral", 5000, "air-mineral"], ["Teh Manis", 5000, "teh-manis"], ["Lemonade", 6000, "lemonade"], ["Yum-Soda", 8000, "yum-soda"], ["Kopi Nusantara", 8000, "kopi-nusantara"]];

function open() {
  const dir = path.join(process.cwd(), "data"); fs.mkdirSync(dir, { recursive: true });
  const db = new Database(path.join(dir, "ketoprak.db"));
  db.pragma("journal_mode = WAL"); db.pragma("foreign_keys = ON"); db.exec(SCHEMA);
  if (!db.prepare("SELECT 1 FROM users LIMIT 1").get()) {
    const u = db.prepare("INSERT INTO users (email, pass, role) VALUES (?,?,?)");
    u.run("admin@ketoprak.com", hash("Admin123!"), "admin"); u.run("user@ketoprak.com", hash("User123!"), "user");
    const m = db.prepare("INSERT INTO menu (name, cat, price, img) VALUES (?,?,?,?)");
    FOOD.forEach(f => m.run(f[0], "food", f[1], `/img/food/${f[2]}.jpg`)); DRINK.forEach(d => m.run(d[0], "drink", d[1], `/img/drink/${d[2]}.jpg`));
    const s = db.prepare("INSERT INTO slides (id, pos, img, title, text) VALUES (?,?,?,?,?)");
    DEF_SLIDES.forEach((x, i) => s.run(x[0], i + 1, x[1], x[2], x[3]));
  }
  return db;
}
const g = globalThis;
export const db = g.__knDb ?? (g.__knDb = open());

export const getMenu = () => db.prepare("SELECT * FROM menu ORDER BY id").all().map(m => ({ ...m, avail: !!m.avail }));
export const getSlides = () => db.prepare("SELECT id, img, title, text FROM slides ORDER BY pos").all();
export const getAbout = () => { const r = db.prepare("SELECT json FROM about WHERE id = 1").get(); return r ? { ...DEF_ABOUT, ...JSON.parse(r.json) } : DEF_ABOUT; };
export function loadOrders(where = "", ...args) {
  const items = db.prepare("SELECT menuId, qty, price FROM order_items WHERE orderId = ?");
  return db.prepare(`SELECT * FROM orders ${where} ORDER BY id`).all(...args).map(r => ({
    id: r.id, userId: r.userId, type: r.type, tbl: r.tbl, status: r.status, total: r.total, note: r.note, createdAt: r.createdAt,
    items: items.all(r.id), payment: { method: r.payMethod, amount: r.payAmount, status: r.payStatus, paidAt: r.paidAt },
  }));
}

import { db, getMenu, getSlides, getAbout, loadOrders } from "../../../lib/db";
import { getSession } from "../../../lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req) {
  const page = new URL(req.url).searchParams.get("page");
  const s = await getSession(), admin = s.isLoggedIn && s.role === "admin";
  const D = { session: s, menu: getMenu(), slides: [], about: { stats: [] }, orders: [], users: [] };
  if (["home", "order", "konten"].includes(page)) { D.slides = getSlides(); D.about = getAbout(); }
  if (admin && ["dash", "menu", "orders", "pay"].includes(page)) { D.orders = loadOrders(); D.users = db.prepare("SELECT id, email FROM users").all(); }
  if (s.isLoggedIn && !admin && page === "payment") D.orders = loadOrders("WHERE userId = ?", Number(s.userId));
  return Response.json(D);
}

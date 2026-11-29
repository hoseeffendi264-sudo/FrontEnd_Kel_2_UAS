/* Ketoprak Nusantara - versi HTML + CSS + JS murni.
   Data (user, menu, pesanan, konten) disimpan di localStorage browser menggantikan database & server actions. */
const $ = (s, r = document) => r.querySelector(s);
let Q;
const rp = n => "Rp " + n.toLocaleString("id-ID");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rich = t => esc(t).split("**").map((p, i) => (i % 2 ? `<strong>${p}</strong>` : p)).join("");
const get = (k, d) => { try { return JSON.parse(localStorage.getItem("kn_" + k)) ?? d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem("kn_" + k, JSON.stringify(v)); return true; } catch { return false; } };
const go = u => { const a = new URL(u, location.href); const same = a.pathname + a.search === location.pathname + location.search; location.href = u; if (same) location.reload(); };
const img = i => (/^(https?:|data:|\/)/.test(i) ? i : "/" + i);
const pad = n => (n < 10 ? "0" + n : String(n));
const fmt = t => { if (!t) return null; const w = new Date(t + 7 * 36e5); return pad(w.getUTCDate()) + "/" + pad(w.getUTCMonth() + 1) + " " + pad(w.getUTCHours()) + ":" + pad(w.getUTCMinutes()); };
const awal = () => { const w = new Date(Date.now() + 7 * 36e5); return Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate()) - 7 * 36e5; };

const tname = { dine_in: "Makan di tempat", takeaway: "Bawa pulang" };
const mname = { cash: "Tunai", qris: "QRIS", transfer: "Transfer" };
const pname = { unpaid: "Belum dibayar", paid: "Lunas", failed: "Gagal" };
const sname = { pending: "Menunggu", cooking: "Dimasak", ready: "Siap", done: "Selesai", cancelled: "Dibatalkan" };
const snameFull = { ...sname, pending: "Menunggu diproses", cooking: "Sedang dimasak", ready: "Siap diambil" };
const sbg = { pending: "bg-secondary", cooking: "bg-warning text-dark", ready: "bg-info text-dark", done: "bg-success", cancelled: "bg-danger" };
const pbg = { unpaid: "bg-warning text-dark", paid: "bg-success", failed: "bg-danger" };
const SB = s => `<span class="badge ${sbg[s]}">${sname[s]}</span>`;
const PB = s => `<span class="badge ${pbg[s]}">${pname[s]}</span>`;

/* ---------- Data awal (sama dengan prisma/seed.ts & lib/content.ts) ---------- */
const MAX_SLIDES = 8;
const DEF_SLIDES = [
  { id: "s1", img: "img/carousel1.jpg", title: "Cita Rasa Nusantara", text: "Nikmati makanan dan minuman terbaik dari berbagai penjuru Indonesia" },
  { id: "s2", img: "img/carousel2.jpg", title: "Promo Spesial Bulan Ini", text: "Diskon 30% untuk semua pembelian lebih dari 2 item" },
  { id: "s3", img: "img/carousel3.jpg", title: "Bahan-bahan Pilihan", text: "Dipilih dari tempat-tempat berkualitas tinggi" },
];
const DEF_ABOUT = {
  img: "img/about.jpg", heading: "Tentang Ketoprak Nusantara",
  p1: "**Ketoprak** adalah salah satu kuliner khas Indonesia yang lahir dari kesederhanaan dan kaya akan cita rasa. Di Ketoprak Nusantara, kami menghadirkan sajian ini dengan perhatian pada kualitas bahan, keseimbangan rasa, dan pengalaman menikmati makanan.",
  p2: "Mulai dari tahu yang lembut, tauge segar, bihun, lontong, hingga saus kacang khas yang menjadi karakter utama—setiap elemen dipersiapkan untuk menciptakan rasa yang familiar sekaligus berkesan.",
  stats: [{ value: "#1", label: "Resto seluruh Indonesia" }, { value: "50+", label: "Branch" }, { value: "4.8", label: "Rating" }],
};
function seed() {
if (!get("users")) {
  set("users", [{ id: 1, email: "admin@ketoprak.com", pass: "Admin123!", role: "admin" }, { id: 2, email: "user@ketoprak.com", pass: "User123!", role: "user" }]);
  const f = [["Ketoprak Original", 18000, "ketoprak-original"], ["Ketoprak Jumbo", 23000, "ketoprak-jumbo"], ["Ketoprak Telur", 18000, "ketoprak-telur"], ["Ketoprak Nusantara", 21000, "ketoprak-nusantara"], ["Ketoprak Komplit", 21000, "ketoprak-komplit"]];
  const d = [["Air Mineral", 5000, "air-mineral"], ["Teh Manis", 5000, "teh-manis"], ["Lemonade", 6000, "lemonade"], ["Yum-Soda", 8000, "yum-soda"], ["Kopi Nusantara", 8000, "kopi-nusantara"]];
  let id = 0;
  set("menu", [...f.map(x => ({ id: ++id, name: x[0], cat: "food", descr: "", price: x[1], img: `img/food/${x[2]}.jpg`, avail: true })),
    ...d.map(x => ({ id: ++id, name: x[0], cat: "drink", descr: "", price: x[1], img: `img/drink/${x[2]}.jpg`, avail: true }))]);
  set("orders", []);
}
}
const users = () => get("users", []);
const menus = () => get("menu", []);
const orders = () => get("orders", []);
const slides = () => { const v = get("carousel"); return Array.isArray(v) && v.length ? v : DEF_SLIDES; };
const about = () => { const o = get("about"); return o ? { ...DEF_ABOUT, ...o } : DEF_ABOUT; };
const S = () => get("session", { isLoggedIn: false, cart: {} });
const setS = s => set("session", s);
const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const photo = f => new Promise(r => {
  if (!(f instanceof File) || !f.size) return r(null);
  const ext = f.name.split(".").pop().toLowerCase();
  if (!["jpg", "jpeg", "png", "webp"].includes(ext) || !f.type.startsWith("image/") || f.size > 3 * 1024 * 1024) return r("bad");
  const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = () => r("bad"); fr.readAsDataURL(f);
});

/* ---------- Komponen ---------- */
function nav() {
  const s = S(), n = Object.values(s.cart || {}).reduce((a, b) => a + b, 0);
  const l = !s.isLoggedIn ? [["/", "Home"], ["/Login", "Login"], ["/Register", "Register"]]
    : [["/", "Home"], ...(s.role === "admin" ? [["/Dashboard", "Dashboard"]] : []), ["/Order", "Order"],
      ["/Payment", "Checkout" + (n > 0 ? `<span class="badge bg-light text-dark ms-1">${n}</span>` : "")]];
  return `<nav class="navbar navbar-expand-lg navbar-dark kn-navbar sticky-top shadow-sm"><div class="container">
<a class="navbar-brand fw-bold d-flex align-items-center" href="#"><i class="bi bi-cup-hot-fill me-2 fs-4"></i>Ketoprak Nusantara</a>
<button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation"><span class="navbar-toggler-icon"></span></button>
<div class="collapse navbar-collapse" id="navbarNav"><ul class="navbar-nav ms-auto">
${l.map(([h, t]) => `<li class="nav-item"><a class="nav-link" href="${h}">${t}</a></li>`).join("")}
${s.isLoggedIn ? `<li class="nav-item"><button class="nav-link" data-logout>Log out</button></li>` : ""}
</ul></div></div></nav>`;
}
function adminNav(on) {
  const l = [["home", "/Dashboard", "Overview"], ["menu", "/Dashboard/Menu", "Menu"], ["orders", "/Dashboard/Orders", "Pesanan"], ["pay", "/Dashboard/Payments", "Pembayaran"], ["konten", "/Dashboard/Konten", "Konten"]];
  return `<nav class="navbar navbar-expand-lg navbar-dark kn-navbar sticky-top shadow-sm"><div class="container">
<a class="navbar-brand fw-bold d-flex align-items-center" href="/Dashboard"><i class="bi bi-speedometer2 me-2 fs-4"></i>Admin Ketoprak Nusantara</a>
<button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#adminNav" aria-controls="adminNav" aria-expanded="false" aria-label="Toggle navigation"><span class="navbar-toggler-icon"></span></button>
<div class="collapse navbar-collapse" id="adminNav"><ul class="navbar-nav ms-auto">
${l.map(([k, h, t]) => `<li class="nav-item"><a class="nav-link${on === k ? " active fw-bold" : ""}" href="${h}">${t}</a></li>`).join("")}
<li class="nav-item"><button class="nav-link" data-logout>Log out</button></li>
</ul></div></div></nav>`;
}
const footer = () => `<footer id="kontak" class="kn-footer py-5"><div class="container"><div class="row g-4">
<div class="col-12 col-md-4 text-center text-md-start"><h5 class="fw-bold text-white mb-3"><i class="bi bi-cup-hot-fill me-2"></i>Ketoprak Nusantara</h5>
<p class="text-white-50 small">Menghadirkan cita rasa ketoprak terbaik dari berbagai penjuru Nusantara ke dalam setiap piring yang kami sajikan.</p></div>
<div class="col-12 col-md-4 text-center"><h5 class="fw-bold text-white mb-3">Jam Operasional</h5><ul class="list-unstyled text-white-50 small"><li>Senin - Minggu: 05:00AM - 00:00AM</li></ul></div>
<div class="col-12 col-md-4 text-center text-md-end"><h5 class="fw-bold text-white mb-3">Hubungi Kami</h5><ul class="list-unstyled text-white-50 small">
<li><i class="bi bi-geo-alt-fill me-1"></i> Jl. Koprak No. 1, Jakarta Selatan</li><li><i class="bi bi-telephone-fill me-1"></i> 0812-3456-7890</li><li><i class="bi bi-envelope-fill me-1"></i> halo@ketopraknusantara.id</li></ul>
<div class="d-flex gap-2 justify-content-center justify-content-md-end mt-3"><a href="#" class="kn-social-icon"><i class="bi bi-instagram"></i></a><a href="#" class="kn-social-icon"><i class="bi bi-tiktok"></i></a><a href="#" class="kn-social-icon"><i class="bi bi-twitter-x"></i></a></div></div>
</div></div></footer>`;
function carousel() {
  const sl = slides(), many = sl.length > 1;
  return `<section id="beranda"><div id="heroCarousel" class="carousel slide" data-bs-ride="carousel">
${many ? `<div class="carousel-indicators">${sl.map((s, i) => `<button type="button" data-bs-target="#heroCarousel" data-bs-slide-to="${i}" ${i === 0 ? 'class="active" aria-current="true"' : ""} aria-label="Slide ${i + 1}"></button>`).join("")}</div>` : ""}
<div class="carousel-inner">${sl.map((s, i) => `<div class="carousel-item kn-carousel-item${i === 0 ? " active" : ""}"><img src="${img(s.img)}" class="d-block w-100" alt="${esc(s.title)}">
<div class="kn-carousel-overlay d-flex align-items-center justify-content-center text-center"><div class="container"><h1 class="display-4 fw-bold text-white mb-3">${esc(s.title)}</h1><p class="lead text-white-50 mb-4">${esc(s.text)}</p></div></div></div>`).join("")}</div>
${many ? `<button class="carousel-control-prev" type="button" data-bs-target="#heroCarousel" data-bs-slide="prev"><span class="carousel-control-prev-icon" aria-hidden="true"></span><span class="visually-hidden">Previous</span></button>
<button class="carousel-control-next" type="button" data-bs-target="#heroCarousel" data-bs-slide="next"><span class="carousel-control-next-icon" aria-hidden="true"></span><span class="visually-hidden">Next</span></button>` : ""}
</div></section>`;
}
const alerts = (oks, errs) => (Q.get("ok") && oks[Q.get("ok")] ? `<div class="alert alert-success py-2">${oks[Q.get("ok")]}</div>` : "") + (Q.get("err") && errs[Q.get("err")] ? `<div class="alert alert-danger py-2">${errs[Q.get("err")]}</div>` : "");
const authPage = (title, btn, err) => `${nav()}<section class="container-fluid min-vh-100 d-flex justify-content-center align-items-center kn-section-menu"><div class="kn-card-static shadow p-4" style="width:100%;max-width:400px">
<h3 class="fw-bold kn-text-primary text-center mb-4">${title}</h3>${err}
<form data-f="${btn.toLowerCase()}"><div class="mb-3"><label for="email" class="fw-bold kn-text-primary form-label">Email</label><input type="email" id="email" name="email" class="form-control" placeholder="Enter your email" required></div>
<div class="mb-3"><label for="password" class="fw-bold kn-text-primary form-label">Password</label><input type="password" id="password" name="password" class="form-control" placeholder="Enter your password" required></div>
<button type="submit" class="btn kn-btn-primary w-100">${btn}</button></form></div></section>${footer()}`;

/* ---------- Halaman ---------- */
const P = {
  home() {
    const a = about();
    return `${nav()}${carousel()}<section id="tentang" class="py-5 kn-section-tentang"><div class="container"><div class="row align-items-center g-5">
<div class="col-12 col-lg-6 text-center"><img src="${img(a.img)}" alt="${esc(a.heading)}" class="img-fluid rounded-4 shadow"></div>
<div class="col-12 col-lg-6"><h2 class="fw-bold kn-heading mb-3">${esc(a.heading)}</h2><p class="text-muted mb-3">${rich(a.p1)}</p>${a.p2 ? `<p class="text-muted mb-4">${rich(a.p2)}</p>` : ""}
<div class="d-flex gap-3 flex-wrap">${a.stats.filter(s => s.value || s.label).map(s => `<div class="text-center p-3 bg-white rounded-3 shadow-sm kn-stat-box"><h4 class="fw-bold kn-text-primary mb-0">${esc(s.value)}</h4><small class="text-muted">${esc(s.label)}</small></div>`).join("")}</div>
</div></div></div></section>${footer()}`;
  },
  login: () => authPage("Login", "Login", Q.get("err") ? `<div class="alert alert-danger py-2">Email atau password salah.</div>` : ""),
  register: () => authPage("Register", "Register", Q.get("err") ? `<div class="alert alert-danger py-2">${Q.get("err") === "exists" ? "Email sudah terdaftar." : "Email tidak valid atau password kurang dari 6 karakter."}</div>` : ""),
  order() {
    const ms = menus().filter(m => m.avail);
    const cards = l => `<div class="row g-4">${l.map(m => `<div class="col-12 col-md-6 col-lg-4"><div class="card kn-card h-100 shadow-sm rounded-3 border-0" data-bs-toggle="modal" data-bs-target="#modalMenu${m.id}" style="cursor:pointer">
<img src="${img(m.img)}" class="card-img-top kn-card-img" alt="${esc(m.name)}"><div class="card-body text-center p-4"><h5 class="card-title fw-bold">${esc(m.name)}</h5>
<p class="card-text text-muted">${esc(m.descr || "PLACEHOLDER TEXT")}</p><p class="kn-price fw-bold">${rp(m.price)}</p></div></div></div>`).join("")}</div>`;
    const modal = m => `<div class="modal fade" id="modalMenu${m.id}" tabindex="-1" aria-labelledby="modalMenu${m.id}Label" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content kn-modal-content border-0 rounded-4 overflow-hidden">
<img src="${img(m.img)}" class="img-fluid" alt="${esc(m.name)}"><div class="modal-header border-0 pb-0"><h5 class="modal-title fw-bold" id="modalMenu${m.id}Label">${esc(m.name)}</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
<form data-f="addToCart"><input type="hidden" name="id" value="${m.id}"><div class="modal-body"><p class="text-muted">${esc(m.descr || "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.")}</p>
<h5 class="kn-price fw-bold mt-3">${rp(m.price)}</h5><div class="d-flex align-items-center gap-2 mt-3"><label for="qty${m.id}" class="fw-bold">Jumlah</label><input type="number" id="qty${m.id}" name="qty" value="1" min="1" max="20" class="form-control" style="width:90px"></div></div>
<div class="modal-footer border-0"><button type="submit" class="btn kn-btn-primary rounded-pill px-4" data-bs-dismiss="modal">Pesan Sekarang</button></div></form></div></div></div>`;
    const sec = (id, t, sub, l, extra = "") => `<section id="${id}" class="py-5 kn-section-menu"><div class="container"><div class="text-center mb-5"><h2 class="fw-bold kn-heading">${t}</h2><p class="text-muted">${sub}</p></div>${cards(l)}</div>${extra}</section>`;
    return `${nav()}${carousel()}${sec("foodmenu", "Menu Makanan", "Pilihan makanan terbaik dari seluruh Nusantara", ms.filter(m => m.cat === "food"))}
${sec("drinkmenu", "Menu Minuman", "Pilihan minuman untuk mendampingi makanan", ms.filter(m => m.cat === "drink"), `<a href="/Payment" class="btn btn-lg kn-btn-primary-full px-4 mt-5">Check out!</a>`)}
${ms.map(modal).join("")}${footer()}`;
  },
  payment() {
    const s = S(), uid = Number(s.userId), id = Number(Q.get("order"));
    if (Q.get("order")) {
      const o = orders().find(x => x.id === id && x.userId === uid);
      if (!o) return go("/Payment");
      const ls = o.items.map(i => ({ name: (menus().find(m => m.id === i.menuId) || {}).name, qty: i.qty, price: i.price }));
      return `${nav()}<section class="py-5 kn-section-menu min-vh-100"><div class="container" style="max-width:720px"><div class="kn-card-static shadow p-4">
<h3 class="fw-bold kn-text-primary text-center mb-1">Pesanan Berhasil</h3><p class="text-center text-muted mb-4">Nomor pesanan #${o.id}</p>
<ul class="list-group list-group-flush mb-3">${ls.map(l => `<li class="list-group-item d-flex justify-content-between"><span>${l.qty} x ${esc(l.name)}</span><span>${rp(l.qty * l.price)}</span></li>`).join("")}
<li class="list-group-item d-flex justify-content-between fw-bold"><span>Total</span><span class="kn-price">${rp(o.total)}</span></li></ul>
<dl class="row mb-0"><dt class="col-5">Tipe</dt><dd class="col-7">${tname[o.type]}${o.tbl ? ` (Meja ${esc(o.tbl)})` : ""}</dd><dt class="col-5">Status pesanan</dt><dd class="col-7">${snameFull[o.status]}</dd>
<dt class="col-5">Pembayaran</dt><dd class="col-7">${mname[o.payment.method]} - ${pname[o.payment.status]}</dd>${o.note ? `<dt class="col-5">Catatan</dt><dd class="col-7">${esc(o.note)}</dd>` : ""}</dl>
<a href="/Order" class="btn kn-btn-primary w-100 mt-4">Pesan lagi</a></div></div></section>${footer()}`;
    }
    const errs = { type: "Pilih makan di tempat atau bawa pulang.", tbl: "Isi nomor meja untuk makan di tempat.", method: "Pilih metode pembayaran.", menu: "Ada menu di keranjang yang sudah tidak tersedia." };
    const c = s.cart || {}, items = menus().filter(m => c[m.id]), total = items.reduce((t, m) => t + m.price * c[m.id], 0);
    const body = items.length === 0 ? `<div class="kn-card-static shadow p-5 text-center"><p class="text-muted mb-3">Keranjang masih kosong.</p><a href="/Order" class="btn kn-btn-primary px-4">Lihat menu</a></div>`
      : `<div class="kn-card-static shadow p-4 mb-4">${items.map(m => `<div class="d-flex align-items-center gap-3 py-3 border-bottom"><img src="${img(m.img)}" alt="${esc(m.name)}" class="rounded" style="width:64px;height:64px;object-fit:cover">
<div class="flex-grow-1"><div class="fw-bold">${esc(m.name)}</div><div class="text-muted small">${rp(m.price)}</div></div>
<form data-f="cartOp" class="d-inline-flex align-items-center gap-2"><input type="hidden" name="id" value="${m.id}"><button name="op" value="dec" class="btn btn-sm btn-outline-secondary">-</button><span style="min-width:24px;text-align:center">${c[m.id]}</span>
<button name="op" value="inc" class="btn btn-sm btn-outline-secondary">+</button><button name="op" value="del" class="btn btn-sm btn-outline-danger" aria-label="Hapus"><i class="bi bi-trash"></i></button></form>
<div class="fw-bold text-end" style="min-width:96px">${rp(m.price * c[m.id])}</div></div>`).join("")}
<div class="d-flex justify-content-between pt-3 fs-5 fw-bold"><span>Total</span><span class="kn-price">${rp(total)}</span></div></div>
<form data-f="placeOrder" class="kn-card-static shadow p-4">${Q.get("err") && errs[Q.get("err")] ? `<div class="alert alert-danger py-2">${errs[Q.get("err")]}</div>` : ""}
<div class="mb-3"><div class="fw-bold kn-text-primary mb-2">Tipe pesanan</div><div class="form-check form-check-inline"><input class="form-check-input" type="radio" name="type" id="tdine" value="dine_in" checked><label class="form-check-label" for="tdine">Makan di tempat</label></div>
<div class="form-check form-check-inline"><input class="form-check-input" type="radio" name="type" id="ttake" value="takeaway"><label class="form-check-label" for="ttake">Bawa pulang</label></div></div>
<div class="mb-3"><label for="tbl" class="fw-bold kn-text-primary form-label">Nomor meja</label><input type="text" id="tbl" name="tbl" maxlength="10" class="form-control" placeholder="Wajib untuk makan di tempat"></div>
<div class="mb-3"><label for="method" class="fw-bold kn-text-primary form-label">Metode pembayaran</label><select id="method" name="method" class="form-select"><option value="cash" selected>Tunai</option><option value="qris">QRIS</option><option value="transfer">Transfer</option></select></div>
<div class="mb-4"><label for="note" class="fw-bold kn-text-primary form-label">Catatan</label><input type="text" id="note" name="note" maxlength="200" class="form-control" placeholder="Contoh: tidak pedas"></div>
<button type="submit" class="btn kn-btn-primary w-100">Buat Pesanan - ${rp(total)}</button></form>`;
    return `${nav()}<section class="py-5 kn-section-menu min-vh-100"><div class="container" style="max-width:820px"><h2 class="fw-bold kn-heading text-center mb-4">Checkout</h2>${body}</div></section>${footer()}`;
  },
  dash() {
    const since = awal(), os = orders(), us = users(), em = o => (us.find(u => u.id === o.userId) || {}).email;
    const od = os.filter(o => o.createdAt >= since && o.status !== "cancelled").length;
    const paid = os.filter(o => o.payment.status === "paid"), rv = paid.filter(o => o.payment.paidAt >= since).reduce((t, o) => t + o.payment.amount, 0);
    const ac = os.filter(o => ["pending", "cooking", "ready"].includes(o.status)).length;
    const up = os.filter(o => o.payment.status === "unpaid" && o.status !== "cancelled"), upT = up.reduce((t, o) => t + o.payment.amount, 0);
    const all = paid.reduce((t, o) => t + o.payment.amount, 0), rc = [...os].sort((a, b) => b.id - a.id).slice(0, 8);
    const q = {}; os.filter(o => o.status !== "cancelled").forEach(o => o.items.forEach(i => (q[i.menuId] = (q[i.menuId] || 0) + i.qty)));
    const top = Object.entries(q).map(([id, n]) => ({ id: +id, n })).sort((a, b) => b.n - a.n || a.id - b.id).slice(0, 5).map(t => ({ name: (menus().find(m => m.id === t.id) || {}).name || "-", q: t.n }));
    const cards = [["Pesanan hari ini", String(od), "bi-receipt"], ["Pendapatan hari ini", rp(rv), "bi-cash-coin"], ["Pesanan aktif", String(ac), "bi-fire"], ["Belum dibayar", `${up.length} (${rp(upT)})`, "bi-hourglass-split"]];
    return `${adminNav("home")}<section class="py-4 kn-section-menu min-vh-100"><div class="container"><h2 class="fw-bold kn-heading mb-4">Overview</h2>
<div class="row g-3 mb-4">${cards.map(([t, v, ic]) => `<div class="col-12 col-sm-6 col-lg-3"><div class="kn-card-static shadow-sm p-3 h-100"><div class="text-muted small"><i class="bi ${ic} me-1"></i>${t}</div><div class="fs-4 fw-bold kn-price">${v}</div></div></div>`).join("")}</div>
<div class="row g-4"><div class="col-12 col-lg-8"><div class="kn-card-static shadow-sm p-3"><div class="d-flex justify-content-between align-items-center mb-2"><h5 class="fw-bold kn-text-primary mb-0">Pesanan terbaru</h5><a href="/Dashboard/Orders" class="small">Lihat semua</a></div>
<div class="table-responsive"><table class="table table-sm align-middle mb-0"><thead><tr><th>#</th><th>Waktu</th><th>Pelanggan</th><th>Tipe</th><th>Total</th><th>Status</th><th>Bayar</th></tr></thead><tbody>
${rc.length === 0 ? `<tr><td colspan="7" class="text-center text-muted py-3">Belum ada pesanan.</td></tr>` : ""}
${rc.map(o => `<tr><td>${o.id}</td><td>${fmt(o.createdAt)}</td><td>${esc(em(o))}</td><td>${tname[o.type]}${o.tbl ? ` (${esc(o.tbl)})` : ""}</td><td>${rp(o.total)}</td><td>${SB(o.status)}</td><td>${PB(o.payment.status)}</td></tr>`).join("")}
</tbody></table></div></div></div>
<div class="col-12 col-lg-4"><div class="kn-card-static shadow-sm p-3 mb-4"><h5 class="fw-bold kn-text-primary">Menu terlaris</h5>${top.length === 0 ? `<p class="text-muted mb-0">Belum ada data.</p>` : ""}
<ul class="list-group list-group-flush">${top.map(t => `<li class="list-group-item d-flex justify-content-between px-0"><span>${esc(t.name)}</span><span class="fw-bold">${t.q}</span></li>`).join("")}</ul></div>
<div class="kn-card-static shadow-sm p-3"><div class="text-muted small">Total pendapatan (lunas)</div><div class="fs-4 fw-bold kn-price">${rp(all)}</div></div></div></div></div></section>`;
  },
  menu() {
    const oks = { saved: "Menu disimpan.", deleted: "Menu dihapus." };
    const errs = { data: "Nama kosong atau terlalu panjang, atau kategori tidak valid.", price: "Harga harus angka antara 0 dan 1.000.000.", foto: "Foto harus jpg, png, atau webp dengan ukuran maksimal 3 MB.", nofoto: "Menu baru harus punya foto.", used: "Menu ini sudah pernah dipesan dan tidak bisa dihapus. Nonaktifkan saja." };
    const fields = m => `${m ? `<input type="hidden" name="id" value="${m.id}">` : ""}<div class="row g-2">
<div class="col-12 col-md-8"><label class="form-label small fw-bold mb-0">Nama</label><input type="text" name="name" value="${esc(m?.name)}" maxlength="60" class="form-control form-control-sm" required></div>
<div class="col-6 col-md-4"><label class="form-label small fw-bold mb-0">Kategori</label><select name="cat" class="form-select form-select-sm"><option value="food"${(m?.cat ?? "food") === "food" ? " selected" : ""}>Makanan</option><option value="drink"${m?.cat === "drink" ? " selected" : ""}>Minuman</option></select></div>
<div class="col-6 col-md-4"><label class="form-label small fw-bold mb-0">Harga (Rp)</label><input type="number" name="price" value="${m ? m.price : ""}" min="0" max="1000000" class="form-control form-control-sm" required></div>
<div class="col-12 col-md-8"><label class="form-label small fw-bold mb-0">${m ? "Ganti foto (opsional)" : "Foto"}</label><input type="file" name="foto" accept="image/jpeg,image/png,image/webp" class="form-control form-control-sm"${m ? "" : " required"}></div>
<div class="col-12"><label class="form-label small fw-bold mb-0">Deskripsi</label><input type="text" name="descr" value="${esc(m?.descr)}" maxlength="200" class="form-control form-control-sm"></div>
<div class="col-12"><div class="form-check"><input class="form-check-input" type="checkbox" name="avail" id="av${m?.id ?? "new"}"${!m || m.avail ? " checked" : ""}><label class="form-check-label small" for="av${m?.id ?? "new"}">Tersedia</label></div></div></div>`;
    const all = menus(), ms = all.filter(m => m.cat === "food").concat(all.filter(m => m.cat === "drink"));
    return `${adminNav("menu")}<section class="py-4 kn-section-menu min-vh-100"><div class="container"><h2 class="fw-bold kn-heading mb-4">Kelola Menu</h2>${alerts(oks, errs)}
<form data-f="saveMenu" class="kn-card-static shadow-sm p-3 mb-4"><h5 class="fw-bold kn-text-primary mb-3">Tambah menu</h5>${fields()}<button type="submit" class="btn kn-btn-primary mt-3">Tambah</button></form>
<div class="row g-4">${ms.map(m => `<div class="col-12 col-lg-6"><div class="kn-card-static shadow-sm p-3 h-100"><div class="d-flex gap-3 mb-3"><img src="${img(m.img)}" alt="${esc(m.name)}" class="rounded" style="width:88px;height:88px;object-fit:cover">
<div><div class="fw-bold">${esc(m.name)}</div><div class="kn-price fw-bold">${rp(m.price)}</div><span class="badge ${m.avail ? "bg-success" : "bg-secondary"}">${m.avail ? "Tersedia" : "Nonaktif"}</span></div></div>
<form data-f="saveMenu">${fields(m)}<button type="submit" class="btn btn-sm kn-btn-primary mt-3">Simpan</button></form>
<form data-f="deleteMenu" class="mt-2"><input type="hidden" name="id" value="${m.id}"><button type="submit" class="btn btn-sm btn-outline-danger">Hapus</button></form></div></div>`).join("")}</div></div></section>`;
  },
  orders() {
    const tabs = ["", "pending", "cooking", "ready", "done", "cancelled"], f = tabs.includes(Q.get("s")) ? Q.get("s") : "", us = users();
    const os = orders().filter(o => !f || o.status === f).sort((a, b) => b.id - a.id).slice(0, 100);
    return `${adminNav("orders")}<section class="py-4 kn-section-menu min-vh-100"><div class="container"><h2 class="fw-bold kn-heading mb-3">Kelola Pesanan</h2>
<ul class="nav nav-pills mb-4">${tabs.map(t => `<li class="nav-item"><a class="nav-link${f === t ? " active" : ""}" href="${t ? `/Dashboard/Orders?s=${t}` : "/Dashboard/Orders"}">${t ? sname[t] : "Semua"}</a></li>`).join("")}</ul>
${os.length === 0 ? `<div class="kn-card-static shadow-sm p-4 text-center text-muted">Tidak ada pesanan.</div>` : ""}
<div class="row g-3">${os.map(o => { const lock = o.status === "done" || o.status === "cancelled"; return `<div class="col-12 col-lg-6"><div class="kn-card-static shadow-sm p-3 h-100">
<div class="d-flex justify-content-between align-items-start mb-2"><div><div class="fw-bold">Pesanan #${o.id}</div><div class="text-muted small">${fmt(o.createdAt)} - ${esc((us.find(u => u.id === o.userId) || {}).email)}</div></div><div class="text-end">${SB(o.status)} ${PB(o.payment.status)}</div></div>
<div class="small mb-2">${tname[o.type]}${o.tbl ? `, meja ${esc(o.tbl)}` : ""} - ${mname[o.payment.method]}</div>
<ul class="list-unstyled mb-2">${o.items.map(l => `<li>${l.qty} x ${esc((menus().find(m => m.id === l.menuId) || {}).name)}</li>`).join("")}</ul>
${o.note ? `<div class="small fst-italic mb-2">Catatan: ${esc(o.note)}</div>` : ""}<div class="fw-bold kn-price mb-3">${rp(o.total)}</div>
<form data-f="setStatus" class="d-flex gap-2"><input type="hidden" name="id" value="${o.id}"><select name="status" class="form-select form-select-sm"${lock ? " disabled" : ""}>${Object.keys(sname).map(k => `<option value="${k}"${o.status === k ? " selected" : ""}>${sname[k]}</option>`).join("")}</select>
<button type="submit"${lock ? " disabled" : ""} class="btn btn-sm kn-btn-primary">Ubah</button></form></div></div>`; }).join("")}</div></div></section>`;
  },
  pay() {
    const tabs = ["", "unpaid", "paid", "failed"], f = tabs.includes(Q.get("s")) ? Q.get("s") : "", us = users();
    const ps = orders().filter(o => !f || o.payment.status === f).sort((a, b) => b.id - a.id).slice(0, 100);
    const acts = [["paid", "Lunas", "btn-success"], ["failed", "Gagal", "btn-outline-danger"], ["unpaid", "Reset", "btn-outline-secondary"]];
    return `${adminNav("pay")}<section class="py-4 kn-section-menu min-vh-100"><div class="container"><h2 class="fw-bold kn-heading mb-3">Pembayaran</h2>
<ul class="nav nav-pills mb-4">${tabs.map(t => `<li class="nav-item"><a class="nav-link${f === t ? " active" : ""}" href="${t ? `/Dashboard/Payments?s=${t}` : "/Dashboard/Payments"}">${t ? pname[t] : "Semua"}</a></li>`).join("")}</ul>
<div class="kn-card-static shadow-sm p-3"><div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Pesanan</th><th>Pelanggan</th><th>Metode</th><th>Jumlah</th><th>Status</th><th>Dibayar</th><th>Aksi</th></tr></thead><tbody>
${ps.length === 0 ? `<tr><td colspan="7" class="text-center text-muted py-3">Tidak ada pembayaran.</td></tr>` : ""}
${ps.map(o => `<tr><td>#${o.id} ${SB(o.status)}</td><td>${esc((us.find(u => u.id === o.userId) || {}).email)}</td><td>${mname[o.payment.method]}</td><td>${rp(o.payment.amount)}</td><td>${PB(o.payment.status)}</td><td>${fmt(o.payment.paidAt) ?? "-"}</td><td>
${o.status === "cancelled" ? `<span class="text-muted small">Pesanan dibatalkan</span>` : `<form data-f="setPay" class="d-inline-flex gap-1"><input type="hidden" name="id" value="${o.id}">${acts.filter(a => a[0] !== o.payment.status).map(([v, t, c]) => `<button name="status" value="${v}" class="btn btn-sm ${c}">${t}</button>`).join("")}</form>`}</td></tr>`).join("")}
</tbody></table></div></div></div></section>`;
  },
  konten() {
    const oks = { saved: "Slide disimpan.", deleted: "Slide dihapus.", about: "Halaman Tentang disimpan." };
    const errs = { slide: "Judul slide wajib diisi.", about: "Judul dan paragraf pertama wajib diisi.", foto: "Foto harus jpg, png, atau webp dengan ukuran maksimal 3 MB.", nofoto: "Slide baru harus punya foto.", max: `Maksimal ${MAX_SLIDES} slide.`, min: "Minimal harus ada 1 slide." };
    const sl = slides(), a = about(), file = `<input type="file" name="foto" accept="image/jpeg,image/png,image/webp" class="form-control form-control-sm"`;
    const mv = (s, d, dis, ic, t) => `<form data-f="moveSlide"><input type="hidden" name="id" value="${s.id}"><input type="hidden" name="dir" value="${d}"><button type="submit" class="btn btn-sm btn-outline-secondary"${dis ? " disabled" : ""} title="${t}"><i class="bi ${ic}"></i></button></form>`;
    return `${adminNav("konten")}<section class="py-4 kn-section-menu min-vh-100"><div class="container"><div class="d-flex flex-wrap justify-content-between align-items-center mb-3"><h2 class="fw-bold kn-heading mb-2">Kelola Konten</h2>
<div class="d-flex gap-2 mb-2"><a href="#carousel" class="btn btn-sm btn-outline-secondary">Carousel</a><a href="#tentang" class="btn btn-sm btn-outline-secondary">Tentang</a><a href="/" target="_blank" rel="noreferrer" class="btn btn-sm kn-btn-primary"><i class="bi bi-box-arrow-up-right me-1"></i>Lihat beranda</a></div></div>
${alerts(oks, errs)}<h4 id="carousel" class="fw-bold kn-text-primary mt-4 mb-1" style="scroll-margin-top:80px">Carousel beranda</h4>
<p class="text-muted small">Slide tampil di beranda sesuai urutan di bawah. Foto jpg/png/webp, maksimal 3 MB (disarankan rasio lebar, mis. 1920×800).</p>
<div class="row g-4 mb-4">${sl.map((s, i) => `<div class="col-12 col-lg-6"><div class="kn-card-static shadow-sm p-3 h-100"><div class="d-flex justify-content-between align-items-center mb-2"><span class="badge bg-secondary">Slide ${i + 1}</span>
<div class="d-flex gap-1">${mv(s, "up", i === 0, "bi-arrow-up", "Naikkan")}${mv(s, "down", i === sl.length - 1, "bi-arrow-down", "Turunkan")}</div></div>
<img src="${img(s.img)}" alt="${esc(s.title)}" class="rounded w-100 mb-3" style="height:160px;object-fit:cover">
<form data-f="saveSlide"><input type="hidden" name="id" value="${s.id}"><div class="mb-2"><label class="form-label small fw-bold mb-0">Judul</label><input type="text" name="title" value="${esc(s.title)}" maxlength="80" class="form-control form-control-sm" required></div>
<div class="mb-2"><label class="form-label small fw-bold mb-0">Teks</label><input type="text" name="text" value="${esc(s.text)}" maxlength="200" class="form-control form-control-sm"></div>
<div class="mb-2"><label class="form-label small fw-bold mb-0">Ganti foto (opsional)</label>${file}></div><button type="submit" class="btn btn-sm kn-btn-primary mt-1">Simpan</button></form>
<form data-f="deleteSlide" class="mt-2"><input type="hidden" name="id" value="${s.id}"><button type="submit" class="btn btn-sm btn-outline-danger"${sl.length <= 1 ? " disabled" : ""}>Hapus</button></form></div></div>`).join("")}</div>
${sl.length < MAX_SLIDES ? `<form data-f="saveSlide" class="kn-card-static shadow-sm p-3 mb-5"><h5 class="fw-bold kn-text-primary mb-3">Tambah slide</h5><div class="row g-2">
<div class="col-12 col-md-6"><label class="form-label small fw-bold mb-0">Judul</label><input type="text" name="title" maxlength="80" class="form-control form-control-sm" required></div>
<div class="col-12 col-md-6"><label class="form-label small fw-bold mb-0">Foto</label>${file} required></div>
<div class="col-12"><label class="form-label small fw-bold mb-0">Teks</label><input type="text" name="text" maxlength="200" class="form-control form-control-sm"></div></div><button type="submit" class="btn kn-btn-primary mt-3">Tambah</button></form>` : ""}
<h4 id="tentang" class="fw-bold kn-text-primary mt-4 mb-1" style="scroll-margin-top:80px">Halaman Tentang</h4>
<p class="text-muted small">Gunakan **kata** untuk menebalkan teks. Kotak statistik yang dikosongkan tidak akan ditampilkan.</p>
<form data-f="saveAbout" class="kn-card-static shadow-sm p-3 mb-4"><div class="row g-3"><div class="col-12 col-lg-4"><img src="${img(a.img)}" alt="${esc(a.heading)}" class="rounded w-100 mb-2" style="height:200px;object-fit:cover">
<label class="form-label small fw-bold mb-0">Ganti foto (opsional)</label>${file}></div>
<div class="col-12 col-lg-8"><div class="mb-2"><label class="form-label small fw-bold mb-0">Judul</label><input type="text" name="heading" value="${esc(a.heading)}" maxlength="80" class="form-control form-control-sm" required></div>
<div class="mb-2"><label class="form-label small fw-bold mb-0">Paragraf 1</label><textarea name="p1" maxlength="600" rows="4" class="form-control form-control-sm" required>${esc(a.p1)}</textarea></div>
<div class="mb-3"><label class="form-label small fw-bold mb-0">Paragraf 2</label><textarea name="p2" maxlength="600" rows="4" class="form-control form-control-sm">${esc(a.p2)}</textarea></div>
<div class="small fw-bold mb-1">Statistik</div>${a.stats.map((s, i) => `<div class="row g-2 mb-2"><div class="col-4 col-md-3"><input type="text" name="sv${i}" value="${esc(s.value)}" maxlength="10" placeholder="50+" aria-label="Angka ${i + 1}" class="form-control form-control-sm"></div>
<div class="col-8 col-md-9"><input type="text" name="sl${i}" value="${esc(s.label)}" maxlength="40" placeholder="Keterangan" aria-label="Keterangan ${i + 1}" class="form-control form-control-sm"></div></div>`).join("")}</div></div>
<button type="submit" class="btn kn-btn-primary mt-3">Simpan</button></form></div></section>`;
  },
};

/* ---------- Aksi (pengganti server actions) ---------- */
const H = {
  login(fd) {
    const email = clean(fd.get("email"), 200).toLowerCase(), u = users().find(x => x.email === email);
    if (!u || u.pass !== String(fd.get("password"))) return go("/Login?err=1");
    setS({ isLoggedIn: true, userId: String(u.id), role: u.role, cart: {} });
    go(u.role === "admin" ? "/Dashboard" : "/");
  },
  register(fd) {
    const email = clean(fd.get("email"), 200).toLowerCase(), pass = String(fd.get("password")), us = users();
    if (!/^\S+@\S+\.\S+$/.test(email) || pass.length < 6) return go("/Register?err=invalid");
    if (us.find(x => x.email === email)) return go("/Register?err=exists");
    const u = { id: Math.max(0, ...us.map(x => x.id)) + 1, email, pass, role: "user" };
    set("users", [...us, u]); setS({ isLoggedIn: true, userId: String(u.id), role: "user", cart: {} }); go("/");
  },
  addToCart(fd) {
    const id = Number(fd.get("id")); let q = Math.trunc(Number(fd.get("qty"))) || 1; q = Math.min(Math.max(q, 1), 20);
    if (!id || !menus().find(m => m.id === id && m.avail)) return;
    const s = S(), c = { ...(s.cart || {}) }; c[id] = Math.min((c[id] || 0) + q, 50); s.cart = c; setS(s); $("nav").outerHTML = nav();
  },
  cartOp(fd, e) {
    const s = S(), c = { ...(s.cart || {}) }, id = String(fd.get("id")), op = e.submitter.value;
    if (!(id in c)) return;
    if (op === "inc") c[id] = Math.min(c[id] + 1, 50); else if (op === "dec") c[id] -= 1; else if (op === "del") c[id] = 0;
    if (c[id] <= 0) delete c[id];
    s.cart = c; setS(s); go("/Payment");
  },
  placeOrder(fd) {
    const s = S(), c = s.cart || {}, ids = Object.keys(c).map(Number), to = "/Payment?err=";
    if (!ids.length) return go("/Payment");
    const type = String(fd.get("type")), method = String(fd.get("method")), tbl = clean(fd.get("tbl"), 10), note = clean(fd.get("note"), 200);
    if (!["dine_in", "takeaway"].includes(type)) return go(to + "type");
    if (type === "dine_in" && !tbl) return go(to + "tbl");
    if (!["cash", "qris", "transfer"].includes(method)) return go(to + "method");
    const ms = menus().filter(m => ids.includes(m.id) && m.avail);
    if (ms.length !== ids.length) return go(to + "menu");
    const total = ms.reduce((t, m) => t + m.price * c[m.id], 0), os = orders(), id = Math.max(0, ...os.map(o => o.id)) + 1;
    os.push({ id, userId: Number(s.userId), type, tbl: type === "dine_in" ? tbl : null, status: "pending", total, note, createdAt: Date.now(),
      items: ms.map(m => ({ menuId: m.id, qty: c[m.id], price: m.price })), payment: { method, amount: total, status: "unpaid", paidAt: null } });
    set("orders", os); s.cart = {}; setS(s); go("/Payment?order=" + id);
  },
  async saveMenu(fd) {
    const to = "/Dashboard/Menu", id = Number(fd.get("id")) || 0, name = clean(fd.get("name"), 61), cat = String(fd.get("cat")), descr = clean(fd.get("descr"), 200), price = Math.trunc(Number(fd.get("price"))), avail = !!fd.get("avail");
    if (!["food", "drink"].includes(cat) || !name || name.length > 60) return go(to + "?err=data");
    if (!Number.isFinite(price) || price < 0 || price > 1000000) return go(to + "?err=price");
    const im = await photo(fd.get("foto")); if (im === "bad") return go(to + "?err=foto");
    const ms = menus();
    if (id) { const m = ms.find(x => x.id === id); if (!m) return go(to + "?err=data"); Object.assign(m, { name, cat, descr, price, avail }); if (im) m.img = im; }
    else { if (!im) return go(to + "?err=nofoto"); ms.push({ id: Math.max(0, ...ms.map(x => x.id)) + 1, name, cat, descr, price, img: im, avail }); }
    go(to + (set("menu", ms) ? "?ok=saved" : "?err=foto"));
  },
  deleteMenu(fd) {
    const id = Number(fd.get("id")), to = "/Dashboard/Menu";
    if (orders().some(o => o.items.some(i => i.menuId === id))) return go(to + "?err=used");
    set("menu", menus().filter(m => m.id !== id)); go(to + "?ok=deleted");
  },
  setStatus(fd) {
    const os = orders(), o = os.find(x => x.id === Number(fd.get("id"))), st = String(fd.get("status"));
    if (o && sname[st] && o.status !== "done" && o.status !== "cancelled") { o.status = st; set("orders", os); }
    location.reload();
  },
  setPay(fd, e) {
    const os = orders(), o = os.find(x => x.id === Number(fd.get("id"))), st = e.submitter.value;
    if (o && pname[st] && o.status !== "cancelled") { o.payment.status = st; o.payment.paidAt = st === "paid" ? Date.now() : null; set("orders", os); }
    location.reload();
  },
  async saveSlide(fd) {
    const to = "/Dashboard/Konten", id = String(fd.get("id") || ""), title = clean(fd.get("title"), 80), text = clean(fd.get("text"), 200);
    if (!title) return go(to + "?err=slide#carousel");
    const im = await photo(fd.get("foto")); if (im === "bad") return go(to + "?err=foto#carousel");
    const sl = [...slides()];
    if (id) { const i = sl.findIndex(s => s.id === id); if (i < 0) return go(to + "?err=slide#carousel"); sl[i] = { ...sl[i], title, text, img: im ?? sl[i].img }; }
    else { if (!im) return go(to + "?err=nofoto#carousel"); if (sl.length >= MAX_SLIDES) return go(to + "?err=max#carousel"); sl.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), img: im, title, text }); }
    go(to + (set("carousel", sl) ? "?ok=saved#carousel" : "?err=foto#carousel"));
  },
  deleteSlide(fd) {
    const sl = slides(); if (sl.length <= 1) return go("/Dashboard/Konten?err=min#carousel");
    set("carousel", sl.filter(s => s.id !== String(fd.get("id")))); go("/Dashboard/Konten?ok=deleted#carousel");
  },
  moveSlide(fd) {
    const sl = [...slides()], i = sl.findIndex(s => s.id === String(fd.get("id"))), j = i + (fd.get("dir") === "up" ? -1 : 1);
    if (i >= 0 && j >= 0 && j < sl.length) { [sl[i], sl[j]] = [sl[j], sl[i]]; set("carousel", sl); }
    go("/Dashboard/Konten#carousel"); location.reload();
  },
  async saveAbout(fd) {
    const to = "/Dashboard/Konten", heading = clean(fd.get("heading"), 80), p1 = clean(fd.get("p1"), 600), p2 = clean(fd.get("p2"), 600);
    if (!heading || !p1) return go(to + "?err=about#tentang");
    const im = await photo(fd.get("foto")); if (im === "bad") return go(to + "?err=foto#tentang");
    const stats = [0, 1, 2].map(i => ({ value: clean(fd.get("sv" + i), 10), label: clean(fd.get("sl" + i), 40) }));
    go(to + (set("about", { img: im ?? about().img, heading, p1, p2, stats }) ? "?ok=about#tentang" : "?err=foto#tentang"));
  },
};

/* ---------- Mulai ---------- */
export function mount(pg) {
Q = new URLSearchParams(location.search); seed();
const s = S();
if ((pg === "login" || pg === "register") && s.isLoggedIn && s.userId) return go(s.role === "admin" ? "/Dashboard" : "/");
if ((pg === "order" || pg === "payment") && (!s.isLoggedIn || !s.userId)) return go("/Login");
if ((pg === "order" || pg === "payment") && s.role === "admin") return go("/Dashboard");
if (["dash", "menu", "orders", "pay", "konten"].includes(pg) && (!s.isLoggedIn || s.role !== "admin")) return go("/Login");

const html = P[pg]();
if (typeof html === "string") $("#app").innerHTML = html;
const onSub = e => { const f = e.target.dataset.f; if (f && H[f]) { e.preventDefault(); H[f](new FormData(e.target), e); } };
const onClick = e => { if (e.target.closest("[data-logout]")) { setS({ isLoggedIn: false, cart: {} }); go("/Login"); } };
document.addEventListener("submit", onSub); document.addEventListener("click", onClick);
return () => { document.removeEventListener("submit", onSub); document.removeEventListener("click", onClick); };
}

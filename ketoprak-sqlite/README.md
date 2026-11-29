# Ketoprak Nusantara - Next.js + SQLite

    npm install
    npm run dev          # http://localhost:3000

Database SQLite dibuat otomatis di `data/ketoprak.db` saat pertama kali dijalankan
(isi awal sama dengan seed asli). Hapus file itu untuk mengulang dari awal.

Akun demo: admin@ketoprak.com / Admin123!  dan  user@ketoprak.com / User123!

Produksi: `npm run build && npm start`, dan set env `KN_SECRET` (lihat .env.example).

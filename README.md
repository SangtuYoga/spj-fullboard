# SPJ Fullboard

Upload `basis_rekon.xlsx` (sheet **SPJ**) → cetak Kwitansi, Daftar Pengeluaran Riil, Rincian Biaya, SPD, SPTJM (Word).

## Deploy
1. Push folder ini ke GitHub, lalu *Import Project* di Vercel (framework Next.js terdeteksi otomatis).
2. (Opsional) Tambahkan integrasi **Neon** dari Vercel Marketplace → variabel `DATABASE_URL` terisi otomatis.
   Tanpa database, aplikasi tetap berfungsi; hanya pengaturan pejabat & riwayat cetak yang tidak tersimpan.

## Lokal
`npm install && npm run dev` (isi `.env.local` dari `.env.example` bila ingin memakai Neon).

## Mengganti template
Template ada di `public/templates/`. Template baru dari Word mail-merge diubah dengan:
`python scripts/make_templates.py asli.docx public/templates/kanwil.docx`
Penanda yang dipakai: `{{Nama_Pegawai}} {{NIP}} {{Nomor_SPD}} {{tgl_SP}} {{Total}} {{Terbilang}} {{Riil}} {{F13}} {{F14}} {{F17}} ...`

# SPJ Fullboard

Unggah `basis_rekon.xlsx` (sheet **SPJ**) → cetak Kwitansi, Daftar Pengeluaran Riil, Rincian Biaya, SPD, SPTJM, Nominatif, dan Daftar Hadir dalam format Word.

## Alur pakai (4 langkah, sesuai menu samping)
1. **Unggah data** – seret file Excel, atau buka data tersimpan. Template Excel tersedia di halaman.
<<<<<<< HEAD
2. **Pengaturan dokumen** – isian berlabel *wajib* dipakai di semua dokumen. Bagian Nominatif/Daftar Hadir opsional. Tombol **Kosongkan pengaturan** mengembalikan semua isian ke kosong.
3. **Periksa & cetak** – cek daftar kesiapan, koreksi data di tabel (baris kuning = perlu dicek), centang peserta, unduh dokumen.
   Perubahan tabel bisa disimpan kembali ke Excel (**Simpan ke Excel**, file bisa diunggah lagi, status centang ikut tersimpan di kolom W). Di Chrome/Edge tersedia **Autosimpan ke file…**: pilih file sekali, perubahan berikutnya ditulis otomatis.
=======
<<<<<<< HEAD
2. **Pengaturan dokumen** – isian berlabel *wajib* dipakai di semua dokumen. Bagian Nominatif/Daftar Hadir opsional. Tombol **Kosongkan pengaturan** mengembalikan semua isian ke kosong.
3. **Periksa & cetak** – cek daftar kesiapan, koreksi data di tabel (baris kuning = perlu dicek), centang peserta, unduh dokumen.
   Perubahan tabel bisa disimpan kembali ke Excel (**Simpan ke Excel**, file bisa diunggah lagi, status centang ikut tersimpan di kolom W). Di Chrome/Edge tersedia **Autosimpan ke file…**: pilih file sekali, perubahan berikutnya ditulis otomatis.
=======
2. **Pengaturan dokumen** – isian berlabel *wajib* dipakai di semua dokumen. Bagian Nominatif/Daftar Hadir opsional.
3. **Periksa & cetak** – cek daftar kesiapan, koreksi data di tabel (baris kuning = perlu dicek), centang peserta, unduh dokumen.
>>>>>>> 1d32c33b6bce2f7029f311fa4655823a10edb146
>>>>>>> ca8aeb8d822b4bdf364f92e4732fda6985f0ee45
4. **Riwayat cetak** – 10 pembuatan dokumen terakhir (butuh database).

## Struktur proyek
```
app/
  page.tsx            Halaman utama (hanya menyusun komponen)
  globals.css         Seluruh gaya (token warna di bagian atas)
  api/
    parse/            Baca Excel -> daftar peserta
    datasets/         Simpan / buka / hapus data peserta (Neon)
    settings/         Simpan pengaturan dokumen (Neon)
    history/          Riwayat cetak (Neon)
components/           Potongan tampilan, satu file per langkah
  Sidebar, UploadStep, SettingsStep, DataStep (+ DataTable, Readiness, OutputPanel), HistoryStep, Toast
hooks/
  useSpj.ts           Semua state dan aksi aplikasi
lib/
  calc.ts             Hitung biaya, terbilang, tanggal, daftar isian wajib
  rows.ts             Tipe baris tabel + validasi baris
  merge.ts            Isi template Word ({{penanda}}) dan gabungkan
  generate.ts         Pembuat dokumen (dimuat saat tombol cetak ditekan)
<<<<<<< HEAD
  exportXlsx.ts       Ekspor tabel ke Excel (format sama dengan template impor)
=======
<<<<<<< HEAD
  exportXlsx.ts       Ekspor tabel ke Excel (format sama dengan template impor)
=======
>>>>>>> 1d32c33b6bce2f7029f311fa4655823a10edb146
>>>>>>> ca8aeb8d822b4bdf364f92e4732fda6985f0ee45
  lembar.ts           Nominatif & Daftar Hadir (library docx)
  db.ts, api.ts, download.ts, types.ts
public/templates/     pusat.docx, kanwil.docx, template_import_spj.xlsx
scripts/              Pembuat template (Python) dan skrip uji manual (scripts/dev)
```
Tips: ingin mengubah tampilan satu langkah → edit file di `components/`. Ingin mengubah perhitungan/isi dokumen → `lib/`.

## Deploy
1. Push folder ini ke GitHub, lalu *Import Project* di Vercel (framework Next.js terdeteksi otomatis).
2. (Opsional) Tambahkan integrasi **Neon** dari Vercel Marketplace → variabel `DATABASE_URL` terisi otomatis.
   Tanpa database, aplikasi tetap berfungsi; hanya pengaturan, data tersimpan, dan riwayat cetak yang tidak tersimpan.

## Lokal
```
npm install
npm run dev          # buka http://localhost:3000
npm run typecheck    # cek tipe TypeScript
```
Isi `.env.local` dari `.env.example` bila ingin memakai Neon.

## Mengganti template
Template ada di `public/templates/`. Template baru dari Word mail-merge diubah dengan:
`python scripts/make_templates.py asli.docx public/templates/kanwil.docx`
Penanda yang dipakai: `{{Nama_Pegawai}} {{NIP}} {{Nomor_SPD}} {{tgl_SP}} {{Total}} {{Terbilang}} {{Riil}} {{F13}} {{F14}} {{F17}} ...`

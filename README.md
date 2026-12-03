# SPJ Fullboard

Unggah `basis_rekon.xlsx` (sheet **SPJ**) → cetak Kwitansi, Daftar Pengeluaran Riil, Rincian Biaya, SPD, SPTJM, Nominatif, dan Daftar Hadir dalam format Word.

## Alur pakai (4 langkah, sesuai menu samping)
1. **Unggah data** – seret file Excel, atau buka data tersimpan. Template Excel tersedia di halaman.
2. **Pengaturan dokumen** – isian berlabel *wajib* dipakai di semua dokumen. **Nama dan NIP pelaksana wajib diisi** agar Nominatif dan Daftar Hadir bisa dicetak (tombol terkunci sampai terisi); nomor surat dan uraian POK tetap opsional. Tempat berangkat di pengaturan dipakai pegawai Pusat; pegawai Kanwil otomatis memakai “Kantor Wilayah” + kolom Instansi dari Excel. Tombol **Kosongkan pengaturan** mengembalikan semua isian ke kosong.
3. **Periksa & cetak** – cek daftar kesiapan, koreksi data di tabel (baris kuning = perlu dicek), centang peserta, unduh dokumen.
   Perubahan tabel bisa disimpan kembali ke Excel (**Simpan ke Excel**, file bisa diunggah lagi, status centang ikut tersimpan di kolom W). Di Chrome/Edge tersedia **Autosimpan ke file…**: pilih file sekali, perubahan berikutnya ditulis otomatis.
4. **Riwayat cetak** – 10 pembuatan dokumen terakhir (butuh penyimpanan: database Neon, atau versi desktop yang menyimpan di komputer).

## Struktur proyek
```
app/
  page.tsx            Halaman utama (hanya menyusun komponen)
  globals.css         Seluruh gaya (token warna di bagian atas)
  api/
    parse/            Baca Excel -> daftar peserta
    datasets/         Simpan / buka / hapus data peserta
    settings/         Simpan pengaturan dokumen
    history/          Riwayat cetak
                      (ketiganya lewat lib/store.ts: Neon bila ada DATABASE_URL, file lokal di versi desktop)
components/           Potongan tampilan, satu file per langkah
  Sidebar, UploadStep, SettingsStep, DataStep (+ DataTable, Readiness, OutputPanel), HistoryStep, Toast, ConfirmDialog
hooks/
  useSpj.ts           Semua state dan aksi aplikasi
lib/
  calc.ts             Hitung biaya, terbilang, tanggal, daftar isian wajib
  rows.ts             Tipe baris tabel + validasi baris
  merge.ts            Isi template Word ({{penanda}}) dan gabungkan
  generate.ts         Pembuat dokumen (dimuat saat tombol cetak ditekan)
  exportXlsx.ts       Ekspor tabel ke Excel (format sama dengan template impor)
  lembar.ts           Nominatif & Daftar Hadir (library docx)
  store.ts            Penyimpanan pengaturan / data / riwayat: Neon atau file JSON lokal (desktop)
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

## Aplikasi desktop (.exe untuk Windows)
Aplikasi dibungkus dengan Electron: server Next.js (mode `standalone`) berjalan di latar belakang dan ditampilkan dalam jendela sendiri. Semua fitur sama dengan versi web.

**Bangun di komputer Windows**
```
npm install
npm run dist         # hasil di folder dist/: installer (.exe) dan versi portable (.exe)
npm run desktop      # coba jalankan sebagai aplikasi desktop tanpa membuat installer
```
**Bangun lewat GitHub** (tanpa memasang apa pun): tab *Actions* → *Build .exe (Windows)* → *Run workflow*, lalu unduh dari bagian *Artifacts*. Membuat tag `v1.0.0` (`git tag v1.0.0 && git push origin v1.0.0`) juga melampirkan `.exe` ke halaman *Releases*.

**Penyimpanan** pada versi desktop: pengaturan, data tersimpan, dan riwayat cetak disimpan otomatis di komputer, dalam satu file `%APPDATA%\SPJ Fullboard\data\spj-data.json` (tanpa perlu database). Untuk memindahkan ke komputer lain, salin file itu. Bila ingin memakai database Neon, buat file `.env` di `%APPDATA%\SPJ Fullboard\` berisi `DATABASE_URL=...`; Neon akan dipakai menggantikan penyimpanan lokal.

Berkas terkait: `electron/main.js` (jendela + server), `scripts/prepare-desktop.mjs`, `build/icon.ico`, konfigurasi `build` di `package.json`, `.github/workflows/build-exe.yml`.

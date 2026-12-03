## SPJ Fullboard v1.0.1

Rilis pertama aplikasi **SPJ Fullboard**: unggah data peserta dari Excel, lengkapi pengaturan, lalu cetak dokumen SPJ dalam format Word. Tersedia sebagai web dan sebagai aplikasi desktop Windows (`.exe`).

### 🐛 Perbaikan di v1.0.1
- **Aplikasi desktop gagal dimulai** dengan pesan *"Server tidak merespons tepat waktu"* pada komputer yang lambat saat pembukaan pertama. Aplikasi kini menunggu server dengan sabar (hingga 2 menit) dan mencoba memuat ulang halaman bila perlu.
- Ditambahkan **file log** di `%APPDATA%\SPJ Fullboard\server.log` untuk membantu mencari penyebab bila aplikasi gagal dimulai.
- Layar pemuatan kini memberi tahu bahwa pembukaan pertama bisa memakan waktu.

### ✨ Yang baru
- **Aplikasi desktop Windows.** Installer dan versi portable, tanpa perlu memasang Node.js atau apa pun di komputer tujuan.
- **Tampilan baru.** Banner dengan progres dan saran langkah berikutnya, bilah kelengkapan isian, tanda ✓ pada isian yang sudah benar, kartu unduhan berikon, serta animasi dan efek hover.
- **Nama dan NIP pelaksana wajib** untuk mencetak **Nominatif** dan **Daftar Hadir**. Selama kosong, tombol unduh terkunci dan menampilkan alasan serta pintasan ke isian yang perlu dilengkapi. Tersedia tombol *Salin dari Nominatif* untuk Daftar Hadir.
- **Logo dan ikon web baru**: favicon, ikon iPhone/iPad, dan manifest agar bisa dipasang sebagai aplikasi dari browser (PWA).

### 📄 Dokumen yang bisa dicetak
Kwitansi, Daftar Pengeluaran Riil, Rincian Biaya, SPD, SPTJM, Nominatif, dan Daftar Hadir, baik gabungan per Kanwil/Pusat maupun per pegawai.

### 💾 Unduhan
| File | Keterangan |
|---|---|
| `SPJ-Fullboard-Setup-1.0.1.exe` | **Installer** (disarankan): memasang aplikasi dan membuat shortcut di desktop dan Start Menu. |
| `SPJ-Fullboard-Portable-1.0.1.exe` | **Portable**: langsung dijalankan tanpa instal. |

### 🖥️ Cara memasang
1. Unduh `SPJ-Fullboard-Setup-1.0.1.exe` di bagian *Assets* di bawah.
2. Klik dua kali dan ikuti langkahnya, lalu buka **SPJ Fullboard** dari shortcut.
3. Unggah file Excel basis rekon (sheet **SPJ**), isi pengaturan dokumen, lalu unduh dokumennya.

**Persyaratan:** Windows 10 atau 11, 64-bit.

> **Catatan keamanan Windows.** Aplikasi belum ditandatangani dengan sertifikat code signing, sehingga Windows SmartScreen dapat menampilkan peringatan *"Windows protected your PC"*. Klik **More info → Run anyway** untuk melanjutkan.

### ⚙️ Catatan penggunaan
- Database Neon bersifat **opsional**. Tanpa database, semua fitur cetak tetap berfungsi; hanya pengaturan, data tersimpan, dan riwayat cetak yang tidak tersimpan. Pada versi desktop, isi `DATABASE_URL` di file `.env` pada folder `%APPDATA%\SPJ Fullboard\`.
- Setiap komputer berdiri sendiri. Untuk memindahkan data peserta, gunakan **Simpan ke Excel**, lalu unggah ulang di komputer lain.
- Perubahan di tabel yang belum disimpan ke Excel akan memunculkan peringatan saat jendela ditutup.

### 🛠️ Untuk pengembang
```
npm install
npm run dev       # versi web, http://localhost:3000
npm run desktop   # coba sebagai aplikasi desktop
npm run dist      # bangun installer dan portable (.exe) di folder dist/
```
File `.exe` juga dibangun otomatis oleh GitHub Actions setiap tag versi `v*` dibuat. Detail lengkap ada di [README](README.md).

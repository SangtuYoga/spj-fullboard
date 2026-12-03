## SPJ Fullboard v1.0.3

Aplikasi **SPJ Fullboard**: unggah data peserta dari Excel, lengkapi pengaturan, lalu cetak dokumen SPJ dalam format Word. Tersedia sebagai web dan sebagai aplikasi desktop Windows (`.exe`).

### ✨ Yang baru di v1.0.3
- **Penyimpanan lokal di aplikasi desktop.** Pengaturan dokumen, data peserta tersimpan, dan riwayat cetak kini tersimpan otomatis di komputer, tanpa perlu database. Pengaturan dimuat kembali setiap aplikasi dibuka.
- **Tempat berangkat pegawai Kanwil otomatis** menjadi *Kantor Wilayah* + nama instansi dari kolom Instansi di Excel (di SPD dan Kwitansi). Pegawai Pusat tetap memakai isian di pengaturan, yang tidak lagi wajib bila semua peserta terpilih dari Kanwil.
- **Nominatif lebih lengkap:** ditambah kolom *Jumlah Hari* (mis. “4 Hari”) serta tanda “x” dan “=” pada perhitungan Uang Harian dan Transport Dalam Kota. Nominal 0 kini ditulis “-”.
- **Dialog konfirmasi di dalam aplikasi** untuk *Kosongkan pengaturan* dan *Hapus data tersimpan*, menggantikan kotak dialog bawaan browser.
- **Alamat halaman tetap bersih.** Berpindah antarlangkah lewat menu samping tidak lagi menambahkan `#unggah`, `#pengaturan`, dan sebagainya di alamat.
- **Isian lebih rapi:**
  - NIP hanya menerima angka.
  - Spasi di awal dan akhir teks dibuang otomatis.
  - Tanggal selesai tidak bisa lebih awal dari tanggal mulai, dan kolomnya diberi tanda bila urutannya terbalik.
  - Kolom angka di tabel tidak menerima nilai negatif, dan "Baris per halaman" dibatasi 5–30.
  - Label NIP pada bagian Nominatif dan Daftar Hadir kini dibedakan.

### 🐛 Perbaikan
- Sisa tanda konflik penggabungan kode yang tertinggal di berkas gaya tampilan dibersihkan.
- Pesan galat saat menyimpan atau menghapus kini menjelaskan hasilnya dengan benar, termasuk saat penyimpanan gagal.

### 📄 Dokumen yang bisa dicetak
Kwitansi, Daftar Pengeluaran Riil, Rincian Biaya, SPD, SPTJM, Nominatif, dan Daftar Hadir, baik gabungan per Kanwil/Pusat maupun per pegawai.

### 💾 Unduhan
| File | Keterangan |
|---|---|
| `SPJ-Fullboard-Setup-1.0.3.exe` | **Installer** (disarankan): memasang aplikasi dan membuat shortcut di desktop dan Start Menu. |
| `SPJ-Fullboard-Portable-1.0.3.exe` | **Portable**: langsung dijalankan tanpa instal. |

### 🖥️ Cara memasang
1. Unduh `SPJ-Fullboard-Setup-1.0.3.exe` di bagian *Assets* di bawah.
2. Klik dua kali dan ikuti langkahnya, lalu buka **SPJ Fullboard** dari shortcut.
3. Unggah file Excel basis rekon (sheet **SPJ**), isi pengaturan dokumen, klik **Simpan pengaturan**, lalu unduh dokumennya.

**Persyaratan:** Windows 10 atau 11, 64-bit.

> **Catatan keamanan Windows.** Aplikasi belum ditandatangani dengan sertifikat code signing, sehingga Windows SmartScreen dapat menampilkan peringatan *"Windows protected your PC"*. Klik **More info → Run anyway** untuk melanjutkan.

### ⚙️ Catatan penggunaan
- **Lokasi data:** semua data tersimpan di satu file, `%APPDATA%\SPJ Fullboard\data\spj-data.json`. Untuk memindahkan ke komputer lain, salin file itu ke folder yang sama.
- Pemasangan ulang atau pembaruan aplikasi tidak menghapus file tersebut, karena disimpan di luar folder aplikasi.
- Database Neon tetap **opsional**. Bila file `.env` di `%APPDATA%\SPJ Fullboard\` berisi `DATABASE_URL`, Neon dipakai menggantikan penyimpanan lokal (data lokal yang sudah ada tidak ikut dipindahkan).
- Perubahan di tabel yang belum disimpan ke Excel akan memunculkan peringatan saat jendela ditutup.
- Bila aplikasi gagal dimulai, log ada di `%APPDATA%\SPJ Fullboard\server.log`.

### 🛠️ Untuk pengembang
```
npm install
npm run dev       # versi web, http://localhost:3000
npm run desktop   # coba sebagai aplikasi desktop
npm run dist      # bangun installer dan portable (.exe) di folder dist/
```
File `.exe` juga dibangun otomatis oleh GitHub Actions setiap tag versi `v*` dibuat. Detail lengkap ada di [README](README.md).

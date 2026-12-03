export type Kategori = 'kanwil' | 'pusat';
export interface Rec {
  no: number; nomorSpd: string; nama: string; nip: string; pangkat: string; jabatan: string;
  instansi: string; tingkat: string; hari: number; uhPerHari: number;
  jmlTransport: number; transportPerHari: number; tglSp: string; kategori: Kategori;
}
export interface Settings { ppkNama: string; ppkNip: string; bendaharaNama: string; bendaharaNip: string; kegiatan: string; akun: string; tglMulai: string; tglSelesai: string; lokasi: string; tempatBerangkat: string; suratPerintah: string; suratKeputusan: string; uraianPok: string; pelaksanaNama: string; pelaksanaNip: string; hadirNama: string; hadirNip: string; hadirPerHalaman: number }
export const DEFAULT_SETTINGS: Settings = {
  ppkNama: '', ppkNip: '',
  bendaharaNama: '', bendaharaNip: '',
  kegiatan: '', akun: '',
  tglMulai: '', tglSelesai: '', lokasi: '', tempatBerangkat: '',
  suratPerintah: '', suratKeputusan: '',
  uraianPok: '',
  pelaksanaNama: '', pelaksanaNip: '',
  hadirNama: '', hadirNip: '', hadirPerHalaman: 15,
};

/** Isian wajib agar dokumen SPJ (Kwitansi, SPD, SPTJM, dll.) tidak keluar kosong */
export const REQUIRED: [keyof Settings, string][] = [
  ['kegiatan', 'Nama kegiatan'], ['lokasi', 'Lokasi kegiatan'], ['tempatBerangkat', 'Tempat berangkat'], ['akun', 'Akun pembayaran'],
  ['tglMulai', 'Tanggal mulai'], ['tglSelesai', 'Tanggal selesai'],
  ['ppkNama', 'Nama PPK'], ['ppkNip', 'NIP PPK'], ['bendaharaNama', 'Nama Bendahara'], ['bendaharaNip', 'NIP Bendahara'],
];
/** Isian tambahan khusus Nominatif (nama + NIP pelaksana wajib agar kolom tanda tangan tidak kosong) */
export const REQUIRED_NOMINATIF: [keyof Settings, string][] = [
  ['pelaksanaNama', 'Nama pelaksana (Nominatif)'], ['pelaksanaNip', 'NIP pelaksana (Nominatif)'],
];
/** Isian tambahan khusus Daftar Hadir */
export const REQUIRED_HADIR: [keyof Settings, string][] = [
  ['hadirNama', 'Nama pelaksana (Daftar Hadir)'], ['hadirNip', 'NIP pelaksana (Daftar Hadir)'],
];
/** Panjang NIP PNS yang lazim: 18 digit */
export const NIP_LEN = 18;
export const nipOk = (v: string) => v.length === NIP_LEN;
/** Isian pelengkap Nominatif yang tidak mengunci tombol cetak */
export const REQUIRED_LEMBAR: [keyof Settings, string][] = [
  ['suratPerintah', 'Nomor Surat Perintah'], ['suratKeputusan', 'Nomor Surat Keputusan'], ['uraianPok', 'Uraian POK'],
];
export const missing = (s: Settings, list: [keyof Settings, string][]) =>
  list.filter(([k]) => !String(s[k]).trim()).map(([key, label]) => ({ key, label }));

const SAT = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
function sp(n: number): string {
  if (n < 12) return SAT[n];
  if (n < 20) return sp(n - 10) + ' belas';
  if (n < 100) return sp(Math.floor(n / 10)) + ' puluh' + (n % 10 ? ' ' + sp(n % 10) : '');
  if (n < 200) return 'seratus' + (n > 100 ? ' ' + sp(n - 100) : '');
  if (n < 1000) return sp(Math.floor(n / 100)) + ' ratus' + (n % 100 ? ' ' + sp(n % 100) : '');
  if (n < 2000) return 'seribu' + (n > 1000 ? ' ' + sp(n - 1000) : '');
  const u: [number, string][] = [[1e9, 'miliar'], [1e6, 'juta'], [1e3, 'ribu']];
  for (const [d, w] of u) if (n >= d) return sp(Math.floor(n / d)) + ' ' + w + (n % d ? ' ' + sp(n % d) : '');
  return '';
}
/** Kota dari lokasi kegiatan: "Mercure Alam Sutera, Tangerang" -> "Tangerang" (tanpa koma = seluruh teks) */
export const kota = (lokasi: string) => lokasi.split(',').map((t) => t.trim()).filter(Boolean).pop() ?? '';
export const kata = (n: number) => sp(n);

const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
/** 'YYYY-MM-DD' -> bagian tanggal (tanpa zona waktu) */
function ymd(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m: m - 1, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
}
/** Jumlah hari kegiatan (termasuk hari pertama dan terakhir); 0 bila tanggal belum valid */
export function durasi(a: string, b: string) {
  if (!a || !b) return 0;
  const x = ymd(a), y = ymd(b);
  const n = Math.round((Date.UTC(y.y, y.m, y.d) - Date.UTC(x.y, x.m, x.d)) / 86400000) + 1;
  return n > 0 ? n : 0;
}
export const tglId = (iso: string) => { if (!iso) return ''; const t = ymd(iso); return `${t.d} ${BLN[t.m]} ${t.y}`; };
export const tglHari = (iso: string) => (iso ? `${HARI[ymd(iso).dow]}, ${tglId(iso)}` : '');
/** '7 – 10 Juli 2026', '30 Juni – 3 Juli 2026', atau lengkap bila beda tahun */
export function rentang(a: string, b: string, sep = '\u2013') {
  if (!a || !b) return tglId(a || b);
  const x = ymd(a), y = ymd(b);
  if (a === b) return tglId(a);
  if (x.y === y.y && x.m === y.m) return `${x.d} ${sep} ${y.d} ${BLN[y.m]} ${y.y}`;
  if (x.y === y.y) return `${x.d} ${BLN[x.m]} ${sep} ${y.d} ${BLN[y.m]} ${y.y}`;
  return `${tglId(a)} ${sep} ${tglId(b)}`;
}

export const terbilang = (n: number) =>
  n <= 0 ? 'Nihil' : sp(Math.round(n)).replace(/\b\w/g, (c) => c.toUpperCase()) + ' Rupiah';
export const rp = (n: number) => (n <= 0 ? '0' : Math.round(n).toLocaleString('id-ID'));

export function amounts(r: Rec) {
  const uh = r.hari * r.uhPerHari;
  const tr = r.jmlTransport * r.transportPerHari;
  return { uh, tr, total: uh + tr };
}

/**
 * Tempat berangkat di SPD dan Kwitansi. Pegawai Kanwil: "Kantor Wilayah " + nama instansi dari Excel
 * (awalan "Kanwil" / "Kantor Wilayah" di data tidak digandakan). Pegawai Pusat, atau Kanwil tanpa instansi: isian di pengaturan.
 */
export function berangkat(r: Rec, s: Settings) {
  const nama = r.instansi.trim().replace(/^(kantor\s+wilayah|kanwil)\b\.?\s*/i, '');
  return r.kategori === 'kanwil' && nama ? `Kantor Wilayah ${nama}` : s.tempatBerangkat;
}

/** Nilai penanda {{...}} untuk satu pegawai */
export function values(r: Rec, s: Settings): Record<string, string> {
  const a = amounts(r);
  const t = terbilang(a.total);
  const lama = durasi(s.tglMulai, s.tglSelesai) || r.hari;
  return {
    Nomor_SPD: r.nomorSpd, tgl_SP: r.tglSp, Nama_Pegawai: r.nama, NIP: r.nip || '-',
    Pangkat_dan_Gol: r.pangkat || '-', Jabatan: r.jabatan, Instansi: r.instansi, Tingkat_Biaya: r.tingkat,
    Uang_Harian: String(r.hari), F13: rp(r.uhPerHari), F14: rp(a.uh), F17: rp(a.tr), Total: rp(a.total),
    Terbilang: t, terbilang: t, Riil: terbilang(a.tr),
    PPK_Nama: s.ppkNama, PPK_NIP: s.ppkNip, Bendahara_Nama: s.bendaharaNama, Bendahara_NIP: s.bendaharaNip,
    Kegiatan: s.kegiatan, Akun: s.akun, Lokasi: s.lokasi, TempatBerangkat: berangkat(r, s),
    Rentang: rentang(s.tglMulai, s.tglSelesai), RentangH: rentang(s.tglMulai, s.tglSelesai, '-'),
    TglBerangkat: tglHari(s.tglMulai), TglKembali: tglHari(s.tglSelesai), TglSelesai: tglId(s.tglSelesai), TempatTtd: kota(s.lokasi),
    Lama: `${lama} (${kata(lama)}) hari`,
  };
}

/** Golongan ruang dari kolom pangkat: "Penata (III/c)" -> "III"; "IX" / "-" dipakai apa adanya */
export function gol(pangkat: string) {
  const m = pangkat.match(/\((IV|III|II|I)\s*\/\s*[a-eA-E]\)/);
  if (m) return m[1];
  const t = pangkat.trim();
  return t.length <= 4 ? t : '';
}

/** Daftar tanggal ISO dari mulai sampai selesai (maks. 31 hari) */
export function eachDay(a: string, b: string): string[] {
  const n = Math.min(durasi(a, b), 31);
  if (!n) return [];
  const [y, m, d] = a.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10));
}

export type Kategori = 'kanwil' | 'pusat';
export interface Rec {
  no: number; nomorSpd: string; nama: string; nip: string; pangkat: string; jabatan: string;
  instansi: string; tingkat: string; hari: number; uhPerHari: number;
  jmlTransport: number; transportPerHari: number; tglSp: string; kategori: Kategori;
}
export interface Settings { ppkNama: string; ppkNip: string; bendaharaNama: string; bendaharaNip: string; kegiatan: string; akun: string }
export const DEFAULT_SETTINGS: Settings = {
  ppkNama: 'FILIPUS NERI BURI SILI', ppkNip: '198205262006041001',
  bendaharaNama: 'TAUFIQ HIDAYAT', bendaharaNip: '199206072017121001',
  kegiatan: 'Rekonsiliasi dan Pemutakhiran Data Laporan Keuangan dan BMN Kementerian Hak Asasi Manusia Semester I Tahun Anggaran 2026 Tingkat Satuan Kerja',
  akun: '7868.EBA.994.002.O.524119',
};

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
export const terbilang = (n: number) =>
  n <= 0 ? 'Nihil' : sp(Math.round(n)).replace(/\b\w/g, (c) => c.toUpperCase()) + ' Rupiah';
export const rp = (n: number) => (n <= 0 ? '0' : Math.round(n).toLocaleString('id-ID'));

export function amounts(r: Rec) {
  const uh = r.hari * r.uhPerHari;
  const tr = r.jmlTransport * r.transportPerHari;
  return { uh, tr, total: uh + tr };
}

/** Nilai penanda {{...}} untuk satu pegawai */
export function values(r: Rec, s: Settings): Record<string, string> {
  const a = amounts(r);
  const t = terbilang(a.total);
  return {
    Nomor_SPD: r.nomorSpd, tgl_SP: r.tglSp, Nama_Pegawai: r.nama, NIP: r.nip || '-',
    Pangkat_dan_Gol: r.pangkat || '-', Jabatan: r.jabatan, Instansi: r.instansi, Tingkat_Biaya: r.tingkat,
    Uang_Harian: String(r.hari), F13: rp(r.uhPerHari), F14: rp(a.uh), F17: rp(a.tr), Total: rp(a.total),
    Terbilang: t, terbilang: t, Riil: terbilang(a.tr),
    PPK_Nama: s.ppkNama, PPK_NIP: s.ppkNip, Bendahara_Nama: s.bendaharaNama, Bendahara_NIP: s.bendaharaNip,
    Kegiatan: s.kegiatan, Akun: s.akun,
  };
}

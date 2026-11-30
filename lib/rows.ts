import { amounts, type Rec } from './calc';

/** Baris di tabel: data peserta + id internal (uid, tidak disimpan) + status ikut cetak */
export type Row = Rec & { uid: string; ikut: boolean };

let seq = 0;
const uid = () => `r${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Rec (dari Excel / database) -> Row. Baris tanpa Nomor SPD tidak dicentang otomatis. */
export const toRow = (r: Rec & { ikut?: boolean }): Row => ({ ...r, uid: uid(), ikut: r.ikut ?? !!r.nomorSpd });

/** Row -> data yang disimpan ke database (tanpa uid) */
export const toRec = ({ uid: _u, ...rest }: Row) => rest;

export const blankRow = (rows: Row[]): Row => ({
  uid: uid(), ikut: true, no: Math.max(0, ...rows.map((r) => r.no)) + 1, nomorSpd: '', nama: '', nip: '-', pangkat: '-',
  jabatan: '', instansi: '', tingkat: 'C', hari: 4, uhPerHari: 130000, jmlTransport: 0, transportPerHari: 258000,
  tglSp: '', kategori: 'pusat',
});

/** Catatan masalah pada satu baris (kosong = aman) */
export function issues(r: Rec): string[] {
  const out: string[] = [];
  if (!r.nama.trim()) out.push('Nama kosong');
  if (!r.nomorSpd.trim()) out.push('Belum ada Nomor SPD');
  if (amounts(r).total <= 0) out.push('Total biaya 0');
  return out;
}

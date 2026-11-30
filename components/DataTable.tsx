'use client';
import { memo } from 'react';
import { amounts, rp, type Kategori, type Rec } from '@/lib/calc';
import { issues, type Row } from '@/lib/rows';

type Patch = (uid: string, p: Partial<Row>) => void;
type Keys<T> = { [K in keyof Rec]: Rec[K] extends T ? K : never }[keyof Rec];
type TextKey = Exclude<Keys<string>, 'kategori'>;
type NumKey = Keys<number>;
const LABEL: Record<string, string> = {
  nomorSpd: 'Nomor SPD', nip: 'NIP', pangkat: 'Pangkat/Gol', jabatan: 'Jabatan', instansi: 'Instansi', tingkat: 'Tingkat', tglSp: 'Tanggal SP',
  hari: 'Jumlah hari', uhPerHari: 'Uang harian per hari', jmlTransport: 'Jumlah transport', transportPerHari: 'Transport per hari',
};

/**
 * Satu baris tabel. Dibungkus memo: saat mengetik di satu baris, baris lain tidak digambar ulang
 * (penting untuk ratusan peserta × belasan kolom).
 */
const RowView = memo(function RowView({ r, onPatch, onDelete }: { r: Row; onPatch: Patch; onDelete: (uid: string) => void }) {
  const problems = issues(r);
  const t = (k: TextKey, w: number) => (
    <td><input className="cell" style={{ width: w }} aria-label={LABEL[k]} autoComplete="off" value={r[k]} onChange={(e) => onPatch(r.uid, { [k]: e.target.value })}
      onBlur={(e) => { const v = e.target.value.trim(); if (v !== r[k]) onPatch(r.uid, { [k]: v }); }} /></td>
  );
  const n = (k: NumKey, w: number) => (
    <td><input className="cell r" type="number" inputMode="numeric" min={0} style={{ width: w }} aria-label={LABEL[k]} value={r[k]} onFocus={(e) => e.target.select()} onChange={(e) => onPatch(r.uid, { [k]: Math.max(0, +e.target.value || 0) })} /></td>
  );
  return (
    <tr className={(r.ikut ? '' : 'off ') + (problems.length ? 'warn' : '')}>
      <td className="stick c-chk"><input type="checkbox" aria-label={`Ikut cetak: ${r.nama}`} checked={r.ikut} onChange={(e) => onPatch(r.uid, { ikut: e.target.checked })} /></td>
      <td className="stick c-no"><input className="cell r" type="number" inputMode="numeric" min={1} style={{ width: 52 }} aria-label="No" value={r.no} onFocus={(e) => e.target.select()} onChange={(e) => onPatch(r.uid, { no: Math.max(0, Math.round(+e.target.value) || 0) })} /></td>
      <td className="stick c-nama"><input className="cell" style={{ width: 210 }} aria-label="Nama" autoComplete="off" value={r.nama} onChange={(e) => onPatch(r.uid, { nama: e.target.value })}
        onBlur={(e) => { const v = e.target.value.trim(); if (v !== r.nama) onPatch(r.uid, { nama: v }); }} /></td>
      {t('nomorSpd', 180)}{t('nip', 160)}{t('pangkat', 180)}{t('jabatan', 220)}{t('instansi', 170)}{t('tingkat', 44)}{t('tglSp', 110)}
      <td>
        <select aria-label="Jenis" value={r.kategori} onChange={(e) => onPatch(r.uid, { kategori: e.target.value as Kategori })}>
          <option value="kanwil">Kanwil</option><option value="pusat">Pusat</option>
        </select>
      </td>
      {n('hari', 56)}{n('uhPerHari', 96)}{n('jmlTransport', 64)}{n('transportPerHari', 96)}
      <td className="r total">{rp(amounts(r).total)}</td>
      <td>{problems.length ? <span className="badge warn" title={problems.join(', ')}>{problems[0]}</span> : <span className="badge ok">OK</span>}</td>
      <td><button className="ghost sm danger" title="Hapus baris" aria-label={`Hapus ${r.nama}`} onClick={() => onDelete(r.uid)}>✕</button></td>
    </tr>
  );
});

export function DataTable({ rows, onPatch, onDelete, allOn, onToggleAll }: {
  rows: Row[]; onPatch: Patch; onDelete: (uid: string) => void; allOn: boolean; onToggleAll: (v: boolean) => void;
}) {
  return (
    <div className="tbl">
      <table>
        <thead>
          <tr>
            <th className="stick c-chk"><input type="checkbox" title="Pilih / batalkan semua yang tampil" aria-label="Pilih semua" checked={allOn} onChange={(e) => onToggleAll(e.target.checked)} /></th>
            <th className="stick c-no">No</th><th className="stick c-nama">Nama</th>
            <th>Nomor SPD</th><th>NIP</th><th>Pangkat/Gol</th><th>Jabatan</th><th>Instansi</th><th>Tk</th><th>Tgl SP</th><th>Jenis</th>
            <th className="r">Hari</th><th className="r">UH/hari</th><th className="r">Jml transp.</th><th className="r">Transp./hari</th><th className="r">Total</th><th>Catatan</th><th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => <RowView key={r.uid} r={r} onPatch={onPatch} onDelete={onDelete} />)}
          {rows.length === 0 && <tr><td colSpan={18} className="empty-row">Tidak ada baris yang cocok dengan pencarian.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

import type { Spj } from '@/hooks/useSpj';
import { StepHeading } from './StepHeading';

export function HistoryStep({ x }: { x: Spj }) {
  return (
    <section className="card" id="riwayat">
      <StepHeading no="04" title="Riwayat cetak" desc="10 pembuatan dokumen terakhir." />
      {x.hist.length === 0 ? (
        <div className="empty"><strong>Belum ada riwayat</strong><span>{x.dbOn ? 'Riwayat muncul setelah Anda mengunduh dokumen SPJ.' : 'Riwayat membutuhkan penyimpanan (database, atau versi desktop) dan belum tersedia.'}</span></div>
      ) : (
        <div className="tbl"><table>
          <thead><tr><th>Waktu</th><th>File</th><th className="r">Kanwil</th><th className="r">Pusat</th><th className="r">Total</th></tr></thead>
          <tbody>{x.hist.map((h) => (
            <tr key={h.id}><td>{new Date(h.created_at).toLocaleString('id-ID')}</td><td>{h.filename}</td><td className="r">{h.kanwil}</td><td className="r">{h.pusat}</td><td className="r">{h.total}</td></tr>
          ))}</tbody>
        </table></div>
      )}
    </section>
  );
}

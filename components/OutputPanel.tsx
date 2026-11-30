import type { Spj } from '@/hooks/useSpj';

function Card({ title, desc, count, note, children }: { title: string; desc: string; count?: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="out-card">
      <div className="out-top"><strong>{title}</strong>{count && <span className="count">{count}</span>}</div>
      <p>{desc}</p>
      {note && <small className="out-note">{note}</small>}
      <div className="row">{children}</div>
    </div>
  );
}

export function OutputPanel({ x }: { x: Spj }) {
  const dis = x.busy;
  return (
    <div className="outputs">
      <div className="output-heading"><h3>Unduh dokumen</h3><p>Hanya baris yang dicentang yang masuk dokumen SPJ.</p></div>
      <div className="out-grid">
        <Card title="SPJ gabungan Kanwil" count={`${x.selKanwil.length} pegawai`} desc="Satu file Word berisi Kwitansi, Rincian, SPD, dan SPTJM semua pegawai Kanwil.">
          <button disabled={dis || !x.selKanwil.length} onClick={() => x.printGabungan('kanwil')}>Unduh .docx</button>
        </Card>
        <Card title="SPJ gabungan Pusat" count={`${x.selPusat.length} pegawai`} desc="Sama seperti di atas, untuk pegawai Pusat.">
          <button disabled={dis || !x.selPusat.length} onClick={() => x.printGabungan('pusat')}>Unduh .docx</button>
        </Card>
        <Card title="SPJ per pegawai" count={`${x.sel.length} dokumen`} desc="Satu file Word untuk tiap pegawai, dikemas .zip dan dipisah folder Kanwil / Pusat.">
          <button className="ghost" disabled={dis || !x.sel.length} onClick={x.printPerPegawai}>Unduh .zip</button>
        </Card>
        <Card title="Nominatif" count={`${x.rows.length} peserta`} desc="Daftar nominatif seluruh peserta di tabel (bukan hanya yang dicentang)."
          note={x.missingLembar.length ? `${x.missingLembar.length} isian khusus dokumen ini belum diisi (langkah 2, bagian Nominatif dan Daftar Hadir).` : undefined}>
          <button className="ghost" disabled={dis || !x.rows.length} onClick={() => x.printLembar('nominatif')}>Unduh .docx</button>
        </Card>
        <Card title="Daftar Hadir" count={`${x.rows.length} peserta`} desc="Satu lembar per hari kegiatan untuk seluruh peserta; baris per halaman diatur di langkah 2."
          note={!x.lama ? 'Isi tanggal mulai dan selesai agar lembar dibuat per hari.' : undefined}>
          <button className="ghost" disabled={dis || !x.rows.length} onClick={() => x.printLembar('hadir')}>Unduh .docx</button>
        </Card>
      </div>
    </div>
  );
}

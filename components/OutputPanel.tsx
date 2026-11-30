'use client';
import type { ReactNode } from 'react';
import type { Spj } from '@/hooks/useSpj';
import { jump } from '@/lib/jump';

interface CardProps { icon: string; tone: string; title: string; desc: string; count?: string; lock?: string; fixId?: string; children: ReactNode }

/** Kartu dokumen. Bila `lock` terisi, kartu tampil terkunci dengan alasan dan pintasan untuk melengkapinya. */
function Card({ icon, tone, title, desc, count, lock, fixId, children }: CardProps) {
  return (
    <div className={`out-card ${tone}` + (lock ? ' locked' : '')}>
      <div className="out-top">
        <span className="out-ico" aria-hidden>{lock ? '🔒' : icon}</span>
        <strong>{title}</strong>
        {count && <span className="count">{count}</span>}
      </div>
      <p>{desc}</p>
      {lock && (
        <div className="out-lock" role="note">
          <span>{lock}</span>
          {fixId && <button type="button" className="link link-button" onClick={(e) => jump(e, fixId)}>Lengkapi sekarang →</button>}
        </div>
      )}
      <div className="row">{children}</div>
    </div>
  );
}

export function OutputPanel({ x }: { x: Spj }) {
  const dis = x.busy;
  const lockNom = x.missingNominatif.length ? `Isi ${x.missingNominatif.map((m) => m.label.replace(' (Nominatif)', '').toLowerCase()).join(' dan ')} di langkah 2.` : undefined;
  const lockHdr = x.missingHadir.length ? `Isi ${x.missingHadir.map((m) => m.label.replace(' (Daftar Hadir)', '').toLowerCase()).join(' dan ')} di langkah 2.` : undefined;

  return (
    <div className="outputs">
      <div className="output-heading"><h3>Unduh dokumen</h3><p>SPJ hanya memuat baris yang dicentang. Nominatif dan Daftar Hadir memuat semua peserta di tabel.</p></div>
      <div className="out-grid">
        <Card icon="🏢" tone="t-blue" title="SPJ gabungan Kanwil" count={`${x.selKanwil.length} pegawai`}
          desc="Satu file Word berisi Kwitansi, Rincian, SPD, dan SPTJM semua pegawai Kanwil.">
          <button disabled={dis || !x.selKanwil.length} onClick={() => x.printGabungan('kanwil')}>⬇ Unduh .docx</button>
        </Card>
        <Card icon="🏛️" tone="t-indigo" title="SPJ gabungan Pusat" count={`${x.selPusat.length} pegawai`}
          desc="Sama seperti di atas, untuk pegawai Pusat.">
          <button disabled={dis || !x.selPusat.length} onClick={() => x.printGabungan('pusat')}>⬇ Unduh .docx</button>
        </Card>
        <Card icon="🗂️" tone="t-slate" title="SPJ per pegawai" count={`${x.sel.length} dokumen`}
          desc="Satu file Word untuk tiap pegawai, dikemas .zip dan dipisah folder Kanwil / Pusat.">
          <button className="ghost" disabled={dis || !x.sel.length} onClick={x.printPerPegawai}>⬇ Unduh .zip</button>
        </Card>
        <Card icon="📑" tone="t-amber" title="Nominatif" count={`${x.rows.length} peserta`} lock={lockNom} fixId="set-nominatif"
          desc="Daftar nominatif seluruh peserta di tabel (bukan hanya yang dicentang).">
          <button className="ghost" disabled={dis || !x.rows.length || !!lockNom} onClick={() => x.printLembar('nominatif')}>⬇ Unduh .docx</button>
        </Card>
        <Card icon="✅" tone="t-green" title="Daftar Hadir" count={`${x.rows.length} peserta`} lock={lockHdr} fixId="set-hadir"
          desc="Satu lembar per hari kegiatan untuk seluruh peserta; baris per halaman diatur di langkah 2.">
          <button className="ghost" disabled={dis || !x.rows.length || !!lockHdr} onClick={() => x.printLembar('hadir')}>⬇ Unduh .docx</button>
          {!x.lama && !lockHdr && <small className="out-note">Isi tanggal mulai dan selesai agar lembar dibuat per hari.</small>}
        </Card>
      </div>
    </div>
  );
}

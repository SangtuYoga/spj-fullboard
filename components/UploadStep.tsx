'use client';
import { useState } from 'react';
import type { Spj } from '@/hooks/useSpj';
import { StepHeading } from './StepHeading';

export function UploadStep({ x }: { x: Spj }) {
  const [drag, setDrag] = useState(false);
  const loaded = x.rows.length > 0;

  return (
    <section className="card" id="unggah">
      <StepHeading no="01" title="Unggah data peserta" done={loaded}
        desc="Unggah file basis rekon (sheet “SPJ”), atau buka data yang pernah disimpan." />

      <label className={'drop' + (drag ? ' on' : '') + (loaded ? ' loaded' : '')}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) x.upload(f); }}>
        {loaded ? (
          <><strong>{x.fileName || 'Data tersimpan'}</strong><span>{x.rows.length} baris dimuat · klik atau seret file lain untuk mengganti</span></>
        ) : (
          <><strong>Klik atau seret file Excel ke sini</strong><span>Format .xlsx atau .xlsm</span></>
        )}
        <input type="file" accept=".xlsx,.xlsm" hidden disabled={x.busy}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) x.upload(f); e.target.value = ''; }} />
      </label>

      <p className="mut">
        Belum punya format? <a className="link" href="/templates/template_import_spj.xlsx" download="template_import_spj.xlsx">Unduh template Excel</a> (berisi kolom yang dibaca, contoh baris, dan petunjuk pengisian).
      </p>

      {x.sets.length > 0 && (
        <div className="saved">
          <h3>Data tersimpan</h3>
          <ul className="list">
            {x.sets.map((d) => (
              <li key={d.id} className={d.id === x.setId ? 'current' : ''}>
                <div className="grow"><strong>{d.name}</strong><small>{d.jumlah} baris · diubah {new Date(d.updated_at).toLocaleString('id-ID')}</small></div>
                <button className="ghost sm" onClick={() => x.openData(d.id)}>Buka</button>
                <button className="ghost sm danger" onClick={() => x.deleteData(d.id)}>Hapus</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

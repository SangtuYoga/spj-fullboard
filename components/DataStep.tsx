'use client';
import type { Spj } from '@/hooks/useSpj';
import { jump } from '@/lib/jump';
import { DataTable } from './DataTable';
import { OutputPanel } from './OutputPanel';
import { Readiness } from './Readiness';
import { StepHeading } from './StepHeading';

export function DataStep({ x }: { x: Spj }) {
  if (x.rows.length === 0) {
    return (
      <section className="card" id="periksa">
        <StepHeading no="03" title="Periksa data lalu cetak" desc="Validasi peserta, pilih data yang akan diproses, lalu unduh dokumen SPJ." />
        <div className="empty"><strong>Belum ada data peserta</strong><span>Unggah file Excel di langkah 1, atau buka data tersimpan.</span><button type="button" className="btn ghost" onClick={(e) => jump(e, 'unggah')}>Ke langkah 1</button></div>
      </section>
    );
  }
  const allOn = x.shown.length > 0 && x.shown.every((r) => r.ikut);
  return (
    <section className="card data-card" id="periksa">
      <StepHeading no="03" title="Periksa data lalu cetak" desc="Validasi peserta, pilih data yang akan diproses, lalu unduh dokumen SPJ."
        aside={x.ready ? <span className="badge ok">Siap cetak</span> : <span className="badge warn">Perlu dilengkapi</span>} />

      <div className="stats">
        <div className="stat"><span>Dipilih untuk dicetak</span><strong>{x.sel.length}</strong><small>dari {x.rows.length} peserta</small></div>
        <div className="stat"><span>Kanwil</span><strong>{x.selKanwil.length}</strong><small>terpilih</small></div>
        <div className="stat"><span>Pusat</span><strong>{x.selPusat.length}</strong><small>terpilih</small></div>
        <div className={'stat' + (x.noSpd ? ' warn' : '')}><span>Belum ada SPD</span><strong>{x.noSpd}</strong><small>{x.noSpd ? 'perlu dicek' : 'semua lengkap'}</small></div>
      </div>

      <Readiness x={x} />

      <div className="toolbar">
        <div className="search"><input type="search" placeholder="Cari nama, nomor SPD, atau instansi…" value={x.q} onChange={(e) => x.setQ(e.target.value)} aria-label="Cari peserta" /></div>
        <button className="ghost sm" onClick={() => x.setAll(true)}>Pilih semua</button>
        <button className="ghost sm" onClick={() => x.setAll(false)}>Batalkan pilihan</button>
        <button className="soft sm" onClick={x.addRow}>＋ Tambah peserta</button>
      </div>
      <div className={'xlsx-bar' + (x.dirty ? ' dirty' : '')}>
        <span className="grow">
          {x.dirty ? <><b>● Ada perubahan yang belum disimpan ke Excel</b>{x.autoName && ' — autosimpan menulis sebentar lagi…'}</>
            : <>✓ {x.savedAt ? `Tersimpan ke Excel pukul ${x.savedAt}` : 'Belum ada perubahan'}{x.autoName && ` · autosimpan aktif: ${x.autoName}`}</>}
        </span>
        <button className={x.dirty ? '' : 'ghost'} onClick={x.exportExcel} disabled={x.busy}>Simpan ke Excel</button>
        {x.canAutosave && (x.autoName
          ? <button className="ghost" onClick={x.disableAutosave}>Matikan autosimpan</button>
          : <button className="soft" onClick={x.enableAutosave} disabled={x.busy} title="Pilih file Excel sekali; perubahan berikutnya tersimpan otomatis">Autosimpan ke file…</button>)}
      </div>
      <div className="save-bar">
        <span className="grow"><strong>{x.shown.length}</strong> dari {x.rows.length} baris ditampilkan · semua kolom bisa diedit langsung</span>
        <input type="text" placeholder="Nama data" value={x.setName} onChange={(e) => x.setSetName(e.target.value)} aria-label="Nama data" />
        <button className="ghost sm" onClick={x.saveData} disabled={!x.dbOn} title={x.dbOn ? (x.storage === 'local' ? 'Simpan di komputer ini' : '') : 'Perlu database (DATABASE_URL)'}>{x.setId ? 'Simpan perubahan' : 'Simpan data'}</button>
      </div>

      <DataTable rows={x.shown} onPatch={x.patchRow} onDelete={x.deleteRow} allOn={allOn} onToggleAll={x.setAll} />
      <p className="mut table-note">Jenis otomatis: Nomor SPD berawalan “KWH” = Kanwil, selain itu = Pusat. Baris berlatar kuning punya catatan yang perlu dicek.</p>

      <OutputPanel x={x} />
    </section>
  );
}

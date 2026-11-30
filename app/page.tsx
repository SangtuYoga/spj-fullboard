'use client';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DataStep } from '@/components/DataStep';
import { HistoryStep } from '@/components/HistoryStep';
import { SettingsStep } from '@/components/SettingsStep';
import { Sidebar, type Step } from '@/components/Sidebar';
import { Toast } from '@/components/Toast';
import { UploadStep } from '@/components/UploadStep';
import { useSpj } from '@/hooks/useSpj';
import { jump } from '@/lib/jump';
import { useEffect, type CSSProperties } from 'react';

export default function Page() {
  const x = useSpj();

  // Bersihkan hash lama dari URL saat aplikasi dibuka.
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);
  const steps: Step[] = [
    { id: 'unggah', no: '01', label: 'Unggah data', state: x.rows.length ? 'done' : 'todo' },
    { id: 'pengaturan', no: '02', label: 'Pengaturan dokumen', state: x.settingsDone ? 'done' : 'todo' },
    { id: 'periksa', no: '03', label: 'Periksa & cetak', state: x.ready ? 'done' : x.rows.length ? 'todo' : 'muted' },
    { id: 'riwayat', no: '04', label: 'Riwayat cetak', state: 'muted' },
  ];

  const doneCount = [x.rows.length > 0, x.settingsDone, x.ready].filter(Boolean).length;
  const next = !x.rows.length
    ? { id: 'unggah', text: 'Mulai: unggah file Excel peserta' }
    : !x.settingsDone
      ? { id: 'pengaturan', text: `Lengkapi ${x.missingReq.length} isian wajib di pengaturan` }
      : !x.sel.length
        ? { id: 'periksa', text: 'Centang peserta yang akan dicetak' }
        : { id: 'periksa', text: 'Semua siap — unduh dokumen Anda' };

  return (
    <main className="app-shell">
      <Sidebar steps={steps} />
      <div className="main-content">
        <header className="hero">
          <div className="hero-text">
            <span className="eyebrow">Workspace Perbendaharaan</span>
            <h1>SPJ Kegiatan Fullboard</h1>
            <p className="sub">Unggah data peserta, lengkapi pengaturan, lalu unduh dokumen SPJ dalam format Word.</p>
            <button type="button" className={'next-hint ' + (x.ready ? 'ok' : 'warn')} onClick={(e) => jump(e, next.id)}>
              <span className="pulse" aria-hidden />{next.text}<b>→</b>
            </button>
          </div>
          <div className="hero-side">
            <div className={'status-pill ' + (x.ready ? 'ok' : 'warn')}>{x.ready ? '● Siap cetak' : '● Belum siap cetak'}</div>
            <div className="ring" role="img" aria-label={`Progres ${doneCount} dari 3 langkah`} style={{ '--p': Math.round((doneCount / 3) * 100) } as CSSProperties}>
              <strong>{doneCount}<small>/3</small></strong>
              <span>langkah selesai</span>
            </div>
          </div>
        </header>

        <UploadStep x={x} />
        <SettingsStep x={x} />
        <DataStep x={x} />
        <HistoryStep x={x} />

        <footer className="app-footer">SPJ Fullboard</footer>
      </div>
      <ConfirmDialog dialog={x.dialog} onClose={() => x.setDialog(null)} />
      <Toast notice={x.notice} busy={x.busy} progress={x.progress} onClose={() => x.setNotice(null)} />
    </main>
  );
}

'use client';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DataStep } from '@/components/DataStep';
import { HistoryStep } from '@/components/HistoryStep';
import { SettingsStep } from '@/components/SettingsStep';
import { Sidebar, type Step } from '@/components/Sidebar';
import { Toast } from '@/components/Toast';
import { UploadStep } from '@/components/UploadStep';
import { useSpj } from '@/hooks/useSpj';
import { useEffect } from 'react';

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
    { id: 'periksa', no: '03', label: 'Periksa & cetak', state: x.rows.length ? 'todo' : 'muted' },
    { id: 'riwayat', no: '04', label: 'Riwayat cetak', state: 'muted' },
  ];

  return (
    <main className="app-shell">
      <Sidebar steps={steps} />
      <div className="main-content">
        <header className="page-header">
          <div>
            <h1>SPJ Kegiatan Fullboard</h1>
            <p className="sub">Unggah data peserta, lengkapi pengaturan, lalu unduh dokumen SPJ dalam format Word.</p>
          </div>
          <div className={'status-pill ' + (x.ready ? 'ok' : 'warn')}>{x.ready ? '● Siap cetak' : '● Belum siap cetak'}</div>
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

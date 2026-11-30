'use client';
import { useEffect, useRef } from 'react';
import type { Confirm } from '@/lib/types';

/** Dialog konfirmasi di dalam halaman (pengganti confirm() bawaan browser). Esc atau klik latar = batal. */
export function ConfirmDialog({ dialog, onClose }: { dialog: Confirm | null; onClose: () => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!dialog) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, onClose]);

  if (!dialog) return null;
  const run = () => { onClose(); void dialog.onOk(); };
  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-text">
        <h2 id="dlg-title">{dialog.title}</h2>
        <p id="dlg-text">{dialog.text}</p>
        <div className="modal-actions">
          <button ref={cancelRef} className="ghost" onClick={onClose}>Batal</button>
          <button className={dialog.danger ? 'danger-solid' : ''} onClick={run}>{dialog.okLabel}</button>
        </div>
      </div>
    </div>
  );
}

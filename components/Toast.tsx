'use client';
import { useEffect } from 'react';
import type { Notice } from '@/lib/types';

/** Pesan status melayang di pojok kanan bawah, terlihat di mana pun posisi scroll. Pesan sukses hilang sendiri; galat menunggu ditutup. */
export function Toast({ notice, busy, progress, onClose }: { notice: Notice | null; busy: boolean; progress: string; onClose: () => void }) {
  useEffect(() => {
    if (!notice || notice.kind === 'error') return;
    const t = setTimeout(onClose, 7000);
    return () => clearTimeout(t);
  }, [notice, onClose]);

  const msg: Notice | null = busy ? { kind: 'info', text: progress || 'Memproses…' } : notice;
  if (!msg) return null;
  return (
    <div className={`toast ${msg.kind}`} role={msg.kind === 'error' ? 'alert' : 'status'}>
      {busy && <span className="spinner" aria-hidden />}
      <span>{msg.text}</span>
      {!busy && <button className="toast-x" onClick={onClose} aria-label="Tutup pesan">✕</button>}
    </div>
  );
}

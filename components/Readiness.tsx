import type { Spj } from '@/hooks/useSpj';
import { jump } from '@/lib/jump';

type Level = 'ok' | 'warn' | 'bad';
const ICON: Record<Level, string> = { ok: '✓', warn: '!', bad: '✕' };

/** Daftar periksa sebelum mencetak: apa yang sudah siap dan apa yang masih perlu diperbaiki */
export function Readiness({ x }: { x: Spj }) {
  const items: { level: Level; text: string; link?: string }[] = [
    x.sel.length > 0
      ? { level: 'ok', text: `${x.sel.length} peserta dipilih (Kanwil ${x.selKanwil.length}, Pusat ${x.selPusat.length})` }
      : { level: 'bad', text: 'Belum ada peserta yang dicentang' },
    x.settingsDone
      ? { level: 'ok', text: 'Pengaturan dokumen lengkap' }
      : { level: 'bad', text: `Pengaturan wajib belum lengkap: ${x.missingReq.map((m) => m.label).join(', ')}`, link: '#pengaturan' },
    x.noSpd === 0
      ? { level: 'ok', text: 'Semua baris memiliki Nomor SPD' }
      : { level: 'warn', text: `${x.noSpd} baris belum punya Nomor SPD (tidak dicentang otomatis)` },
    x.missingNominatif.length === 0
      ? { level: 'ok', text: 'Nominatif siap dicetak (pelaksana lengkap)' }
      : { level: 'warn', text: `Nominatif terkunci: ${x.missingNominatif.map((m) => m.label).join(', ')} belum diisi`, link: '#set-nominatif' },
    x.missingHadir.length === 0
      ? { level: 'ok', text: 'Daftar Hadir siap dicetak (pelaksana lengkap)' }
      : { level: 'warn', text: `Daftar Hadir terkunci: ${x.missingHadir.map((m) => m.label).join(', ')} belum diisi`, link: '#set-hadir' },
  ];
  if (x.hariBeda > 0) {
    items.push({ level: 'warn', text: `${x.hariBeda} peserta terpilih punya kolom Hari ≠ ${x.lama}. SPD tetap menulis ${x.lama} hari; uang harian dihitung dari kolom Hari.` });
  }
  return (
    <ul className="readiness" aria-label="Kesiapan cetak">
      {items.map((it, i) => (
        <li key={i} className={it.level}>
          <span className="ico" aria-hidden>{ICON[it.level]}</span>
          <span>{it.text}{it.link && <> · <button type="button" className="link link-button" onClick={(e) => jump(e, it.link!.slice(1))}>Lengkapi</button></>}</span>
        </li>
      ))}
    </ul>
  );
}

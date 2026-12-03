'use client';
import type { ReactNode } from 'react';
import { NIP_LEN, kota, rentang, tglId, type Settings } from '@/lib/calc';
import type { Spj } from '@/hooks/useSpj';
import { StepHeading } from './StepHeading';

interface FieldProps { label: string; hint?: string; required?: boolean; empty?: boolean; invalid?: boolean; full?: boolean; counter?: string; children: ReactNode }
function Field({ label, hint, required, empty, invalid, full, counter, children }: FieldProps) {
  const good = !!required && !empty && !invalid;
  return (
    <div className={'field' + (full ? ' full' : '') + (required && empty ? ' missing' : '') + (invalid ? ' invalid' : '') + (good ? ' good' : '')}>
      <label>
        <span className="lbl">{label}{required && <em className="req">wajib</em>}{counter && <span className="counter">{counter}</span>}</span>
        <span className="inp">{children}{good && <i className="tick" aria-hidden>✓</i>}</span>
      </label>
      {hint && <small className="hint">{hint}</small>}
    </div>
  );
}

export function SettingsStep({ x }: { x: Spj }) {
  const { s, update } = x;
  // Pembantu: props umum sebuah input teks yang terhubung ke pengaturan
  // Spasi di awal/akhir dibuang saat kolom ditinggalkan
  const txt = (k: keyof Settings) => ({
    type: 'text' as const, autoComplete: 'off', value: String(s[k]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => update(k, e.target.value as never),
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => { const v = e.target.value.trim(); if (v !== e.target.value) update(k, v as never); },
  });
  // NIP: hanya angka (spasi dan tanda baca dibuang)
  const nip = (k: keyof Settings) => ({
    ...txt(k), inputMode: 'numeric' as const, maxLength: 18,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => update(k, e.target.value.replace(/\D/g, '') as never),
  });
  const gone = (k: keyof Settings) => !String(s[k]).trim();
  const reqDone = x.reqTotal - x.missingReq.length;
  const pct = Math.round((reqDone / x.reqTotal) * 100);
  const dateErr = !!s.tglMulai && !!s.tglSelesai && s.tglSelesai < s.tglMulai;

  return (
    <section className="card" id="pengaturan">
      <StepHeading no="02" title="Pengaturan dokumen" done={x.settingsDone}
        desc="Isi informasi kegiatan dan pejabat penandatangan. Isian berlabel “wajib” dipakai di semua dokumen SPJ."
        aside={x.settingsDone ? <span className="badge ok">Lengkap</span> : <span className="badge warn">{x.missingReq.length} isian wajib kosong</span>} />

      <div className="prog" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Kelengkapan isian wajib">
        <div className="prog-bar"><span style={{ width: pct + '%' }} /></div>
        <small>{reqDone} dari {x.reqTotal} isian wajib terisi · {pct}%</small>
      </div>

      <div className="grp">
        <h3><span className="gi" aria-hidden>📋</span>Kegiatan</h3>
        <div className="grid2">
          <Field full required empty={gone('kegiatan')} label="Nama kegiatan" hint="Muncul di Kwitansi, SPD, dan SPTJM setelah kata “Kegiatan”.">
            <input {...txt('kegiatan')} placeholder="Contoh: Rapat Koordinasi Penyusunan Laporan Keuangan" />
          </Field>
          <Field required empty={gone('lokasi')} label="Lokasi kegiatan / tempat tujuan" hint="Format “nama tempat, kota”. Kota (setelah koma terakhir) dipakai untuk tanda tangan dan tempat tujuan SPD.">
            <input {...txt('lokasi')} placeholder="Contoh: Hotel Indonesia, Bali" />
          </Field>
          <Field required={!x.berangkatOpt} empty={gone('tempatBerangkat')} label="Tempat berangkat (Pusat)"
            hint={x.berangkatOpt ? 'Tidak dipakai: semua peserta terpilih dari Kanwil.' : 'Kota asal perjalanan pegawai Pusat di SPD dan Kwitansi. Pegawai Kanwil otomatis “Kantor Wilayah” + instansi dari Excel.'}>
            <input {...txt('tempatBerangkat')} placeholder="Contoh: Jakarta" />
          </Field>
          <Field required empty={gone('akun')} label="Akun pembayaran (M.A / Akun)">
            <input {...txt('akun')} placeholder="Contoh: 7868.EBA.994.002.O.524119" />
          </Field>
        </div>
      </div>

      <div className="grp">
        <h3><span className="gi" aria-hidden>🗓️</span>Waktu</h3>
        <div className="grid2">
          <Field required empty={gone('tglMulai')} label="Tanggal mulai" hint="Tanggal berangkat di SPD.">
            <input type="date" max={s.tglSelesai || undefined} value={s.tglMulai} onChange={(e) => update('tglMulai', e.target.value)} />
          </Field>
          <Field required empty={gone('tglSelesai')} invalid={dateErr} label="Tanggal selesai" hint="Tanggal kembali di SPD dan tanggal tanda tangan.">
            <input type="date" min={s.tglMulai || undefined} value={s.tglSelesai} onChange={(e) => update('tglSelesai', e.target.value)} />
          </Field>
        </div>
        {dateErr && <p className="inline-warn">Tanggal selesai lebih awal dari tanggal mulai.</p>}
      </div>

      <div className="grp">
        <h3><span className="gi" aria-hidden>✍️</span>Penandatangan</h3>
        <div className="grid2">
          <Field required empty={gone('ppkNama')} label="Pejabat Pembuat Komitmen (PPK) — nama"><input {...txt('ppkNama')} placeholder="Nama lengkap PPK" /></Field>
          <Field required empty={gone('ppkNip')} counter={`${s.ppkNip.length}/${NIP_LEN}`} label="NIP PPK"><input {...nip('ppkNip')} placeholder="Contoh: 198205262006041001" /></Field>
          <Field required empty={gone('bendaharaNama')} label="Bendahara Pengeluaran — nama"><input {...txt('bendaharaNama')} placeholder="Nama lengkap Bendahara" /></Field>
          <Field required empty={gone('bendaharaNip')} counter={`${s.bendaharaNip.length}/${NIP_LEN}`} label="NIP Bendahara"><input {...nip('bendaharaNip')} placeholder="Contoh: 199206072017121001" /></Field>
        </div>
      </div>

      <div className={'grp lembar' + (x.missingNominatif.length ? ' need' : ' okay')} id="set-nominatif">
        <h3>
          <span className="gi" aria-hidden>📑</span>Nominatif
          {x.missingNominatif.length ? <span className="badge warn">wajib untuk cetak · {x.missingNominatif.length} kosong</span> : <span className="badge ok">siap cetak</span>}
        </h3>
        <div className="grid2">
          <Field required empty={gone('pelaksanaNama')} label="Nama pelaksana kegiatan" hint="Tertulis di kolom tanda tangan Nominatif.">
            <input {...txt('pelaksanaNama')} placeholder="Nama lengkap pelaksana kegiatan" />
          </Field>
          <Field required empty={gone('pelaksanaNip')} counter={`${s.pelaksanaNip.length}/${NIP_LEN}`} label="NIP pelaksana kegiatan">
            <input {...nip('pelaksanaNip')} placeholder="Contoh: 198312032009011003" />
          </Field>
          <Field label="Nomor Surat Perintah"><input {...txt('suratPerintah')} placeholder="Contoh: SEK.3-KU.04.02-03" /></Field>
          <Field label="Nomor Surat Keputusan"><input {...txt('suratKeputusan')} placeholder="Contoh: SEK.3-06.KU.04.02" /></Field>
          <Field full label="Uraian kegiatan sesuai POK" hint="Satu baris = satu butir.">
            <textarea rows={3} value={s.uraianPok} onChange={(e) => update('uraianPok', e.target.value)}
              placeholder={'Contoh:\nLayanan Perkantoran\nOperasional dan Pemeliharaan Kantor\nPengelola Keuangan dan BMN'} />
          </Field>
        </div>
      </div>

      <div className={'grp lembar' + (x.missingHadir.length ? ' need' : ' okay')} id="set-hadir">
        <h3>
          <span className="gi" aria-hidden>✅</span>Daftar Hadir
          {x.missingHadir.length ? <span className="badge warn">wajib untuk cetak · {x.missingHadir.length} kosong</span> : <span className="badge ok">siap cetak</span>}
          <button type="button" className="ghost sm push" onClick={() => { update('hadirNama', s.pelaksanaNama); update('hadirNip', s.pelaksanaNip); }}
            disabled={!s.pelaksanaNama && !s.pelaksanaNip} title="Isi dengan data pelaksana Nominatif">Salin dari Nominatif</button>
        </h3>
        <div className="grid2">
          <Field required empty={gone('hadirNama')} label="Nama pelaksana kegiatan" hint="Tertulis di bawah tanda tangan Daftar Hadir.">
            <input {...txt('hadirNama')} placeholder="Nama penanggung jawab daftar hadir" />
          </Field>
          <Field required empty={gone('hadirNip')} counter={`${s.hadirNip.length}/${NIP_LEN}`} label="NIP pelaksana kegiatan">
            <input {...nip('hadirNip')} placeholder="Contoh: 197701152006041001" />
          </Field>
          <Field label="Baris per halaman" hint="Makin sedikit baris, makin tinggi kotak tanda tangan (15 ≈ 1,2 cm; 10 ≈ 1,9 cm).">
            <input type="number" inputMode="numeric" min={5} max={30} value={s.hadirPerHalaman || ''}
              onChange={(e) => update('hadirPerHalaman', Math.round(+e.target.value) || 0)}
              onBlur={(e) => update('hadirPerHalaman', Math.min(30, Math.max(5, Math.round(+e.target.value) || 15)))} />
          </Field>
        </div>
      </div>

      <div className="preview">
        <b>Contoh tampilan di dokumen</b>
        <div>Kegiatan {s.kegiatan || '[nama kegiatan]'}</div>
        <div>Perjalanan Pusat: {s.tempatBerangkat || '[tempat berangkat]'} – {s.lokasi || '[tempat tujuan]'}</div>
        <div>Perjalanan Kanwil: Kantor Wilayah [instansi dari Excel] – {s.lokasi || '[tempat tujuan]'}</div>
        <div>Tanggal {rentang(s.tglMulai, s.tglSelesai) || '[tanggal]'}{x.lama > 0 && ` · lama ${x.lama} hari`}</div>
        <div>Tanda tangan dan “Dikeluarkan di”: {kota(s.lokasi) || '[kota]'}, {tglId(s.tglSelesai) || '[tanggal]'}</div>
      </div>

      <div className="row save-row">
        <button className="ghost" onClick={x.saveSettings} disabled={!x.dbOn}>{x.storage === 'local' ? 'Simpan pengaturan' : 'Simpan pengaturan ke database'}</button>
        <button className="ghost danger" onClick={x.clearSettings}>Kosongkan pengaturan</button>
        <span className="mut">{x.storage === 'local' ? 'Disimpan di komputer ini dan dimuat otomatis saat aplikasi dibuka.'
            : x.dbOn ? 'Terhubung ke Neon.'
            : 'Database belum terhubung (opsional) — isian tetap dipakai selama halaman ini terbuka.'}</span>
      </div>
    </section>
  );
}

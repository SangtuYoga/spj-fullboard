'use client';
import { useEffect, useState } from 'react';
import { jump } from '@/lib/jump';

export type StepState = 'done' | 'todo' | 'muted';
export interface Step { id: string; no: string; label: string; state: StepState }

/** Menu samping: tiap langkah menunjukkan statusnya (✓ selesai) dan menyorot bagian yang sedang dibaca */
export function Sidebar({ steps }: { steps: Step[] }) {
  const [active, setActive] = useState(steps[0].id);

  useEffect(() => {
    const els = steps.map((st) => document.getElementById(st.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (es) => {
        const top = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: '-10% 0px -65% 0px' },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <aside className="sidebar">
      <div className="brand">
        <img className="brand-mark" src="/logo-mark.svg" alt="" width={40} height={40} />
        <div><strong>SPJ FULLBOARD</strong><small>Workspace Perbendaharaan</small></div>
      </div>
      <div className="nav-label">LANGKAH KERJA</div>
      <nav className="side-nav" aria-label="Langkah kerja">
        {steps.map((st) => (
          <button type="button" key={st.id} onClick={(e) => { jump(e, st.id); setActive(st.id); }} className={[active === st.id ? 'active' : '', st.state].join(' ')} aria-current={active === st.id ? 'step' : undefined}>
            <span className="nav-no">{st.state === 'done' ? '✓' : st.no}</span>{st.label}
          </button>
        ))}
      </nav>
      <div className="side-prog" aria-hidden>
        <div className="side-prog-bar"><span style={{ width: `${(steps.filter((t) => t.state === 'done').length / 3) * 100}%` }} /></div>
        <small>{steps.filter((t) => t.state === 'done').length} dari 3 langkah selesai</small>
      </div>
    </aside>
  );
}

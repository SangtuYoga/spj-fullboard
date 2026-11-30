import type { ReactNode } from 'react';

export function StepHeading({ no, title, desc, done, aside }: { no: string; title: string; desc: string; done?: boolean; aside?: ReactNode }) {
  return (
    <div className="section-heading">
      <div className={'step-number' + (done ? ' done' : '')}>{done ? '✓' : no}</div>
      <div className="grow"><h2>{title}</h2><p>{desc}</p></div>
      {aside}
    </div>
  );
}

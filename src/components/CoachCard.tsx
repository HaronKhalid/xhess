import type { ReactNode } from 'react';
import type { Label } from '../lib/types';
import { LABELS } from '../lib/coach';
import { LabelBadge } from './LabelBadge';

export function CoachCard({ label, move, score, children, actions, tone }: { label?: Label; move?: string; score?: string; children: ReactNode; actions?: ReactNode; tone?: 'ok' | 'bad' }) {
  return (
    <section className={`coach${tone ? ' ' + tone : ''}`} aria-label="Coach" aria-live="polite">
      {label && move && (
        <header>
          <LabelBadge label={label} size={34} named={false} />
          <h2>{move} <span>{LABELS[label].verb}</span></h2>
          {score && <span className="chip num">{score}</span>}
        </header>
      )}
      <div className="say">{children}</div>
      {actions && <div className="actions">{actions}</div>}
    </section>
  );
}

import type { ReactNode } from 'react';
import type { Label } from '../lib/types';
import { LABELS } from '../lib/coach';

const bang = (x: number) => <path key={x} d={`M${x} 6v7.200M${x} 17v.300`} />;
const ask = (x: number) => <path key={x} d={`M${x - 2.300} 8.600c0-3.400 4.800-3.300 4.800-.3 0 2.100-2.500 2.200-2.500 4.900M${x} 17v.300`} />;
const GLYPH: Record<Label, ReactNode> = {
  brilliant: [bang(9.2), bang(14.8)], great: bang(12),
  best: <path fill="currentColor" strokeWidth="1" d="m12 5.200 2 4.500 4.900.5-3.700 3.200 1.100 4.800-4.300-2.500-4.300 2.500 1.100-4.800-3.700-3.200 4.900-.5z" />,
  excellent: <path d="m5.800 12.200 3 3.200 5-6.200M12.600 15.200l.4.300 5.200-6.300" />,
  good: <path d="m7.200 12.400 3.300 3.500 6.300-7.400" />,
  book: <path d="M12 8.200c-1.500-1.200-3.500-1.500-5.700-1.300v9c2.200-.2 4.200.1 5.700 1.300 1.500-1.200 3.500-1.500 5.700-1.300v-9c-2.200-.2-4.200.1-5.700 1.300zM12 8.200v9" />,
  inaccuracy: [ask(8.800), bang(15.4)], mistake: ask(12), miss: <path d="m8 8 8 8M16 8l-8 8" />, blunder: [ask(8.4), ask(15.4)],
};
/** Sound moves sit on a disc, book moves on a rounded square, errors on a diamond. */
const SHAPE = (l: Label) => (l === 'book' ? <rect x="1.500" y="1.500" width="21" height="21" rx="5" />
  : l === 'inaccuracy' || l === 'mistake' || l === 'blunder' ? <rect x="3" y="3" width="18" height="18" rx="4.500" transform="rotate(45 12 12)" />
    : <circle cx="12" cy="12" r="11" />);

export function LabelBadge({ label, size = 20, named = false }: { label: Label; size?: number; named?: boolean }) {
  return (
    <span className="label-badge">
      <svg width={size} height={size} viewBox="-1 -1 26 26" role={named ? undefined : 'img'} aria-label={named ? undefined : LABELS[label].name} aria-hidden={named || undefined}>
        <g fill={`var(--l-${label})`} >{SHAPE(label)}</g>
        <g fill="none" color="var(--label-ink)" stroke="var(--label-ink)" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round">{GLYPH[label]}</g>
      </svg>
      {named && <span>{LABELS[label].name}</span>}
    </span>
  );
}

import type { Color, Score } from '../lib/types';
import { formatScore, winChance } from '../lib/score';

/** Fills with White's share of the win chance. Stands upright beside the board, lies flat above it on phones. */
export function EvalBar({ score, orientation = 'w' }: { score?: Score; orientation?: Color }) {
  const w = score ? winChance(score) : 50;
  const lead = !score || w >= 50 ? 'w' : 'b';
  return (
    <div className={`evalbar ${orientation === 'b' ? 'flip' : ''}`} style={{ ['--w' as string]: `${Math.max(3, Math.min(97, w))}%` }}
      role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(w)} aria-label="Evaluation" aria-valuetext={score ? `${formatScore(score)}, White ${Math.round(w)}% win chance` : 'No evaluation yet'}>
      <div className="fill" />
      <span className={`num ${lead}`}>{score ? formatScore(score).replace(/[+−]/, '') : ''}</span>
    </div>
  );
}

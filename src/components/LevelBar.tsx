import { puzzleLevel } from '../lib/progress';
import { puzzleStats } from '../lib/state';
import { zoneOf } from '../lib/zones';
import { Icon } from './Icon';

/** Your puzzle score and streak, over the bar that fills up to the next level. */
export function LevelBar({ gain }: { /** Points just earned, shown beside the score. */ gain?: number | null }) {
  const { score, streak } = puzzleStats.use(), { level, into, size } = puzzleLevel(score);
  return (
    <div className="levelbar">
      <div>
        <div className="score-row">
          <b className="num" aria-label={`Score ${score.toLocaleString()}`}>{score.toLocaleString()}</b>
          {gain != null && <em key={score} className={`num gain${gain ? '' : ' none'}`}>+{gain}</em>}
          <span className="num streak" role="img" aria-label={`Streak ${streak}`}><Icon name="flame" size={20} />{streak}</span>
          <small className="num">{into.toLocaleString()} / {size.toLocaleString()}</small>
        </div>
        <div className="track" role="progressbar" aria-label={`Level ${level}`} aria-valuemin={0} aria-valuemax={size} aria-valuenow={into}><i className="hot" style={{ width: `${into ? Math.max(3, (into / size) * 100) : 0}%` }} /></div>
      </div>
      <span className={`shield zone-${zoneOf(level + 1).id}`} role="img" aria-label={`Next is level ${level + 1}`}>{level + 1}</span>
    </div>
  );
}

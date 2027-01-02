import { useRef, useState } from 'react';
import { Path, type Step } from '../components/Path';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { LevelBar } from '../components/LevelBar';
import { CoachTip, JumpBack, useCurrentStep } from '../components/Trail';
import { Piece } from '../components/pieces';
import { Tile } from '../components/Train';
import { PUZZLE_TOTAL } from '../lib/puzzleParts';
import { puzzleStats, settings } from '../lib/state';
import { THEMES } from '../lib/themes';
import { bestOf, training } from '../lib/training';
import { levelSize, puzzleLevel } from '../lib/progress';
import { go } from '../lib/route';
import { ZONE_SIZE, zoneOf } from '../lib/zones';

export function PuzzleHub() {
  const p = puzzleStats.use(), { runs } = training.use(), look = settings.use();
  const wins = runs.filter((r) => r.mode === 'battle' && r.score > (r.botScore ?? 0)).length, best = Math.max(bestOf(runs, '3'), bestOf(runs, '5'), bestOf(runs, 'survival'));
  const { level } = puzzleLevel(p.score), box = useRef<HTMLDivElement>(null);
  const top = level + 22, bottom = Math.max(1, level - 3);
  const steps: Step[] = Array.from({ length: top - bottom + 1 }, (_, i) => top - i).map((n) => ({
    key: 'l' + n, zone: zoneOf(n).id, top: n % ZONE_SIZE === 0, mark: n === level ? <Piece type="p" color="w" set={look.pieces} style="3d" /> : n,
    state: n < level ? 'done' : n === level ? 'now' : 'todo', flag: n === level ? `Level ${level}` : (n - 1) % ZONE_SIZE === 0 ? zoneOf(n).name : undefined, onClick: n === level ? () => go('solve') : undefined,
  }));
  const { away, back } = useCurrentStep(box, level, 0.6), [list, setList] = useState(false);
  const themes = <div className="themes">{Object.entries(THEMES).map(([id, name]) => { const s = p.themes[id]; return <button key={id} onClick={() => go('solve', id)}><b>{name}</b><small className="num">{s ? `${Math.round((s[0] / s[1]) * 100)}% of ${s[1]}` : 'New'}</small></button>; })}</div>;
  return (
    <main className="page journey" id="main">
      <header className="page-head"><h1>Puzzles</h1><button className="btn" onClick={() => go('puzzlestats')}><Icon name="insights" />Profile</button></header>
      <div className="journey-grid">
        <section className={`trail puzzles-trail zone-${zoneOf(level).id}`} aria-label="Your puzzle path">
          <div className="trail-zone"><span>{zoneOf(level).name}</span><small className="num">Rating {p.rating}</small></div>
          {p.score === 0 && <CoachTip coach={4}>A clean solve earns <b>100 points</b>, a slip leaves about 10. Reach {levelSize(level).toLocaleString()} to climb a level.</CoachTip>}
          <div className="trail-scroll" ref={box}><Path steps={steps} label="Puzzle levels" from={top % 8} /></div>
          <JumpBack away={away} back={back} label={`Back to level ${level}`} />
          <div className="trail-foot">
            <LevelBar />
            <div className="foot-row">
              <button className="btn listbtn" onClick={() => setList(true)} aria-label="Puzzle themes"><Icon name="list" size={26} /></button>
              <button className="btn primary big" onClick={() => go('solve')}><Icon name="puzzle" />Solve puzzles</button>
            </div>
          </div>
        </section>
        <div className="journey-side">
          <div className="modes">
            <Tile icon="target" name="Daily puzzle" note="Five hearts, one a day" to="daily" />
            <Tile icon="bolt" name="Puzzle rush" note={best ? `Your best is ${best}` : 'Beat the clock, three misses and out'} to="rush" />
            <Tile icon="swords" name="Puzzle battle" note={wins ? `${wins} won so far` : 'Race one of the bots'} to="battle" />
            <Tile icon="trophy" name="Leaderboard" note="Your best runs" to="leaders" />
          </div>
          <section aria-labelledby="themes-h"><h2 id="themes-h">Practise a theme</h2><p className="dim num">{PUZZLE_TOTAL.toLocaleString()} puzzles from real games</p>
            {themes}</section>
        </div>
      </div>
      <Dialog open={list} onClose={() => setList(false)} title="Practise a theme" wide>{themes}</Dialog>
    </main>
  );
}

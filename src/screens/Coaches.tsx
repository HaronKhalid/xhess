import type { ReactNode } from 'react';
import { BotFace } from '../components/BotFace';
import { LearnBar } from '../components/Train';
import { BOTS } from '../lib/bots';
import { go, type Route } from '../lib/route';
import { reviewing } from '../lib/state';
import { THEMES } from '../lib/themes';
import { usePlan } from '../lib/training';

export function Coaches() {
  const { p, mistake, nextIn, drill, weak, unreviewed, t } = usePlan();
  type Act = { name: string; to: Route; param?: string; run?: () => void };
  const lesson = (course: string): Act[] => { const l = nextIn(course); return l ? [{ name: `Lesson: ${l.name}`, to: 'lesson', param: l.id }] : []; };
  const list: { level: number; topic: string; say: ReactNode; acts: Act[] }[] = [
    { level: 3, topic: 'Tactics', say: weak ? `You solve ${Math.round((p.themes[weak][0] / p.themes[weak][1]) * 100)}% of puzzles tagged “${THEMES[weak].toLowerCase()}”. Let’s work on that one.` : 'Solve a few themed puzzles and I’ll find the pattern you miss most.', acts: [{ name: weak ? `Practise: ${THEMES[weak]}` : 'Practise forks', to: 'solve', param: weak ?? 'fork' }, ...lesson('tactics')] },
    { level: 7, topic: 'Your games', say: mistake ? `In your reviewed games, the most common problem is “${mistake.name.toLowerCase()}”. It came up ${mistake.count} time${mistake.count > 1 ? 's' : ''}.` : unreviewed ? 'You have a finished game nobody has looked at. That is where the real lessons are.' : 'Play a game and review it. Then I can tell you what to fix first.',
      acts: [...(mistake ? [{ name: `Practise: ${THEMES[mistake.theme]}`, to: 'solve' as const, param: mistake.theme }] : []), unreviewed ? { name: 'Review your last game', to: 'review', run: () => reviewing.set({ id: unreviewed.id, ply: 0 }) } : { name: 'Play a game', to: 'play' }, ...lesson('strategy')] },
    { level: 5, topic: 'Attack and checkmate', say: nextIn('mates') ? 'A won position still needs a finish. Learn the patterns and you’ll see them everywhere.' : 'You know the patterns. Now find them quickly.', acts: [...lesson('mates'), { name: 'Mate in two puzzles', to: 'solve', param: 'mateIn2' }] },
    { level: 6, topic: 'Endgames', say: drill ? `You’ve solved ${t.drills.length} of my endings. The next one is “${drill.name.toLowerCase()}”.` : 'You’ve solved every ending. Replay the hard ones until they feel easy.', acts: [{ name: drill ? `Practise: ${drill.name}` : 'All endings', to: drill ? 'drill' : 'endgames', param: drill?.id }, ...lesson('endings')] },
    { level: 4, topic: 'Openings', say: nextIn('openings') ? 'Pick one opening for each side and learn the ideas, not just the moves.' : 'You know five openings. Pick two and play them until they’re yours.', acts: [...lesson('openings'), { name: 'Try it in a game', to: 'play' }] },
    { level: 1, topic: 'First steps', say: nextIn('basics') ? 'New to chess? Me too, a little while ago. We’ll go one piece at a time.' : 'You know every piece now. High five!', acts: [...lesson('basics'), { name: 'Mate in one puzzles', to: 'solve', param: 'mateIn1' }] },
  ];
  return (
    <main className="page" id="main">
      <header className="page-head"><h1>Your coaches</h1></header>
      <p className="lead">Each one looks at your lessons, puzzles and games on this device, then picks what to do next.</p>
      <LearnBar />
      <div className="courses">{list.map((c) => <section key={c.topic} className="card trainer"><header><BotFace bot={BOTS[c.level - 1]} size={64} mood="glad" /><div><h2>{BOTS[c.level - 1].name}</h2><small>{c.topic}</small></div></header><p>{c.say}</p><div className="acts-col">{c.acts.map((a, i) => <button key={a.name} className={`btn${i ? '' : ' primary'}`} onClick={() => { a.run?.(); go(a.to, a.param); }}>{a.name}</button>)}</div></section>)}</div>
    </main>
  );
}

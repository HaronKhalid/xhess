import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from '../components/Board';
import { BotFace } from '../components/BotFace';
import { Focus, Tool, usePhone } from '../components/Focus';
import { GameLayout } from '../components/GameLayout';
import { Icon } from '../components/Icon';
import { LoadError, Loading } from '../components/States';
import { BOTS } from '../lib/bots';
import { daily, dailyPart, dailyPuzzle, dailyStreak, HEARTS } from '../lib/daily';
import { go } from '../lib/route';
import { consolation, cue, hintFor, praise } from '../lib/puzzleTalk';
import { play, soundFor } from '../lib/sound';
import { usePuzzles } from '../lib/state';
import { countToday, dayKey } from '../lib/training';
import { splitUci } from '../lib/tree';
import type { Color, Puzzle } from '../lib/types';
import { openPuzzle } from './Puzzles';

export function Daily() {
  const today = dayKey(), { data, error, retry } = usePuzzles([dailyPart(today)]);
  const p = useMemo(() => data && dailyPuzzle(data, today), [data, today]);
  if (error) return <main className="page center" id="main"><LoadError text={error} retry={retry} /></main>;
  if (!p) return <main className="page center" id="main"><Loading text="Fetching today’s puzzle" /></main>;
  return <Today key={today} p={p} today={today} />;
}

function Today({ p, today }: { p: Puzzle; today: string }) {
  const state = daily.use(), phone = usePhone();
  const lost = state.date === today ? state.lost : 0, done = !!state.solved[today], out = !done && lost >= HEARTS;
  const full = [p.setup, ...p.solution];
  // A puzzle already solved today opens at its end.
  const [moves, setMoves] = useState<string[]>(() => (done ? full : []));
  const [bad, setBad] = useState<string | null>(null);
  const [hint, setHint] = useState(0);
  const [shown, setShown] = useState(false);
  const timers = useRef<number[]>([]);
  const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  useEffect(() => { if (!moves.length) later(() => { setMoves([p.setup]); play('move'); }, 700); return () => timers.current.forEach(clearTimeout); }, []);

  const fenAfter = (ms: string[]) => { const c = new Chess(p.fen); ms.forEach((m) => c.move(splitUci(m))); return c; };
  const side: Color = p.fen.split(' ')[1] === 'w' ? 'b' : 'w';
  const position = useMemo(() => fenAfter(bad ? [...moves, bad] : moves), [moves, bad]);
  const want = full[moves.length], finished = moves.length === full.length;
  const myTurn = moves.length % 2 === 1 && !finished && !bad && !out && !shown;
  const sanAt = (i: number) => (i < 0 ? '' : fenAfter(full.slice(0, i)).move(splitUci(full[i])).san);

  const onMove = (uci: string) => {
    const t = fenAfter(moves), m = t.move(splitUci(uci));
    if (uci !== want && !t.isCheckmate()) {
      play('wrong'); setBad(uci); setHint(0);
      daily.set({ date: today, lost: lost + 1 });
      return;
    }
    const now = [...moves, uci]; setHint(0);
    if (t.isCheckmate() || now.length >= full.length) {
      setMoves([...now, ...full.slice(now.length)].slice(0, full.length));
      daily.set((s) => ({ solved: { ...s.solved, [today]: HEARTS - lost } }));
      countToday(); play('right'); return;
    }
    setMoves(now); play(soundFor(m.san));
    later(() => { setMoves([...now, full[now.length]]); play('move'); }, 520);
  };
  const solution = () => { setShown(true); setBad(null); full.slice(moves.length).forEach((_, i) => later(() => { setMoves(full.slice(0, moves.length + i + 1)); play('move'); }, 650 * (i + 1))); };

  const sideName = side === 'w' ? 'White' : 'Black';
  const [tone, title, text] = bad ? ['bad', `${fenAfter(moves).move(splitUci(bad)).san} is incorrect`, lost >= HEARTS ? 'That was the last heart. Come back tomorrow, or see the answer.' : `That’s a heart down. ${consolation(lost)}`]
    : finished ? ['ok', shown ? 'Here’s how it goes' : 'Solved', `${p.theme}. ${p.solution.map((_, i) => sanAt(i + 1)).join(' ')}${shown ? '' : '. See you tomorrow.'}`]
      : out ? ['bad', 'Out of hearts', 'Come back tomorrow for a new one, or see the answer.']
        : hint ? ['', 'Hint', hint === 1 ? hintFor(position.fen(), want) : `Play ${sanAt(moves.length)}.`]
          : moves.length > 2 ? ['ok', `${sanAt(moves.length - 2)} is correct`, praise(moves.length)]
            : ['', `${sideName} to move`, cue(p.tags)];

  const board = <Board fen={position.fen()} orientation={side} movable={myTurn ? side : null} onMove={onMove} lastMove={bad ?? moves[moves.length - 1]} hints={hint === 1 && want ? [want.slice(0, 2)] : []}
    arrows={hint === 2 && want ? [{ from: want.slice(0, 2), to: want.slice(2, 4), kind: 'best' } as Arrow] : []} badge={bad ? { square: bad.slice(2, 4), label: 'miss' } : null} />;
  const bubble = <div className="rv-say coachline" aria-live="assertive"><BotFace bot={BOTS[3]} size={56} mood="glad" /><section className={`bubble ${tone}`}><header><h2>{title}</h2></header><p className="num">{text}</p></section></div>;
  const hearts = <div className="hearts" role="img" aria-label={`${HEARTS - lost} of ${HEARTS} hearts left`}>{Array.from({ length: HEARTS }, (_, i) => <span key={i} className={i < HEARTS - lost ? 'on' : ''}>♥</span>)}<small className="num"><Icon name="flame" size={16} />{dailyStreak()} day streak</small></div>;
  const tools = bad && lost < HEARTS ? <Tool icon="retry" name="Retry" primary onClick={() => setBad(null)} />
    : finished ? <><Tool icon="analyse" name="Analyse" onClick={() => openPuzzle(p)} /><Tool icon="puzzle" name="More puzzles" primary onClick={() => go('solve')} /></>
      : out || lost >= HEARTS ? <Tool icon="eye" name="Solution" primary onClick={solution} />
        : <Tool icon="bulb" name={hint ? 'Show move' : 'Hint'} on={hint > 0} disabled={!myTurn || hint === 2} onClick={() => setHint(hint + 1)} />;

  if (phone) return <Focus title="Daily puzzle" onBack={() => go('puzzles')} top={bubble} board={board} under={hearts} tools={tools} />;
  return <GameLayout title="Daily puzzle" top={<div className="puzzle-top"><b>Daily puzzle</b><button className="textbtn" onClick={() => go('puzzles')}>All puzzles</button></div>}
    bottom={<div className="puzzle-top"><span className={`turn ${side}`}><i />You play {sideName}</span></div>} board={board}
    panel={<div className="stack puzzle-panel">{bubble}{hearts}<nav className="focus-tools inline" aria-label="Actions">{tools}</nav></div>} />;
}

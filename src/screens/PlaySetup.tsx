import { useState } from 'react';
import { BotFace } from '../components/BotFace';
import { Icon } from '../components/Icon';
import { Piece } from '../components/pieces';
import { TimeControl } from '../components/TimeControl';
import { ADAPTIVE_ID, botById, BOTS, ENGINE_ID, GROUPS, isBotId, MAX_ENGINE, MIN_ENGINE, type Bot } from '../lib/bots';
import { go } from '../lib/route';
import { botCrowns } from '../lib/progress';
import { paceOf, ratingHistory } from '../lib/rating';
import { STYLE_NAME } from '../lib/styles';
import { createStore } from '../lib/store';
import { settings, startGame, useGames } from '../lib/state';
import type { Color } from '../lib/types';

const last = createStore<{ level: number; side: Color | 'random'; tc: string; engine: number }>('xhess.setup', { level: 3, side: 'w', tc: '10+0', engine: 1200 }, (s) => isBotId(s.level));

export function SidePicker({ side, onSide }: { side: Color | 'random'; onSide: (s: Color | 'random') => void }) {
  const look = settings.use();
  return (
    <fieldset className="choice"><legend>Your side</legend><div className="sides">
      {(['w', 'random', 'b'] as const).map((s) => (
        <label key={s}><input type="radio" name="side" checked={side === s} onChange={() => onSide(s)} /><span>
          <i className={`sidepic ${s}`}>{s !== 'b' && <em><Piece type="k" color="w" set={look.pieces} style={look.style} /></em>}{s !== 'w' && <em><Piece type="k" color="b" set={look.pieces} style={look.style} /></em>}</i>{s === 'w' ? 'White' : s === 'b' ? 'Black' : 'Surprise me'}</span></label>
      ))}</div></fieldset>
  );
}

const Crowns = ({ n }: { n: number }) => <i className="crowns" role="img" aria-label={`Beaten, ${n} of 3 crowns`}>{'♛'.repeat(n)}</i>;

export function PlaySetup() {
  const s = last.use(), { games } = useGames();
  const [busy, setBusy] = useState(false);
  const crowns = botCrowns(games);
  // Echo takes your rating at this pace, or your overall one until you have played at it.
  const mine = ratingHistory(games ?? [], paceOf(s.tc)).at(-1) ?? ratingHistory(games ?? []).at(-1);
  const strength = (level: number) => (level === ADAPTIVE_ID ? mine?.rating ?? 800 : s.engine);
  const bot = botById(s.level, strength(s.level));
  const start = () => {
    setBusy(true);
    const variable = s.level === ENGINE_ID || s.level === ADAPTIVE_ID;
    startGame({ mode: 'bot', level: s.level, you: s.side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : s.side, tc: s.tc, ...(variable ? { rating: bot.rating } : {}) }); go('game');
  };
  const card = (x: Bot) => (
    <label key={x.level} title={x.name}><input type="radio" name="bot" checked={s.level === x.level} onChange={() => last.set({ level: x.level })} />
      <span className="bot"><BotFace bot={x} size={56} mood={s.level === x.level ? 'glad' : 'calm'} /><b>{x.name}</b><small className="num">{x.rating}</small>{crowns.has(x.level) && <Crowns n={crowns.get(x.level)!} />}</span></label>
  );
  return (
    <main className="page journey botpick" id="main">
      <header className="page-head"><h1>Play bots</h1><p className="num dim">{crowns.size} of {BOTS.length} beaten</p></header>
      <div className="journey-grid">
        <div className="bot-list">
          <button className="tile passplay" onClick={() => go('friend')}><span className="tile-art"><Icon name="swap" size={26} /></span><span className="tile-text"><b>Pass and play</b><small>Two people on this device</small></span><Icon name="next" size={18} /></button>
          <section className="chosen" aria-live="polite">
            <BotFace bot={bot} size={88} mood="glad" />
            <div><p className="bubble">{bot.lines.hello}</p><h2>{bot.name} <small className="num">{bot.rating}</small></h2><p><em>{STYLE_NAME[bot.style]}</em> {bot.bio}</p></div>
          </section>
          <fieldset><legend className="sr">Opponent</legend>
            <div className="bot-group"><h3>Special</h3>
              <div className="bots">{card(botById(ADAPTIVE_ID, strength(ADAPTIVE_ID)))}{card(botById(ENGINE_ID, s.engine))}</div>
              {s.level === ENGINE_ID && <label className="enginerange"><span className="num">Engine strength {s.engine}</span><input type="range" min={MIN_ENGINE} max={MAX_ENGINE} step="50" value={s.engine} onChange={(e) => last.set({ engine: Number(e.target.value) })} /></label>}
            </div>
            {GROUPS.map((name) => {
              const list = BOTS.filter((b) => b.group === name).sort((a, b) => a.rating - b.rating);
              return <div key={name} className="bot-group"><h3>{name} <small className="num">{list.filter((b) => crowns.has(b.level)).length}/{list.length}</small></h3><div className="bots">{list.map(card)}</div></div>;
            })}
          </fieldset>
          <button className="tile" onClick={() => go('playcoach')}><span className="tile-art"><BotFace bot={BOTS[3]} size={44} /></span><span className="tile-text"><b>Play coach</b><small>Comments, hints and undo as you play</small></span></button>
        </div>
        <div className="setup-side">
          <div className="setup-row"><TimeControl tc={s.tc} onTc={(tc) => last.set({ tc })} /><SidePicker side={s.side} onSide={(side) => last.set({ side })} /></div>
          <button className="btn primary big" onClick={start} disabled={busy}>Play {bot.name}</button>
        </div>
      </div>
    </main>
  );
}

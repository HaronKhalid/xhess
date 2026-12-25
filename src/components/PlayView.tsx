import { type ReactNode, useEffect, useState } from 'react'
import { type Color, other } from '../core/moves'
import { formatClock, type PlayConfig, type PlayGame, timeLeft, turn, undoCount } from '../core/play'
import { LEVELS } from '../engine/bot'
import { playerName, type usePlay } from '../usePlay'
import { Board } from './Board'
import { MoveList } from './MoveList'

const TIMES: [string, PlayConfig['time']][] = [
  ['No clock', null],
  ...[[3, 2], [5, 0], [10, 0], [15, 10]].map(([m, s]): [string, PlayConfig['time']] =>
    [`${m}+${s}`, { baseMs: m * 60_000, incMs: s * 1000 }]),
]

function Choice<T>({ legend, options, value, onChange }: {
  legend: string; options: [ReactNode, T][]; value: T; onChange: (v: T) => void
}) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="choices">
        {options.map(([text, v], i) => (
          <button key={i} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </fieldset>
  )
}

function Setup({ onStart }: { onStart: (c: PlayConfig) => void }) {
  const [vsBot, setVsBot] = useState(true)
  const [level, setLevel] = useState(2)
  const [color, setColor] = useState<Color | 'random'>('w')
  const [time, setTime] = useState<PlayConfig['time']>(null)
  return (
    <form className="panel" onSubmit={(e) => {
      e.preventDefault()
      const human = !vsBot ? 'both' : color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color
      onStart({ human, level, time })
    }}>
      <h2>New game</h2>
      <Choice legend="Opponent" value={vsBot} onChange={setVsBot} options={[['Computer', true], ['Pass and play', false]]} />
      {vsBot && <>
        <Choice legend="Level" value={level} onChange={setLevel} options={LEVELS.map((l, i) => [l.name, i])} />
        <p className="hint">{LEVELS[level].hint}.</p>
        <Choice legend="You play" value={color} onChange={setColor} options={[['White', 'w'], ['Random', 'random'], ['Black', 'b']]} />
      </>}
      <Choice legend="Time" value={time} onChange={setTime} options={TIMES} />
      <button className="primary">Start game</button>
    </form>
  )
}

function PlayerBar({ game, color, thinking }: { game: PlayGame; color: Color; thinking: boolean }) {
  const [now, setNow] = useState(Date.now)
  const running = !!game.config.time && !game.outcome && game.turnStartedAt !== null && turn(game) === color
  useEffect(() => {
    setNow(Date.now())
    if (!running) return
    const t = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(t)
  }, [running, game])
  const left = timeLeft(game, color, now)
  return (
    <div className="player">
      <span className={`dot ${color}`} />
      <strong>{playerName(game, color)}</strong>
      {thinking && <em>thinking…</em>}
      {game.config.time && <time className={running ? (left < 20_000 ? 'low' : 'on') : ''}>{formatClock(left)}</time>}
    </div>
  )
}

export function PlayView({ play, onReview }: { play: ReturnType<typeof usePlay>; onReview: (g: PlayGame) => void }) {
  const { game, history, fen, botTurn, error } = play
  const [flipped, setFlipped] = useState(false)
  const [view, setView] = useState<number | null>(null)
  const [confirming, setConfirming] = useState(false)
  useEffect(() => { setView(null); setConfirming(false) }, [game?.id, history.length])

  const base: Color = game?.config.human === 'b' ? 'b' : 'w'
  const bottom = flipped ? other(base) : base
  const at = view ?? history.length
  const looking = at < history.length
  const shown = looking ? (at ? history[at - 1].after : history[0].before) : fen
  const bar = (c: Color) => game
    ? <PlayerBar game={game} color={c} thinking={botTurn && turn(game) === c} />
    : <div className="player"><span className={`dot ${c}`} /><strong>{c === 'w' ? 'White' : 'Black'}</strong></div>

  return (
    <div className="table">
      <section className="stage">
        {bar(other(bottom))}
        <Board fen={shown} orientation={bottom} onMove={play.move} lastMove={at ? history[at - 1]?.uci : undefined}
          movable={!game || game.outcome || looking || botTurn ? null : game.config.human} />
        {bar(bottom)}
      </section>
      {!game ? <Setup onStart={(c) => { setFlipped(false); play.start(c) }} /> : (
        <div className="panel">
          <h2 role="status">{game.outcome ? game.outcome.result.replace('1/2-1/2', '½-½') : `${turn(game) === 'w' ? 'White' : 'Black'} to move`}</h2>
          {game.outcome && <p>{game.outcome.reason}.</p>}
          {error && <p className="error" role="alert">{error} <button onClick={play.retry}>Try again</button></p>}
          {history.length ? <MoveList plies={history} current={at} onPick={(n) => setView(n === history.length ? null : n)} />
            : <p className="hint">Drag a piece, or click it and then its destination.</p>}
          {looking && <button onClick={() => setView(null)}>Return to current position</button>}
          <div className="row">
            <button onClick={() => setFlipped(!flipped)}>Flip board</button>
            {!game.outcome && <>
              <button onClick={play.undo} disabled={!undoCount(game)} title={game.config.time ? 'Not available in timed games' : undefined}>Take back</button>
              {confirming
                ? <button className="danger" onClick={play.resign}>Confirm resign</button>
                : <button onClick={() => setConfirming(true)}>Resign</button>}
            </>}
          </div>
          {game.outcome && <div className="row">
            {history.length > 0 && <button className="primary" onClick={() => onReview(game)}>Review game</button>}
            <button onClick={play.leave}>New game</button>
          </div>}
        </div>
      )}
    </div>
  )
}

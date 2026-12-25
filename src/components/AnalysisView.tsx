import { useEffect, useState } from 'react'
import { type Color, moveNumber, other, turnOf, uciToSan } from '../core/moves'
import { parseImport, toPgn } from '../core/pgn'
import { formatScore } from '../engine/uci'
import { type Label, LABELS, winPercent } from '../review/score'
import type { Analysis } from '../useAnalysis'
import { Board } from './Board'
import { MoveList } from './MoveList'

const DEPTHS: [string, number][] = [['Quick', 10], ['Standard', 14], ['Deep', 18]]

function numbered(fen: string, sans: string[]) {
  let n = moveNumber(fen)
  let white = turnOf(fen) === 'w'
  return sans.map((s, i) => {
    const prefix = white ? `${n}. ` : i === 0 ? `${n}… ` : ''
    if (!white) n++
    white = !white
    return prefix + s
  }).join(' ')
}

export function AnalysisView({ a }: { a: Analysis }) {
  const [bottom, setBottom] = useState<Color>('w')
  const [depth, setDepth] = useState(14)
  const [text, setText] = useState('')
  const [importError, setImportError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, textarea')) return
      const jump = { ArrowLeft: a.at - 1, ArrowRight: a.at + 1, Home: 0, End: a.line.length }[e.key]
      if (jump !== undefined) { e.preventDefault(); a.go(jump) }
      else if (e.key.toLowerCase() === 'f') setBottom(other)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  const last = a.at ? a.line[a.at - 1] : null
  const white = a.score ? winPercent(a.score) : 50
  const arrows = a.engineOn ? a.lines.slice(0, 3).map((l, i) => ({
    startSquare: l.pv[0].slice(0, 2), endSquare: l.pv[0].slice(2, 4), color: ['#d9902f', '#5b8fa8', '#8b8f98'][i],
  })) : []
  const name = (c: Color) => (
    <div className="player"><span className={`dot ${c}`} /><strong>{c === 'w' ? a.record.white : a.record.black}</strong>
      {a.review?.accuracy[c] != null && <time>{a.review.accuracy[c].toFixed(1)}%</time>}</div>
  )
  const copy = async (what: string, value: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(`${what} copied.`) }
    catch { setCopied('Your browser blocked copying.') }
  }

  return (
    <div className="table">
      <section className="stage">
        {name(other(bottom))}
        <div className="with-eval">
          <div className={`eval ${bottom === 'b' ? 'flip' : ''}`} role="img" aria-label={`Evaluation ${a.score ? formatScore(a.score) : 'pending'}`}>
            <div style={{ height: `${white}%` }} />
          </div>
          <Board fen={a.fen} orientation={bottom} movable="both" onMove={a.move} lastMove={last?.uci} arrows={arrows}
            badge={a.moveReview && last ? { square: last.uci.slice(2, 4), label: a.moveReview.label } : undefined} />
        </div>
        {name(bottom)}
      </section>
      <div className="panel">
        <div className="head">
          <h2 className="score">{a.score ? formatScore(a.score) : '…'}</h2>
          <label><input type="checkbox" checked={a.engineOn} onChange={(e) => a.setEngineOn(e.target.checked)} /> Engine</label>
        </div>
        {a.error && <p className="error" role="alert">{a.error}</p>}
        {a.engineOn && !a.over && (
          <ol className="lines">
            {[0, 1, 2].map((i) => {
              const l = a.lines[i]
              return <li key={i}>{l && <button onClick={() => a.move(l.pv[0])} title="Play this move">
                <b>{formatScore(l.score)}</b><span>{numbered(a.fen, uciToSan(a.fen, l.pv.slice(0, 8)))}</span><small>d{l.depth}</small>
              </button>}</li>
            })}
          </ol>
        )}
        {a.moveReview && last && (
          <div className="coach">
            <strong><b className={`mark ${a.moveReview.label}`}>{LABELS[a.moveReview.label].icon}</b> {last.san} · {LABELS[a.moveReview.label].name}</strong>
            <p>{a.moveReview.reason}</p>
          </div>
        )}
        {a.review?.opening && <p className="hint">{a.review.opening}</p>}
        {a.main.length > 0 && <MoveList plies={a.main} current={a.onMain ? a.at : -1} onPick={a.goMain} reviews={a.review?.moves} />}
        {a.side && <div className="side">
          <div className="head"><span>Your line</span><button onClick={a.closeSide}>Close line</button></div>
          <MoveList plies={a.line.slice(a.side.at)} current={a.at} onPick={a.go} offset={a.side.at} />
        </div>}
        <div className="row">
          <button aria-label="First move" onClick={() => a.go(0)} disabled={!a.at}>⏮</button>
          <button aria-label="Previous move" onClick={() => a.go(a.at - 1)} disabled={!a.at}>◀</button>
          <button aria-label="Next move" onClick={() => a.go(a.at + 1)} disabled={a.at === a.line.length}>▶</button>
          <button aria-label="Last move" onClick={() => a.go(a.line.length)} disabled={a.at === a.line.length}>⏭</button>
          <button onClick={() => setBottom(other(bottom))}>Flip</button>
        </div>
        {a.progress !== null ? (
          <div className="row"><progress value={a.progress} aria-label="Review progress" /><button onClick={a.cancelReview}>Cancel</button></div>
        ) : a.main.length > 0 && (
          <div className="row">
            <button className="primary" onClick={() => a.review_(depth)}>{a.review ? 'Review again' : 'Review game'}</button>
            <select aria-label="Review depth" value={depth} onChange={(e) => setDepth(Number(e.target.value))}>
              {DEPTHS.map(([n, d]) => <option key={d} value={d}>{n}</option>)}
            </select>
          </div>
        )}
        {a.review && (
          <table>
            <thead><tr><th>Moves</th><th>White</th><th>Black</th></tr></thead>
            <tbody>{(Object.keys(LABELS) as Label[]).map((l) => {
              const count = (c: Color) => a.review!.moves.filter((m, i) => m.label === l && a.main[i].color === c).length
              return <tr key={l}><td><b className={`mark ${l}`}>{LABELS[l].icon}</b> {LABELS[l].name}</td><td>{count('w')}</td><td>{count('b')}</td></tr>
            })}</tbody>
          </table>
        )}
        <details>
          <summary>Import or export</summary>
          <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a PGN or FEN" aria-label="PGN or FEN" />
          {importError && <p className="error" role="alert">{importError}</p>}
          <div className="row">
            <button onClick={() => {
              try { a.load(parseImport(text)); setText(''); setImportError(null) }
              catch (e) { setImportError(e instanceof Error ? e.message : 'That could not be read.') }
            }}>Load</button>
            <button onClick={() => copy('PGN', toPgn(a.record))} disabled={!a.main.length}>Copy PGN</button>
            <button onClick={() => copy('FEN', a.fen)}>Copy FEN</button>
            <button onClick={a.reset}>Clear board</button>
          </div>
          {copied && <p className="hint" role="status">{copied}</p>}
        </details>
      </div>
    </div>
  )
}

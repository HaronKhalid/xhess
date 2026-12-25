import { Chess, type Square } from 'chess.js'
import { type CSSProperties, useEffect, useMemo, useState } from 'react'
import { type Arrow, Chessboard, defaultPieces } from 'react-chessboard'
import { type Color, turnOf } from '../core/moves'
import { type Label, LABELS } from '../review/score'

interface Props {
  fen: string
  orientation: Color
  /** Which side the user may move right now. */
  movable: Color | 'both' | null
  onMove: (uci: string) => boolean
  lastMove?: string
  arrows?: Arrow[]
  badge?: { square: string; label: Label }
}
const DOT = 'radial-gradient(circle, var(--hint) 24%, transparent 26%)'
const RING = 'radial-gradient(circle, transparent 62%, var(--hint) 64%)'

export function Board({ fen, orientation, movable, onMove, lastMove, arrows = [], badge }: Props) {
  const [picked, setPicked] = useState<string | null>(null)
  const [promo, setPromo] = useState<string | null>(null)
  const chess = useMemo(() => new Chess(fen), [fen])
  useEffect(() => { setPicked(null); setPromo(null) }, [fen, movable])

  const mine = (square: string) => {
    const p = chess.get(square as Square)
    return !!p && p.color === chess.turn() && (movable === 'both' || movable === p.color)
  }
  const attempt = (from: string, to: string): boolean => {
    if (!mine(from)) return false
    const found = chess.moves({ square: from as Square, verbose: true }).find((m) => m.to === to)
    if (!found) return false
    setPicked(null)
    if (found.promotion) { setPromo(from + to); return false }
    return onMove(from + to)
  }

  const styles: Record<string, CSSProperties> = {}
  if (lastMove) for (const s of [lastMove.slice(0, 2), lastMove.slice(2, 4)]) styles[s] = { backgroundColor: 'var(--last)' }
  if (chess.inCheck()) {
    const king = chess.findPiece({ type: 'k', color: chess.turn() })[0]
    styles[king] = { background: 'radial-gradient(circle, var(--check) 25%, transparent 80%)' }
  }
  if (picked) {
    styles[picked] = { backgroundColor: 'var(--picked)' }
    for (const m of chess.moves({ square: picked as Square, verbose: true }))
      styles[m.to] = { ...styles[m.to], backgroundImage: m.captured ? RING : DOT }
  }
  const place = (square: string): CSSProperties => {
    const file = square.charCodeAt(0) - 97
    const rank = Number(square[1]) - 1
    return { left: `${(orientation === 'w' ? file : 7 - file) * 12.5}%`, top: `${(orientation === 'w' ? 7 - rank : rank) * 12.5}%` }
  }
  const side = turnOf(fen)

  return (
    <div className="board">
      <Chessboard options={{
        id: 'main', position: fen, boardOrientation: orientation === 'w' ? 'white' : 'black',
        squareStyles: styles, arrows, animationDurationInMs: 180,
        lightSquareStyle: { backgroundColor: 'var(--sq-light)' }, darkSquareStyle: { backgroundColor: 'var(--sq-dark)' },
        lightSquareNotationStyle: { color: 'var(--sq-dark)' }, darkSquareNotationStyle: { color: 'var(--sq-light)' },
        dropSquareStyle: { boxShadow: 'inset 0 0 0 4px var(--accent)' },
        canDragPiece: ({ square }) => !!square && mine(square),
        onPieceDrag: ({ square }) => setPicked(square),
        onPieceDrop: ({ sourceSquare, targetSquare }) => !!targetSquare && attempt(sourceSquare, targetSquare),
        onSquareClick: ({ square }) => {
          if (picked && attempt(picked, square)) return
          setPicked(mine(square) && square !== picked ? square : null)
        },
      }} />
      {badge && (
        <div className="badge-cell" style={place(badge.square)}>
          <span className={`badge ${badge.label}`} title={LABELS[badge.label].name}>{LABELS[badge.label].icon}</span>
        </div>
      )}
      {promo && (
        <div className="promo" role="dialog" aria-label="Choose a promotion piece" onClick={() => setPromo(null)}>
          <div>
            {([['q', 'Queen'], ['r', 'Rook'], ['b', 'Bishop'], ['n', 'Knight']] as const).map(([p, name]) => (
              <button key={p} aria-label={name} title={name}
                onClick={(e) => { e.stopPropagation(); setPromo(null); onMove(promo + p) }}>
                {defaultPieces[side + p.toUpperCase()]()}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

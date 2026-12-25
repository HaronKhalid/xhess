import { useEffect, useRef } from 'react'
import { moveNumber, type Ply } from '../core/moves'
import { LABELS } from '../review/score'
import type { MoveReview } from '../review/review'

interface Props { plies: Ply[]; current: number; onPick: (n: number) => void; reviews?: MoveReview[]; offset?: number }

/** `current` and `onPick` count plies from the start of the game; `offset` is where this line begins. */
export function MoveList({ plies, current, onPick, reviews, offset = 0 }: Props) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Scroll only this list; scrollIntoView would also move the page on phones.
    const el = box.current?.querySelector<HTMLElement>('[aria-current]')
    if (el && box.current) box.current.scrollTop = el.offsetTop - box.current.clientHeight / 2
  }, [current, plies.length])
  return (
    <div className="moves" ref={box}>
      {plies.map((p, i) => {
        const n = offset + i + 1
        const r = reviews?.[i]
        return (
          <span key={n} className={p.color === 'w' ? 'white-move' : ''}>
            {(p.color === 'w' || i === 0) && <i>{moveNumber(p.before)}{p.color === 'w' ? '.' : '…'}</i>}
            <button aria-current={n === current || undefined} onClick={() => onPick(n)}>
              {p.san}{r && <b className={`mark ${r.label}`} title={LABELS[r.label].name}>{LABELS[r.label].icon}</b>}
            </button>
          </span>
        )
      })}
    </div>
  )
}

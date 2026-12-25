import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { legal, plies, START } from './core/moves'
import type { GameRecord } from './core/pgn'
import { db, type SavedGame } from './db/db'
import { engineFor, isAbort } from './engine/engine'
import type { EngineLine } from './engine/uci'
import { loadBook } from './review/openings'
import { finishedScore, type GameReview, reviewGame } from './review/review'

const EMPTY: GameRecord = { startFen: START, moves: [], white: 'White', black: 'Black', result: '*' }

export function useAnalysis(active: boolean) {
  const [record, setRecord] = useState<GameRecord & { id?: string }>(EMPTY)
  /** A free board grows its main line; a loaded game keeps it and branches instead. */
  const [free, setFree] = useState(true)
  const [side, setSide] = useState<{ at: number; moves: string[] } | null>(null)
  const [cursor, setCursor] = useState(0)
  const [review, setReview] = useState<GameReview | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [engineOn, setEngineOn] = useState(true)
  const [live, setLive] = useState<{ fen: string; lines: EngineLine[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reviewCtl = useRef<AbortController | null>(null)

  const main = useMemo(() => plies(record.moves, record.startFen), [record])
  const moves = useMemo(
    () => (side ? [...record.moves.slice(0, side.at), ...side.moves] : record.moves), [record, side])
  const line = useMemo(() => plies(moves, record.startFen), [moves, record.startFen])
  const at = Math.min(cursor, line.length)
  const fen = at ? line[at - 1].after : record.startFen
  const onMain = !side || at <= side.at
  const over = useMemo(() => finishedScore(fen), [fen])

  useEffect(() => {
    if (!active || !engineOn || over || progress !== null) return
    const ctl = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    let latest: EngineLine[] = []
    const flush = () => { timer = undefined; if (!ctl.signal.aborted) setLive({ fen, lines: latest }) }
    engineFor('live').search({
      startFen: record.startFen, moves: moves.slice(0, at), depth: 22, multipv: 3, signal: ctl.signal,
      onLines: (l) => { latest = l; timer ??= setTimeout(flush, 120) },
    }).then((r) => { latest = r.lines; flush() })
      .catch((e) => { if (!isAbort(e)) setError(String(e.message ?? e)) })
    return () => { ctl.abort(); clearTimeout(timer) }
  }, [active, engineOn, fen, over, progress !== null])

  const load = useCallback((g: GameRecord | SavedGame, toEnd = false) => {
    reviewCtl.current?.abort()
    setRecord({ startFen: g.startFen, moves: g.moves, white: g.white, black: g.black, result: g.result, id: 'id' in g ? g.id : undefined })
    setFree(!g.moves.length)
    setSide(null)
    setCursor(toEnd ? g.moves.length : 0)
    setReview('review' in g ? g.review ?? null : null)
    setProgress(null)
    setError(null)
  }, [])

  const move = useCallback((raw: string) => {
    const uci = legal(fen, raw)
    if (!uci) return false
    if (moves[at] === uci) { /* Already the next move: just step forward. */ }
    else if (side && at >= side.at) setSide({ at: side.at, moves: [...side.moves.slice(0, at - side.at), uci] })
    else if (free && !side && at === record.moves.length) {
      reviewCtl.current?.abort()
      setRecord({ ...record, moves: [...record.moves, uci] })
      setReview(null)
    } else setSide({ at, moves: [uci] })
    setCursor(at + 1)
    return true
  }, [fen, moves, at, side, free, record])

  const startReview = useCallback(async (g: GameRecord & { id?: string }, depth: number) => {
    reviewCtl.current?.abort()
    const ctl = (reviewCtl.current = new AbortController())
    setProgress(0)
    setError(null)
    try {
      const result = await reviewGame({
        moves: g.moves, startFen: g.startFen, depth, book: await loadBook(), signal: ctl.signal,
        search: (o) => engineFor('review').search(o),
        onProgress: (d, t) => { if (!ctl.signal.aborted) setProgress(d / t) },
      })
      if (ctl.signal.aborted) return
      setReview(result)
      if (g.id) await db.games.update(g.id, { review: result })
    } catch (e) {
      if (!ctl.signal.aborted && !isAbort(e)) setError(e instanceof Error ? e.message : String(e))
    } finally {
      if (reviewCtl.current === ctl) setProgress(null)
    }
  }, [])

  const lines = live?.fen === fen && !over ? live.lines : []
  const score = over ?? (engineOn ? lines[0]?.score : undefined) ?? (onMain ? review?.scores[at] : undefined) ?? null
  return {
    record, main, line, side, at, fen, onMain, review, progress, engineOn, lines, score, error, over,
    moveReview: onMain && at > 0 ? review?.moves[at - 1] ?? null : null,
    move, load, setEngineOn,
    go: (n: number) => setCursor(Math.max(0, Math.min(n, line.length))),
    goMain: (n: number) => { setSide(null); setCursor(n) },
    closeSide: () => { if (side) { setCursor(side.at); setSide(null) } },
    reset: () => load(EMPTY),
    review_: (depth: number) => startReview(record, depth),
    startReview,
    cancelReview: () => { reviewCtl.current?.abort(); setProgress(null) },
  }
}
export type Analysis = ReturnType<typeof useAnalysis>

import { useCallback, useEffect, useMemo, useState } from 'react'
import { plies, START } from './core/moves'
import { applyMove, checkFlag, newGame, type PlayConfig, type PlayGame, resign, turn, undo } from './core/play'
import { db } from './db/db'
import { botMove, LEVELS } from './engine/bot'
import { isAbort } from './engine/engine'

const KEY = 'open-chess.current'

function restore(): PlayGame | null {
  try {
    const g = JSON.parse(localStorage.getItem(KEY) ?? 'null') as PlayGame | null
    if (!g) return null
    plies(g.moves) // Throws if the stored moves are damaged.
    // Time spent with the page closed is not charged.
    return { ...g, turnStartedAt: g.turnStartedAt === null ? null : Date.now() }
  } catch {
    return null
  }
}

export const playerName = (g: PlayGame, c: 'w' | 'b') =>
  g.config.human === 'both' ? (c === 'w' ? 'White' : 'Black')
    : g.config.human === c ? 'You' : `Computer (${LEVELS[g.config.level].name})`

export function usePlay() {
  const [game, setGame] = useState(restore)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const history = useMemo(() => (game ? plies(game.moves) : []), [game?.moves])
  const fen = history.at(-1)?.after ?? START
  const botTurn = !!game && !game.outcome && game.config.human !== 'both' && turn(game) !== game.config.human

  useEffect(() => {
    if (game) localStorage.setItem(KEY, JSON.stringify(game))
    else localStorage.removeItem(KEY)
  }, [game])

  useEffect(() => {
    if (!game || !botTurn) return
    const ctl = new AbortController()
    const { id, moves } = game
    setError(null)
    Promise.all([
      botMove(moves, LEVELS[game.config.level], ctl.signal),
      new Promise((r) => setTimeout(r, 350)), // Let the player's own move finish animating.
    ]).then(([uci]) => {
      if (ctl.signal.aborted || !uci) return
      setGame((g) => (g && g.id === id && g.moves.length === moves.length ? applyMove(g, uci, Date.now()) : g))
    }).catch((e) => { if (!ctl.signal.aborted && !isAbort(e)) setError(String(e.message ?? e)) })
    return () => ctl.abort()
  }, [game?.id, game?.moves, botTurn, retry])

  useEffect(() => {
    if (!game?.config.time || game.outcome || game.turnStartedAt === null) return
    const t = setInterval(() => setGame((g) => g && checkFlag(g, Date.now())), 100)
    return () => clearInterval(t)
  }, [game?.id, game?.outcome, game?.turnStartedAt])

  useEffect(() => {
    if (!game?.outcome || !game.moves.length) return
    // add, not put: a reload must not overwrite a review stored on the same game.
    db.games.add({
      id: game.id, createdAt: game.createdAt, startFen: START, moves: game.moves,
      white: playerName(game, 'w'), black: playerName(game, 'b'), ...game.outcome,
    }).catch((e) => { if (e?.name !== 'ConstraintError') setError('This game could not be saved in your browser.') })
  }, [game?.outcome])

  const move = useCallback((uci: string) => {
    if (!game || botTurn) return false
    const next = applyMove(game, uci, Date.now())
    if (next !== game) setGame(next)
    return next.moves.length > game.moves.length
  }, [game, botTurn])

  return {
    game, history, fen, botTurn, error, move,
    start: (c: PlayConfig) => setGame(newGame(c)),
    leave: () => setGame(null),
    resign: () => setGame((g) => g && resign(g)),
    undo: () => setGame((g) => g && undo(g)),
    retry: () => setRetry((n) => n + 1),
  }
}

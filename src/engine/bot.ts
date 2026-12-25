import { replay } from '../core/moves'
import { engineFor } from './engine'

export interface Level {
  name: string
  hint: string
  /** Chance of a random legal move; the engine alone is too strong for beginners. */
  random?: number
  skill?: number
  depth?: number
  elo?: number
  movetime?: number
}

export const LEVELS: Level[] = [
  { name: 'Learner', hint: 'Makes many random moves', random: 0.4, skill: 0, depth: 1 },
  { name: 'Casual', hint: 'Often misses tactics', random: 0.15, skill: 0, depth: 2 },
  { name: 'Improver', hint: 'Makes regular mistakes', elo: 1320, movetime: 300 },
  { name: 'Club', hint: 'Solid, with some errors', elo: 1600, movetime: 400 },
  { name: 'Strong', hint: 'Punishes most mistakes', elo: 2000, movetime: 500 },
  { name: 'Expert', hint: 'Rarely goes wrong', elo: 2400, movetime: 700 },
  { name: 'Master', hint: 'Very hard to beat', elo: 2800, movetime: 900 },
  { name: 'Maximum', hint: 'Full engine strength', movetime: 1200 },
]

export async function botMove(moves: string[], level: Level, signal: AbortSignal): Promise<string | null> {
  if (level.random && Math.random() < level.random) {
    const all = replay(moves).moves({ verbose: true })
    return all.length ? all[Math.floor(Math.random() * all.length)].lan : null
  }
  const { skill, depth, elo, movetime } = level
  return (await engineFor('bot').search({ moves, skill, depth, elo, movetime, signal })).best
}

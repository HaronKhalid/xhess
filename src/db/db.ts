import Dexie, { type EntityTable } from 'dexie'
import type { GameRecord } from '../core/pgn'
import type { GameReview } from '../review/review'

export interface SavedGame extends GameRecord {
  id: string
  createdAt: number
  reason: string
  review?: GameReview
}

export const db = new Dexie('open-chess') as Dexie & { games: EntityTable<SavedGame, 'id'> }
db.version(1).stores({ games: 'id, createdAt' })

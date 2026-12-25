import { useEffect, useState } from 'react'
import { db, type SavedGame } from '../db/db'

export function GamesView({ onOpen }: { onOpen: (g: SavedGame) => void }) {
  const [games, setGames] = useState<SavedGame[] | null>(null)
  const [error, setError] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const refresh = () => db.games.orderBy('createdAt').reverse().toArray().then(setGames, () => setError(true))
  useEffect(() => { void refresh() }, [])
  if (error) return <p className="empty error">Your browser is blocking storage, so games can't be shown.</p>
  if (!games) return <p className="empty">Loading games…</p>
  if (!games.length) return <p className="empty">Finished games are saved here, in this browser only.</p>
  return (
    <ul className="games">
      {games.map((g) => (
        <li key={g.id}>
          <button className="open" onClick={() => onOpen(g)}>
            <strong>{g.white} – {g.black}</strong>
            <span>{g.result.replace('1/2-1/2', '½-½')} · {g.reason} · {Math.ceil(g.moves.length / 2)} moves · {new Date(g.createdAt).toLocaleDateString()}{g.review ? ' · Reviewed' : ''}</span>
          </button>
          {deleting === g.id
            ? <button className="danger" onClick={() => db.games.delete(g.id).then(refresh)}>Confirm delete</button>
            : <button onClick={() => setDeleting(g.id)}>Delete</button>}
        </li>
      ))}
    </ul>
  )
}

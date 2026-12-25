// Builds public/data/openings.json from the CC0 lichess-org/chess-openings dataset.
// Every position on the way to a named opening is a book position; named ones carry a name.
import { writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'

const base = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master/'
const files = await Promise.all(['a', 'b', 'c', 'd', 'e'].map(async (f) => {
  const r = await fetch(`${base}${f}.tsv`)
  if (!r.ok) throw new Error(`${f}.tsv: ${r.status}`)
  return r.text()
}))
const book = {}
const key = (fen) => fen.split(' ').slice(0, 4).join(' ')
let named = 0
for (const text of files) {
  for (const row of text.trim().split(/\r?\n/).slice(1)) {
    const [eco, name, pgn] = row.split('\t')
    const game = new Chess()
    for (const token of pgn.split(' ')) {
      if (/^\d+\./.test(token)) continue
      game.move(token)
      book[key(game.fen())] ??= ''
    }
    book[key(game.fen())] = `${eco} ${name}`
    named++
  }
}
writeFileSync(new URL('../public/data/openings.json', import.meta.url), JSON.stringify(book))
console.log(`${named} openings, ${Object.keys(book).length} positions`)

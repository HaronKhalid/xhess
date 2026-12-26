// Turns the CC0 lichess-org/chess-openings tables into:
//   openings.json  position -> [ECO, name]
//   explorer.json  position -> { move: number of named lines that continue with it }
import { Chess } from 'chess.js';
import fs from 'node:fs';
const dir = process.argv[2], map = {}, tree = {};
const epd = (c) => c.fen().split(' ').slice(0, 3).join(' ');
for (const l of 'abcde') for (const row of fs.readFileSync(`${dir}/${l}.tsv`, 'utf8').trim().split('\n').slice(1)) {
  const [eco, name, pgn] = row.split('\t');
  const full = new Chess(); full.loadPgn(pgn);
  map[epd(full)] = [eco, name];
  const c = new Chess();
  for (const san of full.history()) {
    const at = (tree[epd(c)] ??= {}), m = c.move(san);
    at[m.lan] = (at[m.lan] || 0) + 1;
  }
}
fs.writeFileSync('public/openings.json', JSON.stringify(map));
fs.writeFileSync('public/explorer.json', JSON.stringify(tree));

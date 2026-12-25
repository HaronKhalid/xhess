// Turns the CC0 lichess-org/chess-openings tables into one position -> [ECO, name] map.
import { Chess } from 'chess.js';
import fs from 'node:fs';
const dir = process.argv[2], map = {};
for (const l of 'abcde') for (const row of fs.readFileSync(`${dir}/${l}.tsv`, 'utf8').trim().split('\n').slice(1)) {
  const [eco, name, pgn] = row.split('\t');
  const c = new Chess(); c.loadPgn(pgn);
  map[c.fen().split(' ').slice(0, 3).join(' ')] = [eco, name];
}
fs.writeFileSync('public/openings.json', JSON.stringify(map));

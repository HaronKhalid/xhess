// Builds public/puzzles/ (one file for every 100 rating points, and an index) from the CC0 Lichess puzzle database (https://database.lichess.org/#puzzles).
// Usage: node tools/puzzles.mjs lichess_db_puzzle.csv   (unpack it with `zstd -d` first. The first 70 MB of the .zst are enough; rows are in random order)
import fs from 'node:fs';
import readline from 'node:readline';
import { Chess } from 'chess.js';

const PER_BUCKET = 1310, KEEP = new Set(('mateIn1 mateIn2 mateIn3 fork pin skewer discoveredAttack doubleCheck backRankMate smotheredMate hangingPiece trappedPiece sacrifice deflection attraction promotion quietMove defensiveMove kingsideAttack intermezzo zugzwang ' +
  'pawnEndgame rookEndgame queenEndgame bishopEndgame knightEndgame opening middlegame endgame').split(' '));
const rows = readline.createInterface({ input: fs.createReadStream(process.argv[2]) });
let read = 0;
const buckets = new Map();
for await (const row of rows) {
  const [id, fen, moves, rating, deviation, popularity, plays, themes] = row.split(','); read++;
  if (!themes || +deviation > 90 || +popularity < 88 || +plays < 300) continue;
  const b = Math.floor(+rating / 100); if (b < 4 || b > 26) continue;
  const list = buckets.get(b) ?? []; if (list.length >= PER_BUCKET) continue;
  const tags = themes.split(' ').filter((t) => KEEP.has(t)); if (!tags.length) continue;
  const c = new Chess(fen);
  try { for (const m of moves.split(' ')) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); } catch { continue; }
  list.push([id, fen, moves, +rating, tags.join(' ')]); buckets.set(b, list);
}
const parts = [...buckets].sort((a, b) => a[0] - b[0]), out = parts.flatMap(([, l]) => l);
fs.rmSync('public/puzzles', { recursive: true, force: true }); fs.mkdirSync('public/puzzles', { recursive: true });
for (const [b, l] of parts) fs.writeFileSync(`public/puzzles/${b}.json`, JSON.stringify(l));
fs.writeFileSync('src/lib/puzzleParts.ts', `/** Written by tools/puzzles.mjs. Part n holds the puzzles rated n * 100 to n * 100 + 99. */\nexport const PUZZLE_PARTS = [${parts.map(([b]) => b).join(', ')}];\nexport const PUZZLE_TOTAL = ${out.length};\n`);
const n = {}; out.forEach((p) => p[4].split(' ').forEach((t) => { n[t] = (n[t] || 0) + 1; }));
console.log(read, 'rows read,', out.length, 'kept', parts.map(([b, l]) => `${b}:${l.length}`).join(' '), n);

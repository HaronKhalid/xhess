// Builds public/puzzles.json from the CC0 Lichess puzzle database (https://database.lichess.org/#puzzles).
// Usage: node tools/puzzles.mjs lichess_db_puzzle.csv.zst   (the first few MB are enough; rows are in random order)
import fs from 'node:fs';
import zlib from 'node:zlib';
import { Chess } from 'chess.js';

const PER_BUCKET = 200, KEEP = new Set(('mateIn1 mateIn2 mateIn3 fork pin skewer discoveredAttack doubleCheck backRankMate smotheredMate hangingPiece trappedPiece sacrifice deflection attraction promotion quietMove defensiveMove kingsideAttack intermezzo zugzwang ' +
  'pawnEndgame rookEndgame queenEndgame bishopEndgame knightEndgame opening middlegame endgame').split(' '));
let text = '';
const stream = fs.createReadStream(process.argv[2]).pipe(zlib.createZstdDecompress());
// A partial download ends mid-frame, which is expected.
try { for await (const c of stream) text += c; } catch (e) { if (!text) throw e; }
const rows = text.split('\n').slice(1, -1).map((r) => r.split(','));
const buckets = new Map();
for (const [id, fen, moves, rating, deviation, popularity, plays, themes] of rows) {
  if (!themes || +deviation > 90 || +popularity < 88 || +plays < 300) continue;
  const b = Math.floor(+rating / 100); if (b < 4 || b > 26) continue;
  const list = buckets.get(b) ?? []; if (list.length >= PER_BUCKET) continue;
  const tags = themes.split(' ').filter((t) => KEEP.has(t)); if (!tags.length) continue;
  const c = new Chess(fen);
  try { for (const m of moves.split(' ')) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); } catch { continue; }
  list.push([id, fen, moves, +rating, tags.join(' ')]); buckets.set(b, list);
}
const out = [...buckets].sort((a, b) => a[0] - b[0]).flatMap(([, l]) => l);
fs.writeFileSync('public/puzzles.json', JSON.stringify(out));
const n = {}; out.forEach((p) => p[4].split(' ').forEach((t) => { n[t] = (n[t] || 0) + 1; }));
console.log(rows.length, 'rows read,', out.length, 'kept', [...buckets].sort((a, b) => a[0] - b[0]).map(([b, l]) => `${b}:${l.length}`).join(' '), n);

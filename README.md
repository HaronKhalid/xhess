# Xhess

Free, unlimited chess in the browser: eight bots, Stockfish analysis, game review with a coach, 4,300 puzzles, puzzle rush and battles, 30 lessons, endgame practice and insights. Also a board editor, an opening explorer, PGN import and export, daily puzzles, achievements, and pass and play with saved local opponents. No account and no server. Games stay in your browser; Settings can save a backup.

Play it at https://haronkhalid.github.io/xhess/

    npm install
    npm run dev      # start locally
    npm test         # logic tests
    npm run build    # type check, then a static site in dist/

Every push to `main` is tested and published by `.github/workflows/deploy.yml`.

| Folder | What it holds |
| --- | --- |
| `src/lib` | Engine worker, bots, review, coach, PGN, clocks, storage |
| `src/screens`, `src/components` | The interface |
| `src/styles/tokens.css` | Every colour, space, radius, shadow and type size |
| `public` | Engine, piece sets, boards, puzzles, openings, classic games |
| `design/art2d`, `design/3d` | Scripts that draw the 2D pieces and sculpt the 3D ones (Blender 5.3) |
| `src/lib/lessons.ts` | Courses, lessons and endgame exercises |
| `tools/puzzles.mjs` | Rebuilds `public/puzzles.json` from the Lichess puzzle database |
| `tools/openings.mjs` | Rebuilds `public/openings.json` and `explorer.json` from the lichess-org/chess-openings tables |
| `3rd-party-licenses` | Notices and licence texts for everything not written for Xhess |

Each piece set is one picture per style in `public/pieces` (columns K Q R B N P, white above black), listed in `src/components/pieces.tsx`.

## Not built yet

Playing a friend online, battles between people and a worldwide leaderboard all need a server and accounts. Until then the leaderboard shows records from your own device, and battle bots are simulated from their level.

## Licences

Xhess's own code, artwork and lessons are [MIT](LICENSE), copyright (c) 2026 Haron Khalid.

Third-party components keep their own licences. In particular the chess engine, [Stockfish.js 19](https://github.com/nmrugg/stockfish.js), is GPL-3.0; it is shipped unmodified and runs as a separate program. Notices, full licence texts and how to get the engine's source are in [3rd-party-licenses](3rd-party-licenses/README.md). The same folder is published with the site and linked from Settings.

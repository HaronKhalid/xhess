# Open Chess

Free, unlimited chess play and analysis. Everything runs in the browser; there is no server.

    npm install
    npm run dev      # start locally
    npm test         # logic tests
    npm run build    # static site in dist/

- `src/core` rules, clocks, PGN; `src/engine` Stockfish worker; `src/review` labels, accuracy, explanations. None of these import React.
- `src/usePlay.ts` and `src/useAnalysis.ts` hold app state; `src/components` and `src/style.css` are the replaceable interface.
- `node scripts/build-openings.mjs` rebuilds the openings file.

## Credits

Licensed GPL-3.0. Engine: [Stockfish.js 19](https://github.com/nmrugg/stockfish.js) (GPL-3.0), unmodified, in `public/engine`.
Openings: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0).

# Third-party notices

Xhess's own code, artwork, lesson text and interface are MIT licensed, copyright (c) 2026 Haron Khalid (see `LICENSE` in the project root). The components below are **not** covered by that licence. Each keeps its own, and its full text is in this folder.

## Components shipped to the browser

| Component | Version | Licence | Copyright | Licence text | Source |
| --- | --- | --- | --- | --- | --- |
| Stockfish.js (lite, single-threaded) | 19.0.2 | GPL-3.0 | Chess.com, LLC | [stockfish-GPL-3.0.txt](stockfish-GPL-3.0.txt) | https://github.com/nmrugg/stockfish.js/tree/v19.0.2 |
| Stockfish (inside Stockfish.js) | 19 | GPL-3.0 | T. Romstad, M. Costalba, J. Kiiski, G. Linscott and other contributors | same file | https://github.com/official-stockfish/Stockfish |
| Evaluation network nn-61e7af4bb97d | | distributed with Stockfish.js | Chris Bao (sscg13) | same file | https://tests.stockfishchess.org/nns?network_name=nn-61e7af4bb97d |
| chess.js | 1.4.0 | BSD-2-Clause | Jeff Hlywa | [chess.js-BSD-2-Clause.txt](chess.js-BSD-2-Clause.txt) | https://github.com/jhlywa/chess.js |
| Dexie.js | 4.4.7 | Apache-2.0 | David Fahlander | [dexie-Apache-2.0.txt](dexie-Apache-2.0.txt), [dexie-NOTICE.txt](dexie-NOTICE.txt) | https://github.com/dexie/Dexie.js |
| React | 19.3.1 | MIT | Meta Platforms, Inc. and affiliates | [react-MIT.txt](react-MIT.txt) | https://github.com/facebook/react |
| React DOM | 19.3.1 | MIT | Meta Platforms, Inc. and affiliates | [react-dom-MIT.txt](react-dom-MIT.txt) | https://github.com/facebook/react |
| Scheduler | 0.28.0 | MIT | Meta Platforms, Inc. and affiliates | [scheduler-MIT.txt](scheduler-MIT.txt) | https://github.com/facebook/react |
| Capacitor (core; the Android app, its back button, files and sharing) | 9 | MIT | Drifty Co. | [capacitor-MIT.txt](capacitor-MIT.txt) | https://github.com/ionic-team/capacitor |
| Capacitor Text to Speech (Android app) | 9.0.1 | MIT | Robin Genz | [capacitor-text-to-speech-MIT.txt](capacitor-text-to-speech-MIT.txt) | https://github.com/capacitor-community/text-to-speech |
| Vite runtime helper | 8 | MIT | VoidZero Inc. and Vite contributors | [vite-MIT.txt](vite-MIT.txt) | https://github.com/vitejs/vite |
| Inter (font) | | SIL OFL 1.1 | The Inter Project Authors | [inter-OFL.txt](inter-OFL.txt) | https://github.com/rsms/inter |
| Newsreader (font) | | SIL OFL 1.1 | The Newsreader Project Authors | [newsreader-OFL.txt](newsreader-OFL.txt) | https://github.com/productiontype/Newsreader |
| Puzzles (`puzzles.json`) | | CC0 1.0 | Lichess puzzle database | [lichess-data-CC0-1.0.txt](lichess-data-CC0-1.0.txt) | https://database.lichess.org/#puzzles |
| Opening names (`openings.json`, `explorer.json`) | | CC0 1.0 | lichess-org/chess-openings | same file | https://github.com/lichess-org/chess-openings |

The classic games in `games.json` are move records of historical games. Their engine evaluations were computed for Xhess.

## Corresponding source for Stockfish (GPL-3.0)

Xhess distributes `engine/stockfish-19-lite-single.js` and `.wasm` **unmodified**, byte for byte as published in the npm package `stockfish@19.0.2`. SHA-256:

    2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c  stockfish-19-lite-single.js
    ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de  stockfish-19-lite-single.wasm

To get the complete corresponding source, with the build scripts:

    git clone --branch v19.0.2 https://github.com/nmrugg/stockfish.js.git

or download https://github.com/nmrugg/stockfish.js/archive/refs/tags/v19.0.2.zip. Build instructions are in that repository's README. The compiled package itself is at https://registry.npmjs.org/stockfish/-/stockfish-19.0.2.tgz.

If those links stop working, open an issue at https://github.com/HaronKhalid/xhess/issues and the source will be provided.

The engine runs as a separate program in its own Web Worker. Xhess talks to it only with UCI text commands and does not link it into its own code.

## Source for the other components

`npm ci` in the project root downloads the exact versions listed above (pinned in `package-lock.json`).

## Made for Xhess (MIT, not third-party)

| Asset | How it was made |
| --- | --- |
| Piece sets, 2D | Drawn by `design/art2d/draw.py` |
| Piece sets, 3D, board textures, bot portraits | Modelled and rendered by the scripts in `design/3d` |
| Icons and logo | Hand-written SVG in `src/components/Icon.tsx` and `src/App.tsx` |
| Sounds | Synthesised in the browser by `src/lib/sound.ts`; there are no audio files |
| Lessons, coach and bot text | Written for Xhess in `src/lib` |

Xhess is not affiliated with Chess.com, Lichess or the Stockfish project.

# Xhess

**Free, unlimited chess in your browser.** Play 47 characters, analyse with Stockfish, review your games with a coach, solve puzzles and learn. No account, no server, no tracking: everything runs on your own device.

### ▶ [Play it at haronkhalid.github.io/xhess](https://haronkhalid.github.io/xhess/)

[![Test and deploy](https://github.com/HaronKhalid/xhess/actions/workflows/deploy.yml/badge.svg)](https://github.com/HaronKhalid/xhess/actions/workflows/deploy.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-b5304f)
![React 19](https://img.shields.io/badge/React-19-149eca)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Engine](https://img.shields.io/badge/engine-Stockfish%2019%20(WASM)-6b8f71)

## Screenshots

### Phone

| Home | Game | Game review | Puzzles |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/mobile-home.webp" width="200" alt="Home screen"> | <img src="docs/screenshots/mobile-game.webp" width="200" alt="Game against a bot"> | <img src="docs/screenshots/mobile-coach.webp" width="200" alt="Move-by-move review with the coach"> | <img src="docs/screenshots/mobile-puzzle.webp" width="200" alt="Puzzle solving"> |
| **Analysis** | **Opening explorer** | **Progress** | **Play bots** |
| <img src="docs/screenshots/mobile-analysis.webp" width="200" alt="Analysis with engine lines"> | <img src="docs/screenshots/mobile-explorer.webp" width="200" alt="Opening explorer"> | <img src="docs/screenshots/mobile-progress.webp" width="200" alt="Progress and activity"> | <img src="docs/screenshots/mobile-bots.webp" width="200" alt="Bot picker"> |

### Desktop

| Analysis | Game review |
| :---: | :---: |
| <img src="docs/screenshots/web-analysis.webp" width="420" alt="Analysis board on desktop"> | <img src="docs/screenshots/web-coach.webp" width="420" alt="Game review on desktop"> |
| **Game** | **Opening explorer** |
| <img src="docs/screenshots/web-game.webp" width="420" alt="Game on desktop"> | <img src="docs/screenshots/web-explorer.webp" width="420" alt="Opening explorer on desktop"> |
| **Board editor** | **Progress** |
| <img src="docs/screenshots/web-editor.webp" width="420" alt="Board editor"> | <img src="docs/screenshots/web-progress.webp" width="420" alt="Progress screen"> |

*Screenshots use made-up demo data.*

## Features

| Area | What you get |
| --- | --- |
| **Play** | 47 characters from first-timer to full Stockfish, bullet to classical or your own clock, take-back, hints, a coach who comments as you play |
| **Friends on one device** | Pass and play with named, saved opponents and a head-to-head score |
| **Analyse** | Three engine lines, evaluation bar, variations, full game report from any line |
| **Review** | Every move labelled, accuracy for both sides, evaluation graph, retry your mistakes |
| **Openings** | Explorer over the named openings, with your own results on each move |
| **Set up** | Board editor with FEN in and out; analyse it or play from it |
| **PGN** | Import files with many games, variations and comments; export one game or your library |
| **Puzzles** | 29,500 rated puzzles by theme, a score with levels, an Elo puzzle rating, streaks and a profile, daily puzzle, rush, battles against bots |
| **Learn** | 81 lessons (rules, mates, tactics, openings, gambits, traps, planning, endgames) and endgame exercises |
| **Voice** | Welcome by name, lessons and endgames read aloud, a talking coach; mute any time |
| **Progress** | Rating graphs, activity calendar, recommendations from your own games, achievements |
| **Your data** | Stays in your browser; save and restore a backup file |

## Architecture

Xhess is a **static single-page app**. GitHub Pages only hands out files; all the chess happens in the browser.

```mermaid
flowchart LR
    subgraph Host["GitHub Pages (static files only)"]
        A["App bundle<br/>HTML, JS, CSS"]
        D["Data<br/>puzzles, openings, classics"]
        E["Stockfish<br/>JS + WASM"]
    end
    subgraph Browser
        subgraph Main["Main thread"]
            UI["Screens and components<br/>src/screens, src/components"]
            LIB["Chess logic<br/>src/lib + chess.js"]
            ST["Stores<br/>useSyncExternalStore"]
        end
        W["Web Worker<br/>Stockfish engine"]
        LS[("localStorage<br/>settings, progress, open boards")]
        DB[("IndexedDB<br/>saved games, via Dexie")]
    end
    A --> UI
    D -- "fetched when needed" --> LIB
    E --> W
    UI <--> LIB
    UI <--> ST
    ST <--> LS
    LIB <--> DB
    LIB <-- "UCI text messages" --> W
```

### Layers

| Layer | Where | Responsibility |
| --- | --- | --- |
| Screens | [`src/screens`](src/screens) | One file per page; chosen by the URL hash (`#analysis`, `#lesson/fork`) |
| Components | [`src/components`](src/components) | Board, clocks, move list, evaluation bar, dialogs, phone layout |
| Logic | [`src/lib`](src/lib) | Plain TypeScript with no interface code, so it can be unit tested |
| Styles | [`src/styles`](src/styles) | Hand-written CSS; every colour and size is a token in `tokens.css` |
| Data | [`public`](public) | Engine, piece sets, boards, fonts, puzzles, openings |

**Routing** is a small hash router ([`route.ts`](src/lib/route.ts)), so deep links work on static hosting. **State** lives in tiny persisted stores ([`store.ts`](src/lib/store.ts)) read with React's `useSyncExternalStore`; there is no state library. **Phones** get their own full-width board layout ([`Focus.tsx`](src/components/Focus.tsx)).

### A game move, end to end

```mermaid
sequenceDiagram
    actor You
    participant Board
    participant Game as LiveGame
    participant Rules as chess.js
    participant Engine as engine.ts
    participant SF as Stockfish worker
    You->>Board: drag or tap a move
    Board->>Game: onMove("e2e4")
    Game->>Rules: is it legal? has the game ended?
    Game->>Game: update clock, save to localStorage
    Game->>Engine: run(position, bot limits)
    Engine->>SF: position ... / go ...
    SF-->>Engine: info lines, then bestmove
    Engine-->>Game: candidate moves
    Game->>Board: bot plays its reply
    Note over Game: when the game ends it is stored in IndexedDB
```

## How the engine works

Xhess uses [Stockfish.js 19](https://github.com/nmrugg/stockfish.js), the *lite, single-threaded* WebAssembly build (about 1.9 MB, cached by the browser after the first load). Single-threaded matters: it needs no special server headers, so it runs on GitHub Pages and on phones.

[`engine.ts`](src/lib/engine.ts) is the only file that talks to it:

1. **Start** on first use: create a Web Worker, send `uci`, wait for `readyok` (20 s limit, with a blob-URL fallback for strict browsers).
2. **Queue** jobs so only one search runs at a time.
3. **Search**: set options, send `position ...` and `go depth N` or `go movetime N`.
4. **Stream** each `info` line back to the screen (scores are converted to White's point of view).
5. **Cancel** with `stop` as soon as you move on, so the interface never waits on an old search.

The board never freezes because the search runs off the main thread. **Rules are not the engine's job:** legality, check, castling, en passant, promotion and draws come from [chess.js](https://github.com/jhlywa/chess.js).

| Used for | Search |
| --- | --- |
| Analysis board | depth 14, 18 or 22, three lines |
| Game review | depth 14, two lines, every position |
| Coach while you play | depth 12 |
| Draw offers | depth 10 |

### The bots

There are 47 characters rated from 150 to 3000, plus **Echo**, who plays at your own rating, and an **Engine** whose strength you set with a slider. A weak bot that simply searches less still plays strangely, so strength is built in three ways:

| Rating | How it chooses a move |
| --- | --- |
| Under 1320 | Shallow search, samples from several candidates and sometimes plays a random move |
| 1320 to 2899 | Stockfish's `UCI_Elo` limiter, with more time as the rating rises |
| 2900 and up | No limit |

"Sampling" means: the better a candidate move, the more likely it is picked, so mistakes look human.

**Personality** changes the moves, not just the talk. A bot may favour attacks, trades, pawn pushes, knights, bishops, the early queen, checks or king safety, and many follow their own openings. Stronger bots only take the move they like when it is about as good as the engine's first choice. The ratings are estimates, not measured.

Winning earns up to three crowns: three without help, fewer with hints or take-backs. A game with help does not change your rating.

## Time controls and scoring

| Pace | Presets (minutes + seconds per move) |
| --- | --- |
| Bullet | 1+0, 1+1, 2+1 |
| Blitz | 3+0, 3+2, 5+0, 5+3 |
| Rapid | 10+0, 10+5, 15+10, 30+0 |
| Classical | 60+0, 90+30 |
| Custom | 0.25 to 180 minutes, 0 to 60 seconds |

Each pace has its own game rating, plus one overall. They count games against bots, pass-and-play games where one player has your name from Settings, and imported games with your name in them. People have no set strength, so each named opponent gets a rating of their own; an imported game uses the ratings written in it when it has them. Puzzles move a separate Elo rating: it goes up when you solve and down when you miss, by more when the result is a surprise, and faster for your first 20. A solve with a hint gains nothing.

### How game review works

```mermaid
flowchart TD
    G["Game moves"] --> E["Evaluate every position<br/>depth 14, best two moves"]
    E --> W["Turn each score into a win chance, 0 to 100"]
    W --> D["Drop = win chance before − after"]
    D --> L["Label the move"]
    D --> A["Accuracy per move, then per game and phase"]
    L --> T["Name the mistake: hung piece, missed tactic,<br/>missed or allowed mate, endgame slip"]
    T --> P["Recommendations: puzzles and lessons to practise"]
```

Win chance uses the curve [Lichess publishes](https://lichess.org/page/accuracy): `50 + 50 × (2 / (1 + e^(−0.00368208 × centipawns)) − 1)`.

| Label | Rule (drop in win chance) |
| --- | --- |
| Book | Still inside a named opening, drop under 10 |
| Brilliant | A sound piece sacrifice that is best or excellent |
| Great | The one good move: at least 15 better than the second |
| Best | The engine's first choice |
| Excellent / Good | Under 2 / under 5 |
| Inaccuracy / Mistake / Blunder | 5 or more / 10 or more / 20 or more |
| Miss | The opponent slipped and you let them off |

These are Xhess's own rules; numbers will not match other sites exactly.

## Voice

Speech uses the device's own voice through the browser's Web Speech API, so it is free and adds no downloads. To use recorded audio instead, run `node tools/voicelines.mjs`, record the sentences in `voice-lines.csv`, save them in `public/voice` under the listed file names and rebuild. A sentence without a recording still uses the device voice.

## Android app

The same code runs as an Android app (Android 8 or newer), wrapped with [Capacitor](https://capacitorjs.com). Everything is inside the APK, so it works with no connection. Tagged versions are on the [releases page](https://github.com/HaronKhalid/xhess/releases); the latest build of every push is attached to its run under Actions.

[The Android workflow](.github/workflows/android.yml) builds an APK on every push to `main`, and publishes it as a release for every tag starting with `v`. To build it yourself you need JDK 21 and the Android SDK:

```bash
npm run android                          # web build, copied into android/
cd android && ./gradlew assembleDebug    # app/build/outputs/apk/debug/
```

For a release that installs over earlier ones, sign it with your own key. Add two repository secrets, `ANDROID_KEYSTORE_BASE64` (the keystore file in base64, key alias `xhess`) and `ANDROID_KEYSTORE_PASSWORD`. Without them the workflow makes a test build.

The app keeps its own data, separate from the website. Use *Settings → Save a backup* to move between them.

## Data and storage

| What | Where | Notes |
| --- | --- | --- |
| Finished and imported games | IndexedDB | Room for thousands, with their evaluations |
| Settings, profile, ratings, progress | localStorage (`xhess.*`) | Damaged values are dropped field by field instead of breaking a screen |
| Puzzles, openings, classic games | `public/*.json` | Fetched only when a screen needs them |

Nothing is sent anywhere. **Clearing your browser data deletes your games**, so use *Settings → Save a backup* to keep a copy or move to another device.

## Development

Use Node.js 24, the version the deployment uses.

```bash
npm install
npm run dev      # start locally
npm test         # unit tests
npm run build    # type check, then a static site in dist/
npm run preview  # serve the built site
```

### Tests

[Vitest](https://vitest.dev) covers the logic in `src/lib`: legal move counts (perft) on standard test positions, special moves and draws, PGN, FEN checks, review labels, training, saved-data recovery and backups.

### Deployment

Every push to `main` runs [the workflow](.github/workflows/deploy.yml): install, test, build, publish to GitHub Pages. A failing test stops the release.

### Project layout

```
src/
  screens/        one file per page
  components/     board and shared interface pieces
  lib/            engine, rules helpers, review, bots, PGN, storage, tests
  styles/         tokens and stylesheets
public/
  engine/         Stockfish (GPL-3.0, unmodified)
  pieces/ boards/ bots/ fonts/
  *.json          puzzles, openings, explorer tree, classic games
android/          the Android app project
design/           scripts that draw the 2D pieces and render the 3D ones (Blender)
tools/            rebuild the puzzle parts, openings.json and explorer.json from Lichess data
3rd-party-licenses/
docs/screenshots/
```

Lessons and endgame exercises are in [`src/lib/lessons.ts`](src/lib/lessons.ts). Each piece set is one picture per style in `public/pieces` (columns K Q R B N P, White above Black), listed in `src/components/pieces.tsx`.

## Not built yet

Online play with a friend, battles between people and a worldwide leaderboard all need a server and accounts. Until then the leaderboard shows records from your own device and battle bots are simulated from their level. The website needs a connection to load; only the Android app works offline. There is no iPhone app.

## Licence

Xhess's own code, artwork and lessons are **[MIT](LICENSE)**, © 2026 Haron Khalid.

Third-party parts keep their own licences. The chess engine, Stockfish.js, is **GPL-3.0**; it is shipped unmodified and runs as a separate program. Puzzles and opening names are CC0 from Lichess, chess.js is BSD-2-Clause, Dexie is Apache-2.0, React is MIT, and the fonts are under the SIL Open Font License. Full texts and how to get the engine's source are in [3rd-party-licenses](3rd-party-licenses/README.md).

Xhess is not affiliated with Chess.com, Lichess or the Stockfish project.

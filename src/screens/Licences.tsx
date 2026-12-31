import { Icon } from '../components/Icon';
import { go } from '../lib/route';

const DIR = '3rd-party-licenses/';
const ROWS: [name: string, licence: string, files: string[], source: string][] = [
  ['Stockfish 19 and Stockfish.js 19.0.2 (chess engine)', 'GPL-3.0', ['stockfish-GPL-3.0.txt'], 'https://github.com/nmrugg/stockfish.js/tree/v19.0.2'],
  ['chess.js 1.4.0', 'BSD-2-Clause', ['chess.js-BSD-2-Clause.txt'], 'https://github.com/jhlywa/chess.js'],
  ['Dexie.js 4.4.7', 'Apache-2.0', ['dexie-Apache-2.0.txt', 'dexie-NOTICE.txt'], 'https://github.com/dexie/Dexie.js'],
  ['React, React DOM and Scheduler', 'MIT', ['react-MIT.txt', 'react-dom-MIT.txt', 'scheduler-MIT.txt'], 'https://github.com/facebook/react'],
  ['Capacitor and its text-to-speech plugin (Android app)', 'MIT', ['capacitor-MIT.txt', 'capacitor-text-to-speech-MIT.txt'], 'https://github.com/ionic-team/capacitor'],
  ['Vite runtime helper', 'MIT', ['vite-MIT.txt'], 'https://github.com/vitejs/vite'],
  ['Inter font', 'SIL Open Font License 1.1', ['inter-OFL.txt'], 'https://github.com/rsms/inter'],
  ['Newsreader font', 'SIL Open Font License 1.1', ['newsreader-OFL.txt'], 'https://github.com/productiontype/Newsreader'],
  ['Lichess puzzles and opening names', 'CC0 1.0', ['lichess-data-CC0-1.0.txt'], 'https://database.lichess.org/'],
];
const label = (f: string) => (f.endsWith('NOTICE.txt') ? 'Notice' : 'Licence text');

export function Licences() {
  return (
    <main className="page licences" id="main">
      <header className="page-head"><button className="iconbtn" aria-label="Back" onClick={() => go('preferences')}><Icon name="prev" /></button><h1>Licences</h1></header>
      <section className="card"><h2>Xhess</h2><p>Xhess’s own code, artwork and lessons are MIT licensed, copyright © 2026 Haron Khalid.</p>
        <p><a href="LICENSE.txt" target="_blank" rel="noreferrer">MIT licence</a> · <a href="https://github.com/HaronKhalid/xhess" target="_blank" rel="noreferrer">Source code</a></p></section>
      <section className="card"><h2>Third-party software and data</h2><p>These keep their own licences.</p>
        <ul className="notices">{ROWS.map(([name, licence, files, source]) => <li key={name}><b>{name}</b><small>{licence}</small>
          <span>{files.map((f) => <a key={f} href={DIR + f} target="_blank" rel="noreferrer">{label(f)}</a>)}<a href={source} target="_blank" rel="noreferrer">Source</a></span></li>)}</ul>
        <p><a href={DIR + 'README.md'} target="_blank" rel="noreferrer">Full notices, and how to get the engine’s source code</a></p>
        <p className="hint-text">Xhess is not affiliated with Chess.com, Lichess or the Stockfish project.</p></section>
    </main>
  );
}

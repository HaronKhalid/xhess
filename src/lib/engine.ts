import type { Color, EngineLine, GameRecord, PositionEval } from './types';
import { Chess } from 'chess.js';
import { parseInfo } from './uci';
import { splitUci, START_FEN } from './tree';

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'error';
export interface EngineJob {
  fen: string;
  /** The game so far, so the engine can see draws by repetition. */
  history?: { startFen?: string; moves: string[] };
  /** The UCI limit, for example "depth 14" or "movetime 500". */
  limit: string;
  multipv?: number;
  elo?: number;
  signal?: AbortSignal;
  onLines?: (lines: EngineLine[], info: { depth: number; nps: number }) => void;
}
export interface EngineResult { best: string | null; lines: EngineLine[]; cancelled: boolean }

const FILE = 'engine/stockfish-19-lite-single';

/** Talks UCI to Stockfish in a Web Worker. Jobs run one at a time, in order. */
class Engine {
  status: EngineStatus = 'idle';
  private worker: Worker | null = null;
  private boot: Promise<void> | null = null;
  private tail: Promise<unknown> = Promise.resolve();
  private listener: (line: string) => void = () => {};
  private subs = new Set<() => void>();

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  getStatus = () => this.status;
  private set(s: EngineStatus) { this.status = s; this.subs.forEach((f) => f()); }

  start(): Promise<void> {
    if (this.boot) return this.boot;
    this.set('loading');
    const js = new URL(FILE + '.js', document.baseURI).href;
    const wasm = new URL(FILE + '.wasm', document.baseURI).href;
    this.boot = this.tryWorker(() => new Worker(js))
      // Some sandboxed frames refuse a worker from a URL but allow one from a blob.
      .catch(async () => {
        const code = await (await fetch(js)).text();
        const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
        return this.tryWorker(() => new Worker(url + '#' + encodeURIComponent(wasm)));
      })
      .then(() => this.set('ready'), (e) => { this.boot = null; this.set('error'); throw e; });
    return this.boot;
  }

  private tryWorker(make: () => Worker): Promise<void> {
    return new Promise((resolve, reject) => {
      let w: Worker;
      try { w = make(); } catch (e) { reject(e); return; }
      const fail = (e: unknown) => { clearTimeout(t); w.terminate(); reject(e instanceof Error ? e : new Error('The engine could not start.')); };
      const t = setTimeout(() => fail(new Error('The engine took too long to start.')), 20000);
      w.onerror = fail;
      w.onmessage = (e) => {
        const line = String(e.data);
        if (line === 'uciok') w.postMessage('isready');
        else if (line === 'readyok') {
          clearTimeout(t);
          this.worker = w;
          w.onmessage = (m) => String(m.data).split('\n').forEach((l) => this.listener(l));
          w.onerror = () => { this.worker = null; this.boot = null; this.set('error'); this.listener('bestmove (none)'); };
          resolve();
        }
      };
      w.postMessage('uci');
    });
  }

  run(job: EngineJob): Promise<EngineResult> {
    const next = this.tail.then(() => this.exec(job));
    this.tail = next.catch(() => {});
    return next;
  }

  private async exec(job: EngineJob): Promise<EngineResult> {
    const none = { best: null, lines: [], cancelled: true };
    if (job.signal?.aborted) return none;
    await this.start();
    if (job.signal?.aborted) return none;
    const post = (s: string) => this.worker?.postMessage(s);
    const turn = job.fen.split(' ')[1] as Color;
    const lines: EngineLine[] = [];
    post('setoption name UCI_LimitStrength value ' + (job.elo ? 'true' : 'false'));
    if (job.elo) post('setoption name UCI_Elo value ' + job.elo);
    post('setoption name MultiPV value ' + (job.multipv ?? 1));
    const h = job.history;
    post(h?.moves.length ? `position fen ${h.startFen || START_FEN} moves ${h.moves.join(' ')}` : 'position fen ' + job.fen);
    return new Promise((resolve) => {
      const stop = () => post('stop');
      job.signal?.addEventListener('abort', stop, { once: true });
      this.listener = (l) => {
        const i = parseInfo(l, turn);
        if (i) {
          lines[i.rank - 1] = { rank: i.rank, depth: i.depth, score: i.score, pv: i.pv };
          if (!job.signal?.aborted) job.onLines?.(lines.filter(Boolean), { depth: i.depth, nps: i.nps });
        } else if (l.startsWith('bestmove')) {
          this.listener = () => {};
          job.signal?.removeEventListener('abort', stop);
          const best = l.split(' ')[1];
          resolve({ best: best === '(none)' ? null : best, lines: lines.filter(Boolean), cancelled: !!job.signal?.aborted });
        }
      };
      post('go ' + job.limit);
    });
  }
}
export const engine = new Engine();

/** Evaluates every position of a game for the review. */
export async function evaluateGame(g: Pick<GameRecord, 'moves' | 'startFen'>, onProgress: (done: number, total: number) => void, signal: AbortSignal): Promise<PositionEval[] | null> {
  const chess = new Chess(g.startFen || START_FEN);
  const out: PositionEval[] = [];
  for (let i = 0; i <= g.moves.length; i++) {
    if (chess.isCheckmate()) out.push({ score: { mate: chess.turn() === 'w' ? -999 : 999 }, pv: [] });
    else if (chess.isGameOver()) out.push({ score: { cp: 0 }, pv: [] });
    else {
      const r = await engine.run({ fen: chess.fen(), history: { startFen: g.startFen, moves: g.moves.slice(0, i) }, limit: 'depth 14', multipv: 2, signal });
      if (signal.aborted) return null;
      if (!r.lines.length) throw new Error('The engine stopped answering.');
      const [a, b] = r.lines;
      out.push({ score: a.score, best: a.pv[0], pv: a.pv.slice(0, 6), ...(b ? { second: b.score } : {}) });
    }
    onProgress(i + 1, g.moves.length + 1);
    if (i < g.moves.length) chess.move(splitUci(g.moves[i]));
  }
  return out;
}

export function pvToSan(fen: string, pv: string[], max = 10): string[] {
  const c = new Chess(fen), out: string[] = [];
  for (const u of pv.slice(0, max)) { try { out.push(c.move(splitUci(u)).san); } catch { break; } }
  return out;
}

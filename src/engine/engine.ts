import { replay, START, turnOf } from '../core/moves'
import { type EngineLine, parseInfo } from './uci'

export interface SearchOptions {
  startFen?: string
  moves?: string[]
  depth?: number
  movetime?: number
  multipv?: number
  elo?: number | null
  skill?: number
  signal?: AbortSignal
  onLines?: (lines: EngineLine[]) => void
}
export interface SearchResult { best: string | null; lines: EngineLine[] }

const aborted = () => new DOMException('Search cancelled', 'AbortError')
export const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

/** One Stockfish worker. Searches are queued because UCI allows one at a time. */
export class Engine {
  private worker: Worker
  private queue: Promise<unknown>
  private onLine: (line: string) => void = () => {}
  private onFail: (e: Error) => void = () => {}
  private failure: Error | null = null
  private options = new Map<string, string>()

  constructor() {
    this.worker = new Worker(new URL('engine/stockfish-19-lite-single.js', document.baseURI))
    this.worker.onmessage = (e) => String(e.data).split('\n').forEach((l) => this.onLine(l.trim()))
    this.worker.onerror = () => {
      this.failure = new Error('The chess engine could not start. Reload the page to try again.')
      this.onFail(this.failure)
    }
    this.queue = this.exchange(() => this.worker.postMessage('uci'), (l) => l === 'uciok')
    this.queue.catch(() => {})
  }

  search(o: SearchOptions): Promise<SearchResult> {
    const run = this.queue.then(() => this.run(o))
    this.queue = run.catch(() => {})
    return run
  }

  private exchange(start: () => void, done: (line: string) => boolean): Promise<string> {
    return new Promise((resolve, reject) => {
      if (this.failure) return reject(this.failure)
      this.onFail = reject
      this.onLine = (l) => { if (done(l)) resolve(l) }
      start()
    })
  }

  private option(name: string, value: string | number | boolean) {
    const v = String(value)
    if (this.options.get(name) === v) return
    this.options.set(name, v)
    this.worker.postMessage(`setoption name ${name} value ${v}`)
  }

  private async run(o: SearchOptions): Promise<SearchResult> {
    if (o.signal?.aborted) throw aborted()
    const { startFen = START, moves = [] } = o
    const turn = turnOf(replay(moves, startFen).fen())
    this.option('MultiPV', o.multipv ?? 1)
    this.option('Skill Level', o.skill ?? 20)
    this.option('UCI_LimitStrength', !!o.elo)
    if (o.elo) this.option('UCI_Elo', o.elo)

    const byRank = new Map<number, EngineLine>()
    const lines = () => [...byRank.values()].sort((a, b) => a.rank - b.rank)
    const stop = () => this.worker.postMessage('stop')
    o.signal?.addEventListener('abort', stop)
    try {
      const reply = await this.exchange(() => {
        this.worker.postMessage(`position fen ${startFen}${moves.length ? ` moves ${moves.join(' ')}` : ''}`)
        const limits = [o.depth && `depth ${o.depth}`, o.movetime && `movetime ${o.movetime}`].filter(Boolean)
        this.worker.postMessage(`go ${limits.join(' ') || 'depth 14'}`)
      }, (l) => {
        const info = parseInfo(l, turn)
        if (info) {
          byRank.set(info.rank, info)
          if (!o.signal?.aborted) o.onLines?.(lines())
        }
        return l.startsWith('bestmove')
      })
      if (o.signal?.aborted) throw aborted()
      const best = reply.split(/\s+/)[1]
      return { best: !best || best === '(none)' ? null : best, lines: lines() }
    } finally {
      o.signal?.removeEventListener('abort', stop)
    }
  }
}

const engines = new Map<string, Engine>()
/** Play, live analysis and review each get their own worker, created on first use. */
export function engineFor(role: 'bot' | 'live' | 'review'): Engine {
  let e = engines.get(role)
  if (!e) engines.set(role, (e = new Engine()))
  return e
}

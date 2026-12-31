import { Chess } from 'chess.js';
import type { GameNode, GameRecord, GameTree, Result } from './types';
import { mainline, newTree, START_FEN, treeFromMoves } from './tree';

export interface ParsedPgn { headers: Record<string, string>; tree: GameTree; result: Result }

/** Reads one PGN game, including nested variations and comments. Throws a readable error. */
export function parsePgn(text: string): ParsedPgn {
  const headers: Record<string, string> = {};
  // A byte-order mark and lines starting with % are allowed by the standard and carry nothing.
  const body = text.replace(/^\uFEFF/, '').replace(/^%.*$/gm, '').replace(/^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm, (_, k, v) => { headers[k] = v.replace(/\\(.)/g, '$1'); return ''; });
  // Comments are matched before rest-of-line ones, so a semicolon inside braces stays part of its comment.
  const tokens = body.match(/\{[^}]*\}|;[^\n]*|\(|\)|\$\d+|1-0|0-1|1\/2-1\/2|\*|[^\s(){};]+/g) || [];
  const tree = newTree(headers.FEN || START_FEN);
  let result: Result = (headers.Result as Result) || '*';
  let at: GameNode = tree.nodes.n0;
  const stack: GameNode[] = [];
  for (const raw of tokens) {
    // Clock and engine tags such as [%clk 0:03:00] are for programs, not readers.
    if (raw[0] === '{') { const note = raw.slice(1, -1).replace(/\[%[^\]]*\]/g, '').trim(); if (note) at.comment = note; continue; }
    if (raw[0] === ';') continue;
    if (raw === '(') { stack.push(at); if (at.parent) at = tree.nodes[at.parent]; continue; }
    if (raw === ')') { at = stack.pop() || at; continue; }
    if (raw[0] === '$') continue;
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(raw)) { if (!stack.length) result = raw as Result; continue; }
    let san = raw.replace(/^\d+\.+|^\.+/, '').replace(/[!?]+$/, '');
    if (!san || /^(e\.p\.|\+-|-\+|=|\+=|=\+)$/.test(san)) continue;
    // Some programs write castling with zeros.
    san = san.replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O');
    const chess = new Chess(at.fen);
    let move;
    try { move = chess.move(san); } catch {
      throw new Error(`Move ${Math.floor(at.ply / 2) + 1}${at.ply % 2 ? '…' : '.'} "${san.slice(0, 12)}" isn't legal in that position.`);
    }
    const seen = at.children.find((c) => tree.nodes[c].uci === move.lan);
    if (seen) { at = tree.nodes[seen]; continue; }
    const id = 'n' + tree.seq++;
    tree.nodes[id] = { id, parent: at.id, children: [], ply: at.ply + 1, fen: chess.fen(), san: move.san, uci: move.lan };
    at.children.push(id);
    at = tree.nodes[id];
  }
  if (!tree.nodes.n0.children.length) throw new Error('No moves found. Paste a PGN such as "1. e4 e5 2. Nf3 Nc6".');
  return { headers, tree, result };
}

export function toPgn(tree: GameTree, headers: Record<string, string>, result: Result): string {
  const num = (n: GameNode, force: boolean) => (n.ply % 2 ? `${(n.ply + 1) / 2}. ` : force ? `${n.ply / 2}... ` : '');
  const walk = (id: string, force: boolean): string => {
    const kids = tree.nodes[id].children;
    if (!kids.length) return '';
    const [main, ...alts] = kids.map((k) => tree.nodes[k]);
    let s = num(main, force) + main.san;
    for (const a of alts) s += ` (${num(a, true)}${a.san}${rest(a.id, false)})`;
    return s + rest(main.id, alts.length > 0);
  };
  const rest = (id: string, force: boolean) => { const r = walk(id, force); return r ? ' ' + r : ''; };
  const root = tree.nodes[tree.root].fen;
  const h = { Event: 'Xhess game', Site: 'Xhess', ...headers, Result: result, ...(root !== START_FEN ? { SetUp: '1', FEN: root } : {}) };
  return Object.entries(h).map(([k, v]) => `[${k} "${v.replace(/["\\]/g, '\\$&')}"]`).join('\n') + '\n\n' + walk(tree.root, true) + ' ' + result + '\n';
}

/** Splits a file of several games. A new game starts at a header block that follows moves. */
export function splitGames(text: string): string[] {
  const out: string[] = [];
  let cur: string[] = [], moved = false;
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const header = /^\s*\[\w+\s+"/.test(line);
    if (header && moved) { out.push(cur.join('\n')); cur = []; moved = false; }
    else if (!header && line.trim()) moved = true;
    cur.push(line);
  }
  out.push(cur.join('\n'));
  return out.filter((g) => g.trim());
}

/** What a PGN header block says about the clock and the players' ratings. */
export function detailsOf(h: Record<string, string>): { timeControl: string; elo?: { w?: number; b?: number } } {
  const tc = /^(\d+)(?:\+(\d+))?$/.exec(h.TimeControl || '');
  const num = (v?: string) => (v && Number(v) >= 100 && Number(v) <= 4000 ? Number(v) : undefined), w = num(h.WhiteElo), b = num(h.BlackElo);
  return { timeControl: tc ? `${+tc[1] / 60}+${tc[2] || 0}` : 'none', ...(w || b ? { elo: { w, b } } : {}) };
}

/** A saved game as PGN. */
export function gameToPgn(g: GameRecord): string {
  const d = new Date(g.date), two = (n: number) => String(n).padStart(2, '0');
  const tc = /^(\d+(?:\.\d+)?)\+(\d+)$/.exec(g.timeControl);
  return toPgn(treeFromMoves(g.moves, g.startFen), {
    Date: `${d.getUTCFullYear()}.${two(d.getUTCMonth() + 1)}.${two(d.getUTCDate())}`, White: g.white, Black: g.black,
    ...(tc ? { TimeControl: `${+tc[1] * 60}+${tc[2]}` } : {}), ...(g.reason ? { Termination: g.reason } : {}),
  }, g.result);
}

export const movesOf = (tree: GameTree) => mainline(tree).slice(1).map((n) => n.uci);

import { Chess } from 'chess.js';
import type { GameNode, GameTree, Result } from './types';
import { mainline, newTree, START_FEN } from './tree';

export interface ParsedPgn { headers: Record<string, string>; tree: GameTree; result: Result }

/** Reads one PGN game, including nested variations and comments. Throws a readable error. */
export function parsePgn(text: string): ParsedPgn {
  const headers: Record<string, string> = {};
  const body = text.replace(/^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm, (_, k, v) => { headers[k] = v.replace(/\\(.)/g, '$1'); return ''; });
  const tokens = body.replace(/;[^\n]*/g, '').match(/\{[^}]*\}|\(|\)|\$\d+|1-0|0-1|1\/2-1\/2|\*|[^\s(){}]+/g) || [];
  const tree = newTree(headers.FEN || START_FEN);
  let result: Result = (headers.Result as Result) || '*';
  let at: GameNode = tree.nodes.n0;
  const stack: GameNode[] = [];
  for (const raw of tokens) {
    if (raw[0] === '{') { at.comment = raw.slice(1, -1).trim(); continue; }
    if (raw === '(') { stack.push(at); if (at.parent) at = tree.nodes[at.parent]; continue; }
    if (raw === ')') { at = stack.pop() || at; continue; }
    if (raw[0] === '$') continue;
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(raw)) { if (!stack.length) result = raw as Result; continue; }
    const san = raw.replace(/^\d+\.+/, '').replace(/[!?]+$/, '');
    if (!san) continue;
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

export const movesOf = (tree: GameTree) => mainline(tree).slice(1).map((n) => n.uci);

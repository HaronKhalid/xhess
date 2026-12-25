import { Chess } from 'chess.js';
import type { GameNode, GameTree } from './types';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function newTree(fen = START_FEN): GameTree {
  const f = fen.split(' ');
  const ply = (Number(f[5] || 1) - 1) * 2 + (f[1] === 'b' ? 1 : 0);
  return { root: 'n0', seq: 1, nodes: { n0: { id: 'n0', parent: null, children: [], ply, fen, san: '', uci: '' } } };
}

export const splitUci = (uci: string) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

/** Adds a move after `parent`. Returns the same node if that move is already there. */
export function addMove(tree: GameTree, parent: string, uci: string): { tree: GameTree; id: string } | null {
  const node = tree.nodes[parent];
  const seen = node.children.find((c) => tree.nodes[c].uci === uci);
  if (seen) return { tree, id: seen };
  const chess = new Chess(node.fen);
  let move;
  try { move = chess.move(splitUci(uci)); } catch { return null; }
  const id = 'n' + tree.seq;
  const child: GameNode = { id, parent, children: [], ply: node.ply + 1, fen: chess.fen(), san: move.san, uci: move.lan };
  return {
    id,
    tree: {
      ...tree,
      seq: tree.seq + 1,
      nodes: { ...tree.nodes, [parent]: { ...node, children: [...node.children, id] }, [id]: child },
    },
  };
}

export function treeFromMoves(moves: string[], fen = START_FEN): GameTree {
  // Built in one pass, so a long game does not copy the node map for every move.
  const tree = newTree(fen);
  const chess = new Chess(fen);
  let parent = tree.nodes.n0;
  for (const uci of moves) {
    const m = chess.move(splitUci(uci));
    const id = 'n' + tree.seq++;
    const node: GameNode = { id, parent: parent.id, children: [], ply: parent.ply + 1, fen: chess.fen(), san: m.san, uci: m.lan };
    parent.children.push(id);
    tree.nodes[id] = node;
    parent = node;
  }
  return tree;
}

export function mainline(tree: GameTree): GameNode[] {
  const out = [tree.nodes[tree.root]];
  while (out[out.length - 1].children.length) out.push(tree.nodes[out[out.length - 1].children[0]]);
  return out;
}

export function pathTo(tree: GameTree, id: string): GameNode[] {
  const out: GameNode[] = [];
  for (let n: GameNode | undefined = tree.nodes[id]; n; n = n.parent ? tree.nodes[n.parent] : undefined) out.unshift(n);
  return out;
}

/** The line shown for a node: its ancestors, then the first child all the way down. */
export function lineThrough(tree: GameTree, id: string): GameNode[] {
  const out = pathTo(tree, id);
  while (out[out.length - 1].children.length) out.push(tree.nodes[out[out.length - 1].children[0]]);
  return out;
}

/** Removes a node and everything after it. */
export function prune(tree: GameTree, id: string): GameTree {
  const node = tree.nodes[id];
  if (!node?.parent) return tree;
  const nodes = { ...tree.nodes };
  const drop = (n: string) => { nodes[n].children.forEach(drop); delete nodes[n]; };
  drop(id);
  const p = tree.nodes[node.parent];
  nodes[p.id] = { ...p, children: p.children.filter((c) => c !== id) };
  return { ...tree, nodes };
}

export const isValidFen = (fen: string) => { try { new Chess(fen); return true; } catch { return false; } };

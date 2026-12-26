import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { outcome, outOfTime } from './outcome';

// Move counts published for the standard test positions. A wrong rule anywhere changes them.
const PERFT: [string, string, number, number][] = [
  ['the start', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 4, 197281],
  ['castling and pins', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['en passant', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
  ['promotion', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
  ['a tricky middlegame', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
];
describe('legal moves', () => {
  it.each(PERFT)('are counted exactly from %s', (_, fen, depth, nodes) => { expect(new Chess(fen).perft(depth)).toBe(nodes); }, 60000);
});

const has = (fen: string, move: string) => new Chess(fen).moves().includes(move);
describe('special moves', () => {
  it('castles only when the king neither starts in, passes through nor lands in check', () => {
    expect(has('4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'O-O')).toBe(true);
    // A black rook on the e, f or g file covers the king's square, the one it crosses, or the one it lands on.
    for (const rank of ['k3r3', 'k4r2', 'k5r1']) expect(has(`${rank}/8/8/8/8/8/8/4K2R w K - 0 1`, 'O-O')).toBe(false);
  });
  it('allows en passant only at once, and never when it exposes the king', () => {
    const c = new Chess('4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1'); c.move('d5'); expect(c.moves()).toContain('exd6');
    c.move('Kd2'); c.move('Kf8'); expect(c.moves()).not.toContain('exd6');
    expect(has('8/8/8/K2pP2r/8/8/8/4k3 w - d6 0 1', 'exd6')).toBe(false);
  });
  it('offers all four promotion pieces', () => {
    expect(new Chess('7k/P7/8/8/8/8/8/K7 w - - 0 1').moves()).toEqual(expect.arrayContaining(['a8=Q+', 'a8=R+', 'a8=B', 'a8=N']));
  });
});

describe('draws', () => {
  it('applies the fifty-move rule', () => { expect(outcome(['a1b1'], '7k/8/8/8/8/8/R7/K7 w - - 99 80')?.reason).toBe('the fifty-move rule'); });
  it('lets checkmate beat the fifty-move rule', () => { expect(outcome(['a1a8'], '7k/8/6K1/8/8/8/8/R7 w - - 99 80')?.reason).toBe('checkmate'); });
  it.each(['8/8/4k3/8/8/4K3/8/8', '8/8/4k3/8/8/3BK3/8/8', '8/8/4k3/8/8/3NK3/8/8', '5b2/8/4k3/8/8/4K3/8/2B5'])('calls %s dead', (p) => {
    expect(outcome([], `${p} w - - 0 1`)?.reason).toBe('insufficient material');
  });
  it('counts repetition from a set-up position too', () => {
    const knights = 'g1f3 g8f6 f3g1 f6g8'.split(' ');
    expect(outcome([...knights, ...knights], 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')?.reason).toBe('repetition');
  });
});

describe('running out of time', () => {
  const t = (p: string) => outOfTime([], 'b', `${p} b - - 0 1`).result;
  it('draws against a lone bishop or knight', () => { expect(t('4k3/8/8/8/8/8/8/3NK3')).toBe('1/2-1/2'); expect(t('4k3/8/8/8/8/8/8/3BK3')).toBe('1/2-1/2'); });
  it('loses when a mate is still possible', () => {
    expect(t('4k3/8/8/8/8/8/4P3/4K3')).toBe('1-0');
    expect(t('4k3/8/8/8/8/8/8/2NNK3')).toBe('1-0');
    expect(t('4k3/4p3/8/8/8/8/8/3NK3')).toBe('1-0');
  });
});

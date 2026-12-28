import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { SearchBoard } from './search-board';

/** `depth` hamle sonra kaç farklı oyun olur. Tek bir hamle eksik ya da fazlaysa sayı tutmaz. */
function count(board: SearchBoard, depth: number): number {
  if (depth === 0) return 1;
  let total = 0;
  for (const move of board.moves()) {
    if (!board.play(move)) continue;
    total += count(board, depth - 1);
    board.undo(move);
  }
  return total;
}

/** Kuralların köşe durumları: rok, geçerken alma, terfi, açmaz, çifte şah. */
const positions = [
  ['başlangıç', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 3],
  ['rok ve açmaz', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3],
  ['rok, sıra siyahta', 'r3k2r/8/3Q4/8/8/5q2/8/R3K2R b KQkq - 0 1', 3],
  ['geçerken alma', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4],
  ['geçerken alırken şah açılır', '8/8/8/K2pP2r/8/8/8/4k3 w - d6 0 1', 3],
  ['terfi', 'n1n5/PPPk4/8/8/8/8/4Kppp/5N1N b - - 0 1', 3],
] as const;

describe('SearchBoard', () => {
  it.each(positions)('%s: chess.js ile aynı sayıda oyun üretir', (_, fen, depth) => {
    expect(count(new SearchBoard(fen), depth)).toBe(new Chess(fen).perft(depth));
  });

  it('hamle geri alınınca konum eskisi gibidir', () => {
    for (const [, fen] of positions) {
      const board = new SearchBoard(fen);
      const before = board.position();
      const cells = [...board.cells];
      expect(before).toBe(fen.split(' ').slice(0, 2).join(' '));
      for (const move of board.moves()) if (board.play(move)) board.undo(move);
      expect(board.position()).toBe(before);
      expect([...board.cells]).toEqual(cells);
    }
  });
});

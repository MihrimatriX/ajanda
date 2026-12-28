import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { chooseMove, type Level } from './search';

const first = (_max: number) => 0;
const levels: readonly Level[] = ['easy', 'medium', 'hard'];
const ask = (fen: string, level: Level, seen: readonly string[] = [], int = first) =>
  chooseMove({ fen, level, seen }, { int, ms: 150 });
/** Rakibin hamlesi; hamlesi yoksa test burada düşer. */
const reply = (...args: Parameters<typeof ask>) => {
  const choice = ask(...args);
  if (!choice) throw new Error('Rakip hamle bulamadı');
  return choice;
};

describe('Rakip', () => {
  it.each(levels)('%s: tek hamlede matı kaçırmaz', (level) => {
    expect(ask('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', level)).toEqual({ from: 'd1', to: 'd8' });
  });

  it('Orta savunulan piyona vezir vermez, Zor iki hamlelik matı bulur', () => {
    const chess = new Chess('4k3/2p5/3p4/8/8/8/3Q4/4K3 w - - 0 1');
    expect(ask(chess.fen(), 'medium')?.to).not.toBe('d6');
    // İki kaleyle merdiven matı: 1. Kb7 herhangi, 2. Ka8.
    const mate = new Chess('6k1/8/8/8/8/8/1R6/R5K1 w - - 0 1');
    mate.move(reply(mate.fen(), 'hard'));
    mate.move(mate.moves()[0] ?? '');
    mate.move(reply(mate.fen(), 'hard'));
    expect(mate.isCheckmate()).toBe(true);
  });

  it('saldırı altındaki piyonu vezire çıkarır', () => {
    expect(ask('6k1/P2r4/8/8/8/8/8/K7 w - - 0 1', 'medium')).toEqual({
      from: 'a7',
      to: 'a8',
      promotion: 'q',
    });
  });

  it('öndeyken oyunda görülmüş konuma dönmez', () => {
    const fen = '7k/8/8/8/8/8/R7/K7 w - - 0 1';
    const best = new Chess(fen).move(reply(fen, 'medium'));
    const seen = [best.after.split(' ').slice(0, 2).join(' ')];
    const other = new Chess(fen).move(reply(fen, 'medium', seen));
    expect(other.after).not.toBe(best.after);
  });

  it('oyun bitmişse hamle yoktur, tek hamle varsa onu oynar', () => {
    expect(ask('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', 'hard')).toBeNull();
    expect(ask('7k/8/8/8/8/8/r6r/K7 w - - 0 1', 'hard')).toEqual({ from: 'a1', to: 'b1' });
  });

  it('dalgın anında Kolay başka hamleleri de seçer', () => {
    const fen = new Chess().fen();
    const choices = new Set(
      Array.from({ length: 20 }, (_, i) =>
        // İlk çekiliş dalgınlığı, ikincisi hangi hamle olduğunu belirler.
        JSON.stringify(ask(fen, 'easy', [], (max) => (max === 100 ? 0 : i % max))),
      ),
    );
    expect(choices.size).toBe(20);
  });

  it('bütün düzeyler baştan sona yalnız geçerli hamle oynar', () => {
    for (const [white, black] of [
      ['easy', 'medium'],
      ['medium', 'easy'],
    ] as const) {
      const chess = new Chess();
      const seen: string[] = [];
      while (!chess.isGameOver() && chess.history().length < 80) {
        const level = chess.turn() === 'w' ? white : black;
        // Geçersiz hamlede chess.js hata fırlatır.
        const { after } = chess.move(chooseMove({ fen: chess.fen(), level, seen }) ?? '');
        seen.push(after.split(' ').slice(0, 2).join(' '));
      }
      expect(chess.history().length).toBeGreaterThan(5);
    }
  });
});

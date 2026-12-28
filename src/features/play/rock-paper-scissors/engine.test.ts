import { describe, expect, it } from 'vitest';
import {
  beats,
  compare,
  moves,
  playRound,
  predict,
  resultOf,
  rivalMove,
  scoreOf,
  type Match,
  type Move,
} from './engine';

/** Tohumlu üreteç: aynı tohum hep aynı sayıları verir. */
function seeded(seed: number) {
  let state = seed;
  return (max: number) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % max;
  };
}

const match = (change: Partial<Match> = {}): Match => ({
  rival: 'chance',
  target: 3,
  rounds: [],
  memory: [],
  ...change,
});

describe('kazanma tablosu', () => {
  it.each([
    ['rock', 'rock', 'draw'],
    ['rock', 'paper', 'loss'],
    ['rock', 'scissors', 'win'],
    ['paper', 'rock', 'win'],
    ['paper', 'paper', 'draw'],
    ['paper', 'scissors', 'loss'],
    ['scissors', 'rock', 'loss'],
    ['scissors', 'paper', 'win'],
    ['scissors', 'scissors', 'draw'],
  ] as const)('%s, %s karşısında: %s', (mine, theirs, outcome) => {
    expect(compare(mine, theirs)).toBe(outcome);
  });

  it('dengelidir: her nesne aynı sayıda nesneyi yener ve ona yenilir', () => {
    for (const move of moves) {
      expect(Object.keys(beats[move])).toHaveLength(1);
      expect(moves.filter((rival) => beats[rival][move])).toHaveLength(1);
    }
  });
});

describe('Şans', () => {
  it('10.000 turda üç hamleyi eşit dağıtır, oyuncunun hamlelerine bakmaz', () => {
    const int = seeded(28);
    const counts = { rock: 0, paper: 0, scissors: 0 };
    const memory: Move[] = Array.from({ length: 50 }, () => 'rock');
    for (let i = 0; i < 10_000; i += 1) counts[rivalMove('chance', memory, int)] += 1;
    // Beklenen 3333; standart sapma 47. Dört sapma payı bırakılır.
    for (const count of Object.values(counts))
      expect(Math.abs(count - 10_000 / 3)).toBeLessThan(190);
  });
});

describe('Tahminci', () => {
  /** Oyuncunun kuralına karşı `length` el; her elin sonucu oyuncunun gözünden. */
  const against = (player: (turn: number) => Move, length: number) => {
    const int = seeded(7);
    const memory: Move[] = [];
    return Array.from({ length }, (_, turn) => {
      const theirs = rivalMove('predictor', memory, int);
      const mine = player(turn);
      memory.push(mine);
      return compare(mine, theirs);
    });
  };

  it('hep aynı hamleyi oynayanı ilk elden sonra her elde yener', () => {
    const outcomes = against(() => 'scissors', 100);
    expect(outcomes.slice(1).every((outcome) => outcome === 'loss')).toBe(true);
  });

  it('sırayla oynayanın düzenini bir turda çözer', () => {
    const outcomes = against((turn) => moves[turn % 3]!, 100);
    expect(outcomes.slice(4).every((outcome) => outcome === 'loss')).toBe(true);
  });

  it('son hamleden sonra en çok geleni tahmin eder, bilgi yoksa genel alışkanlığa bakar', () => {
    expect(predict(['rock', 'paper', 'rock', 'paper', 'rock', 'scissors', 'rock'])).toBe('paper');
    expect(predict(['rock', 'rock', 'paper'])).toBe('rock');
  });
});

describe('maç', () => {
  const winning = ['rock', 'scissors'] as const;

  it('berabere el sayılmaz, hedefe ulaşınca biter ve sonrası oynanmaz', () => {
    let state = playRound(match(), 'rock', 'rock');
    expect(scoreOf(state)).toEqual({ mine: 0, theirs: 0 });
    for (let i = 0; i < 3; i += 1) {
      expect(resultOf(state)).toBeNull();
      state = playRound(state, ...winning);
    }
    expect(resultOf(state)).toBe('win');
    expect(playRound(state, ...winning)).toBe(state);
  });

  it('rakip hedefe önce varırsa yenilgidir', () => {
    let state = match({ target: 5 });
    for (let i = 0; i < 5; i += 1) state = playRound(state, 'rock', 'paper');
    expect(resultOf(state)).toBe('loss');
    expect(state.memory).toHaveLength(5);
  });
});

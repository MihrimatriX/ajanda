import { describe, expect, it } from 'vitest';
import {
  emptyTable,
  isNatural,
  legalMoves,
  needsShoe,
  newShoe,
  outcomeOf,
  payout,
  ranks,
  reduce,
  stakeOf,
  suits,
  totalOf,
  type Action,
  type Card,
  type Move,
  type Rank,
  type Table,
} from './engine';
import { cardName } from './labels';

/** Boşlukla ayrılmış değerlerden kartlar: `cards('A 10')`. */
const cards = (text: string): Card[] =>
  text.split(' ').map((rank, id) => ({ id, suit: 'spades', rank: rank as Rank }));

/** Tohumlu üreteç: aynı tohum hep aynı sayıları verir. */
function seeded(seed: number) {
  let state = seed;
  return (max: number) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % max;
  };
}

/** Kasa bitirene kadar oynar. */
const settle = (table: Table): Table =>
  table.phase === 'dealer' ? settle(reduce(table, { type: 'dealer' })) : table;

/**
 * Hazır kutuyla bir el. Kutunun ilk dört kartı sana, kasaya, sana, kasaya gider; sonrakiler
 * çekildikleri sırayla.
 */
function round(shoe: string, moves: readonly Move[] = [], bet = 10, chips = 100): Table {
  const dealt = reduce(emptyTable, { type: 'deal', chips, bet, shoe: cards(shoe) });
  return settle(moves.reduce<Table>((table, type) => reduce(table, { type }), dealt));
}

describe('sayma', () => {
  it('as bütün birleşimlerde en yararlı değeri alır', () => {
    // Beklenen değer kuraldan değil, bütün 1 ve 11 seçimleri denenerek bulunur.
    const best = (aces: number, rest: number) => {
      const totals = Array.from({ length: aces + 1 }, (_, high) => rest + aces + high * 10);
      return Math.max(...totals.filter((total) => total <= 21), Math.min(...totals) - 100);
    };
    const others = ['', '2', '5', '9', 'K', '2 3', '4 5', '9 K', 'Q J', '7 7 6', 'K 5 6', 'K Q 2'];
    for (let aces = 1; aces <= 12; aces += 1)
      for (const other of others) {
        const rest = other === '' ? [] : cards(other);
        const { total, soft } = totalOf([...cards(Array(aces).fill('A').join(' ')), ...rest]);
        const plain = totalOf(rest).total;
        const expected = best(aces, plain);
        // Hiçbir seçim sığmıyorsa bütün aslar 1'dir.
        expect(total).toBe(expected < 0 ? plain + aces : expected);
        expect(soft).toBe(total !== plain + aces);
      }
  });

  it('resimli kartlar 10’dur', () => {
    expect(totalOf(cards('J Q')).total).toBe(20);
    expect(totalOf(cards('K 6 5'))).toEqual({ total: 21, soft: false });
  });

  it('yalnız iki kartla yirmi bir ayrı sayılır', () => {
    expect(isNatural(cards('A K'))).toBe(true);
    expect(isNatural(cards('7 7 7'))).toBe(false);
  });
});

describe('ilk iki kartta yirmi bir', () => {
  it('hemen biter ve 3:2 öder', () => {
    const table = round('A 9 K 7');
    expect(table).toMatchObject({ phase: 'done', net: 15, chips: 115 });
    expect(table.dealer).toHaveLength(2);
  });

  it('buçuk fiş oyuncudan yana yuvarlanır', () => {
    expect(round('A 9 K 7', [], 5)).toMatchObject({ net: 8 });
    expect(payout('natural', 1)).toBe(3);
    expect(payout('win', 1)).toBe(2);
  });

  it('ikisinde de varsa berabere, yalnız kasada varsa sana sorulmadan biter', () => {
    expect(round('A A K Q')).toMatchObject({ phase: 'done', net: 0, chips: 100 });
    expect(round('10 A 9 J')).toMatchObject({ phase: 'done', net: -10, chips: 90 });
  });
});

describe('oyuncu', () => {
  it('kart çeker, 21’i geçince kasa çekmeden kaybeder', () => {
    const table = round('10 6 6 10 K', ['hit']);
    expect(table).toMatchObject({ phase: 'done', net: -10 });
    expect(table.dealer).toHaveLength(2);
  });

  it('21 bulunca sıra kendiliğinden kasaya geçer', () => {
    const table = round('10 10 6 8 5', ['hit']);
    expect(table).toMatchObject({ phase: 'done', net: 10 });
    expect(table.hands[0]?.cards).toHaveLength(3);
  });

  it('ikiye katlayınca tek kart çeker, bahsin iki katını kazanır ya da kaybeder', () => {
    expect(round('5 10 6 8 K 9', ['double', 'hit'])).toMatchObject({ net: 20, chips: 120 });
    expect(round('5 10 6 8 2 9', ['double'])).toMatchObject({ net: -20, chips: 80 });
  });

  it('yetmeyen fişle ikiye katlanmaz ve bölünmez', () => {
    const dealt = reduce(emptyTable, {
      type: 'deal',
      chips: 15,
      bet: 10,
      shoe: cards('8 10 8 7 2 3'),
    });
    expect(legalMoves(dealt)).toEqual(['hit', 'stand']);
    expect(reduce(dealt, { type: 'double' })).toBe(dealt);
    expect(reduce(dealt, { type: 'split' })).toBe(dealt);
  });

  it('fişten büyük, sıfır ya da buçuklu bahis dağıtılmaz', () => {
    for (const bet of [0, -5, 2.5, 101]) expect(round('5 10 6 8', [], bet)).toBe(emptyTable);
  });
});

describe('bölme', () => {
  it('iki el ayrı oynanır ve ayrı ödenir', () => {
    // 8 8 bölünür: ilk el 8+3+10=21, ikinci el 8+10=18; kasa 10+9=19.
    const table = round('8 10 8 9 3 10 10', ['split', 'hit', 'stand']);
    expect(table.hands.map(({ cards }) => totalOf(cards).total)).toEqual([21, 18]);
    expect(table.hands.map((hand) => outcomeOf(hand, table))).toEqual(['win', 'loss']);
    expect(table).toMatchObject({ net: 0, chips: 100 });
  });

  it('değeri aynı olan resimler de bölünür, ikinci kez bölünmez', () => {
    const dealt = reduce(emptyTable, {
      type: 'deal',
      chips: 100,
      bet: 10,
      shoe: cards('K 5 Q 6 J 10 2'),
    });
    expect(legalMoves(dealt)).toContain('split');
    const split = reduce(dealt, { type: 'split' });
    expect(split.hands).toHaveLength(2);
    expect(legalMoves(split)).not.toContain('split');
  });

  it('bölünen aslar birer kart alır ve durur; oradaki 21 sıradan kazançtır', () => {
    const table = round('A 10 A 7 K 5', ['split']);
    expect(table.hands.map(({ cards }) => cards.length)).toEqual([2, 2]);
    // 21 kazanır (1:1), 16 on yediye kaybeder.
    expect(table).toMatchObject({ phase: 'done', net: 0 });
  });

  it('bölündükten sonra yalnız o el ikiye katlanır', () => {
    // İlk el 5+6 katlanır, 10 gelir: 21. İkinci el 5+10=15 durur. Kasa 10+8=18.
    const table = round('5 10 5 8 6 10 10', ['split', 'double', 'stand']);
    expect(table.hands.map(({ bet }) => bet)).toEqual([20, 10]);
    expect(table).toMatchObject({ net: 10, chips: 110 });
  });
});

describe('kasa', () => {
  it('on yediye kadar çeker, on yedide durur; as 11 sayılsa da', () => {
    expect(totalOf(round('10 10 9 6 A 5', ['stand']).dealer).total).toBe(17);
    const soft = round('10 A 8 6 5', ['stand']);
    expect(soft.dealer).toHaveLength(2);
    expect(soft.net).toBe(10);
  });

  it('taşarsa ayakta kalan el kazanır', () => {
    expect(round('10 10 2 6 K', ['stand'])).toMatchObject({ net: 10 });
  });
});

describe('kutu', () => {
  it('altı destedir ve her kart altı kez bulunur', () => {
    const shoe = newShoe(seeded(1));
    expect(shoe).toHaveLength(312);
    expect(new Set(shoe.map(({ id }) => id)).size).toBe(312);
    for (const suit of suits)
      for (const rank of ranks)
        expect(shoe.filter((card) => card.suit === suit && card.rank === rank)).toHaveLength(6);
  });

  it('aynı kutu ve aynı hamleler aynı eli verir', () => {
    const play = () => {
      const shoe = newShoe(seeded(9));
      const dealt = reduce(emptyTable, { type: 'deal', chips: 100, bet: 10, shoe });
      return settle(reduce(reduce(dealt, { type: 'hit' }), { type: 'stand' }));
    };
    expect(play()).toEqual(play());
  });
});

it('rastgele oynanan 4.000 elde fiş ne kaybolur ne çoğalır, kasa kuralına uyar', () => {
  const int = seeded(21);
  let table = emptyTable;
  let chips = 1000;
  const seen = { double: 0, split: 0, natural: 0 };
  for (let i = 0; i < 4000; i += 1) {
    if (chips === 0) chips = 1000;
    const before = chips;
    const bet = 1 + int(Math.min(chips, 60));
    const shoe = needsShoe(table) ? { shoe: newShoe(int) } : {};
    table = reduce(table, { type: 'deal', chips, bet, ...shoe });
    while (table.phase === 'player') {
      expect(table.chips + stakeOf(table)).toBe(before);
      const moves = legalMoves(table);
      const type = moves[int(moves.length)]!;
      if (type === 'double' || type === 'split') seen[type] += 1;
      table = reduce(table, { type });
    }
    while (table.phase === 'dealer') {
      expect(table.chips + stakeOf(table)).toBe(before);
      const old = table;
      table = reduce(table, { type: 'dealer' });
      // Kart çektiyse eli on yedinin altındaydı, bitirdiyse değildi.
      expect(table.phase === 'dealer').toBe(totalOf(old.dealer).total < 17);
    }
    expect(table.phase).toBe('done');
    expect(table.chips).toBe(before + table.net);
    expect(Number.isInteger(table.chips) && table.chips >= 0).toBe(true);
    if (outcomeOf(table.hands[0]!, table) === 'natural') seen.natural += 1;
    chips = table.chips;
  }
  // Test boşuna geçmesin: her durum gerçekten yaşanmış olmalı.
  expect(Math.min(seen.double, seen.split, seen.natural)).toBeGreaterThan(50);
});

it('sırası gelmeyen hamle durumu değiştirmez', () => {
  const dealt = reduce(emptyTable, { type: 'deal', chips: 100, bet: 10, shoe: cards('5 10 6 8') });
  const outOfTurn: Action[] = [
    { type: 'dealer' },
    { type: 'split' },
    { type: 'deal', chips: 100, bet: 10 },
  ];
  for (const action of outOfTurn) expect(reduce(dealt, action)).toBe(dealt);
  for (const type of ['hit', 'stand', 'double', 'split', 'dealer'] as const)
    expect(reduce(emptyTable, { type })).toBe(emptyTable);
});

it('kart adları Türkçe okunur', () => {
  const name = (suit: Card['suit'], rank: Rank) => cardName({ id: 0, suit, rank });
  expect(name('hearts', 'Q')).toBe('kupa kızı');
  expect(name('spades', 'A')).toBe('maça ası');
  expect(name('clubs', '10')).toBe('sinek onlusu');
  expect(name('diamonds', '4')).toBe('karo dörtlüsü');
});

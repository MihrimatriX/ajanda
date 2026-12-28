import { describe, expect, it } from 'vitest';
import type { Bill, Entry } from '@/db/schema';
import { sum } from '@/lib/numbers';
import { byCategory, byDay, totalsOf } from './entries';
import { convert, isStale } from './rates';
import { effectiveRate, growSavings } from './savings';
import { billTotal, divide, settle, shares } from './split';

const people = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id.toUpperCase() }));
const item = (id: string, amount: number, paidBy: string, sharedBy: string[] = []) => ({
  id,
  title: id,
  amount,
  paidBy,
  sharedBy,
});

describe('hesap bölüşme', () => {
  it('kuruş kaybetmez', () => {
    expect(divide(10_000, 3)).toEqual([3334, 3333, 3333]);
    for (const [amount, count] of [
      [1, 4],
      [99_999, 7],
      [0, 3],
    ] as const)
      expect(sum(divide(amount, count))).toBe(amount);
  });

  it('borçları kapatır ve kişi sayısından az ödeme ister', () => {
    const bill: Bill = {
      people,
      tipPercent: 10,
      items: [
        item('yemek', 100_001, 'a'),
        item('taksi', 24_990, 'b', ['a', 'b']),
        item('sinema', 60_000, 'c', ['b', 'c', 'd']),
      ],
    };
    const all = shares(bill);
    expect(sum(all.map(({ owes }) => owes))).toBe(billTotal(bill));
    expect(sum(all.map(({ balance }) => balance))).toBe(0);

    const transfers = settle(all);
    expect(transfers.length).toBeLessThan(people.length);
    const left = new Map(all.map(({ id, balance }) => [id, balance]));
    for (const { from, to, amount } of transfers) {
      left.set(from, (left.get(from) ?? 0) + amount);
      left.set(to, (left.get(to) ?? 0) - amount);
    }
    expect([...left.values()].every((balance) => balance === 0)).toBe(true);
  });

  it('kimse seçilmemişse kalemi herkese böler', () => {
    const all = shares({ people, tipPercent: 0, items: [item('ev', 40_000, 'a')] });
    expect(all.map(({ owes }) => owes)).toEqual([10_000, 10_000, 10_000, 10_000]);
  });
});

describe('birikim', () => {
  it('faizsiz birikim, yatırılanın toplamıdır', () => {
    const last = growSavings({ initial: 1000, monthly: 100, annualRate: 0, years: 2 }).at(-1);
    expect(last).toEqual({ year: 2, paid: 3400, interest: 0 });
  });

  it('bileşik getiriyi kapalı formülle aynı bulur', () => {
    const [initial, monthly, rate, months] = [50_000, 5000, 0.3 / 12, 60];
    const growth = (1 + rate) ** months;
    const expected = initial * growth + (monthly * (growth - 1)) / rate;
    const last = growSavings({ initial, monthly, annualRate: 30, years: 5 }).at(-1);
    expect((last?.paid ?? 0) + (last?.interest ?? 0)).toBeCloseTo(expected, 4);
  });

  it('yıllık karşılık, nominal orandan büyüktür', () => {
    expect(effectiveRate(12)).toBeCloseTo(12.6825, 3);
  });
});

describe('kur', () => {
  const rates = [
    { code: 'USD', value: 40, day: '2026-12-25' },
    { code: 'EUR', value: 50, day: '2026-12-10' },
  ];

  it('TL üzerinden çevirir, eski olan günü bildirir', () => {
    expect(convert(100, 'USD', 'TRY', rates)).toEqual({ value: 4000, day: '2026-12-25' });
    expect(convert(100, 'TRY', 'EUR', rates)).toEqual({ value: 2, day: '2026-12-10' });
    expect(convert(100, 'USD', 'EUR', rates)).toEqual({ value: 80, day: '2026-12-10' });
    expect(convert(100, 'GBP', 'TRY', rates)).toBeNull();
  });

  it('bir haftayı geçen kuru eski sayar', () => {
    expect(isStale('2026-12-21', '2026-12-28')).toBe(false);
    expect(isStale('2026-12-20', '2026-12-28')).toBe(true);
  });
});

it('kayıtları toplar, kategoriye ve güne ayırır', () => {
  const entry = (
    id: string,
    kind: Entry['kind'],
    category: string,
    amount: number,
    day: string,
  ): Entry => ({ id, kind, category, amount, day, memo: '' });
  const entries = [
    entry('1', 'income', 'Maaş', 500_000, '2026-12-01'),
    entry('2', 'expense', 'Market', 30_000, '2026-12-02'),
    entry('3', 'expense', 'Ev', 200_000, '2026-12-02'),
    entry('4', 'expense', 'Market', 20_000, '2026-12-05'),
  ];
  expect(totalsOf(entries)).toEqual({ income: 500_000, expense: 250_000, left: 250_000 });
  expect(byCategory(entries)).toEqual([
    { category: 'Ev', amount: 200_000 },
    { category: 'Market', amount: 50_000 },
  ]);
  expect(byDay(entries).map(({ day }) => day)).toEqual(['2026-12-05', '2026-12-02', '2026-12-01']);
});

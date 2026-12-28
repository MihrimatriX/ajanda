import { describe, expect, it } from 'vitest';
import type { Entry, FocusSession, Habit } from '@/db/schema';
import { niceScale } from '@/ui/charts/scale';
import { bucketsOf, focusByTask, habitRate, lastMonths, previousRange, total } from './summary';

/** Pazartesi. */
const TODAY = '2026-12-28';

const session = (taskId: string | null, minutes: number): FocusSession => ({
  id: `${taskId}${minutes}`,
  taskId,
  day: TODAY,
  startedAt: 0,
  minutes,
});

describe('dönem', () => {
  it('kısa dönemi güne, üç ayı haftaya böler; son sütun bugünde biter', () => {
    expect(bucketsOf('7', TODAY)).toHaveLength(7);
    expect(bucketsOf('30', TODAY)).toHaveLength(30);
    const weeks = bucketsOf('90', TODAY);
    expect(weeks).toHaveLength(13);
    expect(weeks.at(-1)).toMatchObject({ from: TODAY, to: TODAY });
    expect(weeks[0]).toMatchObject({ from: '2026-10-05', to: '2026-10-11' });
  });

  it('önceki dönem aynı uzunluktadır ve çakışmaz', () => {
    expect(previousRange('2026-12-22', TODAY)).toEqual({ from: '2026-12-15', to: '2026-12-21' });
  });

  it('toplam, sınır günlerini içerir', () => {
    const rows = [
      { day: '2026-12-26', value: 1 },
      { day: '2026-12-27', value: 10 },
      { day: TODAY, value: 100 },
    ];
    expect(total(rows, '2026-12-27', TODAY)).toBe(110);
  });
});

describe('alışkanlık oranı', () => {
  const habit: Habit = {
    id: 'h',
    title: 'Yürüyüş',
    weekdays: [0, 1, 2, 3, 4],
    createdOn: '2026-12-24',
    order: 0,
  };

  it('yalnız planlı ve kayıttan sonraki günleri sayar, bugünü yapılana kadar saymaz', () => {
    expect(habitRate(habit, new Set(['2026-12-24']), '2026-12-01', TODAY)).toBe(50);
    expect(habitRate(habit, new Set(['2026-12-24', TODAY]), '2026-12-01', TODAY)).toBe(67);
  });

  it('planlı gün yoksa yüzde uydurmaz', () => {
    expect(habitRate({ ...habit, createdOn: TODAY }, new Set(), '2026-12-01', TODAY)).toBeNull();
  });
});

describe('dağılımlar', () => {
  it('odak süresini görevlere toplar, beşten sonrasını Diğer yapar', () => {
    const titles = new Map(['a', 'b', 'c', 'd', 'e', 'f'].map((id) => [id, id.toUpperCase()]));
    const rows = focusByTask(
      [
        session('a', 60),
        session('a', 40),
        session('b', 50),
        session('c', 40),
        session('d', 30),
        session('e', 20),
        session('f', 10),
        session(null, 5),
        session('silinmiş', 5),
      ],
      titles,
    );
    expect(rows[0]).toEqual({ label: 'A', value: 100 });
    expect(rows.at(-1)).toEqual({ label: 'Diğer', value: 20 });
    expect(rows).toHaveLength(6);
  });

  it('ayları gelir ve gider olarak toplar', () => {
    const entry = (kind: Entry['kind'], amount: number, day: string): Entry => ({
      id: day + kind,
      kind,
      amount,
      category: 'x',
      memo: '',
      day,
    });
    const months = lastMonths(
      [entry('income', 500, '2026-12-01'), entry('expense', 200, '2026-11-30')],
      TODAY,
    );
    expect(months).toHaveLength(6);
    expect(months.at(-1)?.values).toEqual([500, 0]);
    expect(months.at(-2)?.values).toEqual([0, 200]);
  });

  it.each([
    [0, [0]],
    [7, [0, 2, 4, 6, 8]],
    [100, [0, 25, 50, 75, 100]],
    [0.3, [0, 0.1, 0.2, 0.3]],
  ])('%f için eksen yuvarlak sayılardır', (max, ticks) => {
    expect(niceScale(max).ticks).toEqual(ticks);
  });
});

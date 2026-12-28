import { describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import type { Task } from '@/db/schema';
import { upcoming } from './countdown-items';
import { addToGoal, stepFor } from './goal-store';
import { streak } from './habit-store';
import { addTask, groupTasks, saveTaskLists, setTaskDone } from './tasks';

/** Pazartesi. */
const TODAY = '2026-12-28';

const task = (id: string, change: Partial<Task> = {}): Task => ({
  id,
  title: id,
  day: TODAY,
  order: 0,
  doneAt: null,
  doneDay: null,
  ...change,
});

describe('görevler', () => {
  it('gecikeni bugüne, ileri tarihliyi ve günsüzü sonraya koyar', () => {
    const groups = groupTasks(
      [
        task('ileri', { day: '2026-12-29' }),
        task('gunsuz', { day: null, order: 3 }),
        task('geciken', { day: '2026-12-20', order: 2 }),
        task('bugun', { order: 1 }),
        task('dun-biten', { doneAt: 1, doneDay: '2026-12-27' }),
        task('bugun-biten', { doneAt: 2, doneDay: TODAY }),
      ],
      TODAY,
    );
    expect(groups.today.map(({ id }) => id)).toEqual(['bugun', 'geciken']);
    expect(groups.later.map(({ id }) => id)).toEqual(['ileri', 'gunsuz']);
    expect(groups.done.map(({ id }) => id)).toEqual(['bugun-biten']);
  });

  it('listeler arasında taşınan görevin gününü değiştirir, yerinde kalanınkini korur', async () => {
    await db.tasks.bulkAdd([
      task('geciken', { day: '2026-12-20' }),
      task('bugun', { order: 1 }),
      task('ileri', { day: '2027-01-05', order: 2 }),
      task('gunsuz', { day: null, order: 3 }),
    ]);
    await saveTaskLists({ today: ['gunsuz', 'geciken'], later: ['bugun', 'ileri'] }, TODAY);
    const rows = (await db.tasks.toCollection().sortBy('order')).map(({ id, day }) => [id, day]);
    expect(rows).toEqual([
      ['gunsuz', TODAY],
      ['geciken', '2026-12-20'],
      ['bugun', null],
      ['ileri', '2027-01-05'],
    ]);
  });

  it('yeni görevi sona ekler; geri açılan günsüz görev bugüne döner', async () => {
    await addTask('ilk', null);
    await addTask('ikinci', null);
    const [first, second] = await db.tasks.toCollection().sortBy('order');
    expect(second!.order).toBeGreaterThan(first!.order);

    await setTaskDone(first!, true, TODAY);
    const done = await db.tasks.get(first!.id);
    expect(done).toMatchObject({ doneDay: TODAY, day: null });
    await setTaskDone(done!, false, TODAY);
    expect(await db.tasks.get(first!.id)).toMatchObject({
      doneAt: null,
      doneDay: null,
      day: TODAY,
    });
  });
});

describe('hedefler', () => {
  it.each([
    [1, 1],
    [8, 1],
    [20, 2],
    [40, 5],
    [100, 25],
    [2000, 250],
    [10_000, 2500],
  ])('%i hedefinde adım %i olur', (target, step) => {
    expect(stepFor(target)).toBe(step);
  });

  it('sıfıra inen sayımın kaydını tutmaz', async () => {
    await addToGoal('su', TODAY, 3);
    // Ekran yetişmeden art arda basış: ikisi de sayılır.
    await Promise.all([addToGoal('su', TODAY, 1), addToGoal('su', TODAY, 1)]);
    expect(await db.goalLogs.toArray()).toMatchObject([{ goalId: 'su', day: TODAY, value: 5 }]);
    await addToGoal('su', TODAY, -6);
    expect(await db.goalLogs.count()).toBe(0);
  });
});

describe('alışkanlık zinciri', () => {
  const everyDay = [0, 1, 2, 3, 4, 5, 6];

  it('bugün yapılmadıysa dünden sayar', () => {
    expect(streak(everyDay, new Set(['2026-12-26', '2026-12-27']), TODAY)).toBe(2);
    expect(streak(everyDay, new Set(['2026-12-26', '2026-12-27', TODAY]), TODAY)).toBe(3);
  });

  it('kaçırılan planlı günde kopar, plan dışı günde kopmaz', () => {
    expect(streak(everyDay, new Set(['2026-12-25', '2026-12-27']), TODAY)).toBe(1);
    // Hafta içi planı: cuma ile pazartesi arasındaki hafta sonu zinciri bozmaz.
    expect(streak([0, 1, 2, 3, 4], new Set(['2026-12-24', '2026-12-25', TODAY]), TODAY)).toBe(3);
  });

  it('planı olmayan alışkanlıkta sıfırdır', () => {
    expect(streak([], new Set([TODAY]), TODAY)).toBe(0);
  });
});

describe('geri sayım', () => {
  it('geçmişi göstermez, en yakını başa alır', () => {
    const items = [
      { id: 'c', title: 'c', day: '2027-03-01' },
      { id: 'a', title: 'a', day: '2026-12-27' },
      { id: 'b', title: 'b', day: TODAY },
    ];
    expect(upcoming(items, TODAY).map(({ id }) => id)).toEqual(['b', 'c']);
  });
});

import { describe, expect, it } from 'vitest';
import type { Program, Workout, WorkoutSet } from '@/db/schema';
import {
  durationMinutes,
  exerciseNames,
  firstUnfinished,
  groupSets,
  lastSets,
  plannedSets,
  progressOf,
  setsToFollow,
  setText,
} from './plan';

const set = (
  exercise: string,
  weight: number | null,
  more: Partial<WorkoutSet> = {},
): WorkoutSet => ({
  id: `${exercise}-${weight}`,
  exerciseId: exercise,
  exercise,
  weight,
  reps: 8,
  done: true,
  ...more,
});
const workout = (day: string, sets: WorkoutSet[], more: Partial<Workout> = {}): Workout => ({
  id: day,
  programId: 'p',
  title: 'Program',
  day,
  startedAt: Date.parse(`${day}T18:00:00`),
  finishedAt: Date.parse(`${day}T18:45:00`),
  sets,
  ...more,
});
const program: Program = {
  id: 'p',
  title: 'Program',
  order: 0,
  exercises: [
    { id: 'a', name: 'Çömelme', sets: 3, reps: 10, rest: 90 },
    { id: 'b', name: 'Şınav', sets: 2, reps: 12, rest: 60 },
    { id: 'c', name: '  ', sets: 5, reps: 5, rest: 0 },
  ],
};
const counter = () => {
  let next = 0;
  return () => String((next += 1));
};

describe('programdan antrenmana', () => {
  it('her set bir satır olur, tekrar programdan gelir, adsız hareket atlanır', () => {
    const sets = plannedSets(program, [], counter());
    expect(sets.map(({ exercise, weight, reps }) => [exercise, weight, reps])).toEqual([
      ['Çömelme', null, 10],
      ['Çömelme', null, 10],
      ['Çömelme', null, 10],
      ['Şınav', null, 12],
      ['Şınav', null, 12],
    ]);
    expect(new Set(sets.map(({ id }) => id)).size).toBe(5);
    expect(sets.every(({ done }) => !done)).toBe(true);
  });

  it('kilo en son yapılan antrenmandan, set sırasına göre gelir', () => {
    const history = [
      workout('2026-12-20', [
        set('x', 60, { exercise: 'çömelme ' }),
        set('x', 65, { exercise: 'çömelme ' }),
      ]),
      workout('2026-12-10', [set('a', 40, { exercise: 'Çömelme' })]),
    ];
    // Başka programda, başka kimlikle yapılmış olması fark etmez; üçüncü set ikincinin kilosunu alır.
    expect(
      plannedSets(program, history, counter())
        .slice(0, 3)
        .map(({ weight }) => weight),
    ).toEqual([60, 65, 65]);
  });

  it('yapılmamış setin kilosu “geçen sefer” sayılmaz', () => {
    const history = [
      workout('2026-12-20', [set('a', 80, { done: false })]),
      workout('2026-12-10', [set('a', 40)]),
    ];
    expect(lastSets(history, { id: 'a', name: 'Çömelme' }).map(({ weight }) => weight)).toEqual([
      40,
    ]);
    // Adı değişen hareket kimliğinden bulunur.
    expect(lastSets(history, { id: 'a', name: 'Yeni ad' })).toHaveLength(1);
    expect(lastSets(history, { id: 'z', name: 'Başka' })).toEqual([]);
  });
});

describe('süren antrenman', () => {
  const sets = [
    set('a', 60, { id: '1', done: true }),
    set('a', 60, { id: '2', done: false }),
    set('a', 60, { id: '3', done: false }),
    set('a', 70, { id: '4', done: false }),
    set('b', 60, { id: '5', done: false }),
  ];

  it('bitmemiş seti olan ilk harekette kalınır, hepsi bittiyse sonuncuda', () => {
    const groups = groupSets(sets);
    expect(groups.map(({ id, sets: own }) => [id, own.length])).toEqual([
      ['a', 4],
      ['b', 1],
    ]);
    expect(firstUnfinished(groups)?.id).toBe('a');
    expect(firstUnfinished(groupSets(sets.map((item) => ({ ...item, done: true }))))?.id).toBe('b');
    expect(firstUnfinished([])).toBeUndefined();
  });

  it('değişen kilo yalnız eski kiloyu taşıyan sonraki setlere geçer', () => {
    expect(setsToFollow(sets, '1', 60)).toEqual(['2', '3']);
    expect(setsToFollow(sets, '2', 60)).toEqual(['3']);
    expect(setsToFollow(sets, '1', 55)).toEqual([]);
    expect(setsToFollow(sets, '5', 60)).toEqual([]);
  });
});

describe('geçmiş', () => {
  const history = [
    workout('2026-12-20', [set('a', 62.5), set('a', 60), set('b', null, { reps: 12 })]),
    workout('2026-12-10', [
      set('a', 55),
      set('a', 90, { done: false }),
      set('b', null, { reps: 9 }),
    ]),
    workout('2026-12-15', [set('a', 57.5, { exercise: 'A' })]),
  ];

  it('grafik günün en ağır bitmiş setini eskiden yeniye verir', () => {
    expect(progressOf(history, 'a')).toEqual({
      measure: 'weight',
      points: [
        { day: '2026-12-10', value: 55 },
        { day: '2026-12-15', value: 57.5 },
        { day: '2026-12-20', value: 62.5 },
      ],
    });
  });

  it('kilosu olmayan harekette en çok tekrara bakılır', () => {
    expect(progressOf(history, 'b')).toEqual({
      measure: 'reps',
      points: [
        { day: '2026-12-10', value: 9 },
        { day: '2026-12-20', value: 12 },
      ],
    });
  });

  it('hareketler son yapılana göre sıralanır, yazımı farklı olan ikinci kez çıkmaz', () => {
    expect(exerciseNames(history)).toEqual(['a', 'b']);
  });

  it('set ve süre yazıya dökülür', () => {
    expect(setText({ weight: 62.5, reps: 8 })).toBe('62,5 kg × 8');
    expect(setText({ weight: null, reps: 12 })).toBe('12 tekrar');
    const base = workout('2026-12-20', []);
    expect(durationMinutes(base)).toBe(45);
    expect(durationMinutes({ ...base, finishedAt: null })).toBeNull();
    expect(durationMinutes({ ...base, finishedAt: base.startedAt + 26 * 3_600_000 })).toBeNull();
  });
});

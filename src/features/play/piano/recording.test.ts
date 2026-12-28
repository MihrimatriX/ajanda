import { describe, expect, it } from 'vitest';
import {
  durationOf,
  elapsed,
  finish,
  formatClock,
  MAX_SECONDS,
  newTake,
  noteOff,
  noteOn,
  soundingAt,
  startingIn,
  tonesOf,
} from './recording';

describe('kayıt', () => {
  it('süre ilk notayla başlar, baştaki sessizlik kayda girmez', () => {
    expect(elapsed(newTake, 50)).toBe(0);
    const take = noteOff(noteOn(newTake, 'KeyZ', 60, 100), 'KeyZ', 100.5);
    expect(elapsed(take, 103)).toBe(3);
    expect(take.notes).toEqual([{ note: 'C4', at: 0, length: 0.5 }]);
  });

  it('üst üste binen notalar ayrı ayrı kapanır ve başlama sırasıyla döner', () => {
    let take = noteOn(newTake, 'a', 60, 10);
    take = noteOn(take, 'b', 64, 10.2);
    take = noteOff(take, 'b', 10.4);
    take = noteOff(take, 'a', 11);
    expect(finish(take, 12)).toEqual([
      { note: 'C4', at: 0, length: 1 },
      { note: 'E4', at: 0.2, length: 0.2 },
    ]);
  });

  it('aynı nota iki yerden basılınca biri bırakılınca öbürü sürer', () => {
    let take = noteOn(noteOn(newTake, 'fare', 60, 0), 'KeyZ', 60, 1);
    take = noteOff(take, 'fare', 2);
    expect(take.open).toHaveLength(1);
    expect(finish(take, 3)).toHaveLength(2);
  });

  it('bitirince basılı kalan nota o anda bırakılmış sayılır', () => {
    expect(finish(noteOn(newTake, 'a', 72, 5), 7)).toEqual([{ note: 'C5', at: 0, length: 2 }]);
  });

  it('sınırı aşan nota sınırda kesilir', () => {
    let take = noteOff(noteOn(newTake, 'a', 60, 0), 'a', 1);
    take = noteOn(take, 'b', 62, MAX_SECONDS - 1);
    const notes = finish(take, MAX_SECONDS + 0.4);
    expect(durationOf(notes)).toBe(MAX_SECONDS);
  });

  it('hiç çalınmadan ya da olmayan tuş bırakılınca liste boştur', () => {
    expect(finish(newTake, 9)).toEqual([]);
    expect(noteOff(newTake, 'a', 9)).toBe(newTake);
  });
});

describe('çalma', () => {
  const tones = tonesOf([
    { note: 'C4', at: 0, length: 1 },
    { note: 'yok', at: 0.1, length: 1 },
    { note: 'E4', at: 0.5, length: 1 },
  ]);

  it('tanınmayan nota atlanır', () => {
    expect(tones.map(({ midi }) => midi)).toEqual([60, 64]);
  });

  it('art arda aralıklar her notayı bir kez verir', () => {
    const played = [
      [0, 0.25],
      [0.25, 0.5],
      [0.5, 0.75],
    ].flatMap(([from = 0, to = 0]) => startingIn(tones, from, to));
    expect(played).toEqual(tones);
  });

  it('o anda duyulanlar', () => {
    expect(soundingAt(tones, 0.2)).toEqual([60]);
    expect(soundingAt(tones, 0.7)).toEqual([60, 64]);
    expect(soundingAt(tones, 1.2)).toEqual([64]);
    expect(soundingAt(tones, 2)).toEqual([]);
  });

  it('süre dakika ve saniyeyle yazılır', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(65.9)).toBe('1:05');
    expect(formatClock(MAX_SECONDS)).toBe('2:00');
  });
});

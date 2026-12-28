import { describe, expect, it } from 'vitest';
import {
  detectLayout,
  FIRST,
  frequencyOf,
  isBlack,
  letterOf,
  moveNote,
  noteId,
  noteName,
  noteOfCode,
  octaves,
  parseNote,
  whitesBefore,
} from './notes';

const all = octaves.flat();

describe('notalar', () => {
  it('iki oktav, on dört beyaz ve on siyah tuştur', () => {
    expect(all).toHaveLength(24);
    expect(noteName(all[0]!)).toBe('Do 4');
    expect(noteName(all.at(-1)!)).toBe('Si 5');
    expect(all.filter(isBlack)).toHaveLength(10);
    expect(noteName(66)).toBe('Fa diyez 4');
  });

  it('kayıttaki ad notaya geri döner, tanınmayan ad atılır', () => {
    for (const midi of all) expect(parseNote(noteId(midi))).toBe(midi);
    expect(noteId(60)).toBe('C4');
    expect(parseNote('H4')).toBeNull();
    expect(parseNote('')).toBeNull();
  });

  it('La 4 440 hertzdir, bir oktav yukarısı iki katıdır', () => {
    expect(frequencyOf(69)).toBe(440);
    expect(frequencyOf(81)).toBe(880);
    expect(frequencyOf(FIRST)).toBeCloseTo(261.63, 2);
  });

  it('siyah tuş, solundaki beyazın bittiği yerdedir', () => {
    expect(whitesBefore(61)).toBe(1); // Do diyez
    expect(whitesBefore(66)).toBe(4); // Fa diyez
    expect(whitesBefore(70)).toBe(6); // La diyez
    expect(whitesBefore(73)).toBe(1); // ikinci oktavda baştan sayılır
  });
});

describe('bilgisayar klavyesi', () => {
  it('her notanın bir tuşu vardır; Q ve F düzeninde yalnız harfi değişir', () => {
    expect(noteOfCode('KeyZ')).toBe(60);
    expect(noteOfCode('KeyQ')).toBe(72);
    expect(noteOfCode('KeyU')).toBe(83);
    expect(noteOfCode('Space')).toBeNull();
    expect(all.map((midi) => letterOf(midi, 'q')).every(Boolean)).toBe(true);
    expect(new Set(all.map((midi) => letterOf(midi, 'f'))).size).toBe(24);
    expect(letterOf(60, 'f')).toBe('J');
  });

  it('düzen ilk harften anlaşılır, rakamdan anlaşılmaz', () => {
    expect(detectLayout('KeyZ', 'z')).toBe('q');
    expect(detectLayout('KeyZ', 'j')).toBe('f');
    expect(detectLayout('KeyS', 'i')).toBe('f');
    expect(detectLayout('Digit2', '2')).toBeNull();
    expect(detectLayout('KeyZ', 'y')).toBeNull();
  });

  it('ok tuşları klavyenin dışına çıkmaz', () => {
    expect(moveNote(60, 'ArrowRight')).toBe(61);
    expect(moveNote(60, 'ArrowUp')).toBe(72);
    expect(moveNote(60, 'ArrowLeft')).toBe(60);
    expect(moveNote(80, 'ArrowUp')).toBe(80);
    expect(moveNote(60, 'Enter')).toBeNull();
  });
});

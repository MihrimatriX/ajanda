import { describe, expect, it } from 'vitest';
import {
  arrowStep,
  boxOf,
  centerOf,
  moveTo,
  PADDING,
  workingSize,
  wrap,
  type Caption,
} from './layout';

/** Her harf yarım em; gerçek ölçü tuvalden gelir. */
const measure = (text: string) => text.length * 0.5;
const picture = { width: 1000, height: 500 };
const caption: Caption = { id: 'a', text: 'Selam', x: 0.5, y: 0.5, size: 10, color: 'white' };

describe('satırlara bölme', () => {
  it('sığdığı kadar kelimeyi aynı satıra koyar', () => {
    expect(wrap('bir iki üç dört', 4, measure)).toEqual(['bir iki', 'üç dört']);
    expect(wrap('bir', 4, measure)).toEqual(['bir']);
  });

  it('kullanıcının satır sonu ve boş satırı kalır, fazla boşluk gider', () => {
    expect(wrap('bir\n\niki   üç', 9, measure)).toEqual(['bir', '', 'iki üç']);
    expect(wrap('', 9, measure)).toEqual(['']);
  });

  it('satıra sığmayan kelime harflerinden bölünür, harf kaybolmaz', () => {
    const lines = wrap(
      'ab muvaffakiyetsizleştiricileştiriveremeyebileceklerimizdenmişsinizcesine',
      5,
      measure,
    );
    expect(lines.every((line) => measure(line) <= 5)).toBe(true);
    expect(lines.join('')).toBe(
      'abmuvaffakiyetsizleştiricileştiriveremeyebileceklerimizdenmişsinizcesine',
    );
  });

  it('tek harf bile sığmayacak kadar darsa sonsuza gitmez', () => {
    expect(wrap('abc', 0.1, measure)).toEqual(['a', 'b', 'c']);
  });
});

describe('kutu', () => {
  it('ortası istenen yerdedir, boyu yazıdan gelir', () => {
    const box = boxOf(caption, picture, measure);
    // Kısa kenarın %10'u.
    expect(box.fontSize).toBe(50);
    expect(box.width).toBeCloseTo((2.5 + PADDING * 2) * 50);
    expect(centerOf(box, picture)).toEqual({ x: 0.5, y: 0.5 });
  });

  it('kenardan taşmaz', () => {
    for (const [x, y] of [
      [0, 0],
      [1, 1],
      [-3, 9],
    ] as const) {
      const box = boxOf({ ...caption, x, y }, picture, measure);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.left + box.width).toBeLessThanOrEqual(picture.width + 0.001);
      expect(box.top + box.height).toBeLessThanOrEqual(picture.height + 0.001);
    }
  });

  it('uzun yazı sarılır ve görselden geniş olmaz; sığmayacak kadar uzunsa ortalanır', () => {
    const long = { ...caption, text: 'uzun bir cümle '.repeat(40), size: 20 };
    const box = boxOf(long, picture, measure);
    expect(box.lines.length).toBeGreaterThan(3);
    expect(box.width).toBeLessThanOrEqual(picture.width);
    expect(centerOf(box, picture).y).toBeCloseTo(0.5);
  });

  it('kenara dayanan yazı, geri dönünce hemen kımıldar', () => {
    const edge = moveTo(caption, { x: 5, y: 0.5 }, picture, measure);
    expect(edge.x).toBeLessThan(1);
    const back = moveTo(edge, { x: edge.x - 0.01, y: 0.5 }, picture, measure);
    expect(back.x).toBeCloseTo(edge.x - 0.01);
  });

  it('görselin boyu değişince yazı oransal olarak aynı yerde kalır', () => {
    const small = boxOf(caption, picture, measure);
    const large = boxOf(caption, { width: 2000, height: 1000 }, measure);
    expect(large.lines).toEqual(small.lines);
    expect(large.left).toBeCloseTo(small.left * 2);
    expect(large.width).toBeCloseTo(small.width * 2);
  });
});

it('ok tuşu bir, Shift ile beş yüzdelik adımdır', () => {
  expect(arrowStep('ArrowLeft', false)).toEqual({ x: -0.01, y: 0 });
  expect(arrowStep('ArrowDown', true)).toEqual({ x: 0, y: 0.05 });
  expect(arrowStep('Tab', false)).toBeNull();
});

it('büyük görsel 1600 piksele iner, küçük olan 800e çıkar, oran korunur', () => {
  expect(workingSize({ width: 4000, height: 3000 })).toEqual({ width: 1600, height: 1200 });
  expect(workingSize({ width: 3000, height: 6000 })).toEqual({ width: 800, height: 1600 });
  expect(workingSize({ width: 1200, height: 900 })).toEqual({ width: 1200, height: 900 });
  expect(workingSize({ width: 200, height: 100 })).toEqual({ width: 800, height: 400 });
});

import { describe, expect, it } from 'vitest';
import type { Rgb } from '@/lib/color';
import { codeOf, levels, makeGame, makeQuestion, QUESTION_COUNT, type Level } from './engine';
import { distance, oklabToRgb, rgbToOklab } from './oklab';

/** Tohumlu üreteç: aynı tohum hep aynı sayıları verir. */
function seeded(seed: number) {
  let state = seed;
  return (max: number) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % max;
  };
}

describe('OKLab', () => {
  it('bilinen değerleri verir', () => {
    // CSS Color 4: kırmızı oklch(0.628 0.2577 29.23).
    const [L, a, b] = rgbToOklab([255, 0, 0]);
    expect(L).toBeCloseTo(0.628, 3);
    expect(Math.hypot(a, b)).toBeCloseTo(0.2577, 3);
    expect((Math.atan2(b, a) * 180) / Math.PI).toBeCloseTo(29.23, 1);
    expect(rgbToOklab([255, 255, 255])[0]).toBeCloseTo(1, 5);
  });

  it('gidip gelen renk aynı kalır', () => {
    for (const rgb of [
      [0, 0, 0],
      [255, 255, 255],
      [212, 87, 34],
      [3, 200, 119],
    ] as Rgb[])
      // Tam beyaz ve doygun uçlar kayan nokta yüzünden bir tık taşabilir; biraz içeri alınır.
      expect(oklabToRgb(rgbToOklab(rgb).map((v) => v * 0.999_99) as never)).toEqual(rgb);
  });

  it('ekranın gösteremediği rengi kırpmaz, reddeder', () => {
    expect(oklabToRgb([0.7, 0.4, 0])).toBeNull();
  });
});

describe('sorular', () => {
  it.each(Object.keys(levels) as Level[])(
    '%s: 400 soruda hiçbir iki seçenek ayırt edilemeyecek kadar yakın değil',
    (level) => {
      const { options: count, near, far } = levels[level];
      const int = seeded(14);
      let nearest = Infinity;
      let farthest = 0;
      for (let i = 0; i < 400; i += 1) {
        const { options, answer } = makeQuestion(level, int);
        expect(options).toHaveLength(count);
        expect(options[answer]).toBeDefined();
        expect(new Set(options.map((rgb) => codeOf(rgb, 'hex'))).size).toBe(count);
        for (const [i, a] of options.entries())
          for (const b of options.slice(i + 1)) {
            nearest = Math.min(nearest, distance(a, b));
            farthest = Math.max(farthest, distance(a, b));
          }
      }
      expect(nearest).toBeGreaterThanOrEqual(near);
      expect(farthest).toBeLessThanOrEqual(far);
    },
  );

  it('zorluk arttıkça renkler yaklaşır; en zoru da görünen farkın üç katıdır', () => {
    expect(levels.easy.near).toBeGreaterThan(levels.medium.near);
    expect(levels.medium.near).toBeGreaterThan(levels.hard.near);
    expect(levels.hard.near).toBeGreaterThanOrEqual(0.06);
  });

  it('doğru cevap ne hep aynı yerde ne de hep ortadaki renktir', () => {
    const int = seeded(3);
    const places = Array<number>(6).fill(0);
    let central = 0;
    for (let i = 0; i < 1200; i += 1) {
      const { options, answer } = makeQuestion('hard', int);
      places[answer] = (places[answer] ?? 0) + 1;
      const spread = options.map((a) => options.reduce((total, b) => total + distance(a, b), 0));
      if (spread[answer] === Math.min(...spread)) central += 1;
    }
    for (const count of places) expect(count).toBeGreaterThan(150);
    // Rastgele beklenti altıda birdir (200).
    expect(central).toBeLessThan(260);
  });

  it('oyun on sorudur', () => {
    expect(makeGame('easy', seeded(5))).toHaveLength(QUESTION_COUNT);
  });
});

it('kod iki biçimde yazılır', () => {
  expect(codeOf([212, 87, 3], 'hex')).toBe('#D45703');
  expect(codeOf([212, 87, 3], 'rgb')).toBe('212, 87, 3');
});

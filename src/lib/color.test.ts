import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast, mix, readableOn } from './color';
import { colors, toColor } from './preferences';

/** WCAG 2.2 AA: normal yazı 4,5:1, büyük yazı ve simgeler 3:1. */
const AA = 4.5;

describe('karşıtlık', () => {
  it('siyah ile beyaz 21:1’dir', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#777777')).toBe(1);
  });

  it('karışımın uçları renklerin kendisidir', () => {
    expect(mix('#204060', '#ffffff', 0)).toBe('#204060');
    expect(mix('#204060', '#ffffff', 1)).toBe('#ffffff');
  });

  it.each(['#ffff00', '#00ffff', '#ff69b4', '#eeeeee', '#1d4d3f'])(
    '%s beyaz üstünde okunur hâle gelir',
    (color) => {
      expect(contrast(readableOn(color, '#ffffff'), '#ffffff')).toBeGreaterThanOrEqual(AA);
    },
  );

  it('koyu zeminde rengi açar', () => {
    expect(contrast(readableOn('#1d4d3f', '#1b1f1e'), '#1b1f1e')).toBeGreaterThanOrEqual(AA);
  });
});

const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const tones = [
  ...tokens.matchAll(/--vivid: var\(--one, (#\w+)\);\s+--deep: var\(--one-deep, (#\w+)\)/g),
].map(([, vivid, deep]) => ({ vivid: vivid!, deep: deep! }));

/** Koyu temadaki kâğıt. */
const NIGHT = '#1b1728';

/**
 * Rengin okunmadığı yerler; boş liste beklenir. Karışımlar tokens.css'tekilerin sRGB karşılığıdır;
 * tarayıcı oklab'de karıştırır, sonuç çok yakındır.
 */
function unreadable({ vivid, deep }: { vivid: string; deep: string }): string[] {
  // Koyu temada vurgu, canlı rengin beyazla karışımıdır.
  const bright = mix('#ffffff', vivid, 0.62);
  const places: [string, number, number][] = [
    ['açık: kâğıtta yazı, düğmede beyaz yazı', contrast(deep, '#ffffff'), AA],
    ['açık: kendi tonunda yazı', contrast(deep, mix('#ffffff', vivid, 0.14)), AA],
    ['koyu: kâğıtta yazı', contrast(bright, NIGHT), AA],
    ['koyu: kendi tonunda yazı', contrast(bright, mix(NIGHT, vivid, 0.24)), AA],
    // Çubuk ve ayraç yazı değildir; koyu kâğıttan ayrılsın yeter.
    ['koyu: çubuk', contrast(vivid, NIGHT), 3],
  ];
  return places.filter(([, ratio, least]) => ratio < least).map(([place]) => place);
}

describe('renkler', () => {
  it('on ton vardır, hazır renkler onlardandır', () => {
    expect(tones).toHaveLength(10);
    for (const { vivid, deep } of colors) expect(tones).toContainEqual({ vivid, deep });
  });

  it.each(tones)('$vivid iki temada okunur', (tone) => {
    expect(unreadable(tone)).toEqual([]);
  });

  it.each(['#ffff00', '#ffffff', '#00ffff', '#101d38', '#000000', '#7a1f35'])(
    'serbest seçilen %s okunur hâle gelir',
    (value) => {
      expect(unreadable(toColor(value))).toEqual([]);
    },
  );
});

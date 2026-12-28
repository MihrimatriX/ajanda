import { describe, expect, it } from 'vitest';
import { contrast, mix, readableOn } from './color';
import { COVER_CONTRAST, covers } from './preferences';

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

it.each(covers.map(({ name, value }) => [name, value]))(
  'hazır kapak %s üstünde ve sekmelerinde beyaz yazı okunur',
  (_, value) => {
    expect(contrast('#ffffff', value)).toBeGreaterThanOrEqual(COVER_CONTRAST);
  },
);

import { describe, expect, it } from 'vitest';
import { bounds, hits, strokePath, strokesToSvg } from './strokes';

const stroke = { color: '#000000', width: 4, points: [10, 10, 110, 10, 110, 60] };

describe('çizgi', () => {
  it('tek dokunuş da iz bırakır', () => {
    expect(strokePath([5, 5])).toBe('M5 5h0');
  });

  it('ilk noktadan başlar, son noktada biter', () => {
    const path = strokePath(stroke.points);
    expect(path.startsWith('M10 10')).toBe(true);
    expect(path.endsWith('L110 60')).toBe(true);
  });

  it('silgi iki nokta arasına da değer', () => {
    expect(hits(stroke, 60, 14, 5)).toBe(true);
    expect(hits(stroke, 60, 40, 5)).toBe(false);
    expect(hits({ ...stroke, points: [5, 5] }, 9, 5, 3)).toBe(true);
  });

  it('kutu, çizginin kalınlığını da alır', () => {
    expect(bounds([stroke], 10)).toEqual({ x: -2, y: -2, width: 124, height: 74 });
    expect(bounds([])).toBeNull();
  });

  it('dosyaya yazılan renk, SVG’ye kod sokamaz', () => {
    const svg = strokesToSvg([{ ...stroke, color: '"/><script>alert(1)</script>' }], {
      x: 0,
      y: 0,
      width: 10,
      height: 10,
    });
    expect(svg).not.toContain('<script');
    expect(
      new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('script'),
    ).toBeNull();
  });
});

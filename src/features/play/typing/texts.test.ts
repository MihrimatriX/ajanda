import { describe, expect, it } from 'vitest';
import { lower } from '@/lib/text';
import { buildTarget, texts } from './texts';

describe('Yazma metinleri', () => {
  it.each(texts)('$title: klavyeden yazılabilir, tek boşlukludur, boyu uygundur', ({ text }) => {
    expect(text).toMatch(/^[A-Za-zÇĞİÖŞÜçğıöşüâ.,;:' ]+$/);
    expect(text).toBe(text.normalize('NFC').trim());
    expect(text).not.toContain('  ');
    expect(text.length).toBeGreaterThan(230);
    expect(text.length).toBeLessThan(320);
  });

  it('en az on iki farklı metin vardır', () => {
    expect(new Set(texts.map(({ id }) => id)).size).toBe(texts.length);
    expect(texts.length).toBeGreaterThanOrEqual(12);
  });

  it('harf çalışmaları o harfi sıradan metinden belirgin biçimde çok geçirir', () => {
    const count = (id: string, letters: string) => {
      const text = lower(texts.find((item) => item.id === id)?.text ?? '');
      return [...text].filter((letter) => letters.includes(letter)).length;
    };
    for (const [id, letters] of [
      ['yumusak-g', 'ğ'],
      ['s-cedilla', 'ş'],
      ['c-cedilla', 'ç'],
      ['umlaut', 'öü'],
    ] as const)
      expect(count(id, letters)).toBeGreaterThan(2 * count('kitaplik', letters));
    const capitals = texts.find(({ id }) => id === 'noktali-noktasiz')?.text ?? '';
    expect(capitals.match(/I/g)?.length).toBeGreaterThanOrEqual(3);
    expect(capitals.match(/İ/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it('süreli yazı için seçilen metinle başlar, yeterince uzar, metin yinelemez', () => {
    const target = buildTarget('vapur', 1200, () => 0);
    expect(target.startsWith('Son vapur')).toBe(true);
    expect(target.length).toBeGreaterThanOrEqual(1200);
    expect(target.match(/Son vapur/g)).toHaveLength(1);
    expect(buildTarget('vapur', 0)).toBe(texts.find(({ id }) => id === 'vapur')?.text);
    expect(buildTarget('', 0).length).toBeGreaterThan(200);
  });
});

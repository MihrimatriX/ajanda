import { describe, expect, it } from 'vitest';
import { sum } from '@/lib/numbers';
import { commentFor, compatibility, lettersOf } from './compatibility';

/** Uydurma adlar: 6 baş, 6 orta, 6 son hece. */
const names = ['ba', 'de', 'ka', 'le', 'mi', 'su'].flatMap((a) =>
  ['ra', 'ni', 'ze', 'lu', 'ya', 'ta'].flatMap((b) =>
    ['n', 'l', 'k', 'ş', 'm', 'r'].map((c) => a + b + c),
  ),
);
const pairs = names.flatMap((a, i) => names.slice(i + 1).map((b) => [a, b] as const));

describe('uyum hesabı', () => {
  it('büyük küçük harf, boşluk, noktalama ve Türkçe işaret sonucu değiştirmez', () => {
    const score = compatibility('Işık', 'Defne');
    expect(compatibility('IŞIK', 'DEFNE')).toBe(score);
    expect(compatibility(' ışık ', 'defne')).toBe(score);
    expect(compatibility('isik', 'Def-ne')).toBe(score);
    expect(lettersOf('İpek Su')).toBe('ipeksu');
    expect(lettersOf('  12 ! ')).toBe('');
  });

  it('adların sırası sonucu değiştirmez', () => {
    for (const [a, b] of pairs.slice(0, 500)) expect(compatibility(a, b)).toBe(compatibility(b, a));
  });

  it('harfin hangi addan geldiği önemlidir', () => {
    expect(compatibility('Ada', 'Su')).not.toBe(compatibility('Adas', 'U'));
  });

  it('sonuçlar 0 ile 100 arasına dengeli dağılır', () => {
    const scores = pairs.map(([a, b]) => compatibility(a, b));
    expect(Math.min(...scores)).toBe(0);
    expect(Math.max(...scores)).toBe(100);
    expect(sum(scores) / scores.length).toBeGreaterThan(48);
    expect(sum(scores) / scores.length).toBeLessThan(52);
    const counts = Map.groupBy(scores, (score) => score);
    const expected = scores.length / 101;
    for (let score = 0; score <= 100; score += 1) {
      const count = counts.get(score)?.length ?? 0;
      expect(count).toBeGreaterThan(expected * 0.7);
      expect(count).toBeLessThan(expected * 1.3);
    }
  });

  it('tek harfi değişen adlar birbirine yapışık sonuç vermez', () => {
    const gaps = names.map((name) =>
      Math.abs(compatibility(name, 'deniz') - compatibility(`${name}a`, 'deniz')),
    );
    // Birbirinden bağımsız iki sayının ortalama farkı üçte birdir.
    expect(sum(gaps) / gaps.length).toBeGreaterThan(25);
  });

  it('her yüzdenin bir yorumu vardır, altı farklı yorum çıkar', () => {
    const comments = Array.from({ length: 101 }, (_, score) => commentFor(score));
    expect(comments.every((comment) => comment.length > 10)).toBe(true);
    expect(new Set(comments).size).toBe(6);
  });
});

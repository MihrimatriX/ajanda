import { describe, expect, it } from 'vitest';
import { makePeople, MAX_PEOPLE, peopleText } from './person';

const today = '2026-12-28';

describe('uydurma kişi', () => {
  it('yetişkin yaşında, example.com adresli ve birbirinden farklı kişiler üretir', () => {
    const people = makePeople(MAX_PEOPLE, today);
    expect(new Set(people.map(({ name }) => name)).size).toBe(MAX_PEOPLE);
    for (const { age, email, city } of people) {
      expect(age).toBeGreaterThanOrEqual(18);
      expect(age).toBeLessThanOrEqual(66);
      expect(email).toMatch(/^[a-z]+\.[a-z]+@example\.com$/);
      expect(city).not.toBe('');
    }
  });

  it('en küçük ve en büyük rastgele değerde de yaş sınırında kalır', () => {
    expect(makePeople(1, today, () => 0)[0]?.age).toBe(18);
    expect(makePeople(1, today, (max) => max - 1)[0]?.age).toBe(66);
  });

  it('tek kişiyi satır satır, birkaçını tablo olarak kopyalar', () => {
    const people = makePeople(2, today);
    expect(peopleText(people.slice(0, 1))).toMatch(/^Ad: .+\nE-posta: .+\nDoğum günü: .+\nŞehir: /);
    const table = peopleText(people).split('\n');
    expect(table).toHaveLength(3);
    expect(table.every((row) => row.split('\t').length === 4)).toBe(true);
  });
});

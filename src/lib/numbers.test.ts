import { describe, expect, it } from 'vitest';
import { formatMoney, moneyToInput, parseMoney, parseNumber, percent } from './numbers';

describe('parseNumber', () => {
  it.each([
    ['1.250,50', 1250.5],
    ['1250,5', 1250.5],
    ['1.250', 1250],
    ['2.5', 2.5],
    ['0.125', 0.125],
    ['1.250.000', 1_250_000],
    ['₺ 99,90', 99.9],
    ['-3,2', -3.2],
  ])('%s → %d', (text, value) => {
    expect(parseNumber(text)).toBe(value);
  });

  it.each(['', 'abc', '1,2,3', '1.2.3', '12.50,5', '1,250.50', '-'])(
    'okunamayan “%s” için sıfır değil, null döner',
    (text) => {
      expect(parseNumber(text)).toBeNull();
    },
  );
});

describe('para', () => {
  it('kuruşa çevirir ve düzenlenecek metne geri döner', () => {
    expect(parseMoney('1.250,50')).toBe(125_050);
    expect(parseMoney('0,29')).toBe(29);
    expect(moneyToInput(125_050)).toBe('1250,50');
    expect(moneyToInput(25_000)).toBe('250');
  });

  it('kuruş toplamında ikili taban artığı kalmaz', () => {
    expect((parseMoney('0,10') ?? 0) + (parseMoney('0,20') ?? 0)).toBe(parseMoney('0,30'));
  });

  it('Türkçe yazar', () => {
    expect(formatMoney(125_050).replaceAll(' ', ' ')).toMatch(/1\.250,50/);
  });
});

it('percent, boş bütünde sıfıra bölmez', () => {
  expect(percent(1, 0)).toBe(0);
  expect(percent(1, 3)).toBe(33);
});

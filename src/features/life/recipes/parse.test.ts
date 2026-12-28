import { describe, expect, it } from 'vitest';
import { parseAmount, parseIngredient, parseIngredients, stepMinutes } from './parse';
import { formatAmount } from './scale';

describe('miktarı okumak', () => {
  it.each([
    ['2', 2],
    ['0,5', 0.5],
    ['1/2', 0.5],
    ['1 1/2', 1.5],
    ['1½', 1.5],
    ['¾', 0.75],
    ['1.250', 1250],
  ])('“%s” okunur', (text, amount) => {
    expect(parseAmount(text)).toBe(amount);
  });

  it.each(['', 'biraz', '0', '1/0', '1/', '-2', '2-3', '1 250', '1 2 3'])(
    '“%s” sayı değildir',
    (text) => {
      expect(parseAmount(text)).toBeNull();
    },
  );

  it('ekrana yazılan miktar aynı değere geri okunur', () => {
    for (const amount of [0.25, 1 / 3, 0.5, 1.75, 2, 1.35, 1250])
      expect(parseAmount(formatAmount(amount))).toBeCloseTo(amount, 5);
  });
});

describe('malzeme satırı', () => {
  it.each([
    ['2 su bardağı un', 2, 'su bardağı', 'un'],
    ['- 1/2 çay kaşığı karabiber', 0.5, 'çay kaşığı', 'karabiber'],
    ['1 1/2 Su Bardağı süt', 1.5, 'Su Bardağı', 'süt'],
    ['1½ yemek kaşığı tereyağı', 1.5, 'yemek kaşığı', 'tereyağı'],
    ['200g kıyma', 200, 'g', 'kıyma'],
    ['yarım demet maydanoz', 0.5, 'demet', 'maydanoz'],
    ['bir buçuk litre su', 1.5, 'litre', 'su'],
    ['3 yumurta', 3, '', 'yumurta'],
    ['2 orta boy soğan', 2, '', 'orta boy soğan'],
  ])('“%s” ayrılır', (line, amount, unit, name) => {
    expect(parseIngredient(line)).toEqual({ amount, unit, name });
  });

  it.each(['tuz', '2-3 diş sarımsak', 'Sosu için:', '1 su bardağı', 'Bir miktar un', '00 un'])(
    '“%s” anlaşılmaz, bütün satır ada yazılır',
    (line) => {
      expect(parseIngredient(line)).toEqual({ amount: null, unit: '', name: line });
    },
  );

  it('boş satırlar atlanır, sıra korunur', () => {
    expect(parseIngredients('\n2 yumurta\n\n  • tuz\n').map(({ name }) => name)).toEqual([
      'yumurta',
      'tuz',
    ]);
  });
});

describe('adımdaki süreler', () => {
  it.each([
    ['Kısık ateşte 20 dakika pişir.', [20]],
    ['5 dk kavur, 20-25 dakika kaynat.', [5, 20]],
    ['Yarım saat dinlendir.', [30]],
    ['1,5 saat fırında tut.', [90]],
    ['1 saat 15 dakika beklet.', [75]],
    ['Birkaç dakika çevir.', []],
    ['Tuzunu at.', []],
  ])('%s', (text, minutes) => {
    expect(stepMinutes(text)).toEqual(minutes);
  });
});

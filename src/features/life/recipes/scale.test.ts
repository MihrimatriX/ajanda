import { describe, expect, it } from 'vitest';
import { amountText, formatAmount, scaleAmount, shoppingLine } from './scale';

const flour = { amount: 2, unit: 'su bardağı', name: 'un' };

describe('miktarı yazmak', () => {
  it.each([
    [0.5, '½'],
    [1.25, '1¼'],
    [0.33, '⅓'],
    [2 / 3, '⅔'],
    [3, '3'],
    [2.999, '3'],
    [1.35, '1,35'],
    [0.125, '0,125'],
    [1250, '1.250'],
  ])('%d, “%s” olur', (amount, text) => {
    expect(formatAmount(amount)).toBe(text);
  });
});

describe('kişi sayısına göre ölçeklemek', () => {
  it('yazıldığı kişi sayısında miktara dokunmaz', () => {
    expect(scaleAmount(0.5, 'adet', 4, 4)).toBe(0.5);
    expect(scaleAmount(1.37, 'kg', 4, 4)).toBe(1.37);
  });

  it.each([
    // Bardak: çeyrek, üçte bir ve yarım ölçülür.
    [2, 'su bardağı', 4, 2, '1'],
    [1, 'su bardağı', 4, 6, '1½'],
    [1, 'su bardağı', 6, 2, '⅓'],
    [1, 'çay bardağı', 3, 4, '1⅓'],
    [2, 'su bardağı', 4, 13, '6½'],
    // Kaşık: çeyreğe kadar, altına inmez.
    [1, 'yemek kaşığı', 4, 2, '½'],
    [1, 'yemek kaşığı', 3, 4, '1¼'],
    [1, 'çay kaşığı', 8, 1, '¼'],
    // Sayılan şeyler hep tam sayıdır ve yok olmaz.
    [3, 'adet', 4, 2, '2'],
    [2, 'diş', 4, 3, '2'],
    [1, '', 4, 1, '1'],
    // Tartılanlar yuvarlak sayıya oturur.
    [200, 'g', 6, 4, '135'],
    [500, 'ml', 4, 3, '380'],
    [1, 'kg', 3, 4, '1,35'],
    [1, 'demet', 4, 2, '½'],
  ])('%d %s, %d kişilikten %d kişiliğe: %s', (amount, unit, from, to, text) => {
    expect(formatAmount(scaleAmount(amount, unit, from, to))).toBe(text);
  });

  it('miktarı olmayan malzeme ölçeklenmez', () => {
    expect(amountText({ amount: null, unit: '', name: 'tuz' }, 4, 8)).toBe('');
    expect(amountText(flour, 4, 8)).toBe('4 su bardağı');
  });

  it('alışveriş satırında ad önde durur, Türkçe büyük harfle başlar', () => {
    expect(shoppingLine(flour, 4, 4)).toBe('Un, 2 su bardağı');
    expect(shoppingLine({ amount: 1, unit: 'demet', name: 'ıspanak' }, 4, 4)).toBe(
      'Ispanak, 1 demet',
    );
    expect(shoppingLine({ amount: null, unit: '', name: 'incir' }, 4, 2)).toBe('İncir');
  });
});

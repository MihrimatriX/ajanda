import { describe, expect, it } from 'vitest';
import { calculate } from './calculate';
import { evaluate, examples } from './evaluate';
import { makePassphrase, makePassword, strength } from './password';

const context = {
  today: '2026-12-28',
  rates: [
    { code: 'USD', value: 40, day: '2026-12-25' },
    { code: 'EUR', value: 50, day: '2026-12-20' },
  ],
};
const first = (text: string) => evaluate(text, context)[0];

describe('calculate', () => {
  it.each([
    ['2 + 3 * 4', 14],
    ['(2 + 3) * 4', 20],
    ['2 ^ 3 ^ 2', 512],
    ['-2 ^ 2', -4],
    ['10 - 2 - 3', 5],
    ['1.250,50 × 2', 2501],
    ['7 : 2', 3.5],
    ['0,1 + 0,2', 0.3],
  ])('%s = %d', (text, value) => {
    expect(calculate(text)).toEqual({ ok: true, value });
  });

  it('yüzdeyi toplamada soldaki sayıya göre alır', () => {
    expect(calculate('1250 + %20')).toEqual({ ok: true, value: 1500 });
    expect(calculate('100 - 18%')).toEqual({ ok: true, value: 82 });
    expect(calculate('200 * %50')).toEqual({ ok: true, value: 100 });
  });

  it('sıfıra bölmeyi söyler, yarım kalan işleme karışmaz', () => {
    expect(calculate('5 / 0')).toEqual({ ok: false, message: 'Sıfıra bölünmez' });
    expect(calculate('5 +')).toBeNull();
    expect(calculate('(2 + 3')).toBeNull();
    expect(calculate('42')).toBeNull();
  });

  it('kod çalıştırmaz', () => {
    expect(calculate('alert(1)')).toBeNull();
    expect(calculate('constructor')).toBeNull();
  });
});

describe('evaluate', () => {
  it('sıcaklığı çevirir ve olmayacak sıcaklığı söyler', () => {
    expect(first('72 f c')).toMatchObject({ kind: 'value', copy: '22,22 °C' });
    expect(first('0 c')).toMatchObject({ copy: '32 °F' });
    expect(first('-300 c')).toMatchObject({ kind: 'info' });
  });

  it('yaşı hesaplar', () => {
    expect(first('yaş 12.05.1994')).toMatchObject({ copy: '32 yaş, 7 ay, 16 gün' });
  });

  it('vücut kitle indeksini santim ya da metreyle hesaplar', () => {
    expect(first('vki 72 178')).toMatchObject({ copy: '22,7' });
    expect(first('vki 72 1,78')).toMatchObject({ copy: '22,7' });
    expect(first('vki 72 17')).toBeUndefined();
  });

  it('girilen kurla çevirir, eski günü söyler; kur yoksa sayfasına götürür', () => {
    expect(first('100 usd')).toMatchObject({ copy: '4.000 TRY' });
    expect(first('100 usd eur')).toMatchObject({ copy: '80 EUR' });
    expect(first('100 usd eur')?.detail).toContain('20 Aralık 2026');
    expect(first('5 gbp')).toMatchObject({ kind: 'go', to: '/para/kur' });
  });

  it('görevi Türkçe büyük harfle de tanır', () => {
    expect(first('görev: süt al')).toMatchObject({ kind: 'task', text: 'süt al' });
    expect(first('GÖREV süt al')).toMatchObject({ kind: 'task', text: 'süt al' });
  });

  it('sayfaları ada göre bulur', () => {
    expect(first('kartv')).toMatchObject({ kind: 'go', to: '/kariyer/kartvizit' });
  });

  it.each(examples.map(({ text }) => text.trim()).filter((text) => text !== 'görev:'))(
    'gösterilen “%s” örneği sonuç verir',
    (text) => {
      expect(first(text)).toBeDefined();
    },
  );
});

describe('parola', () => {
  it('istenen uzunlukta ve her gruptan karakterle üretir', () => {
    for (let i = 0; i < 200; i += 1) {
      const { text } = makePassword(12);
      expect(text).toHaveLength(12);
      expect(text).toMatch(/[a-z]/);
      expect(text).toMatch(/[A-Z]/);
      expect(text).toMatch(/\d/);
      expect(text).toMatch(/[!#%+\-=?@_]/);
      expect(text).not.toMatch(/[lIO01]/);
    }
  });

  it('kelimelerden parola kurar ve gücünü söyler', () => {
    expect(makePassphrase(6).text.split('-')).toHaveLength(6);
    expect(strength(makePassword(20).bits)).toBe('çok güçlü');
    expect(strength(makePassword(8).bits)).not.toBe('çok güçlü');
  });
});

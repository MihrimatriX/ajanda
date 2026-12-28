import { describe, expect, it } from 'vitest';
import { slug } from './files';
import { shifted } from './order';
import { excerpt, extractTags, fold, matches, textStats } from './text';

describe('arama', () => {
  it('Türkçe harfleri ASCII karşılığıyla da bulur', () => {
    expect(matches('Işık İSTANBUL çağrı', 'istanbul')).toBe(true);
    expect(matches('Işık', 'isik')).toBe(true);
    expect(matches('çağrı', 'cagri')).toBe(true);
    expect(matches('elma', 'armut')).toBe(false);
    expect(fold('IĞDIR')).toBe('igdir');
  });
});

describe('etiketler', () => {
  it('küçük harfe çevirir, yinelemez, başlıkları karıştırmaz', () => {
    expect(extractTags('# Başlık\n#İş toplantısı #iş #kitap-2 a#degil')).toEqual(['iş', 'kitap-2']);
  });
});

describe('sayım', () => {
  it('kelimeleri dile göre sayar', () => {
    expect(textStats('İşi bugün, yarın değil; 3 günde bitir!')).toMatchObject({ words: 7 });
    expect(textStats('')).toEqual({ words: 0, characters: 0, readingMinutes: 0 });
  });

  it('birleşik emojiyi parçalamadan da uzunluğu bulur', () => {
    expect(textStats('aşk').characters).toBe(3);
  });
});

it('özet, markdown işaretlerini ayıklar', () => {
  expect(excerpt('## Liste\n- [bağlantı](https://ornek.com) ve **kalın** #etiket')).toBe(
    'Liste bağlantı ve kalın',
  );
  expect(excerpt('a'.repeat(200), 10)).toBe(`${'a'.repeat(10)}…`);
});

it('dosya adı güvenli ve boş kalmaz', () => {
  expect(slug('Işıl Çağlayan: CV (2026)')).toBe('isil-caglayan-cv-2026');
  expect(slug('***')).toBe('dosya');
});

it('sırada bir adım kaydırır, uçta durur', () => {
  expect(shifted(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
  expect(shifted(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']);
  expect(shifted(['a', 'b'], 'yok', 1)).toEqual(['a', 'b']);
});

import { describe, expect, it } from 'vitest';
import { emptyDocuments } from '@/db/db';
import type { Application, Cv } from '@/db/schema';
import { moveTo } from './applications';
import { pairs, textOn } from './card-face';
import { vCard } from './contact';
import { matchKeywords } from './keywords';
import { adjust, cropRect, MAX_ZOOM, NONE, pan, ratios, START } from './photo';
import { makeQr, qrSvg } from './qr';

describe('anahtar kelimeler', () => {
  const ad = `React ve TypeScript ile çalışacak deneyimli geliştirici arıyoruz.
React'te form, C# ve .NET, CI/CD bilgisi. TypeScript şart. Müşterinin açtığı digital ekranları kurmak. Testleri Playwright ile yazıyoruz.`;
  const result = matchKeywords(ad, 'React, C#, .NET. Test yazarım. Geliştiriciyim.');
  const find = (word: string) => result.find((item) => item.word === word);

  it('CV’de geçeni ve geçmeyeni ayırır', () => {
    expect(find('React')).toMatchObject({ count: 2, found: true });
    expect(find('C#')?.found).toBe(true);
    expect(find('.NET')?.found).toBe(true);
    expect(find('TypeScript')).toMatchObject({ count: 2, found: false });
    expect(find('Playwright')?.found).toBe(false);
  });

  it('Türkçe ekleri aynı kökte toplar', () => {
    expect(result.find(({ word }) => word.startsWith('Test'))?.found).toBe(true);
    expect(find('geliştirici')?.found).toBe(true);
  });

  it.each([
    ['Java', 'JavaScript', false],
    ['Script', 'Scripting', true],
    ['React', 'ReactJS', true],
    ['proje', 'projelerinde', true],
    ['data', 'database', false],
  ])('%s ile %s aynı kökten mi: %s', (word, text, found) => {
    expect(matchKeywords(word, text)[0]?.found).toBe(found);
  });

  it('eklerden oluşan çok uzun bir kelimede takılmaz', () => {
    const long = `test${'es'.repeat(500)}`;
    expect(matchKeywords('test', long)[0]?.found).toBe(true);
    expect(matchKeywords('test', `${long}b`)[0]?.found).toBe(false);
  });

  it('bilinen kısa adları büyük harfle yazılınca sayar', () => {
    const words = matchKeywords('Go ve Qt bilen. We go fast, R ya da C ile.', 'Go');
    expect(words.map(({ word }) => word)).toEqual(expect.arrayContaining(['Go', 'Qt', 'R', 'C']));
    expect(words.find(({ word }) => word === 'Go')).toMatchObject({ count: 1, found: true });
  });

  it('ilan kalıplarını saymaz', () => {
    const listed = result.map(({ word }) => word);
    for (const word of ['ve', 'ile', 'arıyoruz', 'deneyimli', 'bilgisi', 'açtığı', 'kurmak'])
      expect(listed).not.toContain(word);
    expect(listed).toContain('digital');
  });
});

describe('rehber kaydı ve karekod', () => {
  const cv: Cv = {
    ...emptyDocuments.cv,
    name: 'Ayşe Nur Yılmaz',
    title: 'Tasarımcı; danışman',
    email: 'ayse@ornek.com',
  };

  it('soyadını ayırır, özel işaretleri kaçırır, boş alanı yazmaz', () => {
    const lines = vCard(cv, 'Kavak, Ltd').split('\r\n');
    expect(lines).toContain('N:Yılmaz;Ayşe Nur;;;');
    expect(lines).toContain('TITLE:Tasarımcı\\; danışman');
    expect(lines).toContain('ORG:Kavak\\, Ltd');
    expect(lines.some((line) => line.startsWith('TEL'))).toBe(false);
  });

  it('karekodun üç köşesindeki bulucu desenler yerindedir', () => {
    const qr = makeQr('https://ornek.com');
    expect(qr?.size).toBeGreaterThanOrEqual(21);
    const size = qr?.size ?? 0;
    // Bulucu desenin ilk satırı yedi koyu karedir.
    expect(qr?.path).toContain('M0 0h7v1h-7z');
    expect(qr?.path).toContain(`M${size - 7} 0h7v1h-7z`);
    expect(qr?.path).toContain(`M0 ${size - 7}h7v1h-7z`);
  });

  it('dosyada okuyucuların istediği boşluğu bırakır', () => {
    const svg = qrSvg({ size: 21, path: '' });
    expect(svg).toContain('viewBox="-4 -4 29 29"');
  });

  it('sığmayan metinde çökmez', () => {
    expect(makeQr('')).toBeNull();
    expect(makeQr('x'.repeat(5000))).toBeNull();
  });
});

describe('fotoğraf', () => {
  const image = { width: 3000, height: 2000 };

  it.each(ratios)('$label oranında kırpar ve fotoğrafın dışına taşmaz', ({ value }) => {
    for (const zoom of [1, 2.35, MAX_ZOOM])
      for (const x of [0, 0.5, 1])
        for (const y of [0, 0.5, 1]) {
          const crop = cropRect(image, value, { zoom, x, y });
          expect(crop.width / crop.height).toBeCloseTo(value, 6);
          expect(crop.x).toBeGreaterThanOrEqual(0);
          expect(crop.y).toBeGreaterThanOrEqual(0);
          expect(crop.x + crop.width).toBeLessThanOrEqual(image.width + 1e-6);
          expect(crop.y + crop.height).toBeLessThanOrEqual(image.height + 1e-6);
        }
  });

  it('sürükleyince fotoğraf parmağı izler, kenarda durur', () => {
    const moved = pan(image, 1, START, 100, 0);
    expect(cropRect(image, 1, moved).x).toBeCloseTo(cropRect(image, 1, START).x - 100, 6);
    expect(pan(image, 1, START, 99_999, 0).x).toBe(0);
    // Dikeyde pay yok; ortada kalır.
    expect(pan(image, 1, START, 0, 500).y).toBe(0.5);
  });

  it('ayarsız hâli pikselleri değiştirmez', () => {
    const pixels = new Uint8ClampedArray([10, 120, 250, 255]);
    adjust(pixels, NONE);
    expect([...pixels]).toEqual([10, 120, 250, 255]);
  });

  it('renk sıfırlanınca gri olur, saydamlığa dokunulmaz', () => {
    const pixels = new Uint8ClampedArray([200, 50, 20, 128]);
    adjust(pixels, { ...NONE, saturation: -100 });
    const [r, g, b, alpha] = pixels;
    expect(r).toBe(g);
    expect(g).toBe(b);
    expect(alpha).toBe(128);
  });

  it('sıcaklık kırmızıyı artırır, maviyi azaltır', () => {
    const pixels = new Uint8ClampedArray([100, 100, 100, 255]);
    adjust(pixels, { ...NONE, warmth: 50 });
    expect(pixels[0]).toBeGreaterThan(100);
    expect(pixels[2]).toBeLessThan(100);
  });
});

it.each(pairs)('kartvizitin hazır rengi $name üstünde yazı okunur', ({ from, to }) => {
  const design = { ...emptyDocuments.businessCard, pattern: 'gradient' as const, from, to };
  expect(textOn(design).contrast).toBeGreaterThanOrEqual(4.5);
});

describe('başvurunun aşaması', () => {
  const application: Application = {
    id: 'a',
    company: 'Kavak',
    role: 'Geliştirici',
    stage: 'wish',
    order: 0,
    url: '',
    email: '',
    ad: '',
    notes: '',
    appliedOn: null,
    interviewOn: null,
  };

  it('ilk başvuruda günü yazar, sonra değiştirmez', () => {
    const applied = moveTo(application, 'applied', '2026-12-01');
    expect(applied.appliedOn).toBe('2026-12-01');
    expect(moveTo(applied, 'interview', '2026-12-28').appliedOn).toBe('2026-12-01');
  });

  it('başvurmadan kapanan ilana gün yazmaz', () => {
    expect(moveTo(application, 'closed', '2026-12-28').appliedOn).toBeNull();
  });
});

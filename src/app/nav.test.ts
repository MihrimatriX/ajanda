import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sections, toneOf, utilities } from './nav';

describe('bölüm renkleri', () => {
  it('alt sayfa bölümünün rengindedir, bilinmeyen adres Bugün’ünkünde', () => {
    expect(toneOf('/')).toBe('violet');
    expect(toneOf('/para/kur')).toBe(toneOf('/para'));
    expect(toneOf('/parasut')).toBe('violet');
  });

  it('index.html ilk boyamada aynı rengi verir', () => {
    const html = readFileSync('index.html', 'utf8');
    const table = html.slice(html.indexOf('const tones = {'), html.indexOf('};'));
    const early = Object.fromEntries(
      [...table.matchAll(/(\w+): '(\w+)'/g)].map(([, part, tone]) => [`/${part}`, tone]),
    );
    const late = [...sections, ...utilities].filter(({ to }) => to !== '/');
    expect(early).toEqual(Object.fromEntries(late.map(({ to, tone }) => [to, tone])));
  });
});

/**
 * Stil dosyalarının iki dünyası: `base.css`teki ortak sınıflar adıyla, `*.module.css`tekiler
 * derlemede değişen adlarla durur. Testlerde adlar değişmediği için modülde `:global` olmadan yazılan
 * ortak sınıf burada çalışır görünür, yayımlanan sayfada ise hiçbir şeyi seçmez.
 */
import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// `?raw` burada boş metin verir: Vitest stil dosyalarını kendisi işler. O yüzden diskten okunur.
const read = (pattern: string) =>
  globSync(pattern).map((path) => [path, readFileSync(path, 'utf8')] as const);

const classes = (css: string) => new Set([...css.matchAll(/\.([a-z][\w-]*)/gi)].map((m) => m[1]!));
const bare = (css: string) =>
  css.replaceAll(/\/\*[\s\S]*?\*\//g, '').replaceAll(/:global\([^)]*\)/g, '');

describe('stil dosyaları', () => {
  it('ortak sınıflar modüllerde :global ile seçilir', () => {
    const shared = classes(bare(readFileSync('src/styles/base.css', 'utf8')));
    const modules = read('src/**/*.module.css');
    const components = read('src/**/*.tsx');
    expect(shared).toContain('numeral');
    const wrong = modules.flatMap(([path, css]) => {
      const file = path.slice(path.lastIndexOf('/') + 1);
      const users = components
        .filter(([, code]) => code.includes(`/${file}'`))
        .map(([, code]) => code);
      return (
        [...classes(bare(css))]
          .filter((name) => shared.has(name))
          // Aynı adda kendi sınıfı olan modül bileşende `styles.ad` diye kullanılır; o sorun değildir.
          .filter((name) => !users.some((code) => code.includes(`styles.${name}`)))
          .map((name) => `${path}: .${name}`)
      );
    });
    expect(modules.length).toBeGreaterThan(30);
    expect(wrong).toEqual([]);
  });
});

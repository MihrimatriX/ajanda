/**
 * GitHub Pages çıktısı: `npm run build:pages` -> dist-pages/.
 *
 * - `/ajanda/`           site/ klasöründeki tanıtım sayfası
 * - `/ajanda/uygulama/`  uygulamanın kendisi, bu alt adrese göre derlenmiş
 * - `/ajanda/404.html`   uygulamanın kopyası. Pages'te adres yönlendirme kuralı yoktur; olmayan her
 *   dosya için bu sayfa gelir, yani `/ajanda/uygulama/para` yenilenince uygulama yine açılır.
 *
 * Tanıtım sayfası renkleri, yazı tipini ve ekran görüntülerini projeden alır; ikinci kopya tutulmaz.
 * Sayfada adı geçen bir görüntü yoksa derleme durur.
 */
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

/** Deponun adı değişirse burası ve package.json'daki `preview:pages` değişir. */
const SITE = '/ajanda/';
const APP = `${SITE}uygulama/`;

const path = (relative) => fileURLToPath(new URL(`../${relative}`, import.meta.url));
const OUT = path('dist-pages');

rmSync(OUT, { recursive: true, force: true });
await build({ root: path('.'), base: APP, build: { outDir: `${OUT}/uygulama` } });

cpSync(path('site'), OUT, { recursive: true });
copyFileSync(path('public/favicon.svg'), `${OUT}/favicon.svg`);
copyFileSync(path('src/styles/tokens.css'), `${OUT}/tokens.css`);

mkdirSync(`${OUT}/yazi`);
for (const file of ['archivo-latin-wdth-normal.woff2', 'archivo-latin-ext-wdth-normal.woff2'])
  copyFileSync(
    path(`node_modules/@fontsource-variable/archivo/files/${file}`),
    `${OUT}/yazi/${file}`,
  );

mkdirSync(`${OUT}/ekran`);
const landing = readFileSync(`${OUT}/index.html`, 'utf8');
for (const [, file] of landing.matchAll(/ekran\/([\w-]+\.webp)/g))
  copyFileSync(path(`docs/ekran-goruntuleri/${file}`), `${OUT}/ekran/${file}`);

// Uygulamanın dışındaki bilinmeyen adres tanıtım sayfasına döner.
const app = readFileSync(`${OUT}/uygulama/index.html`, 'utf8');
const redirect = `<script>if (!location.pathname.startsWith('${APP}')) location.replace('${SITE}');</script>`;
writeFileSync(`${OUT}/404.html`, app.replace('<head>', `<head>\n    ${redirect}`));

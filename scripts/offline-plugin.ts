/**
 * Derlemenin sonunda `sw.js`yi yazar: src/app/service-worker.js, içine o derlemenin dosya listesi
 * konmuş hâliyle. Liste elle tutulmaz; yeni bir sayfa ya da simge kendiliğinden girer.
 *
 * Hazır eklenti (`vite-plugin-pwa`) kullanılmadı: Workbox'la birlikte eski Babel ve Rollup'ın da
 * içinde olduğu yüzlerce paket getirir, buradaki iş ise bir dosya listesidir.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/** Kurulumda inmeyenler: PDF okuyucu 1,7 MB'tır, Vietnamca harfler ise hiç gerekmeyebilir. */
const onDemandFiles = /^assets\/(?:pdf[.-]|archivo-vietnamese)/;

export function offline(): Plugin {
  let publicDir = '';
  return {
    name: 'ajanda-offline',
    apply: 'build',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle: {
      // index.html'i Vite de bu adımda ekler; ondan sonra çalışmalı.
      order: 'post',
      handler(_, bundle) {
        const html = bundle['index.html'];
        if (html?.type !== 'asset') this.error('index.html derleme çıktısında yok');
        const page = html.source.toString();

        const publicFiles = readdirSync(publicDir);
        const built = Object.keys(bundle).filter((file) => file.startsWith('assets/'));
        const onDemand = built.filter((file) => onDemandFiles.test(file)).toSorted();
        const files = [...built.filter((file) => !onDemandFiles.test(file)), ...publicFiles];
        files.sort();

        // `assets/` adları içeriğin özetini taşır; `public/` dosyalarının kendisine bakılır.
        const hash = createHash('sha256').update(JSON.stringify([page, files, onDemand]));
        for (const file of publicFiles) hash.update(readFileSync(join(publicDir, file)));
        const version = hash.digest('hex').slice(0, 12);

        const source = readFileSync(
          new URL('../src/app/service-worker.js', import.meta.url),
          'utf8',
        );
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: source.replace(
            'self.ajandaBuild;',
            () => `${JSON.stringify({ version, page, files, onDemand })};`,
          ),
        });
      },
    },
  };
}

import { screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSample } from '@/db/sample';
import { toDayKey } from '@/lib/dates';
import { openApp } from './app';

const paths = [
  '/',
  '/odak',
  '/defter',
  '/defter/ornek-not-gorusme',
  '/defter/ornek-not-ekran',
  '/para',
  '/para/birikim',
  '/para/bolusme',
  '/para/kur',
  '/kartlar',
  '/kartlar/ornek-deste-kelime',
  '/kartlar/ornek-deste-kelime/calis',
  '/kartlar/ornek-deste-kelime/sinav',
  '/kariyer',
  '/kariyer/basvuru/ornek-basvuru-0',
  '/kariyer/cv',
  '/kariyer/fotograf',
  '/kariyer/kartvizit',
  '/kariyer/imza',
  '/kariyer/github',
  '/yasam',
  '/yasam/tarif/ornek-tarif-mercimek',
  '/yasam/tarif/ornek-tarif-mercimek?duzenle=1',
  '/yasam/tarif/ornek-tarif-mercimek?adim=1',
  '/yasam/antrenman',
  '/yasam/antrenman/ornek-antrenman-son',
  '/yasam/antrenman?program=ornek-program-tum',
  '/yasam/hava',
  '/ozet',
  '/mola',
  '/mola/xox',
  '/mola/tas-kagit-makas',
  '/mola/renk',
  '/mola/yirmi-bir',
  '/mola/satranc',
  '/mola/kosu',
  '/mola/yazma-hizi',
  '/mola/davul',
  '/mola/piyano',
  '/mola/uyum',
  '/mola/gorsel-saka',
  '/mola/test',
  '/mola/test/ornek-test-mola',
  '/mola/test/ornek-test-mola/duzenle',
  '/mola/hikaye',
  '/mola/hikaye/ornek-hikaye-anahtar',
  '/mola/hikaye/ornek-hikaye-anahtar/duzenle',
  '/mola/macera',
  '/mola/ara',
  '/ayarlar',
  '/yardim',
  '/boyle-bir-sayfa-yok',
];

/** Renk karşıtlığı burada ölçülemez (jsdom boyamaz); onu `lib/color.test.ts` hesaplar. */
const accessibilityProblems = async () => {
  const { violations } = await axe.run(document.body, {
    // Stil dosyalarını ağdan yeniden okumaya çalışıp zaman aşımını bekliyor; burada ağ yok.
    preload: false,
    rules: { 'color-contrast': { enabled: false } },
  });
  return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' | ')}`);
};

describe.each([
  ['örnek kayıtlarla', true],
  ['boş ajandada', false],
])('%s', (_, withSample) => {
  beforeEach(async () => {
    if (withSample) await loadSample(toDayKey(new Date()));
  });

  it.each(paths)(
    '%s açılır, konsola hata yazmaz, erişilebilirlik kurallarına uyar',
    async (path) => {
      const error = vi.spyOn(console, 'error');
      await openApp(path);
      await waitFor(() => expect(screen.queryByText('Açılıyor…')).not.toBeInTheDocument(), {
        timeout: 15_000,
      });
      expect(document.title).toMatch(/Ajanda$/);
      expect(screen.queryByRole('heading', { name: 'Bir şey ters gitti' })).not.toBeInTheDocument();
      expect(await accessibilityProblems()).toEqual([]);
      expect(error).not.toHaveBeenCalled();
      // Alt sekmesi olan bölümlerde, ayrıntı sayfaları da içinde, hep tek sekme işaretlidir.
      const tabs = screen.queryAllByRole('navigation', { name: /bölümleri$/ });
      const open = tabs.map((nav) => nav.querySelectorAll('[aria-current="page"]').length);
      expect(open).toEqual(tabs.map(() => 1));
    },
  );
});

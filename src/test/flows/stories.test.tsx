/** Test ve hikâye hazırlama, çözme, okuma akışları; ayrıca macera ve erişilebilirlik. */
import { screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/db/db';
import { loadSample } from '@/db/sample';
import { toDayKey } from '@/lib/dates';
import { openApp, type App } from '../app';
import { watchDownloads } from '../downloads';

const button = (name: string | RegExp) => screen.findByRole('button', { name });
const link = (name: string | RegExp) => screen.findByRole('link', { name });
const press = async (user: App['user'], name: string | RegExp) => user.click(await button(name));
/** Menüden seçer; iş, menü kapanıp odak düğmeye döndükten sonra çalışır. */
const pick = async (user: App['user'], name: string) =>
  user.click(await screen.findByRole('menuitem', { name }));
const follow = async (user: App['user'], name: string | RegExp) => user.click(await link(name));
const group = async (name: string) => within(await screen.findByRole('group', { name }));

describe('Testler', () => {
  it('test hazırlanır, denetim boşalana dek doldurulur, çözülür', async () => {
    const { user } = await openApp('/mola/test');
    await press(user, 'İlk testi hazırla');
    await user.type(await screen.findByLabelText('Adı'), 'Hangi mevsimsin?{Enter}');

    const [first, second] = [await group('Sonuç 1'), await group('Sonuç 2')];
    // Denetim satırı, düzeltilecek alana götürür.
    await press(user, '1. sonucun adı boş.');
    expect(first.getByLabelText('Adı')).toHaveFocus();
    await user.type(first.getByLabelText('Adı'), 'Kış');
    await user.type(first.getByLabelText('Çıkınca okunacak metin'), 'Battaniye senin.');
    await user.type(second.getByLabelText('Adı'), 'Yaz');
    await user.type(second.getByLabelText('Çıkınca okunacak metin'), 'Karpuz senin.');
    for (const number of [1, 2]) {
      const question = await group(`Soru ${number}`);
      await user.type(question.getByLabelText('Soru'), `Soru metni ${number}`);
      await user.type(question.getByLabelText('Şıklar'), `Kar ${number}`);
      await user.type(question.getByLabelText('2. şık'), `Güneş ${number}`);
      // Yeni sorunun şıkları sonuçlara kendiliğinden bağlıdır.
      await waitFor(() => {
        expect(question.getByLabelText('Puanı kime')).toHaveDisplayValue('Kış');
        expect(question.getByLabelText('2. şıkkın puanı kime')).toHaveDisplayValue('Yaz');
      });
    }
    expect(await screen.findByText('Eksik yok, her sonuç çıkabiliyor.')).toBeVisible();

    await follow(user, 'Testi çöz');
    await screen.findByRole('heading', { level: 1, name: 'Hangi mevsimsin?' });
    expect(screen.getByText(/psikolojik bir değerlendirme değildir/)).toBeVisible();
    await press(user, 'Başla');
    expect(await screen.findByRole('heading', { name: 'Soru metni 1' })).toHaveFocus();
    await press(user, 'Devam');
    expect(await screen.findByRole('alert')).toHaveTextContent('bir şık seç');
    await user.click(screen.getByRole('radio', { name: 'Güneş 1' }));
    await press(user, 'Devam');
    expect(await screen.findByText('2 / 2')).toBeVisible();
    // Geri dönünce seçim durur.
    await press(user, 'Önceki soru');
    expect(await screen.findByRole('radio', { name: 'Güneş 1' })).toBeChecked();
    await press(user, 'Devam');
    await user.click(await screen.findByRole('radio', { name: 'Kar 2' }));
    await press(user, 'Sonucu gör');
    // Birer puan: eşitlikte listede önce yazılan çıkar.
    expect(await screen.findByRole('heading', { name: 'Sonucun Kış' })).toHaveFocus();
    expect(screen.getByText('Battaniye senin.')).toBeVisible();
    expect(screen.getByText(/“Yaz” ile eşit puan aldı/)).toBeVisible();
    await press(user, 'Yeniden çöz');
    expect(await screen.findByText('1 / 2')).toBeVisible();
  });

  it('ayrıntılı puan açılır, basite dönüş geri alınır; hiç çıkmayan sonuç söylenir', async () => {
    await loadSample(toDayKey(new Date()));
    const { user } = await openApp('/mola/test/ornek-test-mola/duzenle');
    expect(await screen.findByText('Eksik yok, her sonuç çıkabiliyor.')).toBeVisible();
    const detail = screen.getByRole('checkbox', { name: 'Ayrıntılı puan' });
    await user.click(detail);
    const question = await group('Soru 1');
    const option = within(question.getByRole('group', { name: '1. şıkkın puanları' }));
    await user.selectOptions(option.getByLabelText('Mutfak müdavimi'), '3');
    await waitFor(async () =>
      expect(
        Object.values((await db.quizzes.get('ornek-test-mola'))!.questions[0]!.options[0]!.points),
      ).toEqual([1, 3]),
    );
    await user.click(detail);
    expect(await question.findByLabelText('Puanı kime')).toHaveDisplayValue('Mutfak müdavimi');
    await press(user, 'Geri al');
    await waitFor(() => expect(detail).toBeChecked());

    await db.quizzes
      .where('id')
      .equals('ornek-test-mola')
      .modify((quiz) => {
        const [, , walker] = quiz.results;
        for (const { options } of quiz.questions)
          for (const { points } of options) delete points[walker!.id];
      });
    expect(await button(/“Koridor gezgini” hiç çıkmıyor/)).toBeVisible();
  });

  it('soru taşınır, silinir ve geri alınır; en az iki soru kalır', async () => {
    await loadSample(toDayKey(new Date()));
    const { user } = await openApp('/mola/test/ornek-test-mola/duzenle');
    const order = async () =>
      (await db.quizzes.get('ornek-test-mola'))!.questions.map(({ id }) => id.at(-1)).join('');
    await press(user, 'Aşağı taşı: Soru 1');
    await waitFor(async () => expect(await order()).toBe('21345'));
    await press(user, 'Sil: Soru 5');
    await waitFor(async () => expect(await order()).toBe('2134'));
    await press(user, 'Geri al');
    await waitFor(async () => expect(await order()).toBe('21345'));
    for (const number of [5, 4, 3]) await press(user, `Sil: Soru ${number}`);
    await waitFor(async () => expect(await order()).toBe('21'));
    expect(screen.queryByRole('button', { name: /^Sil: Soru/ })).not.toBeInTheDocument();
  });

  it('listeden silinen test geri gelir', async () => {
    await loadSample(toDayKey(new Date()));
    const { user } = await openApp('/mola/test');
    await press(user, 'Sil: Hangi mola tipisin?');
    expect(await button('İlk testi hazırla')).toBeVisible();
    await press(user, 'Geri al');
    expect(await link('Çöz: Hangi mola tipisin?')).toBeVisible();
  });
});

describe('Hikâyeler', () => {
  it('hikâye yazılır: seçenekten yeni sahne açılır, işaret koşulu çalışır, okunur', async () => {
    const { user } = await openApp('/mola/hikaye');
    await press(user, 'İlk hikâyeyi yaz');
    await user.type(await screen.findByLabelText('Adı'), 'Bodrum{Enter}');

    await user.type(await screen.findByLabelText('Metin'), 'Merdiven karanlık.');
    await press(user, 'Seçenek ekle');
    await user.type(await screen.findByLabelText('Seçenek'), 'Feneri al');
    await user.selectOptions(screen.getByLabelText('Gittiği sahne'), 'Yeni sahne oluştur');
    await waitFor(() =>
      expect(screen.getByLabelText('Gittiği sahne')).toHaveDisplayValue('Feneri al'),
    );
    await user.click(screen.getByText('Koşul'));
    await user.type(screen.getByLabelText('Seçilince verdiği işaret'), ' Fener');
    expect(await screen.findByText('Koşul: “fener” verir')).toBeVisible();

    await press(user, 'Sahneyi aç: Feneri al');
    expect(await screen.findByRole('heading', { level: 2, name: 'Feneri al' })).toHaveFocus();
    await press(user, '“Feneri al” sahnesinin metni boş.');
    expect(screen.getByLabelText('Metin')).toHaveFocus();
    await user.type(screen.getByLabelText('Metin'), 'Fener elinde.');
    expect(await screen.findByText('Eksik yok, her sahneye ulaşılıyor.')).toBeVisible();

    // Yalnız başka bir işaretle görünen tek seçenek okuru kapana kıstırır.
    await press(user, 'Seçenek ekle');
    await user.type(await screen.findByLabelText('Seçenek'), 'Kapıyı aç');
    await user.selectOptions(screen.getByLabelText('Gittiği sahne'), 'Yeni sahne oluştur');
    await user.click(screen.getByText('Koşul'));
    await user.type(screen.getByLabelText('Bu işaret varsa görünür'), 'anahtar');
    expect(await button(/bütün seçenekler gizlenebilir/)).toBeVisible();
    await user.clear(screen.getByLabelText('Bu işaret varsa görünür'));
    await user.type(screen.getByLabelText('Bu işaret varsa görünür'), 'fener');
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /gizlenebilir/ })).not.toBeInTheDocument(),
    );

    await follow(user, 'Oku');
    await press(user, 'Başla');
    await press(user, 'Feneri al');
    expect(await screen.findByRole('heading', { level: 2, name: 'Feneri al' })).toHaveFocus();
    expect(await button('Kapıyı aç')).toBeVisible();
    expect(await db.storySaves.toArray()).toMatchObject([{ flags: ['fener'] }]);
  });

  it('kalınan yer durur; geri ve baştan başlama çalışır', async () => {
    await loadSample(toDayKey(new Date()));
    const { user, router } = await openApp('/mola/hikaye');
    await follow(user, 'Oku: Kayıp anahtar');
    await press(user, 'Başla');
    expect(await screen.findByRole('heading', { name: 'Kapının önü' })).toHaveFocus();
    await press(user, 'Geldiğin yolu geri yürü');
    await press(user, 'Poşetten bir parça peynir uzat');
    expect(await button('Anahtarı çevir')).toBeVisible();

    await follow(user, 'Hikâyeler');
    await follow(user, 'Devam et: Kayıp anahtar');
    expect(await screen.findByRole('heading', { name: 'Yine kapı' })).toBeVisible();
    // Geri alınan adımda anahtar da geri verilir.
    await press(user, 'Bir adım geri');
    await press(user, 'Kediyi rahatsız etme, eve dön');
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Anahtarı çevir' })).not.toBeInTheDocument(),
    );
    await press(user, 'Karşı komşunun ziline bas');
    await press(user, 'Çaya kal');
    expect(await screen.findByText(/2 sonu var/)).toBeVisible();
    await press(user, 'Baştan başla');
    expect(await screen.findByRole('heading', { name: 'Kapının önü' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/mola/hikaye/ornek-hikaye-anahtar');
  });

  it('sahneden deneme, okurun kayıtlı yerine dokunmaz', async () => {
    await loadSample(toDayKey(new Date()));
    const { user } = await openApp('/mola/hikaye/ornek-hikaye-anahtar/duzenle');
    await press(user, /^Yine kapı/);
    await follow(user, 'Bu sahneden dene');
    // Sahneye gelinen yolun işaretleriyle açılır; anahtarlı ya da anahtarsız, okur takılmaz.
    expect(await screen.findByText('Deneme: yerin kaydedilmez.')).toBeVisible();
    await press(user, 'Bir adım geri');
    expect(await screen.findByRole('heading', { level: 2, name: 'Karşı komşu' })).toBeVisible();
    expect(await db.storySaves.count()).toBe(0);
    await follow(user, 'Düzenlemeye dön');
    expect(await screen.findByLabelText('Başlık')).toHaveValue('Karşı komşu');
  });

  it('sahne silinir, seçenek hedefsiz kalır, geri alınca bağ döner', async () => {
    await loadSample(toDayKey(new Date()));
    const { user } = await openApp('/mola/hikaye/ornek-hikaye-anahtar/duzenle');
    await press(user, /^İkinci bardak/);
    await press(user, 'Sahneyi sil');
    expect(await button(/2. seçeneği hiçbir sahneye gitmiyor/)).toBeVisible();
    expect(await screen.findByLabelText('Başlık')).toHaveValue('Kapının önü');
    await press(user, 'Geri al');
    expect(await screen.findByText('Eksik yok, her sahneye ulaşılıyor.')).toBeVisible();
  });

  it('dosyaya iner, dosyadan ikinci bir hikâye olarak alınır; yabancı dosya nedeniyle geri çevrilir', async () => {
    await loadSample(toDayKey(new Date()));
    const lastDownload = watchDownloads();
    const { user } = await openApp('/mola/hikaye/ornek-hikaye-anahtar/duzenle');
    await press(user, 'İndir');
    await pick(user, 'Okur için web sayfası');
    await waitFor(() => expect(lastDownload()?.name).toBe('kayip-anahtar.html'));
    expect(await lastDownload()!.blob.text()).toContain('<title>Kayıp anahtar</title>');
    await press(user, 'İndir');
    await pick(user, 'Ajanda dosyası');
    await waitFor(() => expect(lastDownload()?.name).toBe('kayip-anahtar.json'));
    const { name, blob } = lastDownload()!;

    await follow(user, 'Hikâyeler');
    const input = await screen.findByLabelText('Hikâye dosyası');
    await user.upload(input, new File(['{}'], 'yanlis.json', { type: 'application/json' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('hikâye değil');
    await user.upload(input, new File([await blob.text()], name, { type: 'application/json' }));
    await waitFor(async () => expect(await db.stories.count()).toBe(2));
    expect(await screen.findAllByRole('link', { name: 'Oku: Kayıp anahtar' })).toHaveLength(2);
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });
});

it('hazır macera oynanır, yeri kendi kimliğiyle saklanır', async () => {
  const { user } = await openApp('/mola/macera');
  await press(user, 'Başla');
  await press(user, 'Kedinin peşinden çay ocağına gir');
  await press(user, 'Anahtarı iste, köşke çık');
  expect(await screen.findByRole('heading', { name: 'Kaptan köşkü' })).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Fenerin anahtarını sor' })).not.toBeInTheDocument();
  await press(user, '“Sabahı bekleyelim” de');
  await press(user, 'Çayları dağıt, sabahı bekle');
  expect(await screen.findByText(/3 sonu var/)).toBeVisible();
  expect(await db.storySaves.toArray()).toMatchObject([{ storyId: 'macera', sceneId: 'sabah' }]);
});

/** Adres ve varsa o sayfada basılınca açılan ikinci ekranın düğmesi. */
const screens: [path: string, next: string | null][] = [
  ['/mola/test', null],
  ['/mola/test/ornek-test-mola', 'Başla'],
  ['/mola/test/ornek-test-mola/duzenle', 'Ayrıntılı puan'],
  ['/mola/hikaye', null],
  ['/mola/hikaye/ornek-hikaye-anahtar', 'Başla'],
  ['/mola/hikaye/ornek-hikaye-anahtar?sahne=ornek-hikaye-anahtar-kilit', null],
  ['/mola/hikaye/ornek-hikaye-anahtar/duzenle', 'Kapak'],
];

it.each(screens)('%s erişilebilirlik kurallarına uyar, konsola hata yazmaz', async (path, next) => {
  await loadSample(toDayKey(new Date()));
  const error = vi.spyOn(console, 'error');
  const { user } = await openApp(path);
  await waitFor(() => expect(screen.queryByText('Açılıyor…')).not.toBeInTheDocument());
  const problems = async () => {
    const { violations } = await axe.run(document.body, {
      preload: false,
      rules: { 'color-contrast': { enabled: false } },
    });
    return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' | ')}`);
  };
  const found = await problems();
  if (next) {
    await user.click(screen.getByText(next));
    found.push(...(await problems()));
  }
  expect(found).toEqual([]);
  expect(error).not.toHaveBeenCalled();
});

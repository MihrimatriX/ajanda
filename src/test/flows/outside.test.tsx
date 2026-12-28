/** Dış servis kullanan sayfalar. Gerçek servise gidilmez; yanıtlar `src/test/outside.ts` içindedir. */
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { db, readDocument } from '@/db/db';
import { setService } from '@/db/services';
import { toDayKey } from '@/lib/dates';
import { openApp } from '../app';
import { forecastAnswer, githubRepos, githubUser, mockServices, placesAnswer } from '../outside';

const offset = -new Date().getTimezoneOffset() * 60;
/** Cihazın bugünü ve bu saati için tahmin; testin çalıştığı güne bağlı kalmaz. */
const forecast = () => {
  const now = new Date();
  const hour = String(now.getHours()).padStart(2, '0');
  return forecastAnswer(toDayKey(now), `${toDayKey(now)}T${hour}:00`, offset);
};
const weather = () =>
  mockServices({ 'geocoding-api.open-meteo.com': placesAnswer, 'api.open-meteo.com': forecast });
const izmir = { name: 'İzmir', region: 'Türkiye', latitude: 38.41, longitude: 27.14 };
const github = () =>
  mockServices({
    '/repos': githubRepos,
    '/users/ornek-hesap': githubUser,
    '/users/yok-boyle': () => new Response('{}', { status: 404 }),
    '/users/sinir': () => new Response('{}', { status: 403 }),
  });

describe('Dış servisler', () => {
  it('açılmadan hiçbir sayfa istek yapmaz; neyin gideceği açmadan önce yazar', async () => {
    const fetch = weather();
    await db.documents.put({ key: 'weatherPlace', value: izmir });
    await openApp('/yasam/hava');
    expect(await screen.findByRole('button', { name: 'Hava durumunu aç' })).toBeInTheDocument();
    expect(screen.getByText(/enlemi ve boylamı.*IP adresin/)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('yer aranıp seçilir, tahmin gelir, gün seçilir; Bugün’de de görünür', async () => {
    const fetch = weather();
    const { user, router } = await openApp('/yasam/hava');
    await user.click(await screen.findByRole('button', { name: 'Hava durumunu aç' }));
    const box = await screen.findByLabelText('Hangi yerin havası?');
    await user.type(box, 'i');
    await user.click(screen.getByRole('button', { name: 'Ara' }));
    expect(await screen.findByText('En az iki harf yaz.')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    await user.type(box, 'zmir');
    await user.click(screen.getByRole('button', { name: 'Ara' }));
    await user.click(await screen.findByRole('button', { name: /^İzmir\s*Türkiye$/ }));

    expect(await screen.findByRole('heading', { name: 'Şu an' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Önündeki 24 saat' })).toBeInTheDocument();
    expect((fetch.mock.lastCall![0] as URL).search).toContain('latitude=38.41&longitude=27.14');

    const days = screen.getAllByRole('button', { name: /En yüksek/ });
    expect(days).toHaveLength(7);
    await user.click(days[2]!);
    expect(screen.queryByRole('heading', { name: 'Şu an' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Yağmur').length).toBeGreaterThan(0);

    await router.navigate('/');
    expect(await screen.findByRole('link', { name: /^İzmir 14°/ })).toHaveAttribute(
      'href',
      '/yasam/hava',
    );
  });

  it('bağlantı kesilince eldeki tahmin kalır, nedeni ve saatiyle yazılır', async () => {
    weather();
    await setService('weather', true);
    await db.documents.put({ key: 'weatherPlace', value: izmir });
    const { user } = await openApp('/yasam/hava');
    await screen.findByRole('heading', { name: 'Şu an' });
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await user.click(screen.getByRole('button', { name: 'Yenile' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Ekrandaki, son alınan bilgi/);
    expect(screen.getByRole('heading', { name: 'Şu an' })).toBeInTheDocument();
  });

  it('GitHub hesabı bulunur, seçilen depolar CV’ye tek kayıt olur ve geri alınır', async () => {
    github();
    await setService('github', true);
    const { user, router } = await openApp('/kariyer/github');
    await user.type(await screen.findByLabelText('GitHub kullanıcı adı'), '@ornek-hesap');
    await user.click(screen.getByRole('button', { name: 'Bul' }));
    expect(await screen.findByRole('heading', { name: 'Örnek Hesap' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('?ad=ornek-hesap');
    // Kopyalanan depo başta gizlidir.
    expect(screen.queryByRole('checkbox', { name: /^react/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /^defterim/ }));
    await user.click(screen.getByRole('checkbox', { name: /^stok-api/ }));
    await user.click(screen.getByRole('button', { name: '2 depoyu CV’ne ekle' }));
    await waitFor(async () =>
      expect((await readDocument('cv')).experience).toMatchObject([
        { place: 'github.com/ornek-hesap' },
      ]),
    );
    expect(await screen.findByRole('checkbox', { name: /^defterim.*CV’nde/ })).toBeDisabled();
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    await waitFor(async () => expect((await readDocument('cv')).experience).toEqual([]));
  });

  it.each([
    ['yok-boyle', /adında bir hesap yok/],
    ['sinir', /saatte 60 istek/],
  ])('GitHub “%s” için nedenini söyler', async (name, message) => {
    github();
    await setService('github', true);
    await openApp(`/kariyer/github?ad=${name}`);
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('kısa arada kedi ve şaka ayrı ayrı açılır', async () => {
    let count = 0;
    const fetch = mockServices({
      'api.chucknorris.io': () => ({
        id: String((count += 1)),
        value: `Joke ${count}`,
        categories: ['dev'],
      }),
    });
    const { user } = await openApp('/mola/ara');
    const first = screen.getAllByRole('status')[0]!.textContent;
    await user.click(await screen.findByRole('button', { name: 'Başka öneri' }));
    expect(screen.getAllByRole('status')[0]!.textContent).not.toBe(first);

    await user.click(screen.getByRole('button', { name: 'Şakaları aç' }));
    expect(await screen.findByText('Joke 1')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /kedi/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Başka şaka' }));
    expect(await screen.findByText('Joke 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Kedi resmini aç' }));
    const cat = await screen.findByRole('img', { name: /kedi/ });
    fireEvent.error(cat);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Başka kedi' }));
    const next = await screen.findByRole('img', { name: /kedi/ });
    expect(next.getAttribute('src')).not.toBe(cat.getAttribute('src'));
    fireEvent.load(next);
    expect(await screen.findByRole('button', { name: 'Başka kedi' })).toBeEnabled();
    // Kedi `<img>` ile gelir; `fetch` yalnız iki şaka için çağrıldı.
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('Ayarlar’dan kapatınca o servisten gelen bilgi silinir, ötekiler kalır', async () => {
    await setService('weather', true);
    await setService('jokes', true);
    await db.remoteCache.bulkPut([
      { key: 'weather:1,2', value: {}, fetchedAt: 1 },
      { key: 'jokes:dev', value: 'a', fetchedAt: 1 },
    ]);
    const { user } = await openApp('/ayarlar');
    const section = await screen.findByRole('region', { name: 'Dış veri' });
    const toggle = within(section).getByRole('checkbox', { name: 'Açık: Hava durumu' });
    expect(toggle).toBeChecked();
    expect(
      within(section).getByRole('checkbox', { name: 'Açık: GitHub profili' }),
    ).not.toBeChecked();
    await user.click(toggle);
    await waitFor(async () =>
      expect((await db.remoteCache.toArray()).map(({ key }) => key)).toEqual(['jokes:dev']),
    );
    expect(await readDocument('services')).toMatchObject({ weather: false, jokes: true });
  });
});

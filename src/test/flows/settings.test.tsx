import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import { addDays, toDayKey } from '@/lib/dates';
import { setPreferences } from '@/lib/preferences';
import { openApp } from '../app';
import { watchDownloads } from '../downloads';

describe('Ayarlar', () => {
  it('yedek iner; her şey silindikten sonra o dosyayla geri gelir', async () => {
    const lastDownload = watchDownloads();
    const { user } = await openApp('/ayarlar');
    await user.click(await screen.findByRole('button', { name: 'Örnekleri ekle' }));
    await screen.findByRole('button', { name: 'Örnekleri sil' });
    const count = await db.tasks.count();
    expect(count).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Yedek indir' }));
    await waitFor(() => expect(lastDownload()?.name).toMatch(/^ajanda-.*\.json$/));
    const text = await lastDownload()!.blob.text();

    await user.click(screen.getByRole('button', { name: /^Hepsini sil/ }));
    await user.click((await screen.findAllByRole('button', { name: /^Hepsini sil/ })).at(-1)!);
    await waitFor(async () => expect(await db.tasks.count()).toBe(0));

    await user.upload(
      screen.getByLabelText('Yedek dosyası'),
      new File([text], 'yedek.json', { type: 'application/json' }),
    );
    await user.click(await screen.findByRole('button', { name: 'Yedeği yükle' }));
    await waitFor(async () => expect(await db.tasks.count()).toBe(count));
  });

  it('bozuk yedek dosyası kayıtlara dokunmaz, nedenini söyler', async () => {
    const { user } = await openApp('/ayarlar');
    await user.upload(
      await screen.findByLabelText('Yedek dosyası'),
      new File(['{}'], 'yanlis.json', { type: 'application/json' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(/yedek/i);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('tema ve tek renk seçilir, “Renkli” bölüm renklerine döner', async () => {
    const { user } = await openApp('/ayarlar');
    const root = document.documentElement;
    await user.click(await screen.findByRole('radio', { name: 'Koyu' }));
    await waitFor(() => expect(root.dataset.theme).toBe('dark'));

    expect(screen.getByRole('radio', { name: 'Renkli' })).toBeChecked();
    expect(root.dataset.tone).toBe('slate');
    await user.click(screen.getByRole('radio', { name: 'Yeşil' }));
    await waitFor(() => expect(root.style.getPropertyValue('--one')).toBe('#12b76a'));
    expect(root.style.getPropertyValue('--one-deep')).toBe('#067a48');

    await user.click(screen.getByRole('radio', { name: 'Renkli' }));
    await waitFor(() => expect(root.style.getPropertyValue('--one')).toBe(''));
  });
});

describe('Yedek hatırlatması', () => {
  const today = toDayKey(new Date());
  const findStrip = () => screen.findByRole('complementary', { name: 'Yedek hatırlatması' });
  const strip = () => screen.queryByRole('complementary', { name: 'Yedek hatırlatması' });

  beforeEach(async () => {
    setPreferences({ backup: { last: null, snoozed: null } });
    await db.entries.add({
      id: 'eski',
      kind: 'expense',
      amount: 1000,
      category: 'Market',
      memo: '',
      day: addDays(today, -20),
    });
  });

  it('iki haftadır yedek yoksa Bugün’de çıkar, yedek inince kalkar', async () => {
    const lastDownload = watchDownloads();
    const { user } = await openApp('/');
    const banner = await findStrip();
    expect(banner).toHaveTextContent('Henüz hiç yedek almadın.');
    await user.click(within(banner).getByRole('button', { name: 'Yedek indir' }));
    await waitFor(() => expect(strip()).not.toBeInTheDocument());
    expect(lastDownload()?.name).toBe(`ajanda-${today}.json`);
  });

  it('ertelenince kalkar', async () => {
    const { user } = await openApp('/');
    await user.click(within(await findStrip()).getByRole('button', { name: 'Haftaya hatırlat' }));
    await waitFor(() => expect(strip()).not.toBeInTheDocument());
  });

  it('Ayarlar son yedeğin gününü yazar, şerit orada çıkmaz', async () => {
    setPreferences({ backup: { last: addDays(today, -16), snoozed: null } });
    await openApp('/ayarlar');
    expect(await screen.findByText(/Son yedek: 16 gün önce/)).toBeVisible();
    expect(strip()).not.toBeInTheDocument();
  });
});

describe('Yardım', () => {
  it('soruyu açar, yüz projede arar', async () => {
    const { user } = await openApp('/yardim');
    const question = (await screen.findAllByRole('group'))[0]!;
    await user.click(question.querySelector('summary')!);
    expect(question).toHaveAttribute('open');

    await user.type(screen.getByLabelText('Listede ara'), 'pomodoro');
    expect(await screen.findByText('Pomodoro Timer')).toBeVisible();
    expect(screen.queryByText('Blackjack Game')).not.toBeInTheDocument();
  });
});

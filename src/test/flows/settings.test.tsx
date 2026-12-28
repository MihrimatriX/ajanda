import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { db } from '@/db/db';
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

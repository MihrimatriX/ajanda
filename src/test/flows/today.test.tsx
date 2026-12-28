import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import { addDays, toDayKey } from '@/lib/dates';
import { openApp } from '../app';

const today = () => toDayKey(new Date());

describe('Bugün', () => {
  it('görev eklenir, bitirilir, silinir ve silme geri alınır', async () => {
    const { user } = await openApp();
    await user.type(await screen.findByLabelText('Yeni görev'), 'Raporu gönder{Enter}');
    const check = await screen.findByRole('checkbox', { name: 'Bitti: Raporu gönder' });
    await waitFor(() => expect(screen.getByLabelText('Yeni görev')).toHaveValue(''));

    await user.click(check);
    expect(await screen.findByText(/Bugün bitenler: 1/)).toBeInTheDocument();
    expect(await db.tasks.toArray()).toMatchObject([{ title: 'Raporu gönder', doneDay: today() }]);

    await user.click(screen.getByText(/Bugün bitenler: 1/));
    await user.click(await screen.findByRole('checkbox', { name: 'Bitti: Raporu gönder' }));
    await user.click(await screen.findByRole('button', { name: 'Seçenekler: Raporu gönder' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sil' }));
    await waitFor(async () => expect(await db.tasks.count()).toBe(0));
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    expect(await screen.findByRole('checkbox', { name: 'Bitti: Raporu gönder' })).toBeVisible();
  });

  it('görevler klavyeyle sıralanır ve sonraya bırakılır', async () => {
    const { user } = await openApp();
    const input = await screen.findByLabelText('Yeni görev');
    for (const title of ['Birinci', 'İkinci']) {
      // user-event, formun sıfırlandığını görmez; alanı ona da temizletiyoruz.
      await user.clear(input);
      await user.type(input, `${title}{Enter}`);
      await screen.findByRole('checkbox', { name: `Bitti: ${title}` });
      await waitFor(() => expect(input).toHaveValue(''));
    }
    await user.click(screen.getByRole('button', { name: 'Seçenekler: İkinci' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Yukarı taşı' }));
    await waitFor(async () => {
      const rows = await db.tasks.toCollection().sortBy('order');
      expect(rows.map(({ title }) => title)).toEqual(['İkinci', 'Birinci']);
    });
    const options = await screen.findByRole('button', { name: 'Seçenekler: Birinci' });
    if (options.getAttribute('aria-expanded') !== 'true') await user.click(options);
    await user.click(await screen.findByRole('menuitem', { name: 'Sonraya bırak' }));
    await waitFor(async () =>
      expect(await db.tasks.filter(({ day }) => day === null).count()).toBe(1),
    );
  });

  it('pencere ilk alana odaklanır, Esc ile kapanınca odak onu açan düğmeye döner', async () => {
    const { user } = await openApp();
    const opener = (await screen.findAllByRole('button', { name: 'Hedef ekle' }))[0]!;
    await user.click(opener);
    expect(await screen.findByLabelText('Hedef')).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('eksik formda odak hatalı alana gider ve hatası okunur', async () => {
    const { user } = await openApp();
    await user.click((await screen.findAllByRole('button', { name: 'Hedef ekle' }))[0]!);
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Ekle' }));
    const name = within(dialog).getByLabelText('Hedef');
    await waitFor(() => expect(name).toHaveFocus());
    expect(name).toBeInvalid();
    expect(name).toHaveAccessibleDescription();
  });

  it('üstteki Ekle’den açılan pencere kapanınca odak Ekle’ye döner', async () => {
    const { user } = await openApp();
    const add = (await screen.findAllByRole('button', { name: 'Ekle' })).find((button) =>
      button.hasAttribute('aria-expanded'),
    )!;
    await user.click(add);
    await user.click(await screen.findByRole('menuitem', { name: 'Görev' }));
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(add).toHaveFocus());
  });

  it('hedef sayılır', async () => {
    const { user } = await openApp();
    await user.click((await screen.findAllByRole('button', { name: 'Hedef ekle' }))[0]!);
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Hedef'), 'Su');
    await user.type(within(dialog).getByLabelText('Birim'), 'bardak');
    const target = within(dialog).getByLabelText('Günde ne kadar');
    await user.clear(target);
    await user.type(target, '8');
    await user.click(within(dialog).getByRole('button', { name: 'Ekle' }));

    await user.click(await screen.findByRole('button', { name: 'Su: 1 ekle' }));
    await user.click(await screen.findByRole('button', { name: 'Su: 1 ekle' }));
    await waitFor(async () => expect(await db.goalLogs.toArray()).toMatchObject([{ value: 2 }]));
    await user.click(screen.getByRole('button', { name: 'Su: 1 azalt' }));
    await waitFor(async () => expect(await db.goalLogs.toArray()).toMatchObject([{ value: 1 }]));
  });

  it('alışkanlık bugün için işaretlenir', async () => {
    const { user } = await openApp();
    await user.click((await screen.findAllByRole('button', { name: 'Alışkanlık ekle' }))[0]!);
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Alışkanlık'), 'Yürüyüş');
    await user.click(within(dialog).getByRole('button', { name: 'Ekle' }));

    const days = await screen.findAllByRole('checkbox', { name: /^Yürüyüş, / });
    const enabled = days.filter((day) => !(day as HTMLInputElement).disabled);
    await user.click(enabled.at(-1)!);
    await waitFor(async () =>
      expect(await db.habitLogs.toArray()).toMatchObject([{ day: today() }]),
    );
  });

  it('geri sayım kalan günü gösterir', async () => {
    const { user } = await openApp();
    await user.click((await screen.findAllByRole('button', { name: 'Geri sayım ekle' }))[0]!);
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Ne'), 'Tatil');
    const day = within(dialog).getByLabelText('Gün');
    await user.clear(day);
    await user.type(day, addDays(today(), 10));
    await user.click(within(dialog).getByRole('button', { name: 'Ekle' }));
    const row = (await screen.findByText('Tatil')).closest('li')!;
    expect(row).toHaveTextContent('10');
  });

  it('#alıntı etiketli nottan alıntı çıkar', async () => {
    await db.notes.add({
      id: 'n',
      kind: 'text',
      title: 'Kitap',
      body: 'Yavaş yavaş, ama durmadan. #alıntı',
      tags: ['alıntı'],
      strokes: [],
      pinned: false,
      createdAt: 1,
      updatedAt: 1,
    });
    await openApp();
    expect(await screen.findByText(/Yavaş yavaş, ama durmadan/)).toBeVisible();
  });
});

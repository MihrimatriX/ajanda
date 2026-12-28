import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { db, readDocument } from '@/db/db';
import { openApp } from '../app';

describe('Para', () => {
  it('kayıt eklenir, hatalı tutarda alan yerinde uyarır', async () => {
    const { user } = await openApp('/para');
    await user.click((await screen.findAllByRole('button', { name: 'Kayıt ekle' }))[0]!);
    const dialog = await screen.findByRole('dialog');
    const amount = within(dialog).getByLabelText('Tutar (₺)');
    expect(amount).toHaveFocus();
    await user.type(amount, 'çok');
    await user.click(within(dialog).getByRole('button', { name: 'Ekle' }));
    await waitFor(() => expect(within(dialog).getByLabelText('Tutar (₺)')).toBeInvalid());

    const again = within(dialog).getByLabelText('Tutar (₺)');
    await user.clear(again);
    await user.type(again, '1.249,90');
    await user.click(within(dialog).getByRole('button', { name: 'Ekle' }));
    await waitFor(async () =>
      expect(await db.entries.toArray()).toMatchObject([{ amount: 124_990, kind: 'expense' }]),
    );
    expect((await screen.findAllByText(/1\.249,90/)).length).toBeGreaterThan(0);
  });

  it('hesap bölüşülür, bahşiş eklenir, pay harcamaya yazılır', async () => {
    const { user } = await openApp('/para/bolusme');
    for (const name of ['Ayşe', 'Can']) {
      const input = await screen.findByLabelText('Kişi ekle');
      await user.clear(input);
      await user.type(input, `${name}{Enter}`);
      await screen.findByRole('button', { name: `Çıkar: ${name}` });
    }
    await user.type(screen.getByLabelText('Ne'), 'Yemek');
    await user.type(screen.getByLabelText('Tutar (₺)'), '1000');
    await user.selectOptions(screen.getByLabelText('Kim ödedi'), 'Ayşe');
    await user.keyboard('{Enter}');
    const add = screen.getAllByRole('button', { name: 'Ekle' }).at(-1)!;
    await user.click(add);
    await screen.findByRole('button', { name: 'Sil: Yemek' });

    fireEvent.change(screen.getByLabelText('Bahşiş'), { target: { value: '10' } });
    expect(await screen.findByRole('heading', { name: /Toplam.*1\.100/ })).toBeVisible();
    await waitFor(() => expect(document.body).toHaveTextContent(/550/));

    await user.click(await screen.findByRole('button', { name: 'Harcamama yaz: Can' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Tutar (₺)')).toHaveValue('550');
    await user.click(within(dialog).getByRole('button', { name: 'Ekle' }));
    await waitFor(async () =>
      expect(await db.entries.toArray()).toMatchObject([{ amount: 55_000 }]),
    );
  });

  it('girilen kurla iki yönde çevirir', async () => {
    const { user } = await openApp('/para/kur');
    await user.type(await screen.findByLabelText('Para birimi'), 'usd');
    await user.type(screen.getByLabelText('1 birim kaç TL'), '50');
    await user.click(screen.getByRole('button', { name: 'Kaydet' }));
    await waitFor(async () => expect(await db.rates.toArray()).toMatchObject([{ value: 50 }]));

    const amount = await screen.findByLabelText('Tutar');
    await user.clear(amount);
    await user.type(amount, '20');
    await user.selectOptions(screen.getByLabelText('Bundan'), 'USD');
    await user.selectOptions(screen.getByLabelText('Buna'), 'TRY');
    await waitFor(() => expect(document.body).toHaveTextContent(/1\.000/));
    await user.click(screen.getByRole('button', { name: 'Yönü değiştir' }));
    await waitFor(() => expect(document.body).toHaveTextContent(/0,40?/));
  });

  it('birikim hesabı kaydırıcıyla değişir ve saklanır', async () => {
    await openApp('/para/birikim');
    fireEvent.change(await screen.findByLabelText('Süre'), { target: { value: '3' } });
    await waitFor(async () => expect((await readDocument('savings')).years).toBe(3));
  });
});

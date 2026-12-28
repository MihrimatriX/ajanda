import { readFile } from 'node:fs/promises';
import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/db/db';
import * as convert from '@/features/notebook/convert';
import { openApp } from '../app';

describe('Defter', () => {
  it('not yazılır, sayılır, okunur, HTML olarak kopyalanır ve etiketiyle bulunur', async () => {
    const { user } = await openApp('/defter');
    await user.click((await screen.findAllByRole('button', { name: 'Yeni not' }))[0]!);
    await user.type(await screen.findByLabelText('Notun başlığı'), 'Plan');
    await user.type(screen.getByLabelText('Not'), '## Hafta{Enter}Üç kelime var #iş');
    await waitFor(async () =>
      expect(await db.notes.toArray()).toMatchObject([{ title: 'Plan', tags: ['iş'] }]),
    );
    expect(await screen.findByText(/^\d+ kelime/)).toBeVisible();

    await user.click(screen.getByRole('radio', { name: 'Oku' }));
    expect(await screen.findByRole('heading', { name: 'Hafta' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'HTML kopyala' }));
    await waitFor(async () =>
      expect(await navigator.clipboard.readText()).toContain('<h2>Hafta</h2>'),
    );
  });

  it('emoji imlecin olduğu yere girer, not saklanır, yazmaya oradan devam edilir', async () => {
    const { user } = await openApp('/defter');
    await user.click((await screen.findAllByRole('button', { name: 'Yeni not' }))[0]!);
    const text = await screen.findByLabelText<HTMLTextAreaElement>('Not');
    await user.type(text, 'Sabah içtim');
    text.setSelectionRange(6, 6);
    await user.click(screen.getByRole('button', { name: 'Emoji ekle' }));
    await user.type(await screen.findByLabelText('Ara'), 'kahve{Enter}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(text).toHaveValue('Sabah ☕içtim');
    expect(text).toHaveFocus();
    await user.keyboard(' ');
    expect(text).toHaveValue('Sabah ☕ içtim');
    await waitFor(async () =>
      expect(await db.notes.toArray()).toMatchObject([{ body: 'Sabah ☕ içtim' }]),
    );
  });

  it('aramanın ortasına yazınca harfler yazılan yere girer, arama adrese yazılır', async () => {
    const { user, router } = await openApp('/defter?ara=ajda');
    const search = await screen.findByLabelText<HTMLInputElement>('Notlarda ara');
    await user.type(search, 'an', { initialSelectionStart: 2, initialSelectionEnd: 2 });
    expect(search).toHaveValue('ajanda');
    expect(search.selectionStart).toBe(4);
    await waitFor(() => expect(router.state.location.search).toBe('?ara=ajanda'));
  });

  it('PDF’ten not oluşturur', async () => {
    vi.spyOn(convert, 'pdfToText').mockResolvedValue('Birinci sayfa');
    const { user } = await openApp('/defter');
    const file = new File([await readFile('package.json')], 'Rapor.pdf', {
      type: 'application/pdf',
    });
    await user.upload(await screen.findByLabelText('PDF dosyası seç'), file);
    expect(await screen.findByLabelText('Notun başlığı')).toHaveValue('Rapor');
    expect(screen.getByLabelText('Not')).toHaveValue('Birinci sayfa');
  });

  it('not silinir ve geri alınır', async () => {
    const { user } = await openApp('/defter');
    await user.click((await screen.findAllByRole('button', { name: 'Yeni not' }))[0]!);
    await user.type(await screen.findByLabelText('Notun başlığı'), 'Geçici');
    await waitFor(async () => expect((await db.notes.toArray())[0]?.title).toBe('Geçici'));
    await user.click(screen.getByRole('button', { name: 'Notu sil' }));
    await waitFor(async () => expect(await db.notes.count()).toBe(0));
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    await waitFor(async () => expect(await db.notes.count()).toBe(1));
  });
});

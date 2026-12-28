import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, type App } from '../app';

/** Çubuğu klavyeden açar ve verilen satırı yazar. */
async function ask({ user }: App, query: string): Promise<HTMLElement> {
  if (!screen.queryByRole('combobox')) await user.keyboard('{Control>}k{/Control}');
  const input = await screen.findByRole('combobox', { name: 'İşlem, komut ya da sayfa adı' });
  await user.clear(input);
  await user.type(input, query);
  return input;
}

describe('hesap çubuğu', () => {
  it.each([
    ['1250 + %20', /1\.500/],
    ['72 f c', /22,2/],
    ['vki 72 178', /22,7/],
    ['yaş 12.05.1994', /yaş/i],
  ])('“%s” yazınca sonucu gösterir', async (query, expected) => {
    const app = await openApp();
    await ask(app, query);
    await waitFor(() =>
      expect(screen.getAllByRole('option').some((o) => expected.test(o.textContent))).toBe(true),
    );
  });

  it('istenen uzunlukta parola üretir, yenisini ister', async () => {
    const app = await openApp();
    await ask(app, 'parola 24');
    const first = (await screen.findAllByRole('option'))[0]!.textContent;
    expect(first.length).toBeGreaterThanOrEqual(24);
    await app.user.click(await screen.findByRole('button', { name: /Yenile|Başka/ }));
    await waitFor(() => expect(screen.getAllByRole('option')[0]!.textContent).not.toBe(first));
  });

  it('uydurma kişi üretir, başkasını ister, tablo olarak kopyalar', async () => {
    const app = await openApp();
    await ask(app, 'kişi 5');
    const option = async () => (await screen.findAllByRole('option'))[0]!.textContent;
    const first = await option();
    expect(first).toMatch(/^5 uydurma kişi/);
    await app.user.click(screen.getByRole('button', { name: 'Başka üret' }));
    await waitFor(async () => expect(await option()).not.toBe(first));
    await app.user.keyboard('{Enter}');
    await waitFor(async () =>
      expect((await navigator.clipboard.readText()).split('\n')).toHaveLength(6),
    );
  });

  it('sayfa adıyla klavyeden gidilir, Esc çubuğu kapatır', async () => {
    const app = await openApp();
    await ask(app, 'birikim');
    await screen.findAllByRole('option');
    await app.user.keyboard('{Enter}');
    await waitFor(() => expect(app.router.state.location.pathname).toBe('/para/birikim'));

    await ask(app, '2+2');
    await app.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument());
  });
});

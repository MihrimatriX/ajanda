import { screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, readDocument, writeDocument } from '@/db/db';
import type { Game } from '@/db/schema';
import type { Card, Rank } from '@/features/play/blackjack/engine';
import type * as Random from '@/lib/random';
import { openApp } from '../app';

/** Sıradaki karma yerine geçecek kutu. Boşken gerçek karma çalışır. */
const stacked = vi.hoisted(() => ({ ranks: '' }));

// Oyunun tamamı gerçektir; yalnız kartların sırası verilir, yoksa el her seferinde başka biterdi.
vi.mock('@/lib/random', async (load) => {
  const real = await load<typeof Random>();
  const shuffle: typeof real.shuffle = (items, int) => {
    if (!stacked.ranks) return real.shuffle(items, int);
    const next = stacked.ranks.split(' ').map((rank, id): Card => ({
      id: 1000 + id,
      suit: 'hearts',
      rank: rank as Rank,
    }));
    return [...next, ...items] as typeof items extends readonly (infer T)[] ? T[] : never;
  };
  return { ...real, shuffle };
});

beforeEach(() => {
  stacked.ranks = '';
});

const playsOf = (game: Game) => db.plays.where('game').equals(game).toArray();
/** Bildirim kutusu da `status`tür; oyununki içeriğin içindedir. */
const state = () => within(screen.getByRole('main')).getByRole('status');

/** Sayfalar ilk açılışta routes.test.tsx'te denetlenir; burada oyunun ortasında ve sonunda. */
async function expectAccessible() {
  const { violations } = await axe.run(document.body, {
    preload: false,
    rules: { 'color-contrast': { enabled: false } },
  });
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
}

describe('XOX', () => {
  const cell = (name: string) => screen.getByRole('button', { name });
  const emptyCells = () => screen.queryAllByRole('button', { name: /sütun, boş$/ });

  it('Zor’a karşı biten oyun bir kez yazılır, sonuç sayfada görünür', async () => {
    const { user } = await openApp('/mola/xox');
    await user.click(await screen.findByRole('radio', { name: 'Zor' }));
    expect(state()).toHaveTextContent('Sıra sende.');
    while (state().textContent?.includes('Sıra sende.')) await user.click(emptyCells()[0]!);

    expect(state()).toHaveTextContent(/Bilgisayar kazandı\.|Berabere\./);
    await expectAccessible();
    await waitFor(async () => expect(await playsOf('ticTacToe')).toHaveLength(1));
    const [play] = await playsOf('ticTacToe');
    expect(play).toMatchObject({ detail: 'Zor', score: null });
    expect(['loss', 'draw']).toContain(play?.outcome);
    expect(await screen.findByRole('region', { name: 'Sonuçların' })).toBeVisible();
    // Yazılmış sonuç geri alınıp ikinci kez yazılamaz.
    expect(screen.getByRole('button', { name: 'Hamleyi geri al' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Yeni oyun' }));
    expect(emptyCells()).toHaveLength(9);
  });

  it('bilgisayar başlayabilir; geri alınca sıra yine sende olur', async () => {
    const { user } = await openApp('/mola/xox');
    await user.click(await screen.findByRole('radio', { name: 'Bilgisayar', checked: false }));
    expect(emptyCells()).toHaveLength(8);
    expect(state()).toHaveTextContent(/^Bilgisayar: .*Sıra sende\.$/);
    await user.click(emptyCells()[0]!);
    expect(emptyCells()).toHaveLength(6);
    await user.click(screen.getByRole('button', { name: 'Hamleyi geri al' }));
    expect(emptyCells()).toHaveLength(8);
  });

  it('iki kişi klavyeyle oynar, sonuç yazılmaz', async () => {
    const { user } = await openApp('/mola/xox');
    await user.click(await screen.findByRole('radio', { name: 'İki kişi' }));
    expect(state()).toHaveTextContent('Sıra X’te.');
    cell('2. satır 2. sütun, boş').focus();
    await user.keyboard('{ArrowUp}{ArrowLeft}{ArrowLeft}');
    expect(cell('1. satır 1. sütun, boş')).toHaveFocus();
    // X üst satırı doldurur, O araya orta satırdan girer.
    await user.keyboard('{Enter}{ArrowDown}{Enter}{ArrowUp}{ArrowRight}{Enter}');
    expect(state()).toHaveTextContent('Sıra O’da.');
    await user.keyboard('{ArrowDown}{Enter}{ArrowUp}{ArrowRight}{Enter}');
    expect(state()).toHaveTextContent('X kazandı.');
    expect(cell('1. satır 3. sütun, X, kazanan üçlüde')).toHaveFocus();
    expect(await playsOf('ticTacToe')).toHaveLength(0);
  });
});

describe('Taş, kâğıt, makas', () => {
  it('Tahminci tekrarlayanı yener; el değil maç yazılır', async () => {
    const { user } = await openApp('/mola/tas-kagit-makas');
    await user.click(await screen.findByRole('radio', { name: 'Tahminci' }));
    // İlk el rastgeledir, sonrakilerde rakip hep kâğıt der. En çok iki el fazla sürer.
    while (!state().textContent?.includes('Maçı')) await user.keyboard('t');
    expect(state()).toHaveTextContent(/Kâğıt taşı sarar\. Maçı kaybettin: [01]-3\.$/);
    await waitFor(async () =>
      expect(await playsOf('rockPaperScissors')).toMatchObject([{ outcome: 'loss' }]),
    );
    const [play] = await playsOf('rockPaperScissors');
    expect(play?.detail).toMatch(/^Tahminci, [01]-3$/);

    await expectAccessible();
    // Biten maçta tuş işlemez; yeni maç sıfırdan başlar.
    await user.keyboard('t');
    expect(await playsOf('rockPaperScissors')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Yeni maç' }));
    expect(state()).toHaveTextContent('Hamleni seç.');
    await user.click(screen.getByRole('button', { name: 'Makas' }));
    expect(state()).toHaveTextContent(/^1\. el\./);
  });
});

describe('Renk bulma', () => {
  const options = () => within(screen.getByRole('main')).getAllByRole('listitem');

  it('on soru bitince doğru sayısı düzeyiyle yazılır; renklerin adı cevabı ele vermez', async () => {
    const { user } = await openApp('/mola/renk');
    await user.click(await screen.findByRole('radio', { name: 'Orta' }));
    await user.click(screen.getByRole('radio', { name: 'RGB' }));
    await user.click(screen.getByRole('button', { name: 'Başla' }));

    for (let i = 0; i < 10; i += 1) {
      const heading = await screen.findByRole('heading', { level: 2 });
      expect(heading).toHaveFocus();
      const code = heading.textContent?.match(/\d+, \d+, \d+/)?.[0] ?? '';
      const buttons = options().map((option) => within(option).getByRole('button'));
      expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(
        buttons.map((_, i) => `${i + 1}. renk`),
      );
      // Test, gören kişinin yaptığını yapar: bloğun rengini kodla karşılaştırır.
      const right = buttons.findIndex((button) =>
        button.querySelector('span')?.style.backgroundColor.includes(`(${code})`),
      );
      expect(right).toBeGreaterThanOrEqual(0);
      // İlk iki soru bilerek yanlış, biri tuşla biri basarak.
      const choice = i < 2 ? (right + 1) % 6 : right;
      if (i % 2 === 0) await user.keyboard(String(choice + 1));
      else await user.click(buttons[choice]!);
      expect(state()).toHaveTextContent(i < 2 ? `doğrusu ${code}.` : 'Doğru.');
      for (const button of buttons) expect(button).toHaveAccessibleName(/renk, \d+, \d+, \d+/);
      if (i === 0) await expectAccessible();
      await user.keyboard('{Enter}');
    }

    expect(await screen.findByRole('heading', { name: /10 soruda 8 doğru/ })).toHaveFocus();
    const missed = screen.getByRole('region', { name: 'Kaçırdıkların' });
    expect(within(missed).getAllByRole('listitem')).toHaveLength(2);
    await expectAccessible();
    expect(await playsOf('color')).toMatchObject([{ score: 8, detail: 'Orta', outcome: null }]);
  });

  it('renkten koda: seçenekler koddur; bırakılan oyun yazılmaz', async () => {
    const { user } = await openApp('/mola/renk');
    await user.click(await screen.findByRole('radio', { name: 'Renkten koda' }));
    await user.click(screen.getByRole('button', { name: 'Başla' }));
    const asked = await screen.findByRole('img', { name: 'Sorulan renk' });
    expect(asked.style.backgroundColor).toMatch(/^rgb/);
    expect(screen.getAllByRole('button', { name: /^#[\dA-F]{6}$/ })).toHaveLength(3);
    await user.keyboard('1');
    expect(state()).toHaveTextContent(/^(Doğru|Yanlış)\./);
    await expectAccessible();
    await user.click(screen.getByRole('button', { name: 'Oyunu bırak' }));
    expect(screen.getByRole('button', { name: 'Başla' })).toBeVisible();
    expect(await playsOf('color')).toHaveLength(0);
  });
});

describe('Yirmi bir', () => {
  const chips = async () => (await readDocument('blackjack')).chips;

  it('bölünen ve katlanan el kasa bitirince bir kez ödenir', async () => {
    // Sana 5 5, kasaya 10 6. Bölünür: 5+6 katlanır, 10 gelir (21); 5+10 durur (15). Kasa 5 çeker: 21.
    stacked.ranks = '5 10 5 6 6 10 10 5';
    const { user } = await openApp('/mola/yirmi-bir');
    expect(await screen.findByText(/Burada para yok/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Dağıt' }));
    expect(state()).toHaveTextContent('Sıra sende, elin 10.');
    expect(screen.getByRole('img', { name: 'kapalı kart' })).toBeVisible();
    expect(screen.queryByRole('img', { name: 'kupa altılısı' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kart çek' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Böl' }));
    await user.keyboard('2');
    expect(state()).toHaveTextContent('Sıra 2. elinde: 15.');
    expect(await chips()).toBe(100);
    await expectAccessible();
    await user.keyboard('d');
    expect(state()).toHaveTextContent('Kasa oynuyor: 16.');

    expect(await screen.findByText(/Bölünen iki elin sonucu: 10 fiş kaybettin\./)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Yeni el' })).toHaveFocus();
    await expectAccessible();
    await waitFor(async () => expect(await chips()).toBe(90));
    expect(await playsOf('blackjack')).toMatchObject([{ outcome: 'loss', detail: '-10 fiş' }]);
  });

  it('ilk iki kartta yirmi bir hemen biter ve 3:2 öder', async () => {
    stacked.ranks = 'A 9 K 7';
    const { user } = await openApp('/mola/yirmi-bir');
    await user.click(await screen.findByRole('radio', { name: '25' }));
    await user.keyboard('y');
    expect(state()).toHaveTextContent('İlk iki kartta yirmi bir. 38 fiş kazandın.');
    await waitFor(async () => expect(await chips()).toBe(138));
    expect(await playsOf('blackjack')).toMatchObject([{ outcome: 'win' }]);
  });

  it('fiş bitince yeni el yerine baştan başlamak önerilir', async () => {
    stacked.ranks = '10 10 6 9 K';
    await writeDocument('blackjack', { chips: 5 });
    const { user } = await openApp('/mola/yirmi-bir');
    await user.click(await screen.findByRole('button', { name: 'Dağıt' }));
    await user.click(screen.getByRole('button', { name: 'Kart çek' }));
    expect(state()).toHaveTextContent('Yirmi biri geçtin: 26. 5 fiş kaybettin. Fişin kalmadı.');
    expect(screen.queryByRole('button', { name: 'Yeni el' })).not.toBeInTheDocument();
    await waitFor(async () => expect(await chips()).toBe(0));
    await user.click(screen.getByRole('button', { name: '100 fişle baştan başla' }));
    expect(screen.getByRole('button', { name: 'Dağıt' })).toHaveFocus();
    await waitFor(async () => expect(await chips()).toBe(100));
  });
});

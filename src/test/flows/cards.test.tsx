import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import { toDayKey } from '@/lib/dates';
import { openApp } from '../app';

const today = () => toDayKey(new Date());

/** Dört kartlık, hepsinin günü gelmiş bir deste. */
async function addDeck() {
  await db.decks.add({ id: 'd', title: 'Başkentler', applicationId: null, createdAt: 1 });
  await db.cards.bulkAdd(
    [
      ['Fransa', 'Paris'],
      ['İtalya', 'Roma'],
      ['İspanya', 'Madrid'],
      ['Portekiz', 'Lizbon'],
    ].map(([front, back], i) => ({
      id: `k${i}`,
      deckId: 'd',
      front: front!,
      back: back!,
      ease: 2.5,
      interval: 0,
      repetitions: 0,
      due: today(),
      createdAt: i,
    })),
  );
}

describe('Kartlar', () => {
  it('deste kurulur, içine kart eklenir', async () => {
    const { user, router } = await openApp('/kartlar');
    await user.click((await screen.findAllByRole('button', { name: 'Yeni deste' }))[0]!);
    await user.type(await screen.findByLabelText('Konu'), 'İngilizce');
    await user.click(screen.getByRole('button', { name: 'Oluştur' }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/kartlar\/.+/));

    await user.type(await screen.findByLabelText('Soru'), 'apple');
    await user.type(screen.getByLabelText('Cevap'), 'elma');
    await user.click(screen.getAllByRole('button', { name: 'Ekle' }).at(-1)!);
    await waitFor(async () =>
      expect(await db.cards.toArray()).toMatchObject([{ front: 'apple', back: 'elma' }]),
    );
  });

  it('yalnız klavyeyle çalışılır; bilinemeyen kart aynı oturumda geri gelir', async () => {
    await addDeck();
    const { user } = await openApp('/kartlar/d/calis');
    await screen.findByRole('button', { name: /Cevabı göster/ });
    // İlk kart bilinemedi, sonrakiler bilindi; ilk kart sona eklenip bir kez daha sorulur.
    for (const grade of ['1', '3', '3', '3', '3']) {
      await user.click(await screen.findByRole('button', { name: /Cevabı göster/ }));
      await screen.findByRole('button', { name: /Bildim/ });
      await user.keyboard(grade);
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: /Bildim/ })).not.toBeInTheDocument(),
      );
    }
    await waitFor(async () => expect(await db.reviews.count()).toBe(5));
    expect(await db.cards.filter(({ due }) => due > today()).count()).toBe(4);
  });

  it('sınav kendi kartlarından şık çıkarır, yanlışı bugünün tekrarına koyar', async () => {
    await addDeck();
    await db.cards.toCollection().modify({ due: '2099-01-01', interval: 10, repetitions: 3 });
    const { user } = await openApp('/kartlar/d/sinav');
    await user.click(await screen.findByRole('button', { name: 'Başla' }));
    const answers: Record<string, string> = {
      Fransa: 'Paris',
      İtalya: 'Roma',
      İspanya: 'Madrid',
      Portekiz: 'Lizbon',
    };
    for (let i = 0; i < 4; i += 1) {
      await screen.findByText(`Soru ${i + 1}, toplam 4`);
      const front = Object.keys(answers).find((name) => screen.queryByText(name))!;
      const options = screen
        .getAllByRole('button')
        .filter((b) => Object.values(answers).some((a) => b.textContent.includes(a)));
      expect(options).toHaveLength(4);
      const isRight = (b: HTMLElement) => b.textContent.includes(answers[front]!);
      await user.click(options.find((b) => (i === 0 ? !isRight(b) : isRight(b)))!);
      await user.click(await screen.findByRole('button', { name: 'Devam' }));
    }
    expect(await screen.findByText('4 soruda 3 doğru')).toBeVisible();
    await waitFor(async () =>
      expect(await db.cards.filter(({ due }) => due <= today()).count()).toBe(1),
    );
  });
});

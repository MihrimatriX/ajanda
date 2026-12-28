/** Satranç, dinozor koşusu ve yazma hızı: baştan sona oynanır, sonucun bir kez yazıldığı görülür. */
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { db, readDocument, writeDocument } from '@/db/db';
import { texts } from '@/features/play/typing/texts';
import { openApp, type App } from '../app';
import { watchDownloads } from '../downloads';

const square = (name: string) => screen.findByRole('button', { name: new RegExp(`^${name}, `) });

describe('Satranç', () => {
  const move = async (user: App['user'], from: string, to: string) => {
    await user.click(await square(from));
    await user.click(await square(to));
  };

  it('oyuncu oynar, rakip yanıt verir, geri alınca iki hamle birden döner', async () => {
    const { user } = await openApp('/mola/satranc');
    await user.click(await screen.findByRole('radio', { name: 'Orta' }));
    await user.click(await square('e2'));
    expect(await square('e4')).toHaveAccessibleName('e4, boş, buraya gidebilirsin');
    await user.click(await square('e4'));
    await waitFor(async () => expect((await readDocument('chess')).moves).toHaveLength(2));
    expect(await screen.findByText(/^Rakip .+ oynadı\. Sıra sende\.$/)).toBeVisible();
    expect(screen.queryByRole('radio', { name: 'Zor' })).not.toBeInTheDocument();
    expect(await readDocument('chess')).toMatchObject({ level: 'medium', side: 'w' });

    await user.click(screen.getByRole('button', { name: 'Hamleyi geri al' }));
    await waitFor(async () => expect((await readDocument('chess')).moves).toEqual([]));
    expect(await square('e2')).toHaveAccessibleName('e2, beyaz piyon');
  });

  it('klavyeyle oynanır; tahta siyahta döner, ilk hamleyi rakip yapar', async () => {
    const { user } = await openApp('/mola/satranc');
    (await square('e2')).focus();
    await user.keyboard('{Enter}{ArrowUp}{ArrowUp}');
    expect(await square('e4')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(await square('e4')).toHaveAccessibleName('e4, boş');

    await user.click(screen.getByRole('radio', { name: 'Siyah' }));
    await waitFor(async () =>
      expect(screen.getAllByRole('gridcell')[0]!.querySelector('button')).toHaveAccessibleName(
        'h1, beyaz kale',
      ),
    );
    await user.click(await screen.findByRole('button', { name: 'Başla' }));
    await waitFor(async () => expect((await readDocument('chess')).moves).toHaveLength(1));
    expect(await screen.findByText(/Sıra sende/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Hamleyi geri al' })).toBeDisabled();
  });

  it('mat eden hamle sonucu bir kez yazar, PGN iner, yeni oyun temiz başlar', async () => {
    const moves = ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6'];
    await writeDocument('chess', { moves, side: 'w', level: 'hard' });
    const downloaded = watchDownloads();
    const { user } = await openApp('/mola/satranc');
    expect(await screen.findByRole('cell', { name: 'Af6' })).toBeVisible();
    await move(user, 'h5', 'f7');
    expect(await screen.findByText('Mat. Kazandın.')).toBeVisible();
    await waitFor(async () =>
      expect(await db.plays.toArray()).toMatchObject([
        { game: 'chess', outcome: 'win', detail: 'Zor' },
      ]),
    );
    expect((await readDocument('chess')).moves).toEqual([]);
    expect(await square('e8')).toHaveAccessibleName('e8, siyah şah, şah çekildi');

    await user.click(screen.getByRole('button', { name: 'PGN indir' }));
    expect(downloaded()?.name).toBe('satranc.pgn');
    expect(await downloaded()?.blob.text()).toMatch(/4\. Qxf7# 1-0/);

    await user.click(screen.getByRole('button', { name: 'Yeni oyun' }));
    expect(await screen.findByText(/^İlk hamle senin/)).toBeVisible();
    expect(await db.plays.count()).toBe(1);
  });

  it('terfide taş sorulur', async () => {
    const moves = ['h4', 'g5', 'hxg5', 'h6', 'gxh6', 'a6', 'h7', 'a5'];
    await writeDocument('chess', { moves, side: 'w', level: 'easy' });
    const { user } = await openApp('/mola/satranc');
    await move(user, 'h7', 'g8');
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'at' }));
    await waitFor(async () => expect((await readDocument('chess')).moves[8]).toBe('hxg8=N'));
  });

  it('bırakılan oyun yenilgidir, geri alınca kaldığı yerden sürer', async () => {
    await writeDocument('chess', { moves: ['e4', 'e5'], side: 'w', level: 'easy' });
    const { user } = await openApp('/mola/satranc');
    await user.click(await screen.findByRole('button', { name: 'Oyunu bırak' }));
    expect(await screen.findByText(/Rakip kazandı/)).toBeVisible();
    await waitFor(async () =>
      expect(await db.plays.toArray()).toMatchObject([{ outcome: 'loss' }]),
    );
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    await waitFor(async () => expect(await db.plays.count()).toBe(0));
    expect((await readDocument('chess')).moves).toEqual(['e4', 'e5']);
    expect(await screen.findByRole('button', { name: 'Hamleyi geri al' })).toBeEnabled();
  });

  it('bozuk kayıtta oyun baştan başlar', async () => {
    await writeDocument('chess', { moves: ['e4', 'yok'], side: 'w', level: 'easy' });
    const { user } = await openApp('/mola/satranc');
    expect(await square('e4')).toHaveAccessibleName('e4, boş');
    await move(user, 'd2', 'd4');
    await waitFor(async () => expect((await readDocument('chess')).moves[0]).toBe('d4'));
  });
});

describe('Dinozor koşusu', () => {
  /** Ekran karelerini elle verir; bir kare 50 ms sayılır. */
  const controlFrames = () => {
    let next: FrameRequestCallback | null = null;
    let now = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      next = callback;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
      next = null;
    });
    return (count: number) =>
      act(() => {
        for (let i = 0; i < count && next; i += 1) {
          const callback = next;
          next = null;
          now += 50;
          callback(now);
        }
      });
  };

  it('başlar, duraklar, çarpınca biter; sonuç yavaş modla birlikte bir kez yazılır', async () => {
    const { user } = await openApp('/mola/kosu');
    const frames = controlFrames();
    await user.click(await screen.findByRole('checkbox', { name: 'Yavaş mod' }));
    await user.click(screen.getByRole('button', { name: 'Başla' }));
    expect(screen.getByRole('checkbox', { name: 'Yavaş mod' })).toBeDisabled();
    frames(20);
    await user.keyboard('p');
    expect(await screen.findByText('Duraklatıldı.')).toBeVisible();
    expect(await db.plays.count()).toBe(0);
    await user.click(screen.getByRole('button', { name: 'Sürdür' }));
    frames(400);
    expect(await screen.findByText(/^(Taşa|Çalıya) .+ \d+ puan\.$/)).toBeVisible();
    await waitFor(async () =>
      expect(await db.plays.toArray()).toMatchObject([{ game: 'dino', detail: 'Yavaş mod' }]),
    );
    expect((await db.plays.toArray())[0]!.score).toBeGreaterThan(10);
    expect(await screen.findByRole('region', { name: 'Sonuçların' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Yeniden koş' })).toHaveFocus();
  });

  it('boşluk koşarken zıplatır, sayfayı kaydırmaz ve oyunu duraklatmaz; sekme gizlenince durur', async () => {
    const { user } = await openApp('/mola/kosu');
    const frames = controlFrames();
    // Resme dokunmak da başlatır; odak düğmeye geçer.
    await user.click(await screen.findByRole('img', { name: /dinozor/ }));
    const pause = await screen.findByRole('button', { name: 'Duraklat' });
    expect(pause).toHaveFocus();
    frames(2);
    expect(fireEvent.keyDown(pause, { key: ' ' })).toBe(false);
    expect(fireEvent.keyUp(pause, { key: ' ' })).toBe(false);
    expect(screen.getByRole('button', { name: 'Duraklat' })).toBeVisible();

    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    expect(await screen.findByRole('button', { name: 'Sürdür' })).toBeVisible();
    // Oyun dururken boşluk yine sayfanındır.
    expect(fireEvent.keyDown(document.body, { key: ' ' })).toBe(true);
  });
});

describe('Yazma hızı', () => {
  const field = () => screen.findByRole('textbox', { name: 'Metni buraya yaz' });
  const mark = (name: string) => document.querySelector(`[data-mark="${name}"]`)?.textContent;

  it('bütün metin yazılır; hız, doğruluk ve karıştırılan harf kaydedilir', async () => {
    const { user } = await openApp('/mola/yazma-hizi');
    const now = vi.spyOn(performance, 'now');
    now.mockReturnValue(1000);
    await user.click(await screen.findByRole('radio', { name: 'Bütün metin' }));
    await user.selectOptions(screen.getByLabelText('Metin'), 'Ğ çalışması');
    await user.click(screen.getByRole('button', { name: 'Yazmaya başla' }));
    expect(await field()).toHaveFocus();
    expect(mark('current')).toBe('A');

    await user.type(await field(), 'Ag');
    expect(mark('wrong')).toBe('ğ');
    expect(mark('current')).toBe('u');
    await user.type(await field(), '{Backspace}ğ');
    expect(mark('right')).toBe('Ağ');

    const { text } = texts.find(({ id }) => id === 'yumusak-g')!;
    now.mockReturnValue(1000 + 60_000);
    fireEvent.change(await field(), { target: { value: text } });
    const wpm = Math.round(text.length / 5);
    expect(await screen.findByRole('heading', { name: `${wpm} kelime/dakika` })).toHaveFocus();
    expect(screen.getByRole('heading', { name: 'En çok karıştırdıkların' })).toBeVisible();
    await waitFor(async () =>
      expect(await db.plays.toArray()).toMatchObject([
        { game: 'typing', score: wpm, detail: '%100 doğruluk' },
      ]),
    );
    await user.click(screen.getByRole('button', { name: 'Yeniden yaz' }));
    expect(await field()).toHaveFocus();
    expect(await field()).toHaveValue('');
  });

  it('süre dolunca biter; birkaç harflik deneme kaydedilmez, yapıştırma alınmaz', async () => {
    const { user } = await openApp('/mola/yazma-hizi');
    const now = vi.spyOn(performance, 'now');
    now.mockReturnValue(5000);
    await user.click(await field());
    await user.paste('kopya');
    expect(await screen.findByText(/^Yapıştırma burada kapalı/)).toBeVisible();
    expect(await field()).toHaveValue('');
    await user.type(await field(), 'ab');
    expect(screen.getByRole('timer')).toHaveTextContent('30 saniye kaldı');
    now.mockReturnValue(5000 + 12_000);
    await waitFor(() => expect(screen.getByRole('timer')).toHaveTextContent('18 saniye kaldı'));
    now.mockReturnValue(5000 + 30_050);
    expect(await screen.findByText(/sonuç kaydedilmedi/)).toBeVisible();
    expect(await db.plays.count()).toBe(0);
  });

  it('üçüncü denemeden sonra gidişat grafiği görünür', async () => {
    // Aynı anda yazılan sonuçların sırası belirsiz olurdu; saatleri ayrı verilir.
    await db.plays.bulkAdd(
      [31, 35, 40].map((score, i) => ({
        id: `deneme-${i}`,
        game: 'typing' as const,
        day: '2026-12-28',
        playedAt: i,
        outcome: null,
        score,
        detail: '',
      })),
    );
    await openApp('/mola/yazma-hizi');
    expect(await screen.findByRole('heading', { name: 'Son denemeler' })).toBeVisible();
    expect(screen.getByRole('slider', { name: /^Son denemelerin hızı/ })).toHaveAttribute(
      'aria-valuetext',
      expect.stringMatching(/40 kelime\/dk$/),
    );
  });
});

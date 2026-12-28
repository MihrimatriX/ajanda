import { act, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/db/db';
import { loadSample } from '@/db/sample';
import type { Program, Recipe, Workout } from '@/db/schema';
import { toDayKey } from '@/lib/dates';
import { openApp } from '../app';

const today = () => toDayKey(new Date());

const recipe: Recipe = {
  id: 'pilav',
  title: 'Pilav',
  servings: 4,
  minutes: 25,
  ingredients: [
    { id: 'm1', amount: 2, unit: 'su bardağı', name: 'pirinç' },
    { id: 'm2', amount: 1, unit: 'yemek kaşığı', name: 'tereyağı' },
    { id: 'm3', amount: null, unit: '', name: 'tuz' },
  ],
  steps: [
    { id: 'a1', text: 'Pirinci yıka.' },
    { id: 'a2', text: 'Kısık ateşte 15 dakika pişir.' },
  ],
  notes: '',
  createdAt: 1,
};
const program: Program = {
  id: 'p',
  title: 'Pazartesi',
  order: 0,
  exercises: [
    { id: 'e1', name: 'Çömelme', sets: 2, reps: 8, rest: 90 },
    { id: 'e2', name: 'Şınav', sets: 1, reps: 12, rest: 0 },
  ],
};
const past: Workout = {
  id: 'eski',
  programId: 'p',
  title: 'Pazartesi',
  day: '2026-01-05',
  startedAt: Date.parse('2026-01-05T18:00:00'),
  finishedAt: Date.parse('2026-01-05T18:40:00'),
  sets: [
    { id: 's1', exerciseId: 'e1', exercise: 'Çömelme', weight: 60, reps: 8, done: true },
    { id: 's2', exerciseId: 'e1', exercise: 'Çömelme', weight: 60, reps: 7, done: true },
  ],
};

const accessibilityProblems = async () => {
  const { violations } = await axe.run(document.body, {
    preload: false,
    rules: { 'color-contrast': { enabled: false } },
  });
  return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' | ')}`);
};

beforeEach(() => {
  sessionStorage.clear();
});

describe('Tarifler', () => {
  it('tarif eklenir, listesi yapıştırılır, adımları sıralanır, silme geri alınır', async () => {
    const { user, router } = await openApp('/yasam');
    await user.click(await screen.findByRole('button', { name: 'İlk tarifi yaz' }));
    await user.type(await screen.findByLabelText('Yemeğin adı'), 'Kek');
    await user.click(screen.getByRole('button', { name: 'Oluştur' }));

    await user.click(await screen.findByRole('button', { name: 'Listeyi yapıştır' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByLabelText('Malzemeler'));
    await user.paste('1 1/2 su bardağı un\n3 yumurta\nçekirdeği alınmış vişne');
    await user.click(within(dialog).getByRole('button', { name: 'Ekle' }));
    const flour = await screen.findByRole('group', { name: 'un' });
    expect(within(flour).getByLabelText('Miktar')).toHaveValue('1½');
    expect(within(flour).getByLabelText('Birim')).toHaveValue('su bardağı');
    // Anlaşılmayan satır kaybolmaz.
    expect(screen.getByRole('group', { name: 'çekirdeği alınmış vişne' })).toBeInTheDocument();

    // Okunamayan miktar kaydı bozmaz ve alandan çıkınca söylenir.
    const amount = within(flour).getByLabelText('Miktar');
    await user.clear(amount);
    await user.type(amount, '1/2');
    await waitFor(async () =>
      expect((await db.recipes.toArray())[0]?.ingredients[0]?.amount).toBe(0.5),
    );
    await user.type(amount, 'x');
    await user.tab();
    expect(amount).toBeInvalid();
    expect((await db.recipes.toArray())[0]?.ingredients[0]?.amount).toBe(0.5);

    for (const [index, text] of ['Çırp.', 'Pişir.'].entries()) {
      await user.click(screen.getByRole('button', { name: 'Adım ekle' }));
      // Yeni satır eklenince imleç kendiliğinden ona gider.
      await waitFor(() => expect(screen.getByLabelText(`${index + 1}. adım`)).toHaveFocus());
      await user.keyboard(text);
    }
    await user.click(screen.getByRole('button', { name: 'Yukarı taşı: 2. adım' }));
    await waitFor(async () =>
      expect((await db.recipes.toArray())[0]?.steps.map(({ text }) => text)).toEqual([
        'Pişir.',
        'Çırp.',
      ]),
    );
    expect(await accessibilityProblems()).toEqual([]);

    await user.click(screen.getByRole('link', { name: 'Bitti' }));
    expect(await screen.findByRole('heading', { name: 'Kek' })).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Düzenle' }));
    await user.click(await screen.findByRole('button', { name: 'Tarifi sil' }));
    await waitFor(async () => expect(await db.recipes.count()).toBe(0));
    expect(router.state.location.pathname).toBe('/yasam');
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    expect(await screen.findByRole('link', { name: /Kek/ })).toBeVisible();
  });

  it('malzemeden de aranır', async () => {
    await db.recipes.bulkAdd([recipe, { ...recipe, id: 'corba', title: 'Çorba', ingredients: [] }]);
    const { user } = await openApp('/yasam');
    await user.type(await screen.findByLabelText('Tarif ya da malzeme ara'), 'tereyagi');
    expect(await screen.findByRole('link', { name: /Pilav.*içinde tereyağı var/ })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Çorba/ })).not.toBeInTheDocument();
  });

  it('kişi sayısı miktarları değiştirir, işaretsiz malzemeler Bugün’e görev olur', async () => {
    await db.recipes.add(recipe);
    const { user } = await openApp('/yasam/tarif/pilav');
    await user.click(await screen.findByRole('button', { name: 'Bir kişi artır' }));
    await user.click(screen.getByRole('button', { name: 'Bir kişi artır' }));
    expect(await screen.findByRole('checkbox', { name: '3 su bardağı pirinç' })).toBeVisible();
    await user.click(screen.getByRole('checkbox', { name: /tereyağı/ }));
    await user.click(screen.getByRole('button', { name: 'Alışverişe ekle, 2 malzeme' }));
    await screen.findByText('2 malzeme Bugün’e eklendi.');
    const tasks = (await db.tasks.toArray()).toSorted((a, b) => a.order - b.order);
    expect(tasks).toMatchObject([
      { title: 'Pirinç, 3 su bardağı', day: today() },
      { title: 'Tuz', day: today() },
    ]);
    // Tarifin kendisi değişmez.
    expect((await db.recipes.get('pilav'))?.servings).toBe(4);
    await user.click(screen.getByRole('button', { name: 'Geri al' }));
    await waitFor(async () => expect(await db.tasks.count()).toBe(0));

    // İkinci basış aynı görevleri yeniden açmaz.
    const add = screen.getByRole('button', { name: 'Alışverişe ekle, 2 malzeme' });
    await user.click(add);
    await screen.findByText('2 malzeme Bugün’e eklendi.');
    await user.click(add);
    expect(await screen.findByText('Bu malzemeler zaten Bugün’de duruyor.')).toBeVisible();
    expect(await db.tasks.count()).toBe(2);
  });

  it('pişirirken adımlar tek tek gelir, ekran açık tutulur, çıkınca bırakılır', async () => {
    const release = vi.fn<() => Promise<void>>(async () => {});
    const request = vi.fn<() => Promise<unknown>>(async () =>
      Object.assign(new EventTarget(), { released: false, release }),
    );
    vi.stubGlobal('navigator', Object.assign(navigator, { wakeLock: { request } }));
    try {
      await db.recipes.add(recipe);
      const { user, router } = await openApp('/yasam/tarif/pilav');
      await user.click(await screen.findByRole('link', { name: 'Pişirmeye başla' }));
      expect(await screen.findByText('Pirinci yıka.')).toBeVisible();
      expect(await screen.findByText('Bu ekran açıkken telefonun kilitlenmez.')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Önceki' })).toBeDisabled();

      await user.click(screen.getByRole('button', { name: 'Sonraki' }));
      expect(await screen.findByText('Kısık ateşte 15 dakika pişir.')).toBeVisible();
      expect(router.state.location.search).toBe('?adim=2');
      await user.click(screen.getByRole('button', { name: '15 dk sayaç başlat' }));
      expect(await screen.findByRole('timer')).toHaveTextContent(/^1[45]:/);
      expect(await accessibilityProblems()).toEqual([]);

      await user.click(screen.getByRole('button', { name: 'Bitti' }));
      expect(await screen.findByRole('link', { name: 'Pişirmeye başla' })).toBeVisible();
      // Sayaç sayfayla birlikte sürer; ekran kilidi de onun için bir kez daha tutulur.
      await user.click(screen.getByRole('button', { name: 'Durdur' }));
      await waitFor(() => expect(release).toHaveBeenCalledTimes(request.mock.calls.length));
    } finally {
      Reflect.deleteProperty(navigator, 'wakeLock');
      vi.unstubAllGlobals();
    }
  });

  it('olmayan tarif listeye geri götürür', async () => {
    await openApp('/yasam/tarif/yok');
    expect(await screen.findByRole('link', { name: 'Tariflere dön' })).toBeVisible();
  });
});

describe('Antrenman', () => {
  it('program kurulur ve silmesi geri alınır', async () => {
    const { user } = await openApp('/yasam/antrenman');
    await user.click(await screen.findByRole('button', { name: 'İlk programı kur' }));
    await user.type(await screen.findByLabelText('Programın adı'), 'Salı');
    await user.click(screen.getByRole('button', { name: 'Oluştur' }));
    for (const [index, name] of ['Kürek', 'Köprü'].entries()) {
      await user.click(await screen.findByRole('button', { name: 'Hareket ekle' }));
      await waitFor(() => expect(screen.getByLabelText(`${index + 1}. hareket`)).toHaveFocus());
      await user.keyboard(name);
      await screen.findByRole('group', { name });
    }
    const first = screen.getByRole('group', { name: 'Kürek' });
    const sets = within(first).getByLabelText('Set');
    await user.clear(sets);
    await user.type(sets, '4');
    await user.click(screen.getByRole('button', { name: 'Yukarı taşı: Köprü' }));
    await waitFor(async () =>
      expect((await db.programs.toArray())[0]?.exercises).toMatchObject([
        { name: 'Köprü', sets: 3, reps: 10, rest: 60 },
        { name: 'Kürek', sets: 4 },
      ]),
    );
    expect(await accessibilityProblems()).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Programı sil' }));
    await waitFor(async () => expect(await db.programs.count()).toBe(0));
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    expect(await screen.findByRole('button', { name: 'Başla: Salı' })).toBeEnabled();
  });

  it('geçen seferki kiloyla başlar, setler ve dinlenme sayfa yenilenince sürer, biter', async () => {
    await db.programs.add(program);
    await db.workouts.add(past);
    const { user, router } = await openApp('/yasam/antrenman');
    await user.click(await screen.findByRole('button', { name: 'Başla: Pazartesi' }));

    const first = await screen.findByRole('group', { name: '1. set' });
    const second = screen.getByRole('group', { name: '2. set' });
    const weight = within(first).getByLabelText('Kilo');
    expect(weight).toHaveValue('60');
    await user.clear(weight);
    await user.type(weight, '62,5');
    await user.click(within(first).getByRole('checkbox', { name: 'Tamam: 1. set' }));
    // Değişen kilo, henüz yapılmamış sonraki sete de geçer.
    expect(within(second).getByLabelText('Kilo')).toHaveValue('62,5');
    expect(await screen.findByRole('timer')).toHaveTextContent(/^01:(30|29|28)$/);
    await user.click(screen.getByRole('button', { name: '+15 sn' }));
    expect(screen.getByRole('timer')).toHaveTextContent(/^01:4\d$/);
    expect(await accessibilityProblems()).toEqual([]);

    // Listeye dönünce yarım kalan antrenman teklif edilir; sayaç ve set yerindedir.
    await user.click(screen.getByRole('link', { name: 'Antrenman', current: false }));
    expect(await screen.findByText(/1 \/ 3 set tamam/)).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Devam et: Pazartesi' }));
    expect(await screen.findByRole('timer')).toHaveTextContent(/^01:/);
    expect(screen.getByRole('checkbox', { name: 'Tamam: 1. set' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Geç' }));
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sıradaki: Şınav' }));
    await user.click(await screen.findByRole('checkbox', { name: 'Tamam: 1. set' }));
    await user.click(screen.getByRole('button', { name: 'Antrenmanı bitir' }));
    expect(await screen.findByText('62,5 kg × 8')).toBeVisible();
    expect(screen.getByText('12 tekrar')).toBeVisible();
    const id = router.state.location.pathname.split('/').at(-1)!;
    expect(await db.workouts.get(id)).toMatchObject({ day: today(), title: 'Pazartesi' });
    expect((await db.workouts.get(id))?.finishedAt).not.toBeNull();
  });

  it('dinlenme bitince yazıyla söylenir', async () => {
    await db.programs.add({
      ...program,
      exercises: [{ id: 'e1', name: 'Çömelme', sets: 2, reps: 8, rest: 1 }],
    });
    const { user } = await openApp('/yasam/antrenman');
    await user.click(await screen.findByRole('button', { name: 'Başla: Pazartesi' }));
    await user.click(await screen.findByRole('checkbox', { name: 'Tamam: 1. set' }));
    expect(await screen.findByText('Dinlenme bitti.')).toBeVisible();
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  it('hiç seti yapılmamış antrenman ikinci “Başla”da yeniden açılır', async () => {
    await db.programs.add(program);
    const { user, router } = await openApp('/yasam/antrenman');
    for (const _ of [1, 2]) {
      await user.click(await screen.findByRole('button', { name: 'Başla: Pazartesi' }));
      expect(await screen.findByRole('button', { name: 'Set ekle' })).toBeVisible();
      await act(() => router.navigate('/yasam/antrenman'));
    }
    expect(await db.workouts.count()).toBe(1);
  });

  it('geçmişten açılan antrenman düzeltilir ve silmesi geri alınır', async () => {
    await db.workouts.add(past);
    const { user } = await openApp('/yasam/antrenman');
    await user.click(await screen.findByRole('link', { name: /Pazartesi/ }));
    await user.click(await screen.findByRole('button', { name: 'Düzelt' }));
    const reps = within(screen.getByRole('group', { name: '2. set' })).getByLabelText('Tekrar');
    await user.clear(reps);
    await user.type(reps, '9');
    await user.click(screen.getByRole('button', { name: 'Bitti' }));
    expect(await screen.findByText('60 kg × 9')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Sil' }));
    await waitFor(async () => expect(await db.workouts.count()).toBe(0));
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    expect(await screen.findByRole('link', { name: /Pazartesi/ })).toBeVisible();
  });
});

describe('örnek kayıtlarla', () => {
  it.each([
    '/yasam/tarif/ornek-tarif-mercimek',
    '/yasam/tarif/ornek-tarif-mercimek?adim=3',
    '/yasam/tarif/ornek-tarif-mercimek?duzenle=1',
    '/yasam/antrenman?program=ornek-program-tum',
    '/yasam/antrenman/ornek-antrenman-son',
  ])('%s erişilebilirlik kurallarına uyar, konsola hata yazmaz', async (path) => {
    await loadSample(today());
    const error = vi.spyOn(console, 'error');
    await openApp(path);
    await waitFor(() => expect(screen.queryByText('Açılıyor…')).not.toBeInTheDocument());
    expect(await accessibilityProblems()).toEqual([]);
    expect(error).not.toHaveBeenCalled();
  });
});

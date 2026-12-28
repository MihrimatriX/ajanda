/**
 * Uygulamayı dolu görmek isteyen için örnek kayıtlar. Kişiler ve şirketler uydurmadır. Dosya yalnız
 * istenince iner (features/settings/sample-actions.ts).
 *
 * Kimlikler `ornek-` ile başlar; silerken yalnız bunlar gider, kullanıcının kayıtları kalır. Ayrı
 * bir “örnek mi” alanı yok: o alan her kaydın şemasına ve yedeğe girerdi. Kimliği olmayan bütçe ve
 * belgeler içerikleriyle tanınır (bkz. `same`).
 *
 * Tarihler yüklendiği güne göre hesaplanır; örnek, hangi gün açılırsa açılsın güncel görünür.
 */
import type { Collection, Table } from 'dexie';
import { extractTags } from '@/lib/text';
import { addDays, formatDay, monthOf, weekdayIndex, type DayKey } from '@/lib/dates';
import type { Backup } from './backup';
import { db, emptyDocuments } from './db';
import { SAMPLE_PREFIX } from './sample-state';
import { sampleLife } from './sample-life';
import { samplePlay } from './sample-play';
import type { Application, Bill, Cv, DocumentKey, Documents, Entry, Note } from './schema';

const id = (...parts: (string | number)[]) => SAMPLE_PREFIX + parts.join('-');

/** Aynı gün hep aynı örnek çıksın diye tohumlu rastgelelik (mulberry32). */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d_2b_79_f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Gün anahtarından, o günün yerel saatindeki an. */
const at = (day: DayKey, hour: number, minute = 0) =>
  new Date(`${day}T00:00:00`).setHours(hour, minute);

const cv: Cv = {
  name: 'Deniz Aksoy',
  title: 'Frontend geliştirici',
  email: 'deniz@ornek.com',
  phone: '0500 000 00 00',
  city: 'İzmir',
  website: 'ornek.com/deniz',
  summary:
    'Altı yıldır React ile ürün geliştiriyorum. Karmaşık formları sadeleştirmeyi, yavaş ekranları hızlandırmayı ve tasarım ekibiyle aynı dili konuşmayı iyi yaparım.',
  skills: 'React, TypeScript, Next.js, CSS, erişilebilirlik, Vitest, REST, Git',
  languages: 'Türkçe (ana dil), İngilizce (C1)',
  experience: [
    {
      id: id('is', 1),
      title: 'Kıdemli frontend geliştirici',
      place: 'Turna Ödeme, uzaktan',
      period: '2023 – bugün',
      detail:
        'Ödeme formunu yeniden yazdım; yarıda bırakma oranı %31’den %19’a indi.\nTasarım sistemini kurdum, altı ekip kullanıyor.\nEkranların klavyeyle ve ekran okuyucuyla çalışmasını sağladım.',
    },
    {
      id: id('is', 2),
      title: 'Frontend geliştirici',
      place: 'Kavak Yazılım, İzmir',
      period: '2020 – 2023',
      detail:
        'Müşteri panelini React’e taşıdım.\nİlk açılışı 4,2 saniyeden 1,6 saniyeye indirdim.\nEkibe test yazma alışkanlığını getirdim.',
    },
  ],
  education: [
    {
      id: id('okul', 1),
      title: 'Bilgisayar mühendisliği',
      place: 'Ege Üniversitesi',
      period: '2015 – 2020',
      detail: '',
    },
  ],
  showPhoto: true,
  showSignature: false,
};

const people = ['Deniz', 'Ece', 'Murat'].map((name, index) => ({ id: id('kisi', index), name }));
const [deniz, ece, murat] = people.map((person) => person.id) as [string, string, string];
const bill: Bill = {
  people,
  tipPercent: 0,
  items: [
    { id: id('kalem', 1), title: 'Ev, iki gece', amount: 720_000, paidBy: ece, sharedBy: [] },
    { id: id('kalem', 2), title: 'Yakıt', amount: 185_000, paidBy: murat, sharedBy: [] },
    { id: id('kalem', 3), title: 'Akşam yemeği', amount: 246_000, paidBy: deniz, sharedBy: [] },
    { id: id('kalem', 4), title: 'Dalış', amount: 300_000, paidBy: deniz, sharedBy: [ece, murat] },
  ],
};

const sampleDocuments: Partial<Documents> = {
  cv,
  bill,
  businessCard: {
    ...emptyDocuments.businessCard,
    pattern: 'gradient',
    company: 'Deniz Aksoy Tasarım',
  },
};

const budgets = [
  { category: 'Market', limit: 900_000 },
  { category: 'Yemek', limit: 350_000 },
  { category: 'Eğlence', limit: 200_000 },
];

const ad = `Turna Ödeme'de kullanıcıların her gün açtığı ekranları birlikte yapacağın bir frontend geliştirici arıyoruz.

Neler yapacaksın
- React ve TypeScript ile ödeme ekranları geliştirmek
- Next.js ile sunucu tarafında çizilen sayfalar kurmak
- Tasarım sistemi bileşenlerini büyütmek, Storybook'ta belgelemek
- Playwright ile uçtan uca test yazmak

Aradıklarımız
- React ve TypeScript ile en az 4 yıl deneyim
- Erişilebilirlik ve performans konularında bilgi
- GraphQL kullanmış olmak tercih sebebi`;

type ApplicationSeed = Pick<Application, 'company' | 'role' | 'stage'> & Partial<Application>;

function applicationsFor(today: DayKey): Application[] {
  const seeds: ApplicationSeed[] = [
    {
      company: 'Turna Ödeme',
      role: 'Kıdemli frontend geliştirici',
      stage: 'interview',
      ad,
      appliedOn: addDays(today, -12),
      interviewOn: addDays(today, 3),
      notes: 'İkinci görüşme: canlı kodlama, 60 dakika.',
    },
    {
      company: 'Kavak Yazılım',
      role: 'React geliştirici',
      stage: 'applied',
      appliedOn: addDays(today, -6),
    },
    {
      company: 'Lodos Sağlık',
      role: 'Ürün mühendisi',
      stage: 'applied',
      appliedOn: addDays(today, -2),
    },
    { company: 'Pusula Harita', role: 'Frontend geliştirici', stage: 'wish' },
    { company: 'İncir Eğitim', role: 'Full stack geliştirici', stage: 'wish' },
    {
      company: 'Sardunya Oyun',
      role: 'Arayüz geliştirici',
      stage: 'closed',
      appliedOn: addDays(today, -40),
      notes: 'Pozisyon kapandı, baharda yeniden açılacak.',
    },
  ];
  return seeds.map((seed, order) => ({
    id: id('basvuru', order),
    order,
    url: '',
    email: '',
    ad: '',
    notes: '',
    appliedOn: null,
    interviewOn: null,
    ...seed,
  }));
}

function notesFor(today: DayKey): Note[] {
  const note = (
    key: string,
    daysAgo: number,
    title: string,
    body: string,
    more: Partial<Note> = {},
  ): Note => {
    const time = at(addDays(today, -daysAgo), 9 + daysAgo, 20);
    return {
      id: id('not', key),
      kind: 'text',
      title,
      body,
      tags: extractTags(body),
      strokes: [],
      pinned: false,
      createdAt: time,
      updatedAt: time,
      ...more,
    };
  };
  const line = (color: string, width: number, ...points: number[]) => ({ color, width, points });
  // Köşelerin yanında ikinci bir nokta var: `strokePath` noktaların arasını yumuşatır, tek noktalı
  // köşe yuvarlanırdı.
  const box = (x: number, y: number, w: number, h: number) =>
    line(
      '#17201d',
      5,
      x,
      y,
      x + w,
      y,
      x + w,
      y + 1,
      x + w,
      y + h,
      x + w - 1,
      y + h,
      x,
      y + h,
      x,
      y + h - 1,
      x,
      y,
    );
  return [
    note(
      'gorusme',
      0,
      'Görüşme hazırlığı',
      `${formatDay(addDays(today, 3), 'long')}, saat 14:00, Turna Ödeme. #kariyer

## Sorulacaklar
- [x] Ekip kaç kişi, kim neye bakıyor?
- [ ] Bir değişiklik canlıya ne kadar sürede çıkıyor?
- [ ] İlk üç ayda benden ne bekleniyor?

## Anlatılacaklar
| Konu | Örnek |
| --- | --- |
| Performans | Müşteri paneli, 4,2 sn → 1,6 sn |
| Ekip işi | Tasarım sistemi, altı ekip |

> Önce sonucu söyle, sonra nasıl yaptığını.`,
      { pinned: true },
    ),
    note('atasozu', 3, 'Atasözü', 'Damlaya damlaya göl olur. #alıntı'),
    note('atasozu-2', 5, 'Atasözü', 'Sakla samanı, gelir zamanı. #alıntı'),
    note(
      'kitap',
      4,
      'Okunacaklar',
      '- [ ] Tutunamayanlar\n- [x] Kürk Mantolu Madonna\n- [ ] İnce Memed\n\n#kitap',
    ),
    note('ekran', 1, 'Ödeme ekranı taslağı', '', {
      kind: 'drawing',
      tags: [],
      strokes: [
        box(180, 90, 300, 440),
        box(560, 90, 460, 440),
        line('#17201d', 5, 215, 150, 440, 150),
        line('#17201d', 5, 215, 195, 380, 195),
        box(215, 420, 230, 64),
        line('#1f6feb', 6, 250, 455, 300, 452, 350, 456, 410, 451),
        box(600, 140, 380, 70),
        box(600, 240, 180, 70),
        box(800, 240, 180, 70),
        line('#c0392b', 7, 486, 300, 510, 292, 530, 304, 552, 296, 536, 284, 552, 296, 540, 314),
      ],
    }),
  ];
}

const taskNames = [
  'Haftalık raporu gönder',
  'Kod incelemesi',
  'Spor çantasını hazırla',
  'Faturayı öde',
  'Annemi ara',
  'Toplantı notlarını toparla',
  'Ödeme formu testleri',
  'Çiçekleri sula',
];

/** Bugünün açık işleri ve geriye doğru 90 günün biten işleri; hafta sonu daha seyrek. */
function tasksFor(today: DayKey, random: () => number): Backup['tables']['tasks'] {
  const open = (key: string, title: string, day: DayKey | null, order: number) => ({
    id: id('gorev', key),
    title,
    day,
    order,
    doneAt: null,
    doneDay: null,
  });
  const done = (key: string, title: string, day: DayKey, hour: number) => ({
    id: id('gorev', key),
    title,
    day,
    order: 0,
    doneAt: at(day, hour),
    doneDay: day,
  });
  const past = Array.from({ length: 90 }, (_, index) => addDays(today, -index - 1)).flatMap(
    (day) => {
      const count = weekdayIndex(day) > 4 ? Math.floor(random() * 2) : 1 + Math.floor(random() * 4);
      return Array.from({ length: count }, (_, n) =>
        done(
          `${day}-${n}`,
          taskNames[Math.floor(random() * taskNames.length)] ?? 'Görev',
          day,
          10 + n * 2,
        ),
      );
    },
  );
  return [
    open('sunum', 'Sunumun son bölümünü yaz', today, 1),
    open('ilan', 'Pusula Harita’ya başvur', today, 2),
    open('market', 'Kahve ve süt al', today, 3),
    done('posta', 'Gelen kutusunu temizle', today, 9),
    open('disci', 'Dişçi randevusunu ertele', addDays(today, -1), 1),
    open('yarin', 'Erişilebilirlik testi', addDays(today, 1), 1),
    open('yarin-2', 'Kargoyu teslim al', addDays(today, 1), 2),
    open('sonra', 'Bisikletin frenini yaptır', null, 1),
    open('sonra-2', 'Eski telefonu sat', null, 2),
    ...past,
  ];
}

/** Son 180 gün: her ay aynı güne düşen kalemler ve olasılıkla gelen günlük harcamalar. */
function entriesFor(today: DayKey, random: () => number): Entry[] {
  const shop: [category: string, memo: string, low: number, high: number, chance: number][] = [
    ['Market', 'Haftalık alışveriş', 45_000, 190_000, 0.3],
    ['Yemek', 'Öğle yemeği', 18_000, 52_000, 0.28],
    ['Ulaşım', 'Kart dolumu', 20_000, 40_000, 0.13],
    ['Eğlence', 'Sinema', 25_000, 70_000, 0.07],
    ['Giyim', '', 60_000, 180_000, 0.03],
    ['Sağlık', 'Eczane', 15_000, 60_000, 0.04],
  ];
  const fixed: [
    date: string,
    kind: Entry['kind'],
    category: string,
    memo: string,
    amount: number,
  ][] = [
    ['01', 'income', 'Maaş', '', 7_800_000],
    ['02', 'expense', 'Ev', 'Kira', 2_600_000],
    ['08', 'expense', 'Faturalar', 'Elektrik ve internet', 168_000],
    ['17', 'income', 'Serbest iş', 'Tanıtım sitesi', 1_250_000],
  ];
  return Array.from({ length: 180 }, (_, index) => addDays(today, -index)).flatMap((day) => [
    ...fixed
      .filter(
        ([date, , category]) =>
          day.endsWith(`-${date}`) &&
          (category !== 'Serbest iş' || Number(monthOf(day).slice(5)) % 2 === 0),
      )
      .map(([, kind, category, memo, amount]) => ({
        id: id('kayit', day, category),
        kind,
        category,
        memo,
        amount,
        day,
      })),
    ...shop.flatMap(([category, memo, low, high, chance]) =>
      random() < chance
        ? [
            {
              id: id('kayit', day, category),
              kind: 'expense' as const,
              category,
              memo,
              amount: Math.round((low + random() * (high - low)) / 500) * 500,
              day,
            },
          ]
        : [],
    ),
  ]);
}

const words: [front: string, back: string][] = [
  ['thorough', 'titiz, eksiksiz'],
  ['to postpone', 'ertelemek'],
  ['reluctant', 'isteksiz'],
  ['to rely on', 'güvenmek, bel bağlamak'],
  ['shallow', 'sığ'],
  ['to overlook', 'gözden kaçırmak'],
  ['concise', 'kısa ve öz'],
  ['to figure out', 'çözmek, anlamak'],
  ['bargain', 'kelepir'],
  ['to commit', 'söz vermek, üstlenmek'],
];
const questions: [front: string, back: string][] = [
  [
    'React’te bir liste neden key ister?',
    'React, eleman yer değiştirince onu key ile tanır; durum doğru satırda kalır.',
  ],
  ['Kendinden söz eder misin?', 'Altı yıl, React, ödeme ekranları. Son işteki sonuçla bitir.'],
  ['Turna Ödeme’de neden çalışmak istiyorsun?', ''],
];

/** Örneklerin tamamı, yedek dosyasıyla aynı biçimde: tip denetimi eksik alanı yakalar. */
function build(today: DayKey): Backup {
  const random = seeded(Number(today.replaceAll('-', '')));
  const past = (count: number) =>
    Array.from({ length: count }, (_, index) => addDays(today, -index));
  const [deckWords, deckInterview] = [id('deste', 'kelime'), id('deste', 'mulakat')];
  const card = (deckId: string, [front, back]: [string, string], index: number) => {
    // Kartlar tekrarın dört ayrı yerinde: yeni, ilk, ikinci ve üçüncü bilinişten sonra.
    const interval = [0, 1, 6, 15][index % 4] ?? 0;
    return {
      id: `${deckId}-${index}`,
      deckId,
      front,
      back,
      ease: 2.5,
      interval,
      repetitions: index % 4,
      due: addDays(today, index % 3 === 0 ? 0 : interval),
      createdAt: at(addDays(today, -30), 20, index),
    };
  };
  const cards = [
    ...words.map((word, index) => card(deckWords, word, index)),
    ...questions.map((q, index) => card(deckInterview, q, index * 4)),
  ];
  const goals = [
    { id: id('hedef', 'su'), title: 'Su', unit: 'bardak', target: 8, order: 0 },
    { id: id('hedef', 'kitap'), title: 'Kitap', unit: 'sayfa', target: 30, order: 1 },
  ];
  const habits = [
    {
      id: id('aliskanlik', 'yuruyus'),
      title: 'Yürüyüş',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      chance: 0.8,
    },
    { id: id('aliskanlik', 'spor'), title: 'Spor', weekdays: [0, 2, 4], chance: 0.7 },
    {
      id: id('aliskanlik', 'ingilizce'),
      title: 'İngilizce',
      weekdays: [0, 1, 2, 3, 4],
      chance: 0.6,
    },
  ];
  const tasks = tasksFor(today, random);
  const focusTasks = tasks.filter(({ day }) => day !== null).slice(0, 14);

  return {
    app: 'ajanda',
    version: 1,
    createdAt: new Date().toISOString(),
    tables: {
      tasks,
      goals,
      goalLogs: goals.flatMap(({ id: goalId, target }) =>
        past(14).map((day, index) => ({
          id: `${goalId}:${day}`,
          goalId,
          day,
          value:
            index === 0 ? Math.round(target * 0.6) : Math.round(target * (0.5 + random() * 0.6)),
        })),
      ),
      habits: habits.map(({ id: habitId, title, weekdays }, order) => ({
        id: habitId,
        title,
        weekdays,
        createdOn: addDays(today, -95),
        order,
      })),
      habitLogs: habits.flatMap(({ id: habitId, weekdays, chance }) =>
        past(95)
          .filter((day) => weekdays.includes(weekdayIndex(day)) && random() < chance)
          .map((day) => ({ id: `${habitId}:${day}`, habitId, day })),
      ),
      countdowns: [{ id: id('sayim', 'tatil'), title: 'Kapadokya', day: addDays(today, 34) }],
      notes: notesFor(today),
      entries: entriesFor(today, random),
      budgets,
      // Kur örneği yok: uydurma bir kur, gerçek sanılabilir.
      rates: [],
      decks: [
        {
          id: deckWords,
          title: 'İngilizce kelimeler',
          applicationId: null,
          createdAt: at(addDays(today, -30), 20),
        },
        {
          id: deckInterview,
          title: 'Turna Ödeme mülakatı',
          applicationId: id('basvuru', 0),
          createdAt: at(addDays(today, -10), 20),
        },
      ],
      cards,
      reviews: past(60).flatMap((day) =>
        Array.from({ length: Math.floor(random() * 5) }, (_, n) => ({
          id: id('tekrar', day, n),
          cardId: `${deckWords}-${n}`,
          deckId: deckWords,
          day,
          remembered: random() < 0.82,
        })),
      ),
      applications: applicationsFor(today),
      focusSessions: past(95)
        .slice(1)
        .flatMap((day) =>
          Array.from(
            {
              length:
                weekdayIndex(day) > 4 ? Math.floor(random() * 2) : 1 + Math.floor(random() * 5),
            },
            (_, n) => ({
              id: id('odak', day, n),
              taskId:
                // Kare, seçimi listenin başına yığar; süre birkaç görevde toplanır.
                random() < 0.8
                  ? (focusTasks[Math.floor(random() ** 2 * focusTasks.length)]?.id ?? null)
                  : null,
              day,
              startedAt: at(day, 9 + n),
              minutes: 25,
            }),
          ),
        ),
      ...sampleLife(today),
      ...samplePlay(today),
    },
    documents: sampleDocuments,
  };
}

/** Alanları ada göre sıralı JSON; yedekten dönen kaydın alan sırası değişmiş olabilir. */
const sorted = (value: unknown): string =>
  JSON.stringify(value, (_, part: unknown) =>
    part !== null && typeof part === 'object' && !Array.isArray(part)
      ? Object.fromEntries(Object.entries(part).toSorted(([a], [b]) => (a < b ? -1 : 1)))
      : part,
  );

/** Kimliği olmayan örneği içeriğinden tanır. */
const same = (a: unknown, b: unknown) => sorted(a) === sorted(b);

/** Örnekleri var olan kayıtların yanına ekler. Dolu bir CV'nin ya da bütçenin üstüne yazmaz. */
export async function loadSample(today: DayKey): Promise<void> {
  const { tables, documents } = build(today);
  await db.transaction('rw', db.tables, async () => {
    const { budgets: sampleBudgets, ...rest } = tables;
    await Promise.all(
      Object.entries(rest).map(([name, rows]) => db.table<unknown>(name).bulkPut(rows)),
    );
    if ((await db.budgets.count()) === 0) await db.budgets.bulkAdd(sampleBudgets);
    for (const [key, value] of Object.entries(documents) as [
      DocumentKey,
      Documents[DocumentKey],
    ][]) {
      const stored = await db.documents.get(key);
      if (!stored || same(stored.value, emptyDocuments[key]))
        await db.documents.put({ key, value });
    }
  });
}

/**
 * Örnekleri siler ve silinenleri geri getiren işlevi döner. Örnek bir desteye eklenen kart gibi
 * bağlı kayıtlar da gider; değiştirilmiş CV ve bütçe kullanıcınındır, kalır.
 *
 * Geri alma bütün depoyu değil, yalnız silinen satırları yazar: arada eklenen kayıt kaybolmaz.
 */
export async function clearSample(): Promise<() => Promise<void>> {
  const removed: { table: Table; rows: unknown[] }[] = [];
  const remove = async (table: Table, rows: Collection) => {
    const [found, keys] = await Promise.all([rows.toArray(), rows.primaryKeys()]);
    await table.bulkDelete(keys);
    removed.push({ table, rows: found });
  };
  const isSample = (id: string) => id.startsWith(SAMPLE_PREFIX);
  await db.transaction('rw', db.tables, async () => {
    const owned = [
      db.tasks,
      db.goals,
      db.habits,
      db.countdowns,
      db.notes,
      db.entries,
      db.decks,
      db.applications,
      db.focusSessions,
      db.recipes,
      db.programs,
      db.workouts,
      db.plays,
      db.quizzes,
      db.stories,
    ];
    await Promise.all(
      owned.map((table) => remove(table, table.where('id').startsWith(SAMPLE_PREFIX))),
    );
    // Bağlı kayıtlar iki yoldan örnektir: kendi kimliği ya da bağlı olduğu kaydınki.
    await Promise.all([
      remove(
        db.cards,
        db.cards.filter((card) => isSample(card.id) || isSample(card.deckId)),
      ),
      remove(
        db.reviews,
        db.reviews.filter((item) => isSample(item.id) || isSample(item.deckId)),
      ),
      remove(
        db.goalLogs,
        db.goalLogs.filter((log) => isSample(log.id) || isSample(log.goalId)),
      ),
      remove(
        db.habitLogs,
        db.habitLogs.filter((log) => isSample(log.id) || isSample(log.habitId)),
      ),
      remove(
        db.storySaves,
        db.storySaves.filter((save) => isSample(save.storyId)),
      ),
      remove(
        db.budgets,
        db.budgets.filter((budget) => budgets.some((sample) => same(sample, budget))),
      ),
      remove(
        db.documents,
        db.documents.filter(({ key, value }) => same(sampleDocuments[key], value)),
      ),
    ]);
  });
  return () =>
    db.transaction('rw', db.tables, async () => {
      await Promise.all(removed.map(({ table, rows }) => table.bulkPut(rows)));
    });
}

/**
 * Kayıt biçimlerinin tek kaynağı. TypeScript tipleri buradan çıkar, yedek dosyası da geri
 * yüklenirken bunlarla denetlenir (backup.ts); tip ile denetim birbirinden ayrı düşemez.
 *
 * Dikkat: uygulamanın kendi yazdığı kayıt bu şemalardan geçmez, onu formun kendi Zod şeması tutar.
 * Form buradakinden gevşekse hata ancak yedek geri yüklenirken çıkar ve bütün dosya reddedilir. Bir
 * alana sınır koyarken formu da aynı sınıra getir.
 *
 * Kayıtlar JSON yedeğine aynen girer; Date, Map ya da Blob gibi JSON'da karşılığı olmayan tür
 * konmaz.
 */
import { z } from 'zod';
import { isDayKey } from '@/lib/dates';

const id = z.string().min(1);
const day = z.string().refine(isDayKey, 'Geçersiz tarih');
/** Elle sıralanan listedeki yer, küçükten büyüğe (lib/order.ts). */
const order = z.number();

export const taskSchema = z.object({
  id,
  title: z.string(),
  /** Planlandığı gün; `null` ise “Sonra” listesinde. */
  day: day.nullable(),
  order,
  doneAt: z.number().nullable(),
  /** `doneAt`in yerel günü. Ayrı durur, çünkü özet biten işleri güne göre dizinden okur. */
  doneDay: day.nullable(),
});

export const goalSchema = z.object({
  id,
  title: z.string(),
  unit: z.string(),
  target: z.number().positive(),
  order,
});
/** Bir hedefin bir gündeki değeri. Kimlik `hedef:gün`dür; aynı güne ikinci kayıt açılamaz. */
export const goalLogSchema = z.object({ id, goalId: id, day, value: z.number() });

export const habitSchema = z.object({
  id,
  title: z.string(),
  /** Pazartesi 0, Pazar 6. */
  weekdays: z.array(z.number().int().min(0).max(6)),
  createdOn: day,
  order,
});
/** Kaydın varlığı “o gün yapıldı” demektir. Kimlik `alışkanlık:gün`dür. */
export const habitLogSchema = z.object({ id, habitId: id, day });

/** Yalnız elle eklenenler. Görüşme günleri başvurudan okunur, buraya kopyalanmaz. */
export const countdownSchema = z.object({ id, title: z.string(), day });

/** Kalemin bir dokunuşu; çizim notunda ve imzada aynı biçim. */
export const strokeSchema = z.object({
  color: z.string(),
  width: z.number(),
  /** [x0, y0, x1, y1, …], çizim alanının kendi biriminde. */
  points: z.array(z.number()),
});

/** Yazı ve çizim aynı tabloda: `text` notta `strokes`, `drawing` notta `body` boş kalır. */
export const noteSchema = z.object({
  id,
  kind: z.enum(['text', 'drawing']),
  title: z.string(),
  body: z.string(),
  /** Gövdedeki `#etiket`lerden her kayıtta yeniden çıkarılır, elle yazılmaz. */
  tags: z.array(z.string()),
  strokes: z.array(strokeSchema),
  pinned: z.boolean(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export const entrySchema = z.object({
  id,
  kind: z.enum(['expense', 'income']),
  /** Kuruş. */
  amount: z.number().int().nonnegative(),
  category: z.string(),
  memo: z.string(),
  day,
});
/** Bir harcama kategorisinin aylık sınırı, kuruş. */
export const budgetSchema = z.object({ category: z.string(), limit: z.number().int().positive() });
export const rateSchema = z.object({
  code: z.string(),
  /** 1 birimin TL karşılığı. */
  value: z.number().positive(),
  /** Kurun ait olduğu gün; eskiyen kur ekranda işaretlenir. */
  day,
});

export const deckSchema = z.object({
  id,
  title: z.string(),
  /** Mülakat destesiyse hazırlandığı başvuru. */
  applicationId: id.nullable(),
  createdAt: z.number(),
});
export const cardSchema = z.object({
  id,
  deckId: id,
  front: z.string(),
  /** Boş olabilir: mülakat sorusunun cevabı sonradan yazılır, o zamana dek sorulmaz. */
  back: z.string(),
  // Aralıklı tekrarın durumu (features/cards/srs.ts). `interval` gün, `due` sıradaki tekrar.
  ease: z.number(),
  interval: z.number(),
  repetitions: z.number().int(),
  due: day,
  createdAt: z.number(),
});
/** Bir kartın bir kez cevaplanması. Kart silinse de durur; özetteki tekrar sayısı bundan çıkar. */
export const reviewSchema = z.object({
  id,
  cardId: id,
  deckId: id,
  day,
  remembered: z.boolean(),
});

/** Başvurunun aşamaları, panodaki sütun sırasıyla. */
export const stages = ['wish', 'applied', 'interview', 'offer', 'closed'] as const;
export const applicationSchema = z.object({
  id,
  company: z.string(),
  role: z.string(),
  stage: z.enum(stages),
  order,
  url: z.string(),
  /** “Şirkete yaz” penceresinde kullanılan adres. Sonradan eklendi; eski yedekte yoktur. */
  email: z.string().default(''),
  /** İlanın metni. */
  ad: z.string(),
  notes: z.string(),
  appliedOn: day.nullable(),
  interviewOn: day.nullable(),
});

/** Biten ya da en az bir dakika sürmüş odak. Molalar kaydedilmez. */
export const focusSessionSchema = z.object({
  id,
  taskId: id.nullable(),
  day,
  startedAt: z.number(),
  minutes: z.number(),
});

/** Tarif. Adımlar düz metin değil listedir: pişirirken tek tek gösterilir. */
export const recipeSchema = z.object({
  id,
  title: z.string(),
  /** Miktarların yazıldığı kişi sayısı; ekranda başka sayıya göre ölçeklenir. */
  servings: z.number().int().positive(),
  minutes: z.number().int().nonnegative().nullable(),
  ingredients: z.array(
    z.object({
      id,
      /** “Göz kararı” malzemede `null`. */
      amount: z.number().positive().nullable(),
      unit: z.string(),
      name: z.string(),
    }),
  ),
  steps: z.array(z.object({ id, text: z.string() })),
  notes: z.string(),
  createdAt: z.number(),
});

/** Antrenman programı: hangi hareket, kaç set, kaç tekrar, arada kaç saniye. */
export const programSchema = z.object({
  id,
  title: z.string(),
  order,
  exercises: z.array(
    z.object({
      id,
      name: z.string(),
      sets: z.number().int().positive(),
      reps: z.number().int().positive(),
      /** Setler arası dinlenme, saniye. */
      rest: z.number().int().nonnegative(),
    }),
  ),
});
/** Yapılmış ya da süren antrenman. Adları kendinde taşır: program sonradan değişse de okunur. */
export const workoutSchema = z.object({
  id,
  programId: id,
  title: z.string(),
  day,
  startedAt: z.number(),
  finishedAt: z.number().nullable(),
  sets: z.array(
    z.object({
      id,
      exerciseId: id,
      exercise: z.string(),
      /** Kilogram; vücut ağırlığıyla yapılıyorsa `null`. */
      weight: z.number().nonnegative().nullable(),
      reps: z.number().int().nonnegative(),
      done: z.boolean(),
    }),
  ),
});

/** Sonucu tutulan oyunlar. */
export const games = [
  'chess',
  'ticTacToe',
  'rockPaperScissors',
  'color',
  'blackjack',
  'dino',
  'typing',
] as const;
/** Bitmiş bir oyun. Kazananı olmayan oyunda `outcome`, puanı olmayanda `score` boştur. */
export const playSchema = z.object({
  id,
  game: z.enum(games),
  day,
  playedAt: z.number(),
  outcome: z.enum(['win', 'loss', 'draw']).nullable(),
  score: z.number().nullable(),
  /** Zorluk gibi kısa ek bilgi. */
  detail: z.string(),
});

/** Kullanıcının yazdığı “hangisisin” testi. */
export const quizSchema = z.object({
  id,
  title: z.string(),
  intro: z.string(),
  results: z.array(z.object({ id, title: z.string(), text: z.string() })),
  questions: z.array(
    z.object({
      id,
      text: z.string(),
      options: z.array(
        z.object({
          id,
          text: z.string(),
          /** Sonucun kimliğinden, bu seçeneğin ona verdiği puana. Sıfır puan yazılmaz. */
          points: z.record(z.string(), z.number()),
        }),
      ),
    }),
  ),
  updatedAt: z.number(),
});

/**
 * Seçimli hikâye. Seçeneği olmayan sahne sondur. Koşullar yalnız işaretlerle kurulur: bir seçenek
 * işaret verir (`gives`), işaret ister (`needs`) ya da işaret varken gizlenir (`lacks`); boş metin
 * “koşul yok” demektir.
 */
export const storySchema = z.object({
  id,
  title: z.string(),
  intro: z.string(),
  /** İlk sahnenin kimliği. */
  startId: z.string(),
  scenes: z.array(
    z.object({
      id,
      title: z.string(),
      text: z.string(),
      choices: z.array(
        z.object({
          id,
          text: z.string(),
          /** Gidilen sahne; henüz seçilmediyse boş. */
          to: z.string(),
          gives: z.string(),
          needs: z.string(),
          lacks: z.string(),
        }),
      ),
    }),
  ),
  updatedAt: z.number(),
});
/** Hikâyede kalınan yer. Hazır macera da burada, kendi sabit kimliğiyle durur. */
export const storySaveSchema = z.object({
  storyId: id,
  sceneId: z.string(),
  flags: z.array(z.string()),
  /** Geçilen sahneler, sırayla; ilki başlangıçtır. */
  path: z.array(z.string()),
  updatedAt: z.number(),
});

const cvItem = z.object({
  id,
  title: z.string(),
  place: z.string(),
  period: z.string(),
  detail: z.string(),
});
export const cvSchema = z.object({
  name: z.string(),
  title: z.string(),
  email: z.string(),
  phone: z.string(),
  city: z.string(),
  website: z.string(),
  summary: z.string(),
  skills: z.string(),
  languages: z.string(),
  experience: z.array(cvItem),
  education: z.array(cvItem),
  showPhoto: z.boolean(),
  showSignature: z.boolean(),
});

/** Yalnız tasarım ve şirket adı; kişisel bilgiler CV'den okunur. */
export const businessCardSchema = z.object({
  pattern: z.enum(['plain', 'gradient', 'stripes', 'dots', 'grid']),
  from: z.string(),
  to: z.string(),
  angle: z.number(),
  company: z.string(),
});

export const billSchema = z.object({
  people: z.array(z.object({ id, name: z.string() })),
  items: z.array(
    z.object({
      id,
      title: z.string(),
      /** Kuruş. */
      amount: z.number().int().nonnegative(),
      paidBy: id,
      /** Bölüşenler; boşsa kalem herkesindir. */
      sharedBy: z.array(id),
    }),
  ),
  tipPercent: z.number(),
});

/** Hesaplayıcının sürgüleri. Tutarlar kuruş değil TL'dir: kayıt değil, varsayımdır. */
export const savingsSchema = z.object({
  initial: z.number(),
  monthly: z.number(),
  annualRate: z.number(),
  years: z.number(),
});

export const timerSchema = z.object({
  phase: z.enum(['focus', 'short', 'long']),
  /** Bitiş anı (epoch ms). Duraklatılmışsa `null`, kalan süre `remaining`dedir. */
  endsAt: z.number().nullable(),
  /** Saniye. */
  remaining: z.number(),
  /** Süren aşamanın dakikası. `minutes`ten ayrıdır: süre ayarı değişse de başlamış tur değişmez. */
  length: z.number(),
  /** Biten odak sayısı; uzun molanın sırası buradan bulunur. */
  completed: z.number().int(),
  taskId: id.nullable(),
  minutes: z.object({ focus: z.number(), short: z.number(), long: z.number() }),
});

/** Dış servislerin izinleri. Hepsi kapalı başlar; açılmadan hiçbirine istek gitmez. */
export const servicesSchema = z.object({
  weather: z.boolean(),
  github: z.boolean(),
  cats: z.boolean(),
  jokes: z.boolean(),
});
/** Hava durumunun yeri; seçilmediyse `null`. */
export const weatherPlaceSchema = z
  .object({
    name: z.string(),
    region: z.string(),
    latitude: z.number(),
    longitude: z.number(),
  })
  .nullable();

/** Süren satranç oyunu. Taşların yeri saklanmaz, hamleler baştan oynanarak bulunur. */
export const chessSchema = z.object({
  /** Hamleler, kısa cebirsel yazımla (SAN). */
  moves: z.array(z.string()),
  side: z.enum(['w', 'b']),
  level: z.enum(['easy', 'medium', 'hard']),
});
/** Yirmi bir. Fiş yalnız puandır, parayla ilgisi yoktur. */
export const blackjackSchema = z.object({ chips: z.number().int().nonnegative() });
/** Davul kalıbı: sesin adından on altı adıma. */
export const drumsSchema = z.object({
  bpm: z.number(),
  steps: z.record(z.string(), z.array(z.boolean())),
});
/** Piyanoda son kaydedilen çalış; `at` ve `length` saniye. */
export const pianoSchema = z.object({
  notes: z.array(z.object({ note: z.string(), at: z.number(), length: z.number() })),
});

/**
 * Listesi olmayan, tek kopya duran kayıtlar. Hepsi `documents` tablosunda, buradaki adıyla
 * saklanır; ilk hâlleri db.ts'deki `emptyDocuments`tedir. `photo` bir data URL'dir, fotoğraf yoksa
 * boş metin.
 */
export const documentSchemas = {
  cv: cvSchema,
  businessCard: businessCardSchema,
  signature: z.array(strokeSchema),
  photo: z.string(),
  bill: billSchema,
  savings: savingsSchema,
  timer: timerSchema,
  services: servicesSchema,
  weatherPlace: weatherPlaceSchema,
  chess: chessSchema,
  blackjack: blackjackSchema,
  drums: drumsSchema,
  piano: pianoSchema,
};

export type Documents = {
  [K in keyof typeof documentSchemas]: z.infer<(typeof documentSchemas)[K]>;
};
export type DocumentKey = keyof Documents;

export type Task = z.infer<typeof taskSchema>;
export type Goal = z.infer<typeof goalSchema>;
export type GoalLog = z.infer<typeof goalLogSchema>;
export type Habit = z.infer<typeof habitSchema>;
export type HabitLog = z.infer<typeof habitLogSchema>;
export type Countdown = z.infer<typeof countdownSchema>;
export type Stroke = z.infer<typeof strokeSchema>;
export type Note = z.infer<typeof noteSchema>;
export type Entry = z.infer<typeof entrySchema>;
export type Budget = z.infer<typeof budgetSchema>;
export type Rate = z.infer<typeof rateSchema>;
export type Deck = z.infer<typeof deckSchema>;
export type Card = z.infer<typeof cardSchema>;
export type Review = z.infer<typeof reviewSchema>;
export type Stage = (typeof stages)[number];
export type Application = z.infer<typeof applicationSchema>;
export type FocusSession = z.infer<typeof focusSessionSchema>;
export type Recipe = z.infer<typeof recipeSchema>;
export type Ingredient = Recipe['ingredients'][number];
export type Program = z.infer<typeof programSchema>;
export type Exercise = Program['exercises'][number];
export type Workout = z.infer<typeof workoutSchema>;
export type WorkoutSet = Workout['sets'][number];
export type Game = (typeof games)[number];
export type Play = z.infer<typeof playSchema>;
export type Quiz = z.infer<typeof quizSchema>;
export type Story = z.infer<typeof storySchema>;
export type Scene = Story['scenes'][number];
export type Choice = Scene['choices'][number];
export type StorySave = z.infer<typeof storySaveSchema>;
export type Cv = Documents['cv'];
export type CvItem = Cv['experience'][number];
export type BusinessCard = Documents['businessCard'];
export type Bill = Documents['bill'];
export type Savings = Documents['savings'];
export type Timer = Documents['timer'];
export type Services = Documents['services'];
export type ServiceName = keyof Services;
export type WeatherPlace = NonNullable<Documents['weatherPlace']>;

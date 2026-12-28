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
export type Cv = Documents['cv'];
export type CvItem = Cv['experience'][number];
export type BusinessCard = Documents['businessCard'];
export type Bill = Documents['bill'];
export type Savings = Documents['savings'];
export type Timer = Documents['timer'];

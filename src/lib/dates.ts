/**
 * Takvim hesapları. Bütün günler `YYYY-MM-DD` metnidir; saat taşımaz, saat dilimi bilmez.
 *
 * Neden `Date` ya da epoch değil: görev bir ana değil, 28 Aralık'a aittir. Metin, başka saat
 * diliminde açılınca kaymaz, alfabetik sırası tarih sırasıdır (dizinler ve `<=` karşılaştırmaları
 * buna dayanır) ve JSON yedeğine olduğu gibi girer. Tarih kütüphanesi yok: gereken işlem az, Türkçe
 * adları `Intl` biliyor.
 *
 * Kural: şu anki an güne yalnız `toDayKey` ile, yerel saatle çevrilir. Günler arası her hesap
 * UTC'dedir.
 */

/** Gün anahtarı: yerel takvime göre `YYYY-MM-DD`. */
export type DayKey = string;
/** Ay anahtarı: `YYYY-MM`. */
export type MonthKey = string;

const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');

export function toDayKey(date: Date): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Aritmetik UTC'de yapılır; yaz saati geçişinde gün atlamaz. */
function toUtc(day: DayKey): number {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtc(ms: number): DayKey {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Biçimi tutan ama takvimde olmayan günü de geri çevirir: 30 Şubat, UTC'de 2 Mart olur ve eşleşmez.
 */
export function isDayKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && fromUtc(toUtc(value)) === value;
}

export const addDays = (day: DayKey, count: number): DayKey => fromUtc(toUtc(day) + count * DAY_MS);

/** `to - from`, gün olarak. */
export const diffDays = (from: DayKey, to: DayKey): number =>
  Math.round((toUtc(to) - toUtc(from)) / DAY_MS);

/** Pazartesi 0, Pazar 6. */
export const weekdayIndex = (day: DayKey): number => (new Date(toUtc(day)).getUTCDay() + 6) % 7;

export const weekStart = (day: DayKey): DayKey => addDays(day, -weekdayIndex(day));

export const weekDays = (day: DayKey): DayKey[] =>
  Array.from({ length: 7 }, (_, i) => addDays(weekStart(day), i));

/** Son `count` gün, en eskisi önce, `last` dahil. */
export const lastDays = (last: DayKey, count: number): DayKey[] =>
  Array.from({ length: count }, (_, i) => addDays(last, i - count + 1));

export const monthOf = (day: DayKey): MonthKey => day.slice(0, 7);

export const isMonthKey = (value: string): boolean => isDayKey(`${value}-01`);

export function addMonths(month: MonthKey, count: number): MonthKey {
  const [y = 1970, m = 1] = month.split('-').map(Number);
  const total = y * 12 + (m - 1) + count;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

export const dayOfYear = (day: DayKey): number => diffDays(`${day.slice(0, 4)}-01-01`, day) + 1;

export const daysInYear = (day: DayKey): number => dayOfYear(`${day.slice(0, 4)}-12-31`);

/** ISO 8601 hafta numarası. Hafta, perşembesinin düştüğü yıla aittir. */
export function isoWeek(day: DayKey): number {
  const thursday = addDays(weekStart(day), 3);
  return Math.floor((dayOfYear(thursday) - 1) / 7) + 1;
}

const formatters = {
  full: { day: 'numeric', month: 'long', year: 'numeric' },
  long: { day: 'numeric', month: 'long', weekday: 'long' },
  short: { day: 'numeric', month: 'short' },
  weekday: { weekday: 'long' },
  weekdayShort: { weekday: 'short' },
  month: { month: 'long' },
  monthYear: { month: 'long', year: 'numeric' },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

// `Intl` nesnesini kurmak pahalı, kullanmak ucuzdur; her biçim bir kez kurulur.
const cache = new Map<string, Intl.DateTimeFormat>();

export function formatDay(day: DayKey, style: keyof typeof formatters): string {
  let formatter = cache.get(style);
  if (!formatter) {
    // `toUtc` UTC gece yarısını verir; yerel dilimle yazılsa Greenwich'in batısında bir gün geri
    // kayardı.
    formatter = new Intl.DateTimeFormat('tr-TR', { ...formatters[style], timeZone: 'UTC' });
    cache.set(style, formatter);
  }
  return formatter.format(toUtc(day));
}

export const formatMonth = (month: MonthKey): string => formatDay(`${month}-01`, 'monthYear');

/** Bugüne göre okunur gün: “bugün”, “yarın”, “3 gün önce”, uzaksa tarih. */
export function relativeDay(day: DayKey, today: DayKey): string {
  const diff = diffDays(today, day);
  if (diff === 0) return 'bugün';
  if (diff === 1) return 'yarın';
  if (diff === -1) return 'dün';
  if (diff > 1 && diff <= 30) return `${diff} gün sonra`;
  if (diff < -1 && diff >= -30) return `${-diff} gün önce`;
  return formatDay(day, 'full');
}

/** “12.05.1994”, “12/5/1994” ya da “1994-05-12”. */
export function parseTurkishDate(text: string): DayKey | null {
  const trimmed = text.trim();
  if (isDayKey(trimmed)) return trimmed;
  const match = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(trimmed);
  if (!match) return null;
  const [, d = '', m = '', y = ''] = match;
  const key = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  return isDayKey(key) ? key : null;
}

/** Takvim yaşı. `totalDays` doğumdan bugüne, `nextBirthdayIn` sonraki doğum gününe gün sayısı. */
export interface Age {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  nextBirthdayIn: number;
}

/** Tam yaş. Şubat 29 doğumlular artık yıl dışında 1 Mart'ta yaş alır. */
export function ageOn(birth: DayKey, today: DayKey): Age | null {
  if (birth > today) return null;
  let months = 0;
  const [by = 0, bm = 1, bd = 1] = birth.split('-').map(Number);
  // Doğumdan `n` ay sonraki gün. O ayda böyle bir gün yoksa `Date.UTC` sonraki ayın başına taşır.
  const anniversary = (n: number): DayKey => {
    const total = by * 12 + (bm - 1) + n;
    const y = Math.floor(total / 12);
    return fromUtc(Date.UTC(y, total % 12, bd));
  };
  while (anniversary(months + 1) <= today) months += 1;
  // Bugün doğum günüyse `next` bugündür ve kalan 0 olur.
  let next = anniversary(Math.ceil(months / 12) * 12);
  if (next < today) next = anniversary((Math.floor(months / 12) + 1) * 12);
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days: diffDays(anniversary(months), today),
    totalDays: diffDays(birth, today),
    nextBirthdayIn: diffDays(today, next),
  };
}

export const formatClock = (date: Date): string =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** Saniyeyi `dd:ss` yapar. */
export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`;
}

export function formatMinutes(minutes: number): string {
  const whole = Math.round(minutes);
  const h = Math.floor(whole / 60);
  const m = whole % 60;
  if (h === 0) return `${m} dk`;
  return m === 0 ? `${h} sa` : `${h} sa ${m} dk`;
}

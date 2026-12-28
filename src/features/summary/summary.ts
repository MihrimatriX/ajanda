/**
 * Özet sayfasının hesapları: dönemi sütunlara böler, önceki dönemi bulur, dağılımları çıkarır.
 * Hesaplar saf işlevlerdir (`summary.test.ts`), veritabanına yalnız `loadSummary` dokunur.
 *
 * Toplamlar saklanmaz, kayıtlardan her seferinde yeniden hesaplanır. Ayrı bir sayaç tablosu daha
 * hızlı olurdu ama düzeltilen ya da silinen kayıtla birlikte onu da güncellemek gerekirdi.
 */
import { db } from '@/db/db';
import type { Entry, FocusSession, Habit, HabitLog, Review, Task } from '@/db/schema';
import {
  addDays,
  addMonths,
  diffDays,
  formatDay,
  formatMonth,
  lastDays,
  monthOf,
  weekdayIndex,
  weekStart,
  type DayKey,
} from '@/lib/dates';
import { percent, sum } from '@/lib/numbers';

export const periods = ['7', '30', '90'] as const;
/** Gün sayısı; adreste `?donem=` değeri olarak da durur. */
export type Period = (typeof periods)[number];

/** Grafikte bir sütunun kapsadığı günler, iki uç dahil. */
export interface Bucket {
  from: DayKey;
  to: DayKey;
  /** Eksendeki etiket; sıkışmasın diye çoğu sütunda boştur. */
  tick: string;
  label: string;
}

/** Üç ay: içinde bulunulan hafta ve önceki on iki. */
const WEEKS = 13;

/** Grafiğin sütunları: kısa dönemde gün, üç ayda hafta. Doksan sütun okunmaz. */
export function bucketsOf(period: Period, today: DayKey): Bucket[] {
  if (period === '90') {
    const first = addDays(weekStart(today), -(WEEKS - 1) * 7);
    return Array.from({ length: WEEKS }, (_, index) => {
      const from = addDays(first, index * 7);
      const end = addDays(from, 6);
      const to = end < today ? end : today;
      return {
        from,
        to,
        tick: index % 3 === 0 ? formatDay(from, 'short') : '',
        label: `${formatDay(from, 'short')} haftası`,
      };
    });
  }
  const days = lastDays(today, Number(period));
  return days.map((day, index) => ({
    from: day,
    to: day,
    tick:
      period === '7'
        ? formatDay(day, 'weekdayShort')
        : // Yedi günde bir, bugünden geriye sayarak: bugünün sütunu hep etiketli kalır.
          (days.length - 1 - index) % 7 === 0
          ? formatDay(day, 'short')
          : '',
    label: formatDay(day, 'long'),
  }));
}

/** Güne bağlı tek sayı: dakika, görev ya da kuruş. */
export interface Dated {
  day: DayKey;
  value: number;
}

export const total = (rows: readonly Dated[], from: DayKey, to: DayKey): number =>
  sum(rows.filter(({ day }) => day >= from && day <= to).map(({ value }) => value));

/** Seçilen dönemden hemen önceki, aynı uzunlukta dönem. */
export function previousRange(from: DayKey, to: DayKey): { from: DayKey; to: DayKey } {
  const length = diffDays(from, to) + 1;
  return { from: addDays(from, -length), to: addDays(from, -1) };
}

/**
 * Planlı günlerin yüzde kaçı yapıldı. Bugün henüz yapılmadıysa sayılmaz. Planlı gün yoksa `null`.
 */
export function habitRate(
  habit: Habit,
  done: ReadonlySet<DayKey>,
  from: DayKey,
  today: DayKey,
): number | null {
  const start = habit.createdOn > from ? habit.createdOn : from;
  const days = Array.from({ length: Math.max(0, diffDays(start, today) + 1) }, (_, i) =>
    addDays(start, i),
  );
  const planned = days.filter(
    (day) => habit.weekdays.includes(weekdayIndex(day)) && (day !== today || done.has(day)),
  );
  if (planned.length === 0) return null;
  return percent(planned.filter((day) => done.has(day)).length, planned.length);
}

const NO_TASK = 'Göreve bağlı değil';

/**
 * Odak süresinin görevlere dağılımı; ilk beşten sonrası “Diğer”. Ada göre toplanır: aynı adlı iki
 * görev tek satırdır, silinmiş görevin süresi “Göreve bağlı değil”e gider.
 */
export function focusByTask(
  sessions: readonly FocusSession[],
  titles: ReadonlyMap<string, string>,
): { label: string; value: number }[] {
  const minutes = new Map<string, number>();
  for (const { taskId, minutes: value } of sessions) {
    const label = (taskId && titles.get(taskId)) ?? NO_TASK;
    minutes.set(label || NO_TASK, (minutes.get(label || NO_TASK) ?? 0) + value);
  }
  const sorted = [...minutes]
    .map(([label, value]) => ({ label, value }))
    .toSorted((a, b) => b.value - a.value);
  const rest = sum(sorted.slice(5).map(({ value }) => value));
  return rest > 0 ? [...sorted.slice(0, 5), { label: 'Diğer', value: rest }] : sorted;
}

/** Bu ay dahil son `count` ay; seçilen döneme bağlı değildir. `values` sırası gelir, gider. */
export function lastMonths(entries: readonly Entry[], today: DayKey, count = 6) {
  return Array.from({ length: count }, (_, index) => {
    const month = addMonths(monthOf(today), index - count + 1);
    const rows = entries.filter(({ day }) => monthOf(day) === month);
    const of = (kind: Entry['kind']) =>
      sum(rows.filter((entry) => entry.kind === kind).map(({ amount }) => amount));
    return {
      tick: formatDay(`${month}-01`, 'month'),
      label: formatMonth(month),
      values: [of('income'), of('expense')],
    };
  });
}

/** `titles`: oturumlarda geçen ve hâlâ duran görevlerin adları. */
export interface SummaryData {
  sessions: FocusSession[];
  finished: Task[];
  reviews: Review[];
  entries: Entry[];
  habits: Habit[];
  habitLogs: HabitLog[];
  titles: Map<string, string>;
}

/**
 * Ekrandaki her şey tek işlemde okunur; grafikler birbiriyle hep aynı anı gösterir. `from`, önceki
 * dönemin başıdır, karşılaştırma için o günler de gerekir.
 */
export function loadSummary(from: DayKey, today: DayKey): Promise<SummaryData> {
  const monthsFrom = `${addMonths(monthOf(today), -5)}-01`;
  return db.transaction('r', db.tables, async () => {
    const [sessions, finished, reviews, entries, habits, habitLogs] = await Promise.all([
      db.focusSessions.where('day').between(from, today, true, true).toArray(),
      db.tasks.where('doneDay').between(from, today, true, true).toArray(),
      db.reviews.where('day').between(from, today, true, true).toArray(),
      // Aylık grafik kısa dönemde de altı ay ister. Günler metin olarak karşılaştırılır; “-31”,
      // daha kısa ayda da ayın sonudur.
      db.entries
        .where('day')
        .between(from < monthsFrom ? from : monthsFrom, `${monthOf(today)}-31`, true, true)
        .toArray(),
      db.habits.orderBy('order').toArray(),
      db.habitLogs.where('day').between(from, today, true, true).toArray(),
    ]);
    const taskIds = [...new Set(sessions.flatMap(({ taskId }) => taskId ?? []))];
    const tasks = await db.tasks.bulkGet(taskIds);
    const titles = new Map(tasks.flatMap((task) => (task ? [[task.id, task.title] as const] : [])));
    return { sessions, finished, reviews, entries, habits, habitLogs, titles };
  });
}

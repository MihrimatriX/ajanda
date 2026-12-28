/**
 * Gelir, gider ve bütçelerin veri katmanı ile toplamları. Bu ay sayfası ve kayıt penceresi
 * kullanır; Özet de `byCategory`yi buradan alır. Tutarlar kuruş cinsinden tam sayıdır (`Kurus`),
 * TL'ye yalnız ekrana yazılırken çevrilir.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { Budget, Entry } from '@/db/schema';
import type { DayKey, MonthKey } from '@/lib/dates';
import { sum, type Kurus } from '@/lib/numbers';
import { newId } from '@/lib/random';
import { toast } from '@/ui/toast';

/**
 * Kategoriler sabittir. Kayıt, kategorinin adını saklar; buradaki bir ad değişirse eski kayıtlar
 * eski adla kalır, onları taşımak için bir veritabanı sürümü gerekir.
 */
export const categories: Record<Entry['kind'], readonly string[]> = {
  expense: [
    'Market',
    'Yemek',
    'Ulaşım',
    'Ev',
    'Faturalar',
    'Giyim',
    'Sağlık',
    'Eğitim',
    'Eğlence',
    'Diğer',
  ],
  income: ['Maaş', 'Serbest iş', 'Diğer gelir'],
};

/** Gün anahtarları metin olarak sıralanır; `-31`, 30 ya da 28 çeken ayda da doğru üst sınırdır. */
export const useMonthEntries = (month: MonthKey): Entry[] =>
  useSuspendingLiveQuery(
    () => db.entries.where('day').between(`${month}-01`, `${month}-31`, true, true).toArray(),
    ['entries', month],
  );

export const useBudgets = (): Budget[] =>
  useSuspendingLiveQuery(() => db.budgets.toArray(), ['budgets']);

/** `id` verilirse o kaydın yerine yazar, verilmezse yeni kayıt açar. */
export async function saveEntry(entry: Omit<Entry, 'id'>, id?: string): Promise<void> {
  await db.entries.put({ ...entry, id: id ?? newId() });
}

export async function deleteEntry(entry: Entry): Promise<void> {
  await db.entries.delete(entry.id);
  toast('Kayıt silindi.', () => db.entries.put(entry));
}

/** Bütün sınırları tek işlemde yeniden yazar; boş ve sıfır sınır kayıt bırakmaz. */
export async function saveBudgets(limits: Readonly<Record<string, Kurus | null>>): Promise<void> {
  await db.transaction('rw', db.budgets, async () => {
    await db.budgets.clear();
    await db.budgets.bulkAdd(
      Object.entries(limits).flatMap(([category, limit]) => (limit ? [{ category, limit }] : [])),
    );
  });
}

/** `left` eksiyse ay açık vermiştir. */
export function totalsOf(entries: readonly Entry[]): {
  income: Kurus;
  expense: Kurus;
  left: Kurus;
} {
  const of = (kind: Entry['kind']) =>
    sum(entries.filter((e) => e.kind === kind).map((e) => e.amount));
  const [income, expense] = [of('income'), of('expense')];
  return { income, expense, left: income - expense };
}

/** Giderler kategoriye göre, büyükten küçüğe. */
export function byCategory(entries: readonly Entry[]): { category: string; amount: Kurus }[] {
  const totals = new Map<string, Kurus>();
  for (const { kind, category, amount } of entries) {
    if (kind === 'expense') totals.set(category, (totals.get(category) ?? 0) + amount);
  }
  return [...totals]
    .map(([category, amount]) => ({ category, amount }))
    .toSorted((a, b) => b.amount - a.amount || a.category.localeCompare(b.category, 'tr'));
}

/** Günlere göre, en yeni gün önce. */
export function byDay(entries: readonly Entry[]): { day: DayKey; entries: Entry[] }[] {
  return [...Map.groupBy(entries, (entry) => entry.day)]
    .map(([day, items]) => ({ day, entries: items }))
    .toSorted((a, b) => b.day.localeCompare(a.day));
}

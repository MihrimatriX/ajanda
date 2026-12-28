/**
 * Elle girilen kurlar ve çevirme. Kur sayfası ile hesap çubuğu (“100 usd”) kullanır.
 *
 * Kur bir servisten çekilmez, çünkü uygulama hiçbir sunucuya bağlanmaz. Bedeli eskiyen kurdur; her
 * kur ait olduğu günle saklanır ve sonuç o günle birlikte gösterilir.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { Rate } from '@/db/schema';
import { diffDays, type DayKey } from '@/lib/dates';

/** Bu kadar günden eski kur, ekranda “eski” diye işaretlenir. */
export const STALE_AFTER_DAYS = 7;

export const useRates = (): Rate[] => useSuspendingLiveQuery(() => db.rates.toArray(), ['rates']);

export const isStale = (day: DayKey, today: DayKey): boolean =>
  diffDays(day, today) > STALE_AFTER_DAYS;

/**
 * Türk lirası üzerinden çevirir. `day`, kullanılan kurlardan eski olanın günüdür.
 * Her kur 1 birimin TL karşılığı olduğundan USD'den EUR'ya geçmek için ayrı bir kur gerekmez.
 * Kur eksikse ya da iki yan da TL ise `null` döner.
 */
export function convert(
  amount: number,
  from: string,
  to: string,
  rates: readonly Rate[],
): { value: number; day: DayKey } | null {
  const find = (code: string) =>
    code === 'TRY' ? { value: 1, day: null } : rates.find((rate) => rate.code === code);
  const source = find(from);
  const target = find(to);
  if (!source || !target) return null;
  const days = [source.day, target.day].filter((day) => day !== null);
  const day = days.toSorted()[0];
  if (day === undefined) return null;
  return { value: (amount * source.value) / target.value, day };
}

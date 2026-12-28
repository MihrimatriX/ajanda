/**
 * Biten odakların okunması; süre dolunca yazan `timer.ts`tir. `useSuspendingLiveQuery`nin ikinci
 * değişkeni bağımlılık listesi değil, uygulama genelinde tek olması gereken önbellek anahtarıdır.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { FocusSession } from '@/db/schema';
import type { DayKey } from '@/lib/dates';

/** Görev başına toplam odak dakikası; Bugün'deki görev satırlarında görünür. */
export const useFocusByTask = (): ReadonlyMap<string, number> =>
  useSuspendingLiveQuery(async () => {
    const totals = new Map<string, number>();
    await db.focusSessions.each(({ taskId, minutes }) => {
      if (taskId !== null) totals.set(taskId, (totals.get(taskId) ?? 0) + minutes);
    });
    return totals;
  }, ['focus', 'byTask']);

/** O gün biten odaklar, başlama sırasıyla. */
export const useSessionsOn = (day: DayKey): FocusSession[] =>
  useSuspendingLiveQuery(
    () => db.focusSessions.where('day').equals(day).sortBy('startedAt'),
    ['focus', 'day', day],
  );

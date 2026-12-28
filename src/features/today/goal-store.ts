/**
 * Günün hedeflerinin yazma işlevleri ve sayaç adımı. Sayım `goalLogs`ta hedef ve gün başına bir
 * satırdır. Gece yarısı sıfırlayan bir iş yoktur: yeni günün satırı henüz olmadığı için sayaç
 * sıfırdan başlar, dünkü değer yerinde kalır.
 */
import { db } from '@/db/db';
import type { Goal } from '@/db/schema';
import type { DayKey } from '@/lib/dates';
import { toast } from '@/ui/toast';

/**
 * Sayacın bir basışta ilerlediği miktar: 8 bardakta 1, 40 sayfada 5, 2000 mililitrede 250.
 * Hedef yaklaşık sekiz basışta dolacak biçimde seçilir: sekizde biri, 1, 2,5 ve 5'in on katlarından
 * ilk yetene yuvarlanır. 12'ye kadar olan hedefler tek tek sayılır.
 */
export function stepFor(target: number): number {
  if (target <= 12) return 1;
  const rough = target / 8;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? power * 10;
  // Adım tam sayıdır. Aşağı yuvarlanır: 20'lik hedef 2'şer sayılıp tam dolar, 3'er sayılsa 21'e
  // atlardı.
  return Math.max(1, Math.floor(step));
}

/**
 * Sayacı `by` kadar oynatır. Eldeki değer ekrandan değil işlemin içinde veritabanından okunur; ekran
 * yetişmeden art arda basılsa da hiçbir basış kaybolmaz. Sıfır kaydedilmez, satır silinir; olmayan
 * satır zaten sıfır demektir.
 */
export function addToGoal(goalId: string, day: DayKey, by: number): Promise<void> {
  const id = `${goalId}:${day}`;
  return db.transaction('rw', db.goalLogs, async () => {
    const value = ((await db.goalLogs.get(id))?.value ?? 0) + by;
    await (value <= 0 ? db.goalLogs.delete(id) : db.goalLogs.put({ id, goalId, day, value }));
  });
}

/** Hedefi sayımlarıyla birlikte siler; “Geri al” ikisini de döndürür. */
export async function deleteGoal(goal: Goal): Promise<void> {
  const logs = await db.goalLogs.where('goalId').equals(goal.id).toArray();
  await db.transaction('rw', db.goals, db.goalLogs, async () => {
    await db.goals.delete(goal.id);
    await db.goalLogs.bulkDelete(logs.map((log) => log.id));
  });
  toast('Hedef silindi.', () =>
    db.transaction('rw', db.goals, db.goalLogs, async () => {
      await db.goals.put(goal);
      await db.goalLogs.bulkPut(logs);
    }),
  );
}

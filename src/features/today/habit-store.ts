/**
 * Alışkanlıkların yazma işlevleri ve zincir hesabı. Yapılan her gün `habitLogs`ta bir satırdır;
 * “yapılmadı” diye bir kayıt yoktur, satırın yokluğu o anlama gelir.
 */
import { db } from '@/db/db';
import type { Habit } from '@/db/schema';
import { addDays, weekdayIndex, type DayKey } from '@/lib/dates';
import { toast } from '@/ui/toast';

/**
 * Üst üste kaç planlı gün yapıldı. Plan dışı günler zinciri bozmaz;
 * bugün henüz yapılmadıysa zincir dünden sayılır. Plan dışı bir günde yapılan da sayılır.
 * Planın geçmişi tutulmaz: günler değişirse eski haftalar da yeni plana göre sayılır.
 */
export function streak(
  weekdays: readonly number[],
  days: ReadonlySet<DayKey>,
  today: DayKey,
): number {
  if (weekdays.length === 0) return 0;
  let count = days.has(today) ? 1 : 0;
  for (let day = addDays(today, -1); ; day = addDays(day, -1)) {
    if (days.has(day)) count += 1;
    else if (weekdays.includes(weekdayIndex(day))) return count;
    // Plan dışı ve yapılmamış gün: atla. Planlı bir gün en geç 7 adımda gelir.
  }
}

/** Kimlik alışkanlık ve günden kurulur; aynı gün iki kez işaretlense de tek satır olur. */
export async function toggleHabit(habitId: string, day: DayKey, done: boolean): Promise<void> {
  const id = `${habitId}:${day}`;
  await (done ? db.habitLogs.put({ id, habitId, day }) : db.habitLogs.delete(id));
}

/** Günlük kayıtlar silmeden önce okunur; “Geri al” alışkanlığı geçmişiyle birlikte döndürür. */
export async function deleteHabit(habit: Habit): Promise<void> {
  const logs = await db.habitLogs.where('habitId').equals(habit.id).toArray();
  await db.transaction('rw', db.habits, db.habitLogs, async () => {
    await db.habits.delete(habit.id);
    await db.habitLogs.bulkDelete(logs.map((log) => log.id));
  });
  toast('Alışkanlık silindi.', () =>
    db.transaction('rw', db.habits, db.habitLogs, async () => {
      await db.habits.put(habit);
      await db.habitLogs.bulkPut(logs);
    }),
  );
}

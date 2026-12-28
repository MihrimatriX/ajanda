/**
 * Geri sayım listesinin veritabanına dokunmayan hesabı. `countdowns.tsx`ten ayrı, çünkü bileşen
 * dosyaları yalnız bileşen dışa açar (oxlint: react/only-export-components; hızlı yenileme ister).
 */
import type { Countdown } from '@/db/schema';
import type { DayKey } from '@/lib/dates';

export interface Item {
  id: string;
  title: string;
  day: DayKey;
  /** Kendi kaydı mı, yoksa başvurudaki görüşme günü mü. */
  countdown?: Countdown;
}

/** Elle eklenen günler ve başvurulardaki görüşmeler tek listede; geçmiştekiler görünmez. */
export function upcoming(items: readonly Item[], today: DayKey): Item[] {
  return items.filter((item) => item.day >= today).toSorted((a, b) => a.day.localeCompare(b.day));
}

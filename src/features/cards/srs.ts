/**
 * Aralıklı tekrar (SM-2) hesabı. Saf işlevlerdir: veritabanı ve saat bilmez, bugün dışarıdan gelir.
 * Çalışma ekranı kaydederken de düğmelere “6 gün” yazarken de aynı `review`i çağırır; düğmede yazan
 * ile kaydedilen aralık bu yüzden ayrı düşemez.
 *
 * FSRS gibi daha isabetli bir yöntem yerine SM-2 seçildi: kart başına üç sayı yeter ve formül bu
 * dosyada okunur. Karşılığı, sabitlerin herkes için aynı olmasıdır.
 */
import type { Card } from '@/db/schema';
import { addDays, type DayKey } from '@/lib/dates';

export type Grade = 'again' | 'hard' | 'good' | 'easy';

/** SM-2'nin 0-5 puanlarından kullanılan dördü. */
const quality: Record<Grade, number> = { again: 1, hard: 3, good: 4, easy: 5 };

/** SM-2'nin alt sınırı; daha düşüğünde aralık neredeyse hiç uzamaz. */
const MIN_EASE = 1.3;
export const START_EASE = 2.5;

/** Kartın yalnız takvimle ilgili alanları. */
type Schedule = Pick<Card, 'ease' | 'interval' | 'repetitions' | 'due'>;

/**
 * SM-2 aralıklı tekrar: bildikçe aralık uzar (1 gün, 6 gün, sonra kolaylık katsayısıyla çarpılır),
 * bilemeyince baştan başlar. Bilinemeyen kart aynı gün yeniden sorulur (`due` bugün kalır).
 *
 * Kolaylık: ease + 0,1 - (5 - q) * (0,08 + (5 - q) * 0,02). Yani “Kolay” 0,10 artırır, “Bildim”
 * değiştirmez, “Zor” 0,14, “Bilemedim” 0,54 düşürür. Özgün SM-2 bilinemeyen kartın kolaylığına
 * dokunmaz; burada düşer, sık unutulan kart öğrenildikten sonra da daha sık sorulur.
 */
export function review(card: Schedule, grade: Grade, today: DayKey): Schedule {
  const q = quality[grade];
  const ease = Math.max(MIN_EASE, card.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (grade === 'again') return { ease, interval: 0, repetitions: 0, due: today };
  // Günü gelmeden çalışılan kart (“Hepsini yine de çalış”): erken bilmek, aralık dolduğunda da
  // bileceğini göstermez; takvim uzamaz, olduğu gibi kalır.
  if (card.due > today) {
    const { interval, repetitions, due } = card;
    return { ease: card.ease, interval, repetitions, due };
  }
  const repetitions = card.repetitions + 1;
  const base = repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.round(card.interval * ease);
  // Zor bilinen kart, eski aralığının biraz üstüne çıkar; tam aralığa atlamaz.
  const interval =
    grade === 'hard' ? Math.max(1, Math.min(base, Math.ceil(card.interval * 1.2) || 1)) : base;
  return { ease, interval, repetitions, due: addDays(today, interval) };
}

/** Düğmenin altındaki kısa aralık: “bugün yine”, “6 gün”, “2 ay”, “1,1 yıl”. */
export function intervalLabel(days: number): string {
  if (days === 0) return 'bugün yine';
  if (days < 30) return `${days} gün`;
  if (days < 365) return `${Math.round(days / 30)} ay`;
  return `${Math.round((days / 365) * 10) / 10} yıl`.replace('.', ',');
}

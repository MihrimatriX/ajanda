/**
 * Elle sıralanan listelerin (görev, hedef, alışkanlık, başvuru) ortak kuralı: her kayıt bir `order`
 * sayısı taşır, liste sürüklenince tamamı baştan numaralanır.
 *
 * Alternatif, araya kesirli anahtar koyup yalnız taşınan kaydı yazmaktı. Listeler kısa, yazma yerel
 * ve tek işlemde olduğu için gerekmedi; karşılığında sıra hep düz bir sayıdır.
 */

/** `order` alanına göre küçükten büyüğe; eşitse kimlik, yani her seferinde aynı sıra. */
export const byOrder = <T extends { order: number; id: string }>(a: T, b: T): number =>
  a.order - b.order || a.id.localeCompare(b.id);

/** Listenin sonuna eklenecek kaydın sırası. */
export const nextOrder = (items: readonly { order: number }[]): number =>
  items.reduce((max, item) => Math.max(max, item.order), -1) + 1;

/** Listede bir sıra yukarı ya da aşağı; sürüklemeden sıralamak isteyenler için. */
export function shifted(ids: readonly string[], id: string, by: -1 | 1): string[] {
  const from = ids.indexOf(id);
  const to = from + by;
  if (from === -1 || to < 0 || to >= ids.length) return [...ids];
  return ids.toSpliced(from, 1).toSpliced(to, 0, id);
}

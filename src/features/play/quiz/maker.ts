/**
 * Test ve hikâye düzenleyicilerinin ortak, React bilmeyen parçaları: kimlikle liste değiştirme,
 * paragraf bölme, denetim satırı ve alana odaklanma.
 *
 * Denetim satırı alanı adresle değil `data-place` ile bulur. `#kimlik` bağlantısı olsaydı
 * yönlendirici onu sayfa değişimi sayar, geri tuşuna da ayrı bir adım yazardı.
 */
import { shifted } from '@/lib/order';

interface Identified {
  id: string;
}

export const replaceById = <T extends Identified>(
  items: readonly T[],
  id: string,
  change: (item: T) => T,
): T[] => items.map((item) => (item.id === id ? change(item) : item));

export const removeById = <T extends Identified>(items: readonly T[], id: string): T[] =>
  items.filter((item) => item.id !== id);

/** Silineni eski yerine koyar; liste kısaldıysa sona. */
export const insertAt = <T>(items: readonly T[], index: number, item: T): T[] =>
  items.toSpliced(index, 0, item);

/** Sıranın dışına taşmaz; ilk öğe yukarı, son öğe aşağı gitmez. */
export function moveById<T extends Identified>(items: readonly T[], id: string, by: -1 | 1): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return shifted(
    items.map((item) => item.id),
    id,
    by,
  ).flatMap((key) => byId.get(key) ?? []);
}

/** Boş satırla ayrılmış paragraflar; boş olanlar atlanır. */
export const paragraphsOf = (text: string): string[] =>
  text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);

/** Düzenleyicinin gösterdiği bir eksik. */
export interface Issue {
  /** Düzeltilecek alanın `data-place` değeri. */
  place: string;
  message: string;
}

/** Alanı bulup odaklar; kapalı bir `<details>` içindeyse önce onu açar. */
export function focusPlace(place: string): void {
  const element = [...document.querySelectorAll<HTMLElement>('[data-place]')].find(
    ({ dataset }) => dataset.place === place,
  );
  element?.closest('details')?.setAttribute('open', '');
  element?.focus();
}

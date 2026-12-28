/** Kendiliğinden kaydeden listelerin (malzeme, adım, hareket) ortak işleri. */
import { shifted } from '@/lib/order';
import { parseNumber } from '@/lib/numbers';

interface Row {
  id: string;
}

export const patchRow = <T extends Row>(rows: readonly T[], id: string, part: Partial<T>): T[] =>
  rows.map((row) => (row.id === id ? { ...row, ...part } : row));

export function moveRow<T extends Row>(rows: readonly T[], id: string, by: -1 | 1): T[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return shifted([...byId.keys()], id, by).flatMap((key) => byId.get(key) ?? []);
}

/** `SavedField` için tam sayı okuyucusu; aralığın dışındaki ya da yarım yazılmış sayı okunmaz. */
export const readCount =
  (min: number, max: number) =>
  (text: string): number | undefined => {
    const value = parseNumber(text);
    return value !== null && Number.isInteger(value) && value >= min && value <= max
      ? value
      : undefined;
  };

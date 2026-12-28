/**
 * Kalemle çizilmiş gibi duran çizgiler: tahtanın dört çizgisi, X ve O. Üçer çeşit var, karenin
 * numarasına göre seçilir; aynı harf yan yana gelince kopya gibi durmaz.
 */
import type { Mark, Win } from './engine';

/** 300 birimlik karede tahta çizgileri. */
export const rules = [
  'M101 7C98 92 103 205 100 294',
  'M199 5C203 104 197 212 201 292',
  'M6 101C94 97 208 104 293 99',
  'M8 199C102 203 196 197 295 202',
] as const;

const crosses = [
  ['M23 22C38 36 60 61 79 78', 'M78 20C62 39 39 58 21 80'],
  ['M21 24C41 40 57 58 77 81', 'M75 23C58 38 42 62 24 77'],
  ['M25 20C39 41 62 57 80 76', 'M79 25C60 41 41 57 20 78'],
] as const;

const rings = [
  ['M54 19C31 17 18 34 20 53C22 71 37 82 54 80C71 78 82 64 80 46C78 30 65 18 46 21'],
  ['M47 20C28 22 17 39 21 57C25 74 41 83 58 78C75 73 83 57 78 40C73 25 58 17 42 22'],
  ['M57 21C35 15 20 30 19 49C18 69 33 82 52 81C70 80 82 66 81 49C80 32 68 20 49 20'],
] as const;

/** 100 birimlik karede bir işaretin çizgileri. */
export const strokesOf = (mark: Mark, cell: number): readonly string[] =>
  (mark === 'X' ? crosses : rings)[cell % 3] ?? [];

/** Kazanan üçlünün üstünden geçen, iki ucu biraz taşan çizgi. */
export function winStroke({ line }: Win): string {
  const point = (cell: number) => [(cell % 3) * 100 + 50, Math.floor(cell / 3) * 100 + 50] as const;
  const [x1, y1] = point(line[0]);
  const [x2, y2] = point(line[2]);
  const [dx, dy] = [Math.sign(x2 - x1) * 38, Math.sign(y2 - y1) * 38];
  return `M${x1 - dx} ${y1 - dy}L${x2 + dx} ${y2 + dy}`;
}

/**
 * Yazılanı kayda çevirmek: “1/2”, “yarım”, “2 su bardağı un” ve adımın içindeki süreler.
 *
 * Kural tektir: anlaşılmayan satır atılmaz, olduğu gibi malzemenin adına yazılır. Yanlış tahmin
 * edilmiş bir miktar, düzeltilmesi gereken boş bir alandan daha kötüdür.
 */
import type { Ingredient } from '@/db/schema';
import { parseNumber } from '@/lib/numbers';
import { fold } from '@/lib/text';

const signs: Readonly<Record<string, number>> = {
  '¼': 1 / 4,
  '⅓': 1 / 3,
  '½': 1 / 2,
  '⅔': 2 / 3,
  '¾': 3 / 4,
};

/** “1/2”, “½” ya da düz sayı; değilse `null`. */
function parsePart(text: string): number | null {
  const sign = signs[text];
  if (sign !== undefined) return sign;
  const [, top, bottom] = /^(\d+)\/(\d+)$/.exec(text) ?? [];
  if (top && bottom) return Number(bottom) === 0 ? null : Number(top) / Number(bottom);
  return parseNumber(text);
}

/** Yazılan miktar: “2”, “0,5”, “1/2”, “1 1/2”, “1½”. Sıfır ve eksi miktar sayılmaz. */
export function parseAmount(text: string): number | null {
  const parts = text
    .trim()
    .replace(/(\d)([¼⅓½⅔¾])/g, '$1 $2')
    .split(/\s+/);
  const [first = '', second, ...rest] = parts;
  const whole = parsePart(first);
  if (whole === null || rest.length > 0) return null;
  // İkinci parça yalnız kesir olabilir; “1 250” bir buçuk gibi okunmasın.
  const part = second === undefined ? 0 : parsePart(second);
  if (part === null || (second !== undefined && !(part > 0 && part < 1))) return null;
  const amount = whole + part;
  return amount > 0 ? amount : null;
}

const words: Readonly<Record<string, number>> = {
  yarim: 1 / 2,
  ceyrek: 1 / 4,
  bir: 1,
  iki: 2,
  uc: 3,
  dort: 4,
  bes: 5,
  alti: 6,
  yedi: 7,
  sekiz: 8,
  dokuz: 9,
  on: 10,
};

/** Birim alanının önerileri; ilk sıradakiler en çok kullanılanlar. */
export const units = [
  'su bardağı',
  'çay bardağı',
  'yemek kaşığı',
  'tatlı kaşığı',
  'çay kaşığı',
  'adet',
  'g',
  'kg',
  'ml',
  'litre',
  'diş',
  'demet',
  'dilim',
  'tutam',
  'paket',
  'kahve fincanı',
] as const;

/** Yapıştırılan listede tanınan birimler. İki kelimelikler önce denenir. */
const known = new Set(
  [
    ...units,
    'çay fincanı',
    'kahve kaşığı',
    'bardak',
    'fincan',
    'kaşık',
    'gr',
    'gram',
    'kilo',
    'kilogram',
    'l',
    'lt',
    'mililitre',
    'tane',
    'baş',
    'dal',
    'yaprak',
    'kepçe',
    'kase',
    'kutu',
    'kavanoz',
    'avuç',
  ].map(fold),
);

export type ParsedIngredient = Pick<Ingredient, 'amount' | 'unit' | 'name'>;

/** Baştaki miktar ve kapladığı kelime sayısı. */
function leadingAmount(parts: readonly string[]): { amount: number; length: number } | null {
  const [first = '', second = ''] = parts;
  const mixed = parseAmount(`${first} ${second}`);
  if (second !== '' && mixed !== null) return { amount: mixed, length: 2 };
  const amount = words[fold(first)] ?? parseAmount(first);
  if (amount === null) return null;
  return fold(second) === 'bucuk' ? { amount: amount + 1 / 2, length: 2 } : { amount, length: 1 };
}

/** Tek satır; boş satırda `null`. Örnek: “- 200g un” -> 200, “g”, “un”. */
export function parseIngredient(line: string): ParsedIngredient | null {
  const text = line
    .replace(/^\s*[-–*•]\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text === '') return null;
  const unknown: ParsedIngredient = { amount: null, unit: '', name: text };
  // Bitişik yazılmış “200g” ve “1½” ayrılır; aralık (“2-3 diş”) sayı sayılmaz, satır bütün kalır.
  const parts = text.replace(/^([\d.,/]*\d)([\p{L}¼⅓½⅔¾])/u, '$1 $2').split(' ');
  const found = leadingAmount(parts);
  if (!found) return unknown;
  const rest = parts.slice(found.length);
  const length = [2, 1].find((count) => known.has(fold(rest.slice(0, count).join(' ')))) ?? 0;
  const name = rest.slice(length).join(' ');
  // “Bir miktar tuz” bir tane tuz değildir.
  if (name === '' || fold(rest[0] ?? '') === 'miktar') return unknown;
  return { amount: found.amount, unit: rest.slice(0, length).join(' '), name };
}

export const parseIngredients = (text: string): ParsedIngredient[] =>
  text.split('\n').flatMap((line) => parseIngredient(line) ?? []);

const duration =
  /([\d.,]*\d|\p{L}+)(?:\s*[-–]\s*\d+)?\s*(?:(saat)(?:\s+(\d+)\s*(?:dakika|dk))?|dakika|dk)/giu;

/** Adımda geçen süreler, dakika: “20-25 dakika” ve “1 saat 15 dakika” -> 20, 75. */
export function stepMinutes(text: string): number[] {
  const minutes = [...text.matchAll(duration)].map(([, amount = '', hour, extra]) => {
    const value = parseNumber(amount) ?? words[fold(amount)] ?? 0;
    return Math.round(hour ? value * 60 + Number(extra ?? 0) : value);
  });
  return [...new Set(minutes)].filter((value) => value > 0 && value <= 24 * 60);
}

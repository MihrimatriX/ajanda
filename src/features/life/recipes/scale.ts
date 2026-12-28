/**
 * Miktarı kişi sayısına göre ölçeklemek ve mutfak diliyle yazmak.
 *
 * Çarpma kolay, sonuç kullanışsızdır: 1,3333 su bardağı ölçülmez, 1,5 yumurta kırılmaz. Bu yüzden
 * sonuç, birimin ölçülebilen en yakın değerine oturtulur. Kullanıcının yazdığı kişi sayısında hiç
 * yuvarlanmaz; orada ne yazdıysa o görünür.
 */
import type { Ingredient } from '@/db/schema';
import { formatNumber } from '@/lib/numbers';
import { fold } from '@/lib/text';

const fractions = [
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [1 / 2, '½'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
] as const;

/** 1,5 yerine “1½”. Kesir işareti olmayan değer ondalık yazılır: “1,35”. */
export function formatAmount(amount: number): string {
  const whole = Math.floor(amount + 0.005);
  const rest = amount - whole;
  if (Math.abs(rest) < 0.005 && whole > 0) return formatNumber(whole);
  const sign = fractions.find(([value]) => Math.abs(value - rest) < 0.005)?.[1];
  if (sign) return whole === 0 ? sign : `${formatNumber(whole)}${sign}`;
  return formatNumber(amount, 3);
}

const nearest = (value: number, options: readonly number[]): number =>
  options.reduce((best, option) =>
    Math.abs(option - value) < Math.abs(best - value) ? option : best,
  );

/** Adımın katına yuvarlar, sıfıra inmez: tarifteki malzeme az da olsa listede kalır. */
const toStep = (value: number, step: number): number =>
  // Son yuvarlama, 0,05'in katlarındaki ondalık artığını siler.
  Number((Math.max(1, Math.round(value / step)) * step).toFixed(2));

/** Büyüdükçe kabalaşır: 1¼ ölçülür, 7¼ ölçülmez, 12½ ise 12 ya da 13'tür. */
const spoons = (value: number): number => toStep(value, value < 4 ? 1 / 4 : value < 10 ? 1 / 2 : 1);

/** Bardakta üçte bir de ölçülür; 6 kişilikten 2 kişiliğe inince en çok o çıkar. */
function cups(value: number): number {
  if (value >= 4) return spoons(value);
  const whole = Math.floor(value);
  const parts = fractions.map(([part]) => whole + part);
  return nearest(value, whole === 0 ? [...parts, 1] : [whole, ...parts, whole + 1]);
}

/** Birimin kökü ve ona uyan yuvarlama. Bilinmeyen birim kaşık gibi davranır. */
const rules: readonly (readonly [unit: RegExp, round: (value: number) => number])[] = [
  // Birimi yazılmamış “3 yumurta” da adettir.
  [/^$|^(adet|tane|dis|dilim|yaprak|dal)$/, (value) => toStep(value, 1)],
  [/^(g|gr|gram|ml|mililitre)$/, (value) => toStep(value, value < 20 ? 1 : value < 250 ? 5 : 10)],
  [/^(kg|kilo|kilogram|l|lt|litre)$/, (value) => toStep(value, value < 2 ? 0.05 : 0.1)],
  [/bardak|bardag|fincan/, cups],
  [/^(paket|demet|bas|kutu|kavanoz|kase|avuc)$/, (value) => toStep(value, value < 4 ? 1 / 2 : 1)],
];

export function scaleAmount(amount: number, unit: string, from: number, to: number): number {
  if (from === to) return amount;
  const name = fold(unit.trim());
  const round = rules.find(([pattern]) => pattern.test(name))?.[1] ?? spoons;
  return round((amount * to) / from);
}

type Measured = Pick<Ingredient, 'amount' | 'unit' | 'name'>;

/** “1½ su bardağı”; miktarı yazılmamış malzemede boş. */
export function amountText({ amount, unit }: Measured, from: number, to: number): string {
  if (amount === null) return unit.trim();
  return `${formatAmount(scaleAmount(amount, unit, from, to))} ${unit}`.trim();
}

/**
 * Alışveriş görevinin adı: “Un, 2 su bardağı”. Ad öndedir, çünkü reyonda miktar değil malzeme
 * aranır. Aynı malzemenin iki satırı toplanmaz; bardakla gram toplanamaz.
 */
export function shoppingLine(ingredient: Measured, from: number, to: number): string {
  const name = ingredient.name.trim();
  const title = name.slice(0, 1).toLocaleUpperCase('tr-TR') + name.slice(1);
  return [title, amountText(ingredient, from, to)].filter(Boolean).join(', ');
}

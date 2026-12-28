/**
 * Sayı ve para: Türkçe yazılanı okumak, Türkçe yazmak.
 *
 * Tutar alanları `<input type="number">` değil, metindir ve `parseNumber` ile okunur: sayı alanı
 * binlik noktasını kabul etmez, ondalık ayracı da tarayıcının diline göre değişir.
 */

/**
 * Türkçe yazılmış sayıyı okur: “1.250,50”, “1250,5”, “1.250” (bin iki yüz elli), “2.5” (iki buçuk).
 * Okunamayan metin için `null` döner; sessizce 0 saymaz.
 */
export function parseNumber(text: string): number | null {
  const clean = text.replace(/[\s₺]/g, '');
  if (!/^-?[\d.,]*\d[\d.,]*$/.test(clean)) return null;
  let normal: string;
  // Virgül varsa ondalıktır; önündeki noktalar binliktir ve üçer hane ayırmalıdır.
  if (clean.includes(',')) {
    const [whole = '', fraction = '', ...rest] = clean.split(',');
    if (rest.length > 0 || fraction.includes('.')) return null;
    if (whole.includes('.') && !/^-?\d{1,3}(\.\d{3})+$/.test(whole)) return null;
    normal = `${whole.replaceAll('.', '')}.${fraction}`;
  } else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(clean)) {
    // Virgülsüz “1.250”: üçer haneli gruplar binliktir; sıfırla başlayan “0.125” buraya girmez.
    normal = clean.replaceAll('.', '');
  } else {
    if (clean.split('.').length > 2) return null;
    normal = clean;
  }
  const value = Number(normal);
  return Number.isFinite(value) ? value : null;
}

const decimal = new Map<number, Intl.NumberFormat>();

/** Türkçe biçimde, en çok `maxDigits` ondalıkla. Biçimleyici bir kez kurulur, sonra saklanır. */
export function formatNumber(value: number, maxDigits = 2): string {
  let formatter = decimal.get(maxDigits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: maxDigits });
    decimal.set(maxDigits, formatter);
  }
  return formatter.format(value);
}

/** Para hep kuruş olarak, tam sayı saklanır: 0,1 + 0,2 sorunu kayıtlara giremez. */
export type Kurus = number;

const lira = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });
const liraWhole = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  maximumFractionDigits: 0,
});

export const formatMoney = (amount: Kurus): string => lira.format(amount / 100);
/** Kuruşsuz: grafik ve özet gibi yerin dar, kuruşun önemsiz olduğu yerler. */
export const formatMoneyShort = (amount: Kurus): string => liraWhole.format(amount / 100);

/**
 * Yazılan tutarı kuruşa çevirir. Eksi ve sıfırı da kabul eder; çağıran form ayrıca denetlemelidir.
 */
export function parseMoney(text: string): Kurus | null {
  const value = parseNumber(text);
  return value === null ? null : Math.round(value * 100);
}

/** Kuruşu düzenlenebilir metne çevirir: 125050 -> “1250,50”. */
export const moneyToInput = (amount: Kurus): string =>
  (amount / 100).toFixed(2).replace('.', ',').replace(/,00$/, '');

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/** Tam sayı yüzde; bütün sıfırsa 0. */
export const percent = (part: number, whole: number): number =>
  whole <= 0 ? 0 : Math.round((part / whole) * 100);

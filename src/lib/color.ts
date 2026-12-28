/**
 * Renk hesapları: karışım, WCAG karşıtlığı ve okunur renk bulma. Kapak rengini (Ayarlar) ve
 * kartvizitin renklerini kullanıcı seçer; okunurluğu bu dosya sağlar. tokens.css'teki `color-mix`
 * karışımları oranı ölçemediği için hesap burada, seçim anında yapılır.
 */

export type Rgb = readonly [number, number, number];

/** Yalnız `#rrggbb` okur; `<input type="color">` da bu biçimi verir. */
export function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const rgbToHex = (rgb: Rgb): string =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

export const isHexColor = (value: string): boolean => /^#[\da-f]{6}$/i.test(value);

/** WCAG 2 göreli parlaklık: sRGB önce doğrusal ışığa çevrilir, sonra göze göre ağırlıklanır. */
export function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.040_45 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** İki rengin karşıtlık oranı, 1 ile 21 arası. Normal yazı için AA sınırı 4,5. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(hexToRgb(a)), luminance(hexToRgb(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** `a`dan `b`ye doğru karışım; `amount` 0 ise `a`, 1 ise `b`. */
export function mix(a: string, b: string, amount: number): string {
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return rgbToHex(x.map((c, i) => c + ((y[i] ?? c) - c) * amount) as unknown as Rgb);
}

/**
 * Rengi, zemin üzerinde okunana kadar siyaha ya da beyaza yaklaştırır.
 * Kullanıcı sarı bir kapak seçse bile düğme yazıları okunur kalır.
 *
 * Açık ya da koyu zemin içindir. Orta parlaklıktaki zeminde hedef yanlış uca düşüp `ratio`
 * tutmayabilir; uygulama bunu yalnız beyaz zeminle çağırır.
 */
export function readableOn(color: string, background: string, ratio = 4.5): string {
  const target = luminance(hexToRgb(background)) > 0.4 ? '#000000' : '#ffffff';
  for (let amount = 0; amount <= 1; amount += 0.04) {
    const candidate = mix(color, target, amount);
    if (contrast(candidate, background) >= ratio) return candidate;
  }
  return target;
}

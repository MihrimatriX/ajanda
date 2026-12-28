/**
 * sRGB ile OKLab arası çeviri. OKLab'da iki renk arasındaki düz uzaklık, gözün gördüğü farka
 * yakındır; RGB'de aynı sayı farkı yeşilde görünmez, mavide belirgin olabilir. Oyunun zorluğu bu
 * uzaklıkla ölçülür. OKLCH, aynı uzayın açı ve yarıçapla yazılmış hâlidir.
 *
 * Katsayılar Björn Ottosson'un tanımındandır, CSS Color 4 de aynılarını kullanır.
 */
import type { Rgb } from '@/lib/color';

export type Lab = readonly [L: number, a: number, b: number];

const toLinear = (channel: number): number => {
  const s = channel / 255;
  return s <= 0.040_45 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

const fromLinear = (value: number): number =>
  255 * (value <= 0.003_130_8 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055);

export function rgbToOklab(rgb: Rgb): Lab {
  const [r, g, b] = rgb.map(toLinear) as [number, number, number];
  const l = Math.cbrt(0.412_221_470_8 * r + 0.536_332_536_3 * g + 0.051_445_994_9 * b);
  const m = Math.cbrt(0.211_903_498_2 * r + 0.680_699_545_1 * g + 0.107_396_956_6 * b);
  const s = Math.cbrt(0.088_302_461_9 * r + 0.281_718_837_6 * g + 0.629_978_700_5 * b);
  return [
    0.210_454_255_3 * l + 0.793_617_785 * m - 0.004_072_046_8 * s,
    1.977_998_495_1 * l - 2.428_592_205 * m + 0.450_593_709_9 * s,
    0.025_904_037_1 * l + 0.782_771_766_2 * m - 0.808_675_766 * s,
  ];
}

/** Ekranın gösteremediği renkte `null`; kırpılsaydı istenen uzaklık bozulurdu. */
export function oklabToRgb([L, A, B]: Lab): Rgb | null {
  const l = (L + 0.396_337_777_4 * A + 0.215_803_757_3 * B) ** 3;
  const m = (L - 0.105_561_345_8 * A - 0.063_854_172_8 * B) ** 3;
  const s = (L - 0.089_484_177_5 * A - 1.291_485_548 * B) ** 3;
  const linear = [
    4.076_741_662_1 * l - 3.307_711_591_3 * m + 0.230_969_929_2 * s,
    -1.268_438_004_6 * l + 2.609_757_401_1 * m - 0.341_319_396_5 * s,
    -0.004_196_086_3 * l - 0.703_418_614_7 * m + 1.707_614_701 * s,
  ];
  if (linear.some((value) => value < 0 || value > 1)) return null;
  return linear.map((value) => Math.round(fromLinear(value))) as unknown as Rgb;
}

/** İki rengin OKLab uzaklığı. Yan yana iki düz renkte fark aşağı yukarı 0,02'den sonra seçilir. */
export function distance(a: Rgb, b: Rgb): number {
  const [x, y] = [rgbToOklab(a), rgbToOklab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

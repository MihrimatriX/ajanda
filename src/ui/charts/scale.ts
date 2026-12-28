/** Grafik ekseninin ölçeği. Yalnız `columns.tsx` kullanır; testi `summary.test.ts` içindedir. */

/**
 * Eksen için yuvarlak bir üst sınır ve bölmeler: 0, 25, 50, 75, 100 gibi. `max / target` ile
 * bulunan kaba adım, 10'un kuvvetiyle ölçeklenen 1, 2, 2.5, 5, 10 dizisinde kendinden küçük olmayan
 * ilk değere çıkar. Bölme sayısı bu yüzden tam `target` değil, en çok onun kadardır.
 */
export function niceScale(max: number, target = 4): { max: number; step: number; ticks: number[] } {
  if (max <= 0) return { max: 1, step: 1, ticks: [0] };
  const rough = max / target;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find((n) => n * power >= rough) ?? 10) * power;
  // 0.1 gibi adımlarda ondalık hatası bölümü 3 yerine 3.0000000000000004 yapar; fazladan bölme
  // açılmasın.
  const count = Math.ceil(max / step - 1e-9);
  return {
    max: step * count,
    step,
    ticks: Array.from({ length: count + 1 }, (_, i) => Number((i * step).toPrecision(12))),
  };
}

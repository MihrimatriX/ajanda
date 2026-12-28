/**
 * Birikim sayfasının formülü. Burada birim kayıtlardaki gibi kuruş değil TL'dir ve ara değerler
 * yuvarlanmaz: sonuç bir tahmindir, hesap hareketi değildir.
 */
import type { Savings } from '@/db/schema';

export interface SavingsYear {
  year: number;
  /** Yatırılan toplam para (başlangıç dahil), TL. */
  paid: number;
  /** Biriken getiri, TL. */
  interest: number;
}

/**
 * Aylık bileşik getiri. Yıllık oran nominaldir, her ay on ikide biri işler;
 * aylık katkı ayın sonunda yatırılır.
 *
 * Kapalı formülü: `A(1 + r)^n + K((1 + r)^n - 1) / r`; A başlangıç, K aylık katkı, r aylık oran,
 * n ay sayısı. Döngü seçildi, çünkü grafiğe her yılın değeri gerekir ve r = 0 iken bölme kalmaz.
 */
export function growSavings({ initial, monthly, annualRate, years }: Savings): SavingsYear[] {
  const rate = annualRate / 100 / 12;
  const rows: SavingsYear[] = [];
  let balance = initial;
  for (let month = 1; month <= years * 12; month += 1) {
    balance = balance * (1 + rate) + monthly;
    if (month % 12 === 0) {
      const paid = initial + monthly * month;
      rows.push({ year: month / 12, paid, interest: balance - paid });
    }
  }
  return rows;
}

/**
 * Aylık işleyen oranın yıllık karşılığı: `(1 + oran / 12)^12 - 1`. Yılda bir kez işleyen hangi
 * oranın aynı parayı vereceğini söyler; %30, yılda %34,5 eder.
 */
export const effectiveRate = (annualRate: number): number =>
  ((1 + annualRate / 100 / 12) ** 12 - 1) * 100;

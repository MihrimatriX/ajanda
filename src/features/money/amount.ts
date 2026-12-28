/**
 * Tutar alanlarının ortak kuralı: harcama, gelir, bölüşme kalemi ve bütçe aynı denetimden geçer.
 * Zod şeması metni alır, kuruş verir.
 */
import { z } from 'zod';
import { parseMoney, type Kurus } from '@/lib/numbers';

/**
 * Bir milyar lira. Kuruş tam sayı saklanır; sınırsız bırakılan bir tutar JavaScript'in güvenle
 * tuttuğu tam sayıları aşar ve o kaydı içeren yedek geri yüklenemez.
 */
export const MAX_AMOUNT: Kurus = 1_000_000_000 * 100;

export const amountField = (message = 'Tutarı yaz: 250 ya da 1.250,50 gibi.') =>
  z.string().transform((text, context) => {
    const amount = parseMoney(text);
    if (amount !== null && amount > 0 && amount <= MAX_AMOUNT) return amount;
    context.addIssue({
      code: 'custom',
      message: amount !== null && amount > 0 ? 'En çok bir milyar lira yazılabilir.' : message,
    });
    return z.NEVER;
  });

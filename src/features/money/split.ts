/**
 * Hesap bölüşmenin hesabı: kişilerin payı (`shares`) ve kimin kime ödeyeceği (`settle`).
 * Bütün tutarlar kuruştur ve bölme tam sayıda kalır. Payların toplamı bu yüzden hesabın toplamına
 * her zaman eşittir, bakiyelerin toplamı da tam sıfırdır; `settle` buna güvenir.
 */
import type { Bill } from '@/db/schema';
import { sum, type Kurus } from '@/lib/numbers';

export interface Share {
  id: string;
  paid: Kurus;
  owes: Kurus;
  /** Artıysa alacaklı, eksiyse borçlu. */
  balance: Kurus;
}

export interface Transfer {
  from: string;
  to: string;
  amount: Kurus;
}

/**
 * Tutarı kuruşu kuruşuna böler: 100 / 3 = 33,34 + 33,33 + 33,33.
 * Artan kuruşlar baştakilere yazılır.
 */
export function divide(amount: Kurus, count: number): Kurus[] {
  const base = Math.floor(amount / count);
  const rest = amount - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < rest ? 1 : 0));
}

/** Kalem kalem yuvarlanır; toplam da bu tutarlardan çıktığı için paylarla kuruşuna kadar tutar. */
const withTip = (amount: Kurus, tipPercent: number): Kurus =>
  Math.round(amount * (1 + tipPercent / 100));

export const billTotal = ({ items, tipPercent }: Bill): Kurus =>
  sum(items.map((item) => withTip(item.amount, tipPercent)));

/** Kalemi bölüşenler. Kimse seçilmemişse kalem herkesindir. */
export const sharersOf = (item: Bill['items'][number], people: Bill['people']): string[] =>
  item.sharedBy.length > 0 ? item.sharedBy : people.map(({ id }) => id);

/** Kişi başına ödenen, düşen pay ve fark. Bahşiş, kalemi ödeyenin ödediğine de eklenir. */
export function shares({ people, items, tipPercent }: Bill): Share[] {
  const paid = new Map<string, Kurus>();
  const owes = new Map<string, Kurus>();
  const add = (map: Map<string, Kurus>, id: string, amount: Kurus) =>
    map.set(id, (map.get(id) ?? 0) + amount);
  for (const item of items) {
    const sharers = sharersOf(item, people);
    const amount = withTip(item.amount, tipPercent);
    add(paid, item.paidBy, amount);
    divide(amount, sharers.length).forEach((part, i) => add(owes, sharers[i] ?? item.paidBy, part));
  }
  return people.map(({ id }) => {
    const [p, o] = [paid.get(id) ?? 0, owes.get(id) ?? 0];
    return { id, paid: p, owes: o, balance: p - o };
  });
}

/**
 * Hesabı en çok (kişi - 1) ödemeyle kapatır: her adımda en borçlu, en alacaklıya öder.
 * Her ödeme en az bir kişiyi sıfırlar, sonuncusu iki kişiyi birden.
 *
 * En az ödeme sayısını kesin bulmak NP-zor. Bu açgözlü yol dört kişiye kadar hep en azı bulur, daha
 * kalabalıkta her zaman değil: -4, -3, -2, +4, +5 bakiyelerinde üç yeterken dört ödeme çıkarır.
 */
export function settle(all: readonly Share[]): Transfer[] {
  const open = all.map(({ id, balance }) => ({ id, balance }));
  const transfers: Transfer[] = [];
  for (;;) {
    // Başlangıç değeri kimliksizdir; borçlu ya da alacaklı kalmayınca döngüyü o bitirir.
    const debtor = open.reduce((a, b) => (b.balance < a.balance ? b : a), { id: '', balance: 0 });
    const creditor = open.reduce((a, b) => (b.balance > a.balance ? b : a), { id: '', balance: 0 });
    if (!debtor.id || !creditor.id) return transfers;
    const amount = Math.min(-debtor.balance, creditor.balance);
    debtor.balance += amount;
    creditor.balance -= amount;
    transfers.push({ from: debtor.id, to: creditor.id, amount });
  }
}

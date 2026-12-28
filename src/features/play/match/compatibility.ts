/**
 * İki addan sayı. Sonuç rastgele değil harflerden hesaplanır: aynı iki ad her zaman, sırası ve
 * yazılışı değişse de aynı yüzdeyi verir. Şaka böyle daha inandırıcı, denemesi de kolaydır; bir
 * anlamı yoktur ve sayfa bunu sonucun yanında yazar.
 */
import { fold } from '@/lib/text';

/**
 * Adın hesaba giren hâli: küçük harf, işaretsiz, yalnız harfler. İşaretler de atılır ki “Işık”,
 * “IŞIK” ve Türkçe harfi olmayan klavyeyle yazılmış “isik” aynı kişi sayılsın.
 */
export const lettersOf = (name: string): string => fold(name).replace(/[^\p{L}]/gu, '');

/**
 * Metinden 32 bitlik özet (FNV-1a). Son üç satır bitleri karıştırır: onlar olmadan tek harfi değişen
 * adlar birbirine yakın yüzdeler alırdı.
 */
function hash(text: string): number {
  let value = 0x81_1c_9d_c5;
  for (const letter of text) value = Math.imul(value ^ (letter.codePointAt(0) ?? 0), 0x01_00_01_93);
  value = Math.imul(value ^ (value >>> 16), 0x85_eb_ca_6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2_b2_ae_35);
  return (value ^ (value >>> 16)) >>> 0;
}

/** 0 ile 100 arası, iki uç dahil. Adlar sıralanır; hangisinin önce yazıldığı sonucu değiştirmez. */
export function compatibility(first: string, second: string): number {
  // Ayraç, “Ada” ile “Su”yu “Adas” ile “U”dan ayırır; adlarda geçemez.
  const pair = [lettersOf(first), lettersOf(second)].toSorted().join('+');
  return hash(pair) % 101;
}

/** Yüzdenin alt sınırına göre yorumlar, büyükten küçüğe. */
const comments = [
  [90, 'Harfler bu işi epey ciddiye almış. Sen almasan da olur.'],
  [75, 'Harfler yan yana iyi durmuş, satır bile atlamamış.'],
  [55, 'Harfler aynı ritmi tutturmuş, arada bir nefes alıyorlar.'],
  [35, 'Harfler tam ortada buluşmuş. Çayı kimin koyacağına karar verilmemiş.'],
  [15, 'Harfler biraz utangaç. Alfabede aralarına epey harf girmiş, o kadar.'],
  [0, 'Harfler bugün izinli. Adların bundan haberi yok, keyifleri yerinde.'],
] as const;

export const commentFor = (score: number): string =>
  comments.find(([from]) => score >= from)?.[1] ?? comments[0][1];

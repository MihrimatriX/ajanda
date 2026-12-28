/**
 * Parola üretimi ve gücü. Rastgelelik `lib/random.ts`ten, yani `crypto.getRandomValues`ten gelir;
 * `Math.random` tahmin edilebilir olduğu için burada kullanılamaz.
 *
 * Güç, parolaya bakarak değil nasıl üretildiğinden hesaplanır: uzunluk × log2(seçenek sayısı).
 * Bu yüzden `strength`, kullanıcının kendi uydurduğu bir parolayı ölçmeye yaramaz.
 */
import { pick, randomInt, shuffle } from '@/lib/random';
import { words } from './words';

// Birbirine karışan karakterler (l, I, 1, O, 0) yok: parola elle de yazılabilsin.
const groups = ['abcdefghijkmnpqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!#%+-=?@_'];
const alphabet = groups.join('');

export interface Password {
  text: string;
  /** Kaç bitlik tahmin gerektirdiği; her bit denemeyi ikiye katlar. */
  bits: number;
}

export const MIN_LENGTH = 8;
export const MAX_LENGTH = 64;

/** Her gruptan en az bir karakter bulunur; siteler çoğu zaman bunu ister. */
export function makePassword(length: number): Password {
  const required = groups.map((group) => pick([...group]));
  const rest = Array.from({ length: length - required.length }, () =>
    alphabet.charAt(randomInt(alphabet.length)),
  );
  return {
    // Karıştırılmazsa zorunlu dört karakter hep başta ve hep aynı grup sırasında dururdu.
    text: shuffle([...required, ...rest]).join(''),
    // Küçük bir üst tahmin: her gruptan karakter şartı, kısa parolada olasılıkları biraz azaltır.
    bits: Math.floor(length * Math.log2(alphabet.length)),
  };
}

/** Kelimelerden parola: akılda kalır, gücü karmaşıklıktan değil uzunluktan gelir. */
export const makePassphrase = (count: number): Password => ({
  text: Array.from({ length: count }, () => pick(words)).join('-'),
  bits: Math.floor(count * Math.log2(words.length)),
});

export function strength(bits: number): string {
  if (bits < 45) return 'zayıf';
  if (bits < 60) return 'orta';
  if (bits < 80) return 'güçlü';
  return 'çok güçlü';
}

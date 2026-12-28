/**
 * Karekod. Kodlamayı `uqr` yapar, çizim buradadır: kütüphanenin hazır SVG'si yerine tek bir yol
 * üretilir, aynı yol hem ekrandaki karta hem inen dosyaya girer. Hata düzeltme “M”: daha yükseği
 * aynı metin için daha çok ve daha küçük kare ister, kartvizitte okunması zorlaşırdı.
 */
import { encode } from 'uqr';

export interface Qr {
  size: number;
  /** Koyu karelerin yolu; her kare 1 birimdir. */
  path: string;
}

/** Karekod. Metin en büyük karekoda da sığmazsa `null`. */
export function makeQr(text: string): Qr | null {
  if (!text) return null;
  try {
    const { data, size } = encode(text, { ecc: 'M', border: 0 });
    let path = '';
    for (const [y, row] of data.entries()) {
      // Yan yana kareler tek şerit olur: dosya küçülür, aralarında ince çizgi kalmaz.
      for (let x = 0; x < size; x += 1) {
        const start = x;
        while (row[x]) x += 1;
        if (x > start) path += `M${start} ${y}h${x - start}v1h${start - x}z`;
      }
    }
    return { size, path };
  } catch {
    return null;
  }
}

/** Okuyucuların istediği boşluk: her yanda dört kare. */
const QUIET = 4;

/** Tek başına indirilen karekod: beyaz zemin ve çevresinde boşlukla. */
export function qrSvg({ size, path }: Qr): string {
  const side = size + QUIET * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-QUIET} ${-QUIET} ${side} ${side}" width="${side * 10}" height="${side * 10}"><rect x="${-QUIET}" y="${-QUIET}" width="${side}" height="${side}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}

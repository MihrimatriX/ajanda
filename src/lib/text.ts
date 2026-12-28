/**
 * Metin işleri: Türkçeye duyarlı arama, not etiketleri, kelime sayımı, düz özet. Defter, Kartlar,
 * CV karşılaştırması, hesap çubuğu ve Yardım'daki arama kullanır.
 */

const WORDS_PER_MINUTE = 200;
// Boşluktan bölmek yerine: noktalama ve rakam kelimeden dilin kuralıyla ayrılır.
const segmenter = new Intl.Segmenter('tr', { granularity: 'word' });

export interface TextStats {
  words: number;
  characters: number;
  /** Dakika; 200 kelime/dakika varsayımıyla. */
  readingMinutes: number;
}

export function textStats(text: string): TextStats {
  let words = 0;
  for (const part of segmenter.segment(text)) if (part.isWordLike) words += 1;
  return {
    words,
    characters: [...text].length,
    readingMinutes: words === 0 ? 0 : Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
  };
}

/**
 * Metindeki `#etiket`leri küçük harfle, yinelemesiz verir. Markdown başlıkları (`# Başlık`) ve
 * kelimeye bitişik `#` etiket sayılmaz.
 */
export function extractTags(text: string): string[] {
  const tags = new Set<string>();
  for (const match of text.matchAll(/(?<=^|\s)#([\p{L}\p{N}_-]+)/gu)) {
    if (match[1]) tags.add(lower(match[1]));
  }
  return [...tags];
}

/** Türkçe küçük harf: `I` “ı”, `İ` “i” olur. Dil verilmezse ikisi de yanlış çıkar. */
export const lower = (text: string): string => text.toLocaleLowerCase('tr-TR');

/**
 * Aramada “İ/ı/ş” gibi harfler ASCII karşılığıyla da bulunsun. NFD harfi işaretinden ayırır, işaret
 * silinir; “ı” ayrışmayan ayrı bir harf olduğu için elle çevrilir.
 */
export const fold = (text: string): string =>
  lower(text)
    .replaceAll('ı', 'i')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');

export const matches = (text: string, query: string): boolean =>
  fold(text).includes(fold(query.trim()));

/** Kart ve seçici için düz özet: markdown işaretleri ve etiketler ayıklanır. */
export function excerpt(markdown: string, length = 120): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:[#>]+|[-*+]|\d+\.)\s+/gm, '')
    .replace(/(?<=^|\s)#[\p{L}\p{N}_-]+/gu, '')
    .replace(/[*_`~|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > length ? `${plain.slice(0, length).trimEnd()}…` : plain;
}

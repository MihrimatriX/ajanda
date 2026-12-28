/**
 * Yazıların görseldeki yeri: satırlara bölme, kutunun boyu, kenardan taşmama. Ekrandaki önizleme de
 * inen PNG de bu hesaptan çizilir, bu yüzden ikisi ayrışamaz.
 *
 * Yer ve boy orandır, piksel değil: görsel değişince yazılar aynı yerde kalır. Harflerin genişliği
 * dışarıdan gelen bir işlevle ölçülür; hesap böylece tuval olmadan sınanır.
 */
import { clamp } from '@/lib/numbers';

export interface Size {
  width: number;
  height: number;
}

export interface Caption {
  id: string;
  text: string;
  /** Kutunun ortası: görselin eninde ve boyunda 0..1. */
  x: number;
  y: number;
  /** Harf boyu, görselin kısa kenarının yüzdesi. */
  size: number;
  color: 'white' | 'black';
}

export const MIN_SIZE = 4;
export const MAX_SIZE = 24;

/** Metnin genişliği, harf boyunun katı olarak (em). */
export type Measure = (text: string) => number;

/** Satır aralığı ve kutunun iç payı, em. Pay, konturun kenarda kesilmesini önler. */
export const LINE = 1.1;
export const PADDING = 0.14;

/** Yazı görselin eninden biraz dar kalır. */
const MAX_WIDTH = 0.96;

/** Satıra sığmayan tek kelimeyi harflerinden böler. */
function breakWord(word: string, width: number, measure: Measure): string[] {
  const parts: string[] = [];
  let part = '';
  for (const letter of word) {
    if (part && measure(part + letter) > width) {
      parts.push(part);
      part = '';
    }
    part += letter;
  }
  return [...parts, part];
}

/** Satırlara böler. Kullanıcının koyduğu satır sonu kalır; satır, sığdığı kadar kelime alır. */
export function wrap(text: string, width: number, measure: Measure): string[] {
  return text.split('\n').flatMap((paragraph) => {
    const lines: string[] = [];
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const longer = line ? `${line} ${word}` : word;
      if (measure(longer) <= width) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      const parts = breakWord(word, width, measure);
      lines.push(...parts.slice(0, -1));
      line = parts.at(-1) ?? '';
    }
    return [...lines, line];
  });
}

/** Çizilecek kutu, görselin pikselleriyle. */
export interface Box extends Size {
  left: number;
  top: number;
  fontSize: number;
  lines: string[];
}

/** Kutunun ortasını, tamamı görselde kalacak yere çeker; görselden büyükse ortalar. */
const inside = (center: number, size: number, room: number): number =>
  size >= room ? room / 2 : clamp(center, size / 2, room - size / 2);

export function boxOf(caption: Caption, picture: Size, measure: Measure): Box {
  const fontSize = (caption.size / 100) * Math.min(picture.width, picture.height);
  const room = (picture.width * MAX_WIDTH) / fontSize - PADDING * 2;
  const lines = wrap(caption.text, room, measure);
  // Boş yazının kutusu da tutulacak kadar geniş olsun.
  const widest = Math.max(2, ...lines.map(measure));
  const width = (widest + PADDING * 2) * fontSize;
  const height = (lines.length * LINE + PADDING * 2) * fontSize;
  return {
    lines,
    fontSize,
    width,
    height,
    left: inside(caption.x * picture.width, width, picture.width) - width / 2,
    top: inside(caption.y * picture.height, height, picture.height) - height / 2,
  };
}

/** Kutunun gerçek ortası, 0..1; kenara dayanmış yazıda istenen yerden farklıdır. */
export const centerOf = (box: Box, picture: Size): { x: number; y: number } => ({
  x: (box.left + box.width / 2) / picture.width,
  y: (box.top + box.height / 2) / picture.height,
});

/**
 * Yazıyı yeni yerine koyar. Kenarın ötesi saklanmaz: saklansaydı geri dönerken yazı bir süre
 * kımıldamaz görünürdü.
 */
export function moveTo(
  caption: Caption,
  target: { x: number; y: number },
  picture: Size,
  measure: Measure,
): Caption {
  const box = boxOf({ ...caption, ...target }, picture, measure);
  return { ...caption, ...centerOf(box, picture) };
}

/** Ok tuşunun yönü, 0..1; Shift ile adım büyür. Başka tuşta `null`. */
export function arrowStep(key: string, large: boolean): { x: number; y: number } | null {
  const step = large ? 0.05 : 0.01;
  switch (key) {
    case 'ArrowLeft':
      return { x: -step, y: 0 };
    case 'ArrowRight':
      return { x: step, y: 0 };
    case 'ArrowUp':
      return { x: 0, y: -step };
    case 'ArrowDown':
      return { x: 0, y: step };
    default:
      return null;
  }
}

/** İnen görselin kenarları için sınırlar, piksel. */
const MAX_SIDE = 1600;
const MIN_SIDE = 800;

/**
 * Çalışılacak boy. Büyük fotoğraf telefonun belleğini zorlamasın diye küçültülür; çok küçük görsel
 * üstündeki yazı bulanık çıkmasın diye büyütülür.
 */
export function workingSize({ width, height }: Size): Size {
  const longest = Math.max(width, height);
  const scale = clamp(longest, MIN_SIDE, MAX_SIDE) / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

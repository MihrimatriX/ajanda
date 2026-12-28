/**
 * Görselin açılması ve üstüne yazı çizilmesi. Ekrandaki tuval ile inen PNG aynı tuvaldir: iki ayrı
 * çizim yoktur, ekranda görülen neyse o iner.
 */
import { loadImage, readAsDataUrl } from '@/lib/files';
import {
  LINE,
  PADDING,
  workingSize,
  type Box,
  type Caption,
  type Measure,
  type Size,
} from './layout';

/** Çalışma boyuna getirilmiş görsel. */
export interface Picture extends Size {
  source: HTMLCanvasElement;
}

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
export const ACCEPT = TYPES.join(',');
const MAX_BYTES = 25 * 1024 * 1024;

/** Dosya daha açılmadan bilinen sorunlar; yoksa `null`. */
export function fileProblem({ type, size }: { type: string; size: number }): string | null {
  if (!TYPES.includes(type))
    return 'Bu dosya bir JPEG, PNG, WebP, GIF ya da AVIF değil. iPhone fotoğrafıysa önce JPEG olarak kaydet.';
  if (size > MAX_BYTES) return 'Dosya 25 MB’tan büyük. Küçültülmüş bir kopyasını seç.';
  return null;
}

/** Tarayıcı, fotoğrafın yönünü (EXIF) çizerken kendisi düzeltir. */
export async function openPicture(url: string): Promise<Picture> {
  const image = await loadImage(url);
  const size = workingSize({ width: image.naturalWidth, height: image.naturalHeight });
  const source = document.createElement('canvas');
  source.width = size.width;
  source.height = size.height;
  const context = source.getContext('2d');
  if (context) context.imageSmoothingQuality = 'high';
  context?.drawImage(image, 0, 0, size.width, size.height);
  return { ...size, source };
}

export const openFile = async (file: Blob): Promise<Picture> =>
  openPicture(await readAsDataUrl(file));

const FAMILY = '"Archivo Variable", "Arial Narrow", sans-serif';
const fontOf = (size: number) => `800 condensed ${size}px ${FAMILY}`;

/** Bu kalınlıkta boşluk dar kalır, kontur onu kapatıp kelimeleri birleştirir; bu yüzden iki kattır. */
const spaced = (text: string) => text.replaceAll(' ', '  ');

/** Harfleri tuvalle ölçer. Tuval yoksa yaklaşık bir en kullanır; satırlar o zaman da bölünür. */
export function createMeasure(): Measure {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return (text) => text.length * 0.5;
  context.font = fontOf(100);
  return (text) => context.measureText(spaced(text)).width / 100;
}

/**
 * Yazı tipi inene kadar bekler. Türkçe harfler ayrı bir dosyadadır ve tuval, sayfadaki yazıların
 * aksine onu kendiliğinden istemez.
 */
export async function loadFont(): Promise<void> {
  try {
    await document.fonts.load(fontOf(100), 'Aa ığüşöçİĞÜŞÖÇ');
  } catch {
    // İnmezse yazı, cihazdaki en yakın dar yazı tipiyle çizilir.
  }
}

/** Taban çizgisinin satır başına uzaklığı, em. `textBaseline`ın öbür seçenekleri tarayıcıya göre kayar. */
const BASELINE = 0.9;

export function draw(
  canvas: HTMLCanvasElement,
  picture: Picture,
  captions: readonly { box: Box; color: Caption['color'] }[],
): void {
  canvas.width = picture.width;
  canvas.height = picture.height;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.drawImage(picture.source, 0, 0);
  context.textAlign = 'center';
  context.lineJoin = 'round';
  context.strokeStyle = '#000';
  for (const { box, color } of captions) {
    context.font = fontOf(box.fontSize);
    context.lineWidth = box.fontSize * 0.13;
    context.fillStyle = color === 'white' ? '#fff' : '#000';
    const x = box.left + box.width / 2;
    const y = (line: number) => box.top + (PADDING + line * LINE + BASELINE) * box.fontSize;
    // Önce bütün konturlar: sonraki satırın konturu öncekinin harflerini örtmesin.
    if (color === 'white')
      box.lines.forEach((line, i) => context.strokeText(spaced(line), x, y(i)));
    box.lines.forEach((line, i) => context.fillText(spaced(line), x, y(i)));
  }
}

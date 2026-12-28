/**
 * Fotoğraf düzenleyicinin hesapları ve piksel işleri; ekranı `photo-page.tsx`tir. Kırpma ya da renk
 * için kütüphane yok, gereken bir dikdörtgen hesabı ile bir piksel döngüsüdür. Açılan fotoğrafa hiç
 * yazılmaz: her çizim kırpma ve ayarları ona baştan uygular, sürgüler oynadıkça kalite düşmez.
 */
import { clamp } from '@/lib/numbers';

export interface Size {
  width: number;
  height: number;
}
export interface Rect extends Size {
  x: number;
  y: number;
}
/** Kırpmanın yeri, fotoğrafın boyundan bağımsız. */
export interface Framing {
  /** 1: orana sığan en büyük kare; büyüdükçe yaklaşır. */
  zoom: number;
  /** Kırpmanın merkezi, boşta kalan payın 0..1 arası yeri. 0,5 ortası. */
  x: number;
  y: number;
}

export const ratios = [
  { id: 'cv', label: 'CV, 3:4', value: 3 / 4 },
  { id: 'square', label: 'Kare', value: 1 },
  { id: 'wide', label: 'Geniş, 16:9', value: 16 / 9 },
] as const;
export type RatioId = (typeof ratios)[number]['id'];

export const START: Framing = { zoom: 1, x: 0.5, y: 0.5 };
export const MAX_ZOOM = 4;

/**
 * Kırpma dikdörtgeni, fotoğrafın kendi pikselleriyle. Genişlik min(W, H * oran) / yakınlık; yer ise
 * boşta kalan payın oranıdır. Bu yüzden her yakınlıkta fotoğrafın içinde kalır, ayrıca sınır
 * denetimi gerekmez.
 */
export function cropRect(image: Size, ratio: number, { zoom, x, y }: Framing): Rect {
  const width = Math.min(image.width, image.height * ratio) / zoom;
  const height = width / ratio;
  return { x: (image.width - width) * x, y: (image.height - height) * y, width, height };
}

/** Fotoğrafı `dx`, `dy` kadar (fotoğraf pikseli) sürükler. Pay olmayan yönde ortada kalır. */
export function pan(image: Size, ratio: number, framing: Framing, dx: number, dy: number): Framing {
  const { width, height } = cropRect(image, ratio, framing);
  const shift = (position: number, delta: number, room: number) =>
    room < 1 ? 0.5 : clamp(position - delta / room, 0, 1);
  return {
    ...framing,
    x: shift(framing.x, dx, image.width - width),
    y: shift(framing.y, dy, image.height - height),
  };
}

/** Hepsi -100..100, 0 değişiklik yok. */
export interface Adjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
}

export const NONE: Adjustments = { brightness: 0, contrast: 0, saturation: 0, warmth: 0 };

/** Hazır görünümler: dört sürgünün birlikte aldığı değerler. */
export const looks: readonly { label: string; value: Adjustments }[] = [
  { label: 'Özgün', value: NONE },
  { label: 'Aydınlık', value: { brightness: 14, contrast: 8, saturation: 6, warmth: 4 } },
  { label: 'Canlı', value: { brightness: 4, contrast: 16, saturation: 28, warmth: 0 } },
  { label: 'Sıcak', value: { brightness: 4, contrast: 4, saturation: 8, warmth: 30 } },
  { label: 'Siyah beyaz', value: { brightness: 2, contrast: 14, saturation: -100, warmth: 0 } },
];

/**
 * Ayarları piksellere uygular. Canvas'ın hazır `filter` özelliği Safari'de olmadığı için elle: her
 * tarayıcıda aynı sonuç çıkar.
 *
 * Sıra: karşıtlık (128 çevresinde eğim) ve aydınlık, sonra sıcaklık (kırmızı artar, mavi azalır),
 * en son renk doygunluğu, yani Rec. 709 ağırlıklı griden uzaklık. Doygunluk sona kaldığı için
 * -100'de sıcaklık da griye döner. Artı yönde eğimler 3 kata çıkar, eksi yönde 0'a iner; 0..255
 * dışına taşanı `Uint8ClampedArray` kırpar. Saydamlık kanalına dokunulmaz.
 */
export function adjust(
  pixels: Uint8ClampedArray,
  { brightness, contrast, saturation, warmth }: Adjustments,
): void {
  const light = brightness * 1.27;
  const slope = contrast >= 0 ? 1 + contrast / 50 : 1 + contrast / 100;
  const color = saturation >= 0 ? 1 + saturation / 50 : 1 + saturation / 100;
  const tint = warmth * 0.4;
  const curve = (value: number) => (value - 128) * slope + 128 + light;
  for (let i = 0; i < pixels.length; i += 4) {
    const r = curve(pixels[i] ?? 0) + tint;
    const g = curve(pixels[i + 1] ?? 0);
    const b = curve(pixels[i + 2] ?? 0) - tint;
    const grey = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    pixels[i] = grey + (r - grey) * color;
    pixels[i + 1] = grey + (g - grey) * color;
    pixels[i + 2] = grey + (b - grey) * color;
  }
}

/** Kırpıp ayarlayarak tuvale çizer. */
export function render(
  canvas: HTMLCanvasElement,
  image: HTMLCanvasElement,
  crop: Rect,
  adjustments: Adjustments,
  width: number,
): void {
  canvas.width = Math.round(width);
  canvas.height = Math.round((width * crop.height) / crop.width);
  // Pikseller her sürgü hareketinde geri okunur; bu ipucu tuvali GPU yerine bellekte tutar.
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return;
  context.imageSmoothingQuality = 'high';
  context.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  if (Object.values(adjustments).every((value) => value === 0)) return;
  const data = context.getImageData(0, 0, canvas.width, canvas.height);
  adjust(data.data, adjustments);
  context.putImageData(data, 0, 0);
}

/** Açılan fotoğrafın uzun kenarı için üst sınır, piksel. */
const MAX_SIDE = 2400;

/** Dosyayı açar; telefon fotoğraflarının yönü düzeltilir, çok büyükler küçültülür. */
export async function openPhoto(file: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (context) {
    // Sonuç JPEG'dir ve JPEG'de saydamlık yoktur; saydam PNG'nin boş yeri siyah değil beyaz olsun.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  }
  bitmap.close();
  return canvas;
}

/** Saat yönünde 90 derece çevrilmiş yeni bir tuval döner. */
export function rotate(image: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.height;
  canvas.height = image.width;
  const context = canvas.getContext('2d');
  context?.translate(canvas.width, 0);
  context?.rotate(Math.PI / 2);
  context?.drawImage(image, 0, 0);
  return canvas;
}

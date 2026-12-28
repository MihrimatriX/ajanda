/**
 * Tarayıcının dosya, resim ve pano işleri: indirme, SVG'yi PNG'ye çevirme, kopyalama. Defter, Para,
 * Kariyer, Ayarlar ve hesap çubuğu kullanır. Hepsi tarayıcıda olur, hiçbir dosya dışarı gitmez.
 */
type Downloader = (blob: Blob, name: string) => void;

const saveWithLink: Downloader = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Safari indirmeyi başlatmadan adres silinirse dosya boş iner.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

let downloader = saveWithLink;

/** İndirmenin yolunu değiştirir; yalnız önizleme kullanır (app/preview.ts). */
export function setDownloader(next: Downloader): void {
  downloader = next;
}

/** Dosyayı kullanıcıya indirir. */
export const downloadBlob: Downloader = (blob, name) => downloader(blob, name);

export const downloadText = (text: string, name: string, type: string): void =>
  downloadBlob(new Blob([text], { type }), name);

export function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener(
      'load',
      // readAsDataURL her zaman metin verir.
      () => resolve(typeof reader.result === 'string' ? reader.result : ''),
      { once: true },
    );
    reader.addEventListener('error', () => reject(new Error('Dosya okunamadı')), { once: true });
    reader.readAsDataURL(blob);
  });
}

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** `toBlob`un Promise'li hâli; tarayıcı resmi üretemezse hata fırlatır. */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Görsel oluşturulamadı'))),
      type,
      quality,
    );
  });
}

/**
 * Ekrandaki SVG'yi kendi başına açılabilen metne çevirir. Sayfanın CSS'i ve yazı tipi onunla
 * gitmez: görünüş SVG'nin kendi özniteliklerinde olmalı, yazı tipi gömülmelidir
 * (career/card-export.ts).
 */
export function serializeSvg(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  return new XMLSerializer().serializeToString(copy);
}

/** SVG metnini tuvale çizip PNG yapar. `width` ve `height` çıkan resmin pikselleridir. */
export async function svgToPng(svg: string, width: number, height: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const image = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')?.drawImage(image, 0, 0, width, height);
    return await canvasToBlob(canvas, 'image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Panoya yazar. Tarayıcı izin vermezse ya da adres güvenli değilse (`http`) `false` döner ve
 * çağıran başka yol gösterir.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Dosya adında sorun çıkarmayan kısa ad. */
export const slug = (text: string): string =>
  text
    .toLocaleLowerCase('tr-TR')
    .replaceAll('ı', 'i')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z\d]+/g, '-')
    .replace(/^-|-$/g, '') || 'dosya';

/**
 * Ekrandaki kart SVG'sini tek başına açılabilen dosyaya çevirir; SVG ve PNG indirme buradan geçer.
 * `?url` yazı tipinin derlemedeki adresini verir, dosyanın kendisi ancak indirirken okunur.
 */
import latin from '@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?url';
import latinExt from '@fontsource-variable/archivo/files/archivo-latin-ext-wdth-normal.woff2?url';
import { readAsDataUrl, serializeSvg } from '@/lib/files';

/**
 * Resim olarak açılan SVG sayfanın yazı tipini göremez. Yazı tipi dosyaya gömülür ki
 * indirilen kart, başka bilgisayarda da ekrandakiyle aynı dursun.
 */
async function fontFaces(): Promise<string> {
  const face = async (url: string, range: string) => {
    const response = await fetch(url);
    const data = await readAsDataUrl(await response.blob());
    return `@font-face{font-family:'Archivo Variable';font-weight:100 900;font-stretch:62% 125%;src:url(${data}) format('woff2');unicode-range:${range}}`;
  };
  try {
    // Sıra önemli: iki aralık “ı” ve “œ”de çakışır, tarayıcı sonra yazılanı kullanır. Bu harfler
    // latin dosyasındadır.
    const faces = await Promise.all([
      face(latinExt, 'U+0100-02BA,U+1E00-1E9F,U+20A0-20C0'),
      face(latin, 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC'),
    ]);
    return faces.join('');
  } catch {
    // Yazı tipi alınamazsa kart, bilgisayardaki en yakın yazı tipiyle iner.
    return '';
  }
}

/** Ölçü milimetre olarak da yazılır; dosyayı açan program kartı gerçek boyda gösterir. */
export async function cardSvg(svg: SVGSVGElement): Promise<string> {
  const css = await fontFaces();
  return serializeSvg(svg).replace(
    /<svg([^>]*)>/,
    `<svg$1 width="85mm" height="55mm"><style>${css}</style>`,
  );
}

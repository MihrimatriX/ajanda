/**
 * Çizginin geometrisi: SVG yolu, silgi isabeti, saran kutu, SVG metni. Hepsi saf işlevdir; ekran
 * (`ink.tsx`, `ink-editor.tsx`) ve dosyaya aktarım aynı `strokePath`i kullandığı için birbirinin
 * aynısı çıkar. Noktalar `[x0, y0, x1, y1, …]` düz dizisidir: nokta başına nesne tutmaktan
 * küçüktür.
 */
import type { Stroke } from '@/db/schema';

/** Çizim alanının kendi birimindeki boyu; ekrandaki piksel boyu değil. */
export interface Size {
  width: number;
  height: number;
}

/** Bir ondalık göze yeter, yol metnini kısaltır. */
const round = (value: number) => Math.round(value * 10) / 10;

/**
 * Noktaları yumuşak bir eğriye çevirir. Her nokta karesel Bézier'nin denetim noktası olur, eğri
 * komşu iki noktanın ortasından geçer; ardışık parçaların teğeti orada aynı olduğu için köşe
 * kalmaz.
 */
export function strokePath(points: readonly number[]): string {
  const [x0 = 0, y0 = 0] = points;
  // Tek dokunuş da iz bıraksın: yuvarlak uçlu sıfır uzunlukta çizgi, nokta olarak görünür.
  if (points.length <= 2) return `M${round(x0)} ${round(y0)}h0`;
  let path = `M${round(x0)} ${round(y0)}`;
  for (let i = 2; i < points.length - 2; i += 2) {
    const [x = 0, y = 0, nextX = 0, nextY = 0] = points.slice(i, i + 4);
    path += `Q${round(x)} ${round(y)} ${round((x + nextX) / 2)} ${round((y + nextY) / 2)}`;
  }
  return `${path}L${round(points.at(-2) ?? x0)} ${round(points.at(-1) ?? y0)}`;
}

/**
 * Noktanın doğru parçasına uzaklığı: izdüşümü `t`, parçanın uçları dışına çıkmasın diye 0..1'e
 * çekilir.
 */
function distance(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const [dx, dy] = [bx - ax, by - ay];
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / length));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Silgi çizgiye değiyor mu. Kalın çizgi, kenarından da silinsin diye yarı kalınlık eklenir. */
export function hits(stroke: Stroke, x: number, y: number, radius: number): boolean {
  const { points, width } = stroke;
  const reach = radius + width / 2;
  const [x0 = 0, y0 = 0] = points;
  if (points.length <= 2) return Math.hypot(x - x0, y - y0) <= reach;
  for (let i = 0; i < points.length - 2; i += 2) {
    const [ax = 0, ay = 0, bx = 0, by = 0] = points.slice(i, i + 4);
    if (distance(x, y, ax, ay, bx, by) <= reach) return true;
  }
  return false;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Çizgileri saran kutu; boş çizimde `null`. Bézier denetim noktalarının dışına çıkmaz, noktalara
 * bakmak yeter.
 */
export function bounds(strokes: readonly Stroke[], padding = 0): Box | null {
  if (strokes.length === 0) return null;
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { points, width } of strokes) {
    for (let i = 0; i < points.length; i += 2) {
      const [x = 0, y = 0] = points.slice(i, i + 2);
      left = Math.min(left, x - width / 2);
      right = Math.max(right, x + width / 2);
      top = Math.min(top, y - width / 2);
      bottom = Math.max(bottom, y + width / 2);
    }
  }
  return {
    x: round(left - padding),
    y: round(top - padding),
    width: round(right - left + padding * 2),
    height: round(bottom - top + padding * 2),
  };
}

/** Renk, yedek dosyasından serbest metin olarak da gelebilir; dosyaya kaçışsız yazılmaz. */
const attribute = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

/** Kendi başına açılabilen SVG metni. `background` verilmezse zemin saydamdır. */
export function strokesToSvg(strokes: readonly Stroke[], box: Box, background?: string): string {
  const { x, y, width, height } = box;
  const paths = strokes
    .map(
      (stroke) =>
        `<path d="${strokePath(stroke.points)}" stroke="${attribute(stroke.color)}" stroke-width="${stroke.width}"/>`,
    )
    .join('');
  const rect = background
    ? `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${attribute(background)}"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${width}" height="${height}" fill="none" stroke-linecap="round" stroke-linejoin="round">${rect}${paths}</svg>`;
}

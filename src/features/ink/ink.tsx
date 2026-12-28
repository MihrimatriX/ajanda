/**
 * Çizimin yalnız gösterimi: defter listesindeki küçük resim ve CV'nin altındaki imza. Düzenleme
 * `ink-editor.tsx`te, geometri `strokes.ts`te.
 */
import type { Stroke } from '@/db/schema';
import { bounds, strokePath } from './strokes';

/** Çizimi, saran kutusuna kırpılmış gösterir. */
export function Ink({
  strokes,
  label,
  className,
}: {
  strokes: readonly Stroke[];
  label: string;
  className?: string | undefined;
}) {
  const box = bounds(strokes, 6);
  if (!box) return null;
  return (
    <svg
      role="img"
      aria-label={label}
      className={className}
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {strokes.map((stroke, i) => (
        <path
          // oxlint-disable-next-line react/no-array-index-key -- çizginin kimliği yok, yeri de hiç değişmez
          key={i}
          d={strokePath(stroke.points)}
          stroke={stroke.color}
          strokeWidth={stroke.width}
        />
      ))}
    </svg>
  );
}

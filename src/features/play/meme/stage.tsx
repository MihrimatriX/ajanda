/**
 * Önizleme: görsel ve yazılar tek tuvalde, her yazının üstünde onu taşıyan görünmez bir düğme.
 * Düğmeler olmasaydı tuvaldeki yazıya ne Tab ile ulaşılır ne de adı okunurdu.
 */
import { useEffect, useRef, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { arrowStep, centerOf, type Box, type Caption } from './layout';
import { draw, type Picture } from './picture';
import styles from './stage.module.css';

export function Stage({
  canvas,
  picture,
  items,
  selected,
  onSelect,
  onMove,
}: {
  canvas: RefObject<HTMLCanvasElement | null>;
  picture: Picture;
  items: readonly { caption: Caption; box: Box }[];
  selected: string | null;
  onSelect: (id: string) => void;
  /** `target`, kutunun yeni ortası; 0..1. */
  onMove: (caption: Caption, target: { x: number; y: number }, byKey: boolean) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  /** Tutulan yerin kutunun ortasına uzaklığı; yazı, parmağın altına sıçramadan kayar. */
  const grab = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (canvas.current)
      draw(
        canvas.current,
        picture,
        items.map(({ caption: { color }, box }) => ({ box, color })),
      );
  }, [canvas, picture, items]);

  /** İşaretçinin yeri, görselin eninde ve boyunda 0..1. */
  const pointOf = ({ clientX, clientY }: PointerEvent) => {
    const rect = stage.current?.getBoundingClientRect();
    return {
      x: (clientX - (rect?.left ?? 0)) / (rect?.width || 1),
      y: (clientY - (rect?.top ?? 0)) / (rect?.height || 1),
    };
  };
  const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;
  const texts = items.map(({ caption: { text } }) => text.trim()).filter(Boolean);

  return (
    <div
      ref={stage}
      className={styles.stage}
      style={{ '--ratio': picture.width / picture.height } as CSSProperties}
    >
      <canvas
        ref={canvas}
        role="img"
        aria-label={texts.length > 0 ? `Önizleme. Yazılar: ${texts.join(' / ')}` : 'Önizleme'}
      />
      {items.map(({ caption, box }, i) => (
        <button
          key={caption.id}
          type="button"
          aria-label={`${i + 1}. yazıyı taşı`}
          data-selected={caption.id === selected || undefined}
          style={{
            left: percent(box.left, picture.width),
            top: percent(box.top, picture.height),
            width: percent(box.width, picture.width),
            height: percent(box.height, picture.height),
          }}
          onFocus={() => onSelect(caption.id)}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            // Safari basılan düğmeye odak vermez; sürükledikten sonra ok tuşları da çalışsın.
            event.currentTarget.focus({ preventScroll: true });
            onSelect(caption.id);
            const center = centerOf(box, picture);
            const point = pointOf(event);
            grab.current = { x: center.x - point.x, y: center.y - point.y };
          }}
          onPointerMove={(event) => {
            if (!grab.current) return;
            const point = pointOf(event);
            onMove(caption, { x: point.x + grab.current.x, y: point.y + grab.current.y }, false);
          }}
          onLostPointerCapture={() => {
            grab.current = null;
          }}
          onPointerUp={() => {
            grab.current = null;
          }}
          onKeyDown={(event) => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            const step = arrowStep(event.key, event.shiftKey);
            if (!step) return;
            event.preventDefault();
            const center = centerOf(box, picture);
            onMove(caption, { x: center.x + step.x, y: center.y + step.y }, true);
          }}
        />
      ))}
    </div>
  );
}

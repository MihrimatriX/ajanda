/**
 * Grafiklerin üstünde gezinme: görünmez bir `<input type="range">` ve açtığı ipucu. Fareyle gezmek,
 * parmakla kaydırmak ve ok tuşları aynı yoldan geçer; ekran okuyucu değeri `describe`dan okur.
 * Kabın `position: relative` olması gerekir.
 */
import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import { clamp } from '@/lib/numbers';
import styles from './charts.module.css';

export function Scrubber({
  title,
  count,
  active,
  onActive,
  describe,
  start = count - 1,
}: {
  title: string;
  count: number;
  active: number | null;
  onActive: (index: number | null) => void;
  describe: (index: number) => string;
  /** Klavyeyle gelince seçili olan; verilmezse sonuncusu. */
  start?: number;
}) {
  // Basılmadan gezinen fare, sürgünün değerini değiştirmez; hangi değerde olduğu konumdan bulunur.
  const onPointerMove = (event: PointerEvent<HTMLInputElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    onActive(clamp(Math.floor(((event.clientX - left) / width) * count), 0, count - 1));
  };
  return (
    <input
      type="range"
      className={styles.scrubber}
      min={0}
      max={Math.max(0, count - 1)}
      value={active ?? start}
      aria-label={`${title}: değerler arasında gez`}
      aria-valuetext={describe(active ?? start)}
      onChange={(event) => onActive(event.target.valueAsNumber)}
      onPointerMove={onPointerMove}
      onPointerLeave={() => onActive(null)}
      onFocus={() => onActive(active ?? start)}
      onBlur={() => onActive(null)}
    />
  );
}

/** `at`, grafiğin soluna göre 0 ile 1 arasında yer. */
export function Tooltip({ at, children }: { at: number; children: ReactNode }) {
  return (
    <div aria-hidden="true" className={styles.tooltip} style={{ '--at': at } as CSSProperties}>
      {children}
    </div>
  );
}

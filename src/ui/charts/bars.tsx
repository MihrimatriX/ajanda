/**
 * Yatay çubuk grafik: bütçeler (Para), süre dağılımı, alışkanlıklar ve kategoriler (Özet).
 * Adları olan birkaç değeri karşılaştırmak için; zaman içindeki değişim `Columns` ile çizilir.
 * Sınırı aşan değer kırmızı olur, aynı bilgi `note` ile yazıyla da verilir.
 */
import type { ReactNode } from 'react';
import styles from './charts.module.css';

export interface Bar {
  /** `key` olarak da kullanılır; aynı listede tekrar etmemeli. */
  label: string;
  value: number;
  /** Bütçe gibi bir üst sınır; çubuğun üstünde çentik olarak görünür. */
  limit?: number | undefined;
  note?: ReactNode;
}

/** Yatay çubuklar. Değerler yazıyla yanında durduğu için ayrıca ipucu ve tablo gerekmez. */
export function Bars({
  bars,
  format,
  full,
}: {
  bars: readonly Bar[];
  format: (value: number) => string;
  /** Çubuğun tam dolu hâli. Verilmezse en büyük değer doldurur. */
  full?: number;
}) {
  const max = full ?? Math.max(...bars.map(({ value, limit }) => Math.max(value, limit ?? 0)), 1);
  return (
    <ul className={`tones ${styles.bars}`}>
      {bars.map(({ label, value, limit, note }) => {
        const over = limit !== undefined && value > limit;
        return (
          <li key={label}>
            <span className={styles.barLabel}>{label}</span>
            <span className="tabular">{format(value)}</span>
            <span aria-hidden="true" className={styles.track}>
              <span data-over={over || undefined} style={{ width: `${(value / max) * 100}%` }} />
              {limit !== undefined && <i style={{ insetInlineStart: `${(limit / max) * 100}%` }} />}
            </span>
            {note && <span className={`small ${over ? styles.over : 'muted'}`}>{note}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Değeri aralıktan seçtiren sürgü: odak süreleri, birikim, bahşiş, fotoğraf ayarları, kartvizit
 * açısı. Kesin sayı yazmak gereken yerde bunun yerine `TextField` kullanılır.
 */
import { useId, type CSSProperties } from 'react';
import styles from './slider.module.css';

/**
 * Sürgü. Altında yerel `<input type="range">` var: klavye, dokunma ve ekran okuyucu hazır gelir.
 */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  format = String,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  onChange: (value: number) => void;
}) {
  const id = useId();
  // Chromium ve Safari'de rayın dolu kısmı ayrıca biçimlenemez; oran, CSS'teki geçişe değişkenle
  // gider.
  const fill = `${((value - min) / (max - min)) * 100}%`;
  return (
    <div className={styles.slider}>
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id} className="tabular">
        {format(value)}
      </output>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        // Ekran okuyucu “25” yerine “25 dakika” desin.
        aria-valuetext={format(value)}
        style={{ '--fill': fill } as CSSProperties}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </div>
  );
}

/**
 * Değeri aralıktan seçtiren sürgü: odak süreleri, birikim, bahşiş, fotoğraf ayarları, kartvizit
 * açısı. Kesin sayı yazmak gereken yerde bunun yerine `TextField` kullanılır.
 */
import { cn } from 'cn';
import { useId, type CSSProperties } from 'react';

// Ray ve tutamak iki tarayıcıda ayrı adla biçimlenir. Sınıflar açık açık yazılır: Tailwind onları
// kaynak metinde arar, birleştirilen adı bulamaz.
const look = cn(
  'col-span-full m-0 h-8 w-full cursor-grab appearance-none bg-transparent active:cursor-grabbing',
  '[&::-webkit-slider-runnable-track]:h-2 [&::-webkit-slider-runnable-track]:rounded-full',
  '[&::-webkit-slider-runnable-track]:bg-(image:--track)',
  '[&::-moz-range-track]:h-2 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-(image:--track)',
  '[&::-webkit-slider-thumb]:-mt-1.5 [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none',
  '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px]',
  '[&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-primary',
  '[&::-webkit-slider-thumb]:bg-card [&::-webkit-slider-thumb]:shadow-md',
  '[&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px]',
  '[&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-card',
);

/**
 * Sürgü. Görünümü shadcn/ui'dandır ama altında yerel `<input type="range">` var: klavye, dokunma ve ekran
 * okuyucu hazır gelir, telefonda sayfayı kaydırmayla karışmaz.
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
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-3">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <output htmlFor={id} className="tabular font-semibold">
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
        style={
          {
            '--track': `linear-gradient(to right, var(--vivid) ${fill}, var(--accent-mid) ${fill})`,
          } as CSSProperties
        }
        className={look}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </div>
  );
}

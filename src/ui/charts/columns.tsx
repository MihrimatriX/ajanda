/**
 * Dikey sütun grafik: Özet'teki dönemler ve Para'daki birikim hesabı. Grafik kütüphanesi yok;
 * iki basit grafik için HTML ve CSS yetiyor, renkler ve koyu tema tokens.css'ten geliyor.
 */
import { useState, type CSSProperties, type PointerEvent } from 'react';
import { clamp, sum } from '@/lib/numbers';
import { niceScale } from './scale';
import styles from './charts.module.css';

export interface Series {
  name: string;
  color: string;
}

export interface Datum {
  /** Kısa eksen etiketi; boşsa yazılmaz. */
  tick: string;
  /** İpucunda ve tabloda görünen tam ad; `key` olduğu için tekrar etmemeli. */
  label: string;
  values: readonly number[];
}

/**
 * Sütun grafik: tek dizi, yığılı ya da yan yana. Üstünde görünmez bir `<input type="range">` durur;
 * fareyle gezmek, parmakla kaydırmak ve ok tuşları aynı ipucunu açar, ekran okuyucu değeri okur.
 */
export function Columns({
  title,
  data,
  series,
  format,
  formatTick = format,
  layout = 'stacked',
}: {
  title: string;
  data: readonly Datum[];
  series: readonly Series[];
  format: (value: number) => string;
  formatTick?: (value: number) => string;
  layout?: 'stacked' | 'grouped';
}) {
  const [active, setActive] = useState<number | null>(null);
  const totals = data.map(({ values }) =>
    layout === 'stacked' ? sum(values) : Math.max(...values, 0),
  );
  const scale = niceScale(Math.max(...totals, 0));
  const shown = active === null ? undefined : data[active];
  const describe = (datum: Datum | undefined) =>
    datum
      ? `${datum.label}: ${series.map(({ name }, i) => `${series.length > 1 ? `${name} ` : ''}${format(datum.values[i] ?? 0)}`).join(', ')}`
      : '';

  // Basılmadan gezinen fare, sürgünün değerini değiştirmez; hangi sütunda olduğu konumdan bulunur.
  const onPointerMove = (event: PointerEvent<HTMLInputElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setActive(
      clamp(Math.floor(((event.clientX - left) / width) * data.length), 0, data.length - 1),
    );
  };

  return (
    <figure className={styles.figure}>
      {series.length > 1 && (
        <ul className={styles.legend}>
          {series.map(({ name, color }) => (
            <li key={name}>
              <span style={{ background: color }} />
              {name}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.chart}>
        <div className={styles.axis} aria-hidden="true">
          {scale.ticks.map((tick) => (
            <span key={tick} style={{ bottom: `${(tick / scale.max) * 100}%` }}>
              {formatTick(tick)}
            </span>
          ))}
        </div>
        <div className={styles.plot}>
          <div aria-hidden="true" className={styles.grid}>
            {scale.ticks.map((tick) => (
              <span key={tick} style={{ bottom: `${(tick / scale.max) * 100}%` }} />
            ))}
          </div>
          <div aria-hidden="true" className={styles.columns} data-layout={layout}>
            {data.map((datum, index) => (
              <div key={datum.label} data-active={index === active || undefined}>
                {series.map(({ name, color }, i) => {
                  const value = datum.values[i] ?? 0;
                  // Yığında sıfır hiç çizilmez: boş parça araya boşluk sokar, üst köşenin
                  // yuvarlağını çalardı. Yan yana dizilirken yeri boş kalsın diye çizilir.
                  return value > 0 ? (
                    <span
                      key={name}
                      style={{ height: `${(value / scale.max) * 100}%`, background: color }}
                    />
                  ) : (
                    layout === 'grouped' && <span key={name} />
                  );
                })}
              </div>
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(0, data.length - 1)}
            value={active ?? data.length - 1}
            aria-label={`${title}: değerler arasında gez`}
            aria-valuetext={describe(data[active ?? data.length - 1])}
            onChange={(event) => setActive(event.target.valueAsNumber)}
            onPointerMove={onPointerMove}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(active ?? data.length - 1)}
            onBlur={() => setActive(null)}
          />
          {shown && active !== null && (
            <div
              aria-hidden="true"
              className={styles.tooltip}
              style={{ '--at': (active + 0.5) / data.length } as CSSProperties}
            >
              <strong>{shown.label}</strong>
              {series.map(({ name, color }, i) => (
                <span key={name}>
                  {series.length > 1 && <i style={{ background: color }} />}
                  {series.length > 1 && name}
                  <b className="tabular">{format(shown.values[i] ?? 0)}</b>
                </span>
              ))}
            </div>
          )}
        </div>
        <div aria-hidden="true" className={styles.ticks}>
          {data.map((datum) => (
            <span key={datum.label}>{datum.tick}</span>
          ))}
        </div>
      </div>
      <DataTable
        title={title}
        head={series.map(({ name }) => name)}
        rows={data.map(({ label, values }) => ({ label, cells: values.map(format) }))}
      />
    </figure>
  );
}

/** Aynı verinin tablosu: grafiği okuyamayan ya da rakamı kopyalamak isteyen için. */
export function DataTable({
  title,
  head,
  rows,
}: {
  title: string;
  head: readonly string[];
  rows: readonly { label: string; cells: readonly string[] }[];
}) {
  return (
    <details className={styles.table}>
      <summary>Tablo olarak göster</summary>
      <div className={styles.scroll}>
        <table>
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Satır</span>
              </th>
              {head.map((name) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, cells }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {cells.map((cell, i) => (
                  <td key={head[i]}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

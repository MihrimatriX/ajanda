/**
 * Saat saat hava: üstte sıcaklık eğrisi, altında aynı saatlerin yağış olasılığı. İki ölçü tek
 * eksene konmaz; derece ile yüzde üst üste binince eğrilerin kesiştiği yer bir şey anlatıyormuş gibi
 * görünür. `Columns` kullanılmadı, çünkü o sıfırdan başlar; eksi derece çizemez.
 */
import { useState } from 'react';
import { DataTable } from '@/ui/charts/columns';
import { Scrubber, Tooltip } from '@/ui/charts/scrubber';
import { degrees, describe, type Hour } from './forecast';
import { WeatherIcon } from './weather-icon';
import styles from './hour-curve.module.css';

const clock = (hour: Hour) => hour.time.slice(11, 16);
const rainText = (hour: Hour) => `%${hour.rain}`;

export function HourCurve({ title, hours }: { title: string; hours: readonly Hour[] }) {
  const [active, setActive] = useState<number | null>(null);
  const temperatures = hours.map(({ temperature }) => temperature);
  const low = Math.min(...temperatures);
  // Bütün gün aynı derecedeyse eğri ortada düz dursun; en az dört derecelik yer ayrılır.
  const span = Math.max(Math.max(...temperatures) - low, 4);
  const x = (index: number) => ((index + 0.5) / hours.length) * 100;
  const y = (temperature: number) => 92 - ((temperature - low) / span) * 72;
  const line = hours.map((hour, i) => `${x(i)} ${y(hour.temperature)}`).join('L');
  const shown = active === null ? undefined : hours[active];
  const rainy = hours.some(({ rain }) => rain > 0);

  return (
    <figure className={styles.figure}>
      <div className={styles.chart}>
        <div className={styles.curve} aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <path className={styles.area} d={`M${x(0)} 100L${line}L${x(hours.length - 1)} 100z`} />
            <path className={styles.line} d={`M${line}`} />
          </svg>
          {hours.map(
            (hour, i) =>
              i % 3 === 1 && (
                <span
                  key={hour.time}
                  className="tabular"
                  style={{ left: `${x(i)}%`, top: `${y(hour.temperature)}%` }}
                >
                  {degrees(hour.temperature)}
                </span>
              ),
          )}
          {shown && active !== null && (
            <i style={{ left: `${x(active)}%`, top: `${y(shown.temperature)}%` }} />
          )}
        </div>
        {rainy && (
          <div className={styles.rain} aria-hidden="true">
            {hours.map((hour) => (
              <span key={hour.time} style={{ height: `${hour.rain}%` }} />
            ))}
          </div>
        )}
        <Scrubber
          title={title}
          count={hours.length}
          start={0}
          active={active}
          onActive={setActive}
          describe={(index) => {
            const hour = hours[index];
            return hour
              ? `${clock(hour)}: ${degrees(hour.temperature)}, ${describe(hour.code).label}, yağış olasılığı ${rainText(hour)}`
              : '';
          }}
        />
        {shown && active !== null && (
          <Tooltip at={(active + 0.5) / hours.length}>
            <strong className="tabular">
              {clock(shown)}, {degrees(shown.temperature)}
            </strong>
            <span>{describe(shown.code).label}</span>
            <span>
              Yağış olasılığı <b className="tabular">{rainText(shown)}</b>
            </span>
          </Tooltip>
        )}
      </div>
      <div className={styles.ticks} aria-hidden="true">
        {hours.map((hour, i) => (
          <span key={hour.time}>
            {i % 3 === 1 && (
              <>
                <WeatherIcon scene={describe(hour.code).scene} night={hour.night} size={20} />
                <span className="tabular">{clock(hour)}</span>
              </>
            )}
          </span>
        ))}
      </div>
      <p className={`small muted ${styles.key}`}>
        {rainy ? (
          <>
            <i aria-hidden="true" /> Sütunlar yağış olasılığıdır, tam boyu yüzde 100.
          </>
        ) : (
          'Bu saatlerde yağış beklenmiyor.'
        )}
      </p>
      <DataTable
        title={title}
        head={['Sıcaklık', 'Hava', 'Yağış olasılığı']}
        rows={hours.map((hour) => ({
          label: clock(hour),
          cells: [degrees(hour.temperature), describe(hour.code).label, rainText(hour)],
        }))}
      />
    </figure>
  );
}

/**
 * `/yasam/hava`: seçilen yerin şimdiki havası, önündeki 24 saat ve yedi gün. Gün seçilince sahne ve
 * saatler o güne geçer. Servis kapalıysa sayfa hiçbir istek yapmaz, `ServiceGate` neyin gideceğini
 * yazar.
 *
 * “Bugün” burada gidilen yerin günüdür; saat farkı yüzünden cihazın gününden ayrı olabilir.
 */
import { useState } from 'react';
import { useStoredDocument } from '@/db/db';
import type { WeatherPlace } from '@/db/schema';
import { useRemote } from '@/db/services';
import { ServiceGate } from '@/features/outside/service-gate';
import { SourceLine } from '@/features/outside/source-line';
import { diffDays, formatDay, type DayKey } from '@/lib/dates';
import { formatNumber } from '@/lib/numbers';
import { useQuarterHour } from '@/lib/time';
import { Button } from '@/ui/button';
import { Loading, Section } from '@/ui/page';
import {
  conditionAt,
  degrees,
  describe,
  FORECAST_AGE,
  hourAt,
  hoursOf,
  loadForecast,
  placeQuery,
  type Forecast,
} from './forecast';
import { HourCurve } from './hour-curve';
import { PlaceSearch } from './place-search';
import { WeatherScene } from './scene';
import { WeatherIcon } from './weather-icon';
import styles from './weather-page.module.css';

function dayName(day: DayKey, today: DayKey): string {
  const diff = diffDays(today, day);
  if (diff === 0) return 'Bugün';
  return diff === 1 ? 'Yarın' : formatDay(day, 'weekday');
}

function Facts({ items }: { items: readonly (readonly [string, string | undefined])[] }) {
  return (
    <dl className={styles.facts}>
      {items.map(
        ([name, value]) =>
          value && (
            <div key={name}>
              <dt className="small muted">{name}</dt>
              <dd className="tabular">{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

function ForecastView({ forecast, now }: { forecast: Forecast; now: string }) {
  const today = now.slice(0, 10);
  const days = forecast.days.filter(({ day }) => day >= today);
  const [chosen, setChosen] = useState<DayKey | null>(null);
  // Gece yarısı geçince seçili gün listeden düşebilir; o zaman yine bugün görünür.
  const selected = days.find(({ day }) => day === chosen) ?? days[0];
  if (!selected) return <p>Eldeki tahminin süresi dolmuş. Bağlantın gelince yenilenir.</p>;

  const isToday = selected.day === today;
  const current = isToday ? conditionAt(forecast, now) : null;
  const { scene, label } = describe(current?.code ?? selected.code);
  const hours = hoursOf(forecast, selected.day, now);
  const name = dayName(selected.day, today);
  return (
    <>
      <div className={styles.now}>
        <div className={styles.summary}>
          <h3>{isToday ? (current ? 'Şu an' : 'Bugün') : formatDay(selected.day, 'long')}</h3>
          <p className={`numeral ${styles.degree}`}>
            {degrees(current?.temperature ?? selected.max)}
          </p>
          <p className={styles.label}>{label}</p>
          <Facts
            items={[
              ['En yüksek', degrees(selected.max)],
              ['En düşük', degrees(selected.min)],
              ['Hissedilen', current?.feels === undefined ? undefined : degrees(current.feels)],
              [
                'Rüzgâr',
                current?.wind === undefined ? undefined : `${formatNumber(current.wind, 0)} km/sa`,
              ],
              ['Nem', current?.humidity === undefined ? undefined : `%${current.humidity}`],
              ['Yağış olasılığı', `%${selected.rain}`],
              ['Gündoğumu', selected.sunrise],
              ['Günbatımı', selected.sunset],
            ]}
          />
        </div>
        <WeatherScene scene={scene} night={current?.night ?? false} />
      </div>
      <ul className={styles.days}>
        {days.map(({ day, code, max, min, rain }) => {
          const sky = describe(code);
          return (
            <li key={day}>
              <button
                type="button"
                aria-pressed={day === selected.day}
                onClick={() => setChosen(day)}
              >
                <strong>{dayName(day, today)}</strong>
                <WeatherIcon scene={sky.scene} size={28} />
                <span className={styles.sky}>{sky.label}</span>
                <span className="tabular">
                  <span className="sr-only">En yüksek </span>
                  {degrees(max)} <span className="sr-only">en düşük </span>
                  <span className="muted">{degrees(min)}</span>
                </span>
                <span className="small muted tabular">
                  <span className="sr-only">yağış olasılığı </span>%{rain}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {hours.length > 1 && (
        <Section title={isToday ? 'Önündeki 24 saat' : `${name}, saat saat`}>
          <HourCurve key={selected.day} title="Saat saat hava" hours={hours} />
        </Section>
      )}
    </>
  );
}

function PlaceWeather({ place }: { place: WeatherPlace }) {
  const [searching, setSearching] = useState(false);
  const quarter = useQuarterHour();
  const remote = useRemote('weather', placeQuery(place), loadForecast, FORECAST_AGE);
  const { value, loading } = remote;
  return (
    <Section
      title={[place.name, place.region].filter(Boolean).join(', ')}
      className={styles.page}
      actions={
        <Button size="s" aria-expanded={searching} onClick={() => setSearching(!searching)}>
          {searching ? 'Vazgeç' : 'Yeri değiştir'}
        </Button>
      }
    >
      {searching && <PlaceSearch onDone={() => setSearching(false)} />}
      {value && <ForecastView forecast={value} now={hourAt(quarter, value.offset)} />}
      {!value && loading && <Loading label="Hava alınıyor" />}
      <SourceLine name="weather" remote={remote} />
    </Section>
  );
}

export function WeatherPage() {
  const place = useStoredDocument('weatherPlace');
  return (
    <ServiceGate name="weather">
      {place ? <PlaceWeather key={placeQuery(place)} place={place} /> : <PlaceSearch />}
    </ServiceGate>
  );
}

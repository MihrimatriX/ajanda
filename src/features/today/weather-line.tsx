/**
 * Bugün’deki tek satırlık hava. Servis kapalıysa ya da yer seçilmediyse hiç çizilmez; açması için
 * kimse dürtülmez. Bağlantı yoksa eldeki tahminin bu saati görünür, o da yoksa satır gizlenir.
 */
import { Link } from 'react-router';
import { useStoredDocument } from '@/db/db';
import type { WeatherPlace } from '@/db/schema';
import { useRemote, useServices } from '@/db/services';
import {
  conditionAt,
  degrees,
  describe,
  FORECAST_AGE,
  hourAt,
  loadForecast,
  placeQuery,
} from '@/features/life/weather/forecast';
import { WeatherIcon } from '@/features/life/weather/weather-icon';
import { useQuarterHour } from '@/lib/time';
import styles from './weather-line.module.css';

function Line({ place }: { place: WeatherPlace }) {
  const quarter = useQuarterHour();
  const { value } = useRemote('weather', placeQuery(place), loadForecast, FORECAST_AGE);
  const now = value && hourAt(quarter, value.offset);
  const current = value && now && conditionAt(value, now);
  if (!current) return null;
  const { scene, label } = describe(current.code);
  const today = value.days.find(({ day }) => now.startsWith(day));
  return (
    <Link to="/yasam/hava" className={styles.line}>
      <WeatherIcon scene={scene} night={current.night} size={28} />
      <span>
        <strong className="tabular">
          {place.name} {degrees(current.temperature)}
        </strong>
        <br />
        <span className="small muted">
          {label}
          {today && `, en çok ${degrees(today.max)}, en az ${degrees(today.min)}`}
        </span>
      </span>
    </Link>
  );
}

export function WeatherLine() {
  const place = useStoredDocument('weatherPlace');
  const { weather } = useServices();
  return weather && place ? <Line place={place} /> : null;
}

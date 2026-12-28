/**
 * Hava durumunun verisi: Open-Meteo'dan okuma, yer arama, hava kodlarının karşılıkları ve saat
 * seçimi. Ekranı çizen dosyalar buradan yalnız hazır değer alır.
 *
 * Saatler gidilen yerin saatidir ve ek bilgi olmadan gelir (“2026-12-28T14:00”). `Date` ile
 * çevrilmezler: tarayıcı onları kendi saat dilimine göre okur, başka ülkenin havası kayardı.
 */
import { z } from 'zod';
import type { WeatherPlace } from '@/db/schema';
import type { DayKey } from '@/lib/dates';
import { fetchJson } from '@/lib/remote';

/** Sahne: hava kodlarının çizimde ayrılan yedi hâli. */
export type Scene = 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'thunder';

/** Dünya Meteoroloji Örgütü'nün hava kodları; Open-Meteo'nun kullandıkları. */
const codes: Record<number, [Scene, string]> = {
  0: ['clear', 'Açık'],
  1: ['partly', 'Az bulutlu'],
  2: ['partly', 'Parçalı bulutlu'],
  3: ['cloudy', 'Kapalı'],
  45: ['fog', 'Sisli'],
  48: ['fog', 'Kırağılı sis'],
  51: ['rain', 'Hafif çisenti'],
  53: ['rain', 'Çisenti'],
  55: ['rain', 'Yoğun çisenti'],
  56: ['rain', 'Donan çisenti'],
  57: ['rain', 'Yoğun donan çisenti'],
  61: ['rain', 'Hafif yağmur'],
  63: ['rain', 'Yağmur'],
  65: ['rain', 'Kuvvetli yağmur'],
  66: ['rain', 'Donan yağmur'],
  67: ['rain', 'Kuvvetli donan yağmur'],
  71: ['snow', 'Hafif kar'],
  73: ['snow', 'Kar'],
  75: ['snow', 'Yoğun kar'],
  77: ['snow', 'Kar taneleri'],
  80: ['rain', 'Hafif sağanak'],
  81: ['rain', 'Sağanak'],
  82: ['rain', 'Şiddetli sağanak'],
  85: ['snow', 'Hafif kar sağanağı'],
  86: ['snow', 'Kar sağanağı'],
  95: ['thunder', 'Gök gürültülü yağış'],
  96: ['thunder', 'Dolulu fırtına'],
  97: ['thunder', 'Şiddetli fırtına'],
  99: ['thunder', 'Şiddetli dolu fırtınası'],
};

export function describe(code: number): { scene: Scene; label: string } {
  const [scene, label] = codes[code] ?? ['cloudy', 'Bilinmeyen hava'];
  return { scene, label };
}

const numbers = z.array(z.number().nullable());
const forecastSchema = z.object({
  utc_offset_seconds: z.number(),
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    relative_humidity_2m: z.number(),
    weather_code: z.number(),
    wind_speed_10m: z.number(),
    is_day: z.number(),
  }),
  hourly: z.object({
    time: z.array(z.string()),
    temperature_2m: numbers,
    precipitation_probability: numbers,
    weather_code: numbers,
    is_day: numbers,
  }),
  daily: z.object({
    time: z.array(z.string()),
    weather_code: numbers,
    temperature_2m_max: numbers,
    temperature_2m_min: numbers,
    precipitation_probability_max: numbers,
    sunrise: z.array(z.string()),
    sunset: z.array(z.string()),
  }),
});

export interface Hour {
  /** “2026-12-28T14:00”, gidilen yerin saatiyle. */
  time: string;
  temperature: number;
  /** Yağış olasılığı, yüzde. */
  rain: number;
  code: number;
  night: boolean;
}

export interface Day {
  day: DayKey;
  code: number;
  max: number;
  min: number;
  rain: number;
  sunrise: string;
  sunset: string;
}

export interface Forecast {
  /** Yerin saati ile evrensel saat arasındaki fark, saniye. */
  offset: number;
  /** Ölçülen hava; `time` ölçümün saati. Yağış olasılığı ölçülmez, o yüzden yoktur. */
  now: Omit<Hour, 'rain'> & { feels: number; humidity: number; wind: number };
  hours: Hour[];
  days: Day[];
}

/** Sütun sütun gelen yanıtı satırlara çevirir. Sıcaklığı eksik saat ve gün atılır. */
export function toForecast(answer: z.output<typeof forecastSchema>): Forecast {
  const { current, hourly, daily } = answer;
  return {
    offset: answer.utc_offset_seconds,
    now: {
      time: current.time,
      temperature: current.temperature_2m,
      feels: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      wind: current.wind_speed_10m,
      code: current.weather_code,
      night: current.is_day === 0,
    },
    hours: hourly.time.flatMap((time, i) => {
      const temperature = hourly.temperature_2m[i] ?? null;
      if (temperature === null) return [];
      return {
        time,
        temperature,
        rain: hourly.precipitation_probability[i] ?? 0,
        code: hourly.weather_code[i] ?? 3,
        night: hourly.is_day[i] === 0,
      };
    }),
    days: daily.time.flatMap((day, i) => {
      const [max, min] = [daily.temperature_2m_max[i] ?? null, daily.temperature_2m_min[i] ?? null];
      if (max === null || min === null) return [];
      return {
        day,
        max,
        min,
        code: daily.weather_code[i] ?? 3,
        rain: daily.precipitation_probability_max[i] ?? 0,
        sunrise: daily.sunrise[i]?.slice(11, 16) ?? '',
        sunset: daily.sunset[i]?.slice(11, 16) ?? '',
      };
    }),
  };
}

/** Önbelleğin ve isteğin anahtarı. İki basamak yaklaşık bir kilometredir; tam yer gitmez. */
export const placeQuery = ({ latitude, longitude }: WeatherPlace): string =>
  `${latitude.toFixed(2)},${longitude.toFixed(2)}`;

export async function loadForecast(query: string): Promise<Forecast> {
  const [latitude = '', longitude = ''] = query.split(',');
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude,
    longitude,
    current:
      'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day',
    hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
    timezone: 'auto',
    forecast_days: '7',
  }).toString();
  return toForecast(await fetchJson(url, forecastSchema));
}

/** Yarım saatten eski hava yenilenir; servis de saatte birkaç kez güncellenir. */
export const FORECAST_AGE = 30 * 60_000;

const placesSchema = z.object({
  // Sonuç yoksa alan hiç gelmez.
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country: z.string().optional(),
        admin1: z.string().optional(),
      }),
    )
    .default([]),
});

export async function searchPlaces(name: string): Promise<(WeatherPlace & { id: number })[]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search = new URLSearchParams({ name, count: '6', language: 'tr', format: 'json' }).toString();
  const { results } = await fetchJson(url, placesSchema);
  return results.map(({ id, name: place, latitude, longitude, country, admin1 }) => ({
    id,
    name: place,
    // “İzmir, İzmir, Türkiye” yazmasın.
    region: [admin1 === place ? undefined : admin1, country].filter(Boolean).join(', '),
    latitude,
    longitude,
  }));
}

/** Verilen anda, gidilen yerde hangi saatin içindeyiz: “2026-12-28T14:00”. */
export const hourAt = (at: number, offset: number): string =>
  `${new Date(at + offset * 1000).toISOString().slice(0, 13)}:00`;

/** Bugün için şimdiden sonraki 24 saat, başka gün için o günün saatleri. */
export function hoursOf({ hours }: Forecast, day: DayKey, now: string): Hour[] {
  if (day !== now.slice(0, 10)) return hours.filter(({ time }) => time.startsWith(day));
  const start = hours.findIndex(({ time }) => time >= now);
  return start === -1 ? [] : hours.slice(start, start + 24);
}

/**
 * Şimdiki hava. Ölçüm bu saatinse odur; yanıt eskidiyse aynı saatin tahmini kullanılır, sabahki
 * ölçüm akşam “şu an” diye gösterilmez. Tahmin de bitmişse `null`.
 */
export function conditionAt(
  forecast: Forecast,
  now: string,
): (Omit<Hour, 'rain'> & Partial<Forecast['now']>) | null {
  if (forecast.now.time.slice(0, 13) === now.slice(0, 13)) return forecast.now;
  return forecast.hours.find(({ time }) => time === now) ?? null;
}

export const degrees = (value: number): string => {
  // −0,4 “-0” diye yazılmasın.
  const rounded = Math.round(value) || 0;
  return `${rounded < 0 ? '−' : ''}${Math.abs(rounded)}°`;
};

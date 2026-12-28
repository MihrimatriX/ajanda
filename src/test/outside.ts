/**
 * Dış servislerin sahte yanıtları. Biçimleri servislerin belgelerinden alındı; değerler uydurmadır.
 * Testler gerçek servislere gitmez: ağ yoksa da geçer, kimsenin istek hakkını harcamaz.
 */
import { vi } from 'vitest';
import { addDays, type DayKey } from '@/lib/dates';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Open-Meteo'nun yanıtı: yedi gün, saat saat. Sıcaklık öğleden sonra yükselir; üçüncü gün yağmurlu,
 * dördüncü karlıdır. `offset`, yerin evrensel saate farkı.
 */
export function forecastAnswer(today: DayKey, now: string, offset: number) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const codes = [2, 3, 63, 73, 45, 0, 95];
  const highs = [14, 12, 9, 1, 3, 8, 11];
  const hours = days.flatMap((day, d) =>
    Array.from({ length: 24 }, (_, h) => ({
      time: `${day}T${pad(h)}:00`,
      temperature:
        Math.round(((highs[d] ?? 0) - 3 + 3 * Math.cos(((h - 15) / 24) * 2 * Math.PI)) * 10) / 10,
      rain: d === 2 ? 70 : d === 0 && h > 18 ? 35 : 0,
      code: codes[d] ?? 0,
      day: h >= 8 && h < 18 ? 1 : 0,
    })),
  );
  return {
    latitude: 38.42,
    longitude: 27.14,
    utc_offset_seconds: offset,
    timezone: 'Europe/Istanbul',
    current: {
      time: now,
      interval: 900,
      temperature_2m: 13.6,
      apparent_temperature: 11.2,
      relative_humidity_2m: 64,
      weather_code: 2,
      wind_speed_10m: 17.4,
      is_day: 1,
    },
    hourly: {
      time: hours.map(({ time }) => time),
      temperature_2m: hours.map(({ temperature }) => temperature),
      precipitation_probability: hours.map(({ rain }) => rain),
      weather_code: hours.map(({ code }) => code),
      is_day: hours.map(({ day }) => day),
    },
    daily: {
      time: days,
      weather_code: codes,
      temperature_2m_max: highs,
      temperature_2m_min: highs.map((high) => high - 6),
      precipitation_probability_max: [35, 10, 70, 60, 5, 0, 80],
      sunrise: days.map((day) => `${day}T08:26`),
      sunset: days.map((day) => `${day}T17:58`),
    },
  };
}

export const placesAnswer = {
  results: [
    {
      id: 311_046,
      name: 'İzmir',
      latitude: 38.41273,
      longitude: 27.13838,
      country: 'Türkiye',
      admin1: 'İzmir',
    },
    {
      id: 1,
      name: 'İzmirköy',
      latitude: 40.1,
      longitude: 28.2,
      country: 'Türkiye',
      admin1: 'Bursa',
    },
  ],
};

export const githubUser = {
  login: 'ornek-hesap',
  name: 'Örnek Hesap',
  bio: 'Küçük araçlar yazar.',
  location: 'İzmir',
  avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4',
  html_url: 'https://github.com/ornek-hesap',
  public_repos: 4,
  followers: 12,
  created_at: '2019-03-04T10:00:00Z',
};

const repo = (id: number, name: string, part: object = {}) => ({
  id,
  name,
  description: null,
  html_url: `https://github.com/ornek-hesap/${name}`,
  language: 'TypeScript',
  stargazers_count: 0,
  fork: false,
  archived: false,
  created_at: '2022-01-10T10:00:00Z',
  pushed_at: '2026-11-02T10:00:00Z',
  ...part,
});

export const githubRepos = [
  repo(1, 'defterim', { description: 'Çevrimdışı çalışan not defteri', stargazers_count: 41 }),
  repo(2, 'stok-api', {
    description: 'Küçük dükkânlar için stok servisi',
    language: 'C#',
    pushed_at: '2025-06-02T10:00:00Z',
  }),
  repo(3, 'nokta-dosyalari', { language: null, archived: true }),
  repo(4, 'react', { description: 'Kopya', fork: true, language: 'JavaScript' }),
];

/** Adreste geçen ilk parçanın yanıtını verir. İşlev verilirse her istekte yeniden çağrılır. */
export function mockServices(answers: Record<string, unknown>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = input instanceof Request ? input.url : String(input);
    const key = Object.keys(answers).find((part) => url.includes(part));
    if (key === undefined) throw new TypeError(`Beklenmeyen istek: ${url}`);
    const answer = answers[key];
    const value: unknown = typeof answer === 'function' ? answer() : answer;
    return value instanceof Response ? value : Response.json(value);
  });
}

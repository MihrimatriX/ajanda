import { describe, expect, it } from 'vitest';
import { forecastAnswer, mockServices, placesAnswer } from '@/test/outside';
import {
  conditionAt,
  degrees,
  describe as describeCode,
  hourAt,
  hoursOf,
  loadForecast,
  placeQuery,
  searchPlaces,
} from './forecast';

const today = '2026-12-28';
const answer = forecastAnswer(today, `${today}T14:15`, 10_800);
const load = () => {
  mockServices({ 'api.open-meteo.com': answer });
  return loadForecast('38.41,27.14');
};

describe('hava durumu', () => {
  it('yerin saatini cihazın saatine bakmadan bulur; buçuklu saat farkında da', () => {
    const at = Date.UTC(2026, 11, 28, 22, 45);
    expect(hourAt(at, 10_800)).toBe('2026-12-29T01:00');
    expect(hourAt(at, -18_000)).toBe('2026-12-28T17:00');
    expect(hourAt(at, 19_800)).toBe('2026-12-29T04:00');
  });

  it('sütun sütun gelen yanıtı saat ve gün satırlarına çevirir, eksiği atar', async () => {
    const forecast = await load();
    expect(forecast.days).toHaveLength(7);
    expect(forecast.days[0]).toEqual({
      day: today,
      code: 2,
      max: 14,
      min: 8,
      rain: 35,
      sunrise: '08:26',
      sunset: '17:58',
    });
    expect(forecast.hours).toHaveLength(168);

    const broken = structuredClone(answer);
    Object.assign(broken.hourly.temperature_2m, { 3: null });
    mockServices({ 'api.open-meteo.com': broken });
    expect((await loadForecast('1,2')).hours).toHaveLength(167);
  });

  it('bugün için şimdiden sonraki 24 saati, başka gün için o günü verir', async () => {
    const forecast = await load();
    const next = hoursOf(forecast, today, `${today}T14:00`);
    expect(next).toHaveLength(24);
    expect(next[0]?.time).toBe(`${today}T14:00`);
    expect(next.at(-1)?.time).toBe('2026-12-29T13:00');
    expect(hoursOf(forecast, '2026-12-30', `${today}T14:00`)[0]?.time).toBe('2026-12-30T00:00');
    expect(hoursOf(forecast, '2027-01-20', '2027-01-20T10:00')).toEqual([]);
  });

  it('eski ölçümü “şu an” diye göstermez, o saatin tahminine geçer', async () => {
    const forecast = await load();
    expect(conditionAt(forecast, `${today}T14:00`)).toMatchObject({
      temperature: 13.6,
      wind: 17.4,
    });
    const evening = conditionAt(forecast, `${today}T20:00`);
    expect(evening).toMatchObject({ time: `${today}T20:00`, night: true });
    expect(evening?.wind).toBeUndefined();
    expect(conditionAt(forecast, '2027-01-20T10:00')).toBeNull();
  });

  it('servise tam konum yerine yaklaşık bir kilometrelik yer gider', async () => {
    expect(placeQuery({ name: 'İzmir', region: '', latitude: 38.41273, longitude: 27.13838 })).toBe(
      '38.41,27.14',
    );
  });

  it('yer ararken bölgeyi yazar, aynı adı iki kez yazmaz; sonuç yoksa boş liste verir', async () => {
    mockServices({ 'geocoding-api.open-meteo.com': placesAnswer });
    expect((await searchPlaces('izmir')).map(({ region }) => region)).toEqual([
      'Türkiye',
      'Bursa, Türkiye',
    ]);
    mockServices({ 'geocoding-api.open-meteo.com': { generationtime_ms: 0.4 } });
    expect(await searchPlaces('zzz')).toEqual([]);
  });

  it('dereceyi yuvarlar, eksi sıfır yazmaz; tanımadığı koda takılmaz', () => {
    expect([13.6, -0.4, -3.5, 0].map(degrees)).toEqual(['14°', '0°', '−3°', '0°']);
    expect(describeCode(63)).toEqual({ scene: 'rain', label: 'Yağmur' });
    expect(describeCode(1234).scene).toBe('cloudy');
  });
});

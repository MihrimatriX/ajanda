import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  ageOn,
  dayOfYear,
  daysInYear,
  diffDays,
  formatDuration,
  formatMinutes,
  isDayKey,
  isMonthKey,
  isoWeek,
  parseTurkishDate,
  relativeDay,
  weekDays,
  weekdayIndex,
} from './dates';

describe('gün aritmetiği', () => {
  it('ay ve yıl sınırını, artık yılı geçer', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(diffDays('2026-12-28', '2027-01-04')).toBe(7);
  });

  it('yaz saatine geçilen günde gün atlamaz', () => {
    // Avrupa'da saatler 29 Mart 2026'da ileri alındı; yerel saatle toplansa sonuç kayardı.
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2);
  });

  it('haftayı pazartesiden başlatır', () => {
    expect(weekdayIndex('2026-12-28')).toBe(0);
    expect(weekDays('2027-01-03')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });

  it('ayları yıl aşırı toplar', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-05', -17)).toBe('2024-12');
  });

  it('yılın gününü ve ISO haftasını bulur', () => {
    expect(dayOfYear('2026-12-28')).toBe(362);
    expect(daysInYear('2028-06-01')).toBe(366);
    // 2026'da 53 hafta var; 1 Ocak 2027 hâlâ 53. haftada.
    expect(isoWeek('2026-12-28')).toBe(53);
    expect(isoWeek('2027-01-01')).toBe(53);
    expect(isoWeek('2027-01-04')).toBe(1);
  });
});

describe('okuma ve yazma', () => {
  it('olmayan tarihi kabul etmez', () => {
    expect(isDayKey('2026-02-30')).toBe(false);
    expect(isDayKey('2026-2-3')).toBe(false);
    expect(isDayKey('')).toBe(false);
    expect(isMonthKey('2026-13')).toBe(false);
    expect(isMonthKey('2026-12')).toBe(true);
  });

  it('Türkçe yazılmış tarihi okur', () => {
    expect(parseTurkishDate('12.05.1994')).toBe('1994-05-12');
    expect(parseTurkishDate(' 2/1/2000 ')).toBe('2000-01-02');
    expect(parseTurkishDate('1994-05-12')).toBe('1994-05-12');
    expect(parseTurkishDate('31.02.2000')).toBeNull();
    expect(parseTurkishDate('mayıs')).toBeNull();
  });

  it('yakın günleri sözle söyler', () => {
    const today = '2026-12-28';
    expect(relativeDay('2026-12-28', today)).toBe('bugün');
    expect(relativeDay('2026-12-29', today)).toBe('yarın');
    expect(relativeDay('2026-12-27', today)).toBe('dün');
    expect(relativeDay('2027-01-07', today)).toBe('10 gün sonra');
    expect(relativeDay('2026-12-18', today)).toBe('10 gün önce');
    expect(relativeDay('2027-05-19', today)).toBe('19 Mayıs 2027');
  });

  it('süreleri yazar', () => {
    expect(formatDuration(1500)).toBe('25:00');
    expect(formatDuration(59.2)).toBe('01:00');
    expect(formatDuration(-3)).toBe('00:00');
    expect(formatMinutes(45)).toBe('45 dk');
    expect(formatMinutes(120)).toBe('2 sa');
    // Önce yuvarlanır; yoksa “1 sa 60 dk” çıkardı.
    expect(formatMinutes(119.7)).toBe('2 sa');
  });
});

describe('yaş', () => {
  it('yıl, ay ve günü birlikte verir', () => {
    expect(ageOn('1994-05-12', '2026-12-28')).toMatchObject({ years: 32, months: 7, days: 16 });
  });

  it('doğum gününde sıfır gün kalır', () => {
    expect(ageOn('1994-12-28', '2026-12-28')).toMatchObject({
      years: 32,
      months: 0,
      days: 0,
      nextBirthdayIn: 0,
    });
  });

  it('29 Şubat doğumlu artık yıl dışında 1 Mart’ta yaş alır', () => {
    expect(ageOn('2000-02-29', '2027-02-28')?.years).toBe(26);
    expect(ageOn('2000-02-29', '2027-03-01')?.years).toBe(27);
  });

  it('gelecekteki doğum tarihine yaş vermez', () => {
    expect(ageOn('2030-01-01', '2026-12-28')).toBeNull();
  });
});

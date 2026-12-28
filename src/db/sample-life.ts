/**
 * Yaşam bölümünün örnekleri: tarifler, antrenman programları ve son haftaların antrenmanları.
 * sample.ts bunları öbür örneklerle birlikte yükler; kimlikler aynı `ornek-` ile başlar.
 */
import type { DayKey } from '@/lib/dates';
import type { Backup } from './backup';

export function sampleLife(
  _today: DayKey,
): Pick<Backup['tables'], 'recipes' | 'programs' | 'workouts'> {
  return { recipes: [], programs: [], workouts: [] };
}

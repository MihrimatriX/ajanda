/**
 * Mola bölümünün örnekleri: oyun sonuçları, bir test ve bir hikâye. sample.ts bunları öbür
 * örneklerle birlikte yükler; kimlikler aynı `ornek-` ile başlar.
 */
import type { DayKey } from '@/lib/dates';
import type { Backup } from './backup';

export function samplePlay(
  _today: DayKey,
): Pick<Backup['tables'], 'plays' | 'quizzes' | 'stories' | 'storySaves'> {
  return { plays: [], quizzes: [], stories: [], storySaves: [] };
}

/**
 * Mola'daki oyunların sonuçları: `plays` tablosu. Her bitmiş oyun bir satırdır; sayılar ve en iyi
 * sonuç saklanmaz, satırlardan hesaplanır.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { Game, Play } from '@/db/schema';
import { toDayKey } from '@/lib/dates';
import { newId } from '@/lib/random';
import { toast } from '@/ui/toast';

export interface Stats {
  count: number;
  wins: number;
  losses: number;
  draws: number;
  /** En yüksek puan; puanı olmayan oyunda ya da hiç oynanmadıysa `null`. */
  best: number | null;
  /** Son oynanan. */
  last: Play | null;
}

/** Satırlardan özet. Sırasız gelebilir. */
export function statsOf(plays: readonly Play[]): Stats {
  const stats: Stats = { count: 0, wins: 0, losses: 0, draws: 0, best: null, last: null };
  for (const play of plays) {
    stats.count += 1;
    if (play.outcome === 'win') stats.wins += 1;
    if (play.outcome === 'loss') stats.losses += 1;
    if (play.outcome === 'draw') stats.draws += 1;
    if (play.score !== null) stats.best = Math.max(stats.best ?? play.score, play.score);
    if (!stats.last || play.playedAt > stats.last.playedAt) stats.last = play;
  }
  return stats;
}

export const usePlays = (game: Game): Play[] =>
  useSuspendingLiveQuery(
    () => db.plays.where('game').equals(game).sortBy('playedAt'),
    ['plays', game],
  );

export const useStats = (game: Game): Stats => statsOf(usePlays(game));

/** Bitmiş oyunu yazar. Oyun bitince bir kez, olay işleyicisinden çağrılır; çizimden değil. */
export function addPlay(
  game: Game,
  result: Partial<Pick<Play, 'outcome' | 'score' | 'detail'>>,
): Promise<unknown> {
  const now = new Date();
  return db.plays.add({
    id: newId(),
    game,
    day: toDayKey(now),
    playedAt: now.getTime(),
    outcome: null,
    score: null,
    detail: '',
    ...result,
  });
}

/** Bir oyunun bütün sonuçlarını siler; geri alınabilir. */
export async function clearPlays(game: Game): Promise<void> {
  const plays = await db.plays.where('game').equals(game).toArray();
  await db.plays.bulkDelete(plays.map(({ id }) => id));
  toast('Sonuçlar silindi.', () => db.plays.bulkPut(plays));
}

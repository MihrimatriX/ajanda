import { expect, it } from 'vitest';
import type { Play } from '@/db/schema';
import { statsOf } from './plays';

const play = (playedAt: number, change: Partial<Play>): Play => ({
  id: String(playedAt),
  game: 'dino',
  day: '2026-12-28',
  playedAt,
  outcome: null,
  score: null,
  detail: '',
  ...change,
});

it('özet, sırasız satırlardan da doğru çıkar', () => {
  const last = play(3, { outcome: 'draw' });
  expect(
    statsOf([
      play(2, { outcome: 'loss', score: -4 }),
      last,
      play(1, { outcome: 'win', score: -9 }),
    ]),
  ).toEqual({ count: 3, wins: 1, losses: 1, draws: 1, best: -4, last });
  expect(statsOf([])).toMatchObject({ count: 0, best: null, last: null });
});

/**
 * Taş, kâğıt, makasın kuralları. Kim kimi yener sorusunun tek kaynağı `beats` tablosudur; yanındaki
 * söz de ekrana oradan gelir. Tabloya satır ekleyerek oyuna yeni nesne katılabilir, geri kalan kod
 * değişmez.
 */
import { randomInt } from '@/lib/random';

export const moves = ['rock', 'paper', 'scissors'] as const;
export type Move = (typeof moves)[number];
export type Outcome = 'win' | 'loss' | 'draw';
export type Rival = 'chance' | 'predictor';
type Int = (max: number) => number;

export const beats: Readonly<Record<Move, Partial<Record<Move, string>>>> = {
  rock: { scissors: 'Taş makası kırar.' },
  paper: { rock: 'Kâğıt taşı sarar.' },
  scissors: { paper: 'Makas kâğıdı keser.' },
};

export function compare(mine: Move, theirs: Move): Outcome {
  if (beats[mine][theirs]) return 'win';
  return beats[theirs][mine] ? 'loss' : 'draw';
}

export interface Round {
  mine: Move;
  theirs: Move;
  outcome: Outcome;
}

export interface Match {
  rival: Rival;
  /** Maçı kazanmak için alınması gereken el. */
  target: number;
  rounds: readonly Round[];
  /** Oyuncunun bu sayfadaki bütün hamleleri. Maç bitince silinmez; Tahminci bundan öğrenir. */
  memory: readonly Move[];
}

export const scoreOf = ({ rounds }: Pick<Match, 'rounds'>) => ({
  mine: rounds.filter(({ outcome }) => outcome === 'win').length,
  theirs: rounds.filter(({ outcome }) => outcome === 'loss').length,
});

/** Bitmiş maçın sonucu, sürüyorsa `null`. Berabere el sayılmadığı için maç berabere bitmez. */
export function resultOf(match: Match): 'win' | 'loss' | null {
  const { mine, theirs } = scoreOf(match);
  if (mine >= match.target) return 'win';
  return theirs >= match.target ? 'loss' : null;
}

export function playRound(match: Match, mine: Move, theirs: Move): Match {
  if (resultOf(match)) return match;
  return {
    ...match,
    rounds: [...match.rounds, { mine, theirs, outcome: compare(mine, theirs) }],
    memory: [...match.memory, mine],
  };
}

const any = <T>(items: readonly [T, ...T[]] | readonly T[], int: Int): T => {
  const item = items[int(items.length)];
  if (item === undefined) throw new RangeError('Boş listeden seçim yapılamaz');
  return item;
};

/**
 * Oyuncunun sıradaki hamlesi için tahmin: son hamlesinden sonra şimdiye kadar en çok ne oynadı?
 * O hamlenin ardından hiç oynamadıysa genel olarak en çok oynadığı. Eşitlikte rastgele.
 */
export function predict(memory: readonly Move[], int: Int = randomInt): Move {
  const last = memory.at(-1);
  const followers = memory.filter((_, i) => i > 0 && memory[i - 1] === last);
  const pool = followers.length > 0 ? followers : memory;
  const counts = moves.map((move) => pool.filter((played) => played === move).length);
  const most = Math.max(...counts);
  return any(
    moves.filter((_, i) => counts[i] === most),
    int,
  );
}

/** Rakibin hamlesi. `memory`de oyuncunun o anki hamlesi olmamalı: rakip onu göremez. */
export function rivalMove(rival: Rival, memory: readonly Move[], int: Int = randomInt): Move {
  if (rival === 'chance') return any(moves, int);
  const expected = predict(memory, int);
  return any(
    moves.filter((move) => compare(move, expected) === 'win'),
    int,
  );
}

/**
 * Rakibin hamle seçimi: alfa-beta araması. Worker'da çalışır (worker.ts), Worker yoksa doğrudan
 * çağrılır (think.ts); testler de doğrudan çağırır.
 *
 * Hazır bir satranç motoru konmadı: en bilineninin GPL lisansı uygulamayı da bağlardı. Bu arama bir
 * kulüp oyuncusunu yenmez, günlük bir molada karşında durur.
 */
import type { Documents } from '@/db/schema';
import { randomInt } from '@/lib/random';
import {
  BISHOP,
  KING,
  KNIGHT,
  PAWN,
  QUEEN,
  ROOK,
  SearchBoard,
  fromOf,
  letterOf,
  promotionOf,
  squareName,
  toOf,
  type PackedMove,
} from './search-board';

export type Level = Documents['chess']['level'];

export interface Question {
  fen: string;
  level: Level;
  /** Oyunda görülmüş konumlar; rakip öndeyken aynı yere dönüp oyunu berabere bırakmasın. */
  seen: readonly string[];
}

export interface Choice {
  from: string;
  to: string;
  promotion?: string;
}

/**
 * `depth` kaç hamle ileri bakılacağı, `margin` en iyi hamleden kaç puan geride kalanın da seçilebileceği
 * (piyon 100 puandır). `slip`: Kolay'da on hamlenin üçünde sınır genişler, rakip dalgın oynar.
 */
const settings: Record<Level, { depth: number; margin: number; slip?: number }> = {
  easy: { depth: 1, margin: 50, slip: 260 },
  medium: { depth: 2, margin: 20 },
  hard: { depth: 20, margin: 6 },
};
const SLIP_PERCENT = 30;
/** Zor'da derinliği süre belirler. */
const THINK_MS = 1200;

const MATE = 100_000;
/** Bundan büyük puan “mat bulundu” demektir. */
const MATE_FOUND = MATE - 1000;
const MAX_PLY = 40;
const values = [0, 100, 320, 330, 500, 900, 0];

/**
 * Taşın karesine göre değeri, beyazın gözünden. Hazır tablolar yerine kural olarak yazıldı: ortaya yakın
 * at ve fil, ilerlemiş piyon, köşeye çekilmiş şah iyidir.
 */
function squareValue(kind: number, file: number, rank: number, endgame: boolean): number {
  // 0 kenarda, 3 ortada.
  const fromSide = Math.min(file, 7 - file);
  const centre = fromSide + Math.min(rank, 7 - rank);
  switch (kind) {
    case PAWN:
      if (rank === 1) return fromSide === 3 ? -18 : 4;
      return (rank - 1) * (rank - 1) * 3 + (fromSide === 3 ? 14 : fromSide * 3) - 4;
    case KNIGHT:
      return centre * 9 - 32;
    case BISHOP:
      return centre * 5 - 14 - (rank === 0 ? 8 : 0);
    case ROOK:
      return (rank === 6 ? 16 : 0) + fromSide * 2;
    case QUEEN:
      return centre * 2 - (rank === 0 ? 0 : 4);
    default:
      if (endgame) return centre * 9 - 25;
      // Rok yapılmış köşe iyi, ortada beklemek kötüdür; öne çıkmak daha kötü.
      return -rank * 22 + (file === 6 || file === 2 ? 26 : fromSide * -6);
  }
}

const table = (kind: number, endgame = false) =>
  Int16Array.from({ length: 128 }, (_, i) => squareValue(kind, i & 7, i >> 4, endgame));
const tables = [0, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING].map((kind) => table(kind));
const kingEndgame = table(KING, true);
/** Tahtadaki taşların toplamı; şah, taşlar azaldıkça köşeden ortaya gelmelidir. */
const weights = [0, 0, 1, 1, 2, 4, 0];
const FULL = 24;

/** Konumun puanı, sırası gelenin gözünden. */
function evaluate(board: SearchBoard): number {
  let score = 0;
  let weight = 0;
  let whiteKing = 0;
  let blackKing = 0;
  for (let index = 0; index < 128; index += 1) {
    if (index & 0x88) {
      index += 7;
      continue;
    }
    const piece = board.at(index);
    if (piece === 0) continue;
    const kind = Math.abs(piece);
    if (kind === KING) {
      if (piece > 0) whiteKing = index;
      else blackKing = index ^ 0x70;
      continue;
    }
    weight += weights[kind] ?? 0;
    // Siyahın karesi yatay eksende aynalanır; iki taraf aynı tabloyu kullanır.
    if (piece > 0) score += (values[kind] ?? 0) + (tables[kind]?.[index] ?? 0);
    else score -= (values[kind] ?? 0) + (tables[kind]?.[index ^ 0x70] ?? 0);
  }
  const middle = Math.min(FULL, weight) / FULL;
  const king = (index: number) =>
    (tables[KING]?.[index] ?? 0) * middle + (kingEndgame[index] ?? 0) * (1 - middle);
  score += Math.round(king(whiteKing) - king(blackKing));
  return score * board.side;
}

interface Scored {
  move: PackedMove;
  score: number;
}

/** Süre dolunca aramanın içinden tek adımda çıkmak için. */
class OutOfTime extends Error {}

class Search {
  private nodes = 0;
  /** Budama yaptıran sakin hamleler; kardeş konumlarda önce onlar denenir. */
  private readonly killers: PackedMove[] = [];

  private readonly board: SearchBoard;
  private readonly expired: () => boolean;

  constructor(board: SearchBoard, expired: () => boolean) {
    this.board = board;
    this.expired = expired;
  }

  /** Değerli taşı ucuz taşla alan hamle önce: iyi hamle erken bulunursa gerisi hızlı elenir. */
  private ordered(capturesOnly: boolean, ply: number): PackedMove[] {
    const { board } = this;
    const killer = this.killers[ply];
    const rank = (move: PackedMove) => {
      const taken = Math.abs(board.at(toOf(move)));
      if (taken > 0) return 1000 + (values[taken] ?? 0) - Math.abs(board.at(fromOf(move)));
      if (promotionOf(move)) return 900 + promotionOf(move);
      return move === killer ? 500 : 0;
    };
    return board
      .moves(capturesOnly)
      .map((move) => ({ move, score: rank(move) }))
      .toSorted((a, b) => b.score - a.score)
      .map(({ move }) => move);
  }

  /** Taş alışları bitene kadar sürer; yoksa arama, alışın yarısında durup yanılırdı. */
  private settle(low: number, high: number): number {
    this.tick();
    let best = evaluate(this.board);
    if (best >= high) return best;
    let alpha = Math.max(low, best);
    for (const move of this.ordered(true, MAX_PLY)) {
      if (!this.board.play(move)) continue;
      const score = -this.settle(-high, -alpha);
      this.board.undo(move);
      best = Math.max(best, score);
      alpha = Math.max(alpha, score);
      if (alpha >= high) break;
    }
    return best;
  }

  private look(depth: number, ply: number, low: number, high: number): number {
    this.tick();
    const checked = this.board.inCheck();
    // Şah çekilmişken durulmaz: mat genelde bir hamle ötededir.
    const left = checked && ply < MAX_PLY ? depth + 1 : depth;
    if (left <= 0) return this.settle(low, high);
    let best = -Infinity;
    let alpha = low;
    for (const move of this.ordered(false, ply)) {
      const quiet = this.board.at(toOf(move)) === 0;
      if (!this.board.play(move)) continue;
      const score = -this.look(left - 1, ply + 1, -high, -alpha);
      this.board.undo(move);
      best = Math.max(best, score);
      alpha = Math.max(alpha, score);
      if (alpha >= high) {
        if (quiet) this.killers[ply] = move;
        break;
      }
    }
    // Hamle yok: şah varsa mat (yakın olan daha kötü), yoksa pat.
    if (best === -Infinity) return checked ? ply - MATE : 0;
    return best;
  }

  /** En iyiden en çok `margin` geride kalanların puanı kesindir, öbürlerininki yalnız üst sınırdır. */
  root(moves: readonly Scored[], depth: number, margin: number, seen: ReadonlySet<string>) {
    let best = -Infinity;
    const scored = moves.map(({ move }) => {
      this.board.play(move);
      const score = seen.has(this.board.position())
        ? 0
        : -this.look(depth - 1, 1, -Infinity, margin - best);
      this.board.undo(move);
      best = Math.max(best, score);
      return { move, score };
    });
    return scored.toSorted((a, b) => b.score - a.score);
  }

  private tick() {
    this.nodes += 1;
    if (this.nodes % 2048 === 0 && this.expired()) throw new OutOfTime();
  }
}

/** Oynanacak hamle; oyun bitmişse `null`. */
export function chooseMove(
  { fen, level, seen }: Question,
  {
    int = randomInt,
    ms = THINK_MS,
    now = () => performance.now(),
  }: { int?: (max: number) => number; ms?: number; now?: () => number } = {},
): Choice | null {
  const end = now() + ms;
  const { depth, margin, slip } = settings[level];
  const width = slip !== undefined && int(100) < SLIP_PERCENT ? slip : margin;
  const board = new SearchBoard(fen);
  let scored: Scored[] = board
    .moves()
    .filter((move) => {
      const legal = board.play(move);
      if (legal) board.undo(move);
      return legal;
    })
    .map((move) => ({ move, score: 0 }));
  if (scored.length === 0) return null;

  const known = new Set(seen);
  // Her tur bir hamle derine iner ve bir öncekinin sırasını kullanır; süre dolunca biten son tur kalır.
  for (let next = 1; next <= depth && scored.length > 1; next += 1) {
    const search = new Search(new SearchBoard(fen), () => next > 1 && now() > end);
    try {
      scored = search.root(scored, next, width, known);
    } catch (error) {
      if (error instanceof OutOfTime) break;
      throw error;
    }
    if (now() > end || Math.abs(scored[0]?.score ?? 0) > MATE_FOUND) break;
  }

  const best = scored[0]?.score ?? 0;
  // Mat varken başka hamleye bakılmaz.
  const good = scored.filter(({ score }) => score > best - (best > MATE_FOUND ? 1 : width));
  const { move } = good[int(good.length)] ?? scored[0] ?? { move: 0 };
  const promotion = promotionOf(move);
  return {
    from: squareName(fromOf(move)),
    to: squareName(toOf(move)),
    ...(promotion > 0 && { promotion: letterOf(promotion) }),
  };
}

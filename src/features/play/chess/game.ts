/**
 * Oyunun kendisi. Kuralların tek kaynağı chess.js'tir: burada kural yazılmaz, oyun hamle listesinden
 * baştan oynatılıp ekranın istediği düz veriye çevrilir. `Chess` nesnesi kendi içinde değiştiği için
 * React'e verilmez.
 */
import { Chess, type Color, type Move, type Piece, type Square } from 'chess.js';
import type { Documents, Play } from '@/db/schema';
import type { Choice } from './search';

export type { Color, Move, Piece, Square };
export type SavedGame = Documents['chess'];

export type Ending = 'mate' | 'stalemate' | 'repetition' | 'material' | 'fifty' | 'resigned';

export interface Target {
  to: Square;
  capture: boolean;
  promotion: boolean;
}

export interface Game {
  /** Geçerli hamleler, SAN. */
  moves: readonly string[];
  fen: string;
  turn: Color;
  pieces: ReadonlyMap<Square, Piece>;
  /** Sırası gelenin oynayabilecekleri, taşın karesine göre. */
  targets: ReadonlyMap<Square, readonly Target[]>;
  last: Move | null;
  /** Şah çekilen şahın karesi. */
  check: Square | null;
  ending: Ending | null;
  /** Görülmüş konumlar: FEN'in ilk iki alanı. */
  seen: readonly string[];
}

const positionOf = (fen: string) => fen.split(' ').slice(0, 2).join(' ');

function endingOf(chess: Chess): Ending | null {
  if (chess.isCheckmate()) return 'mate';
  if (chess.isStalemate()) return 'stalemate';
  if (chess.isInsufficientMaterial()) return 'material';
  if (chess.isThreefoldRepetition()) return 'repetition';
  if (chess.isDrawByFiftyMoves()) return 'fifty';
  return null;
}

/** Bozuk hamlede (elle değişmiş yedek gibi) `null`. */
function replay(moves: readonly string[]): { chess: Chess; played: Move[] } | null {
  const chess = new Chess();
  try {
    return { chess, played: moves.map((san) => chess.move(san)) };
  } catch {
    return null;
  }
}

/** Kaydedilmiş hamlelerden oyun. Liste oynatılamıyorsa oyun baştan başlar. */
export function readGame(moves: readonly string[]): Game {
  const { chess, played } = replay(moves) ?? { chess: new Chess(), played: [] };
  const pieces = new Map<Square, Piece>();
  for (const cell of chess.board().flat())
    if (cell) pieces.set(cell.square, { type: cell.type, color: cell.color });

  const ending = endingOf(chess);
  const targets = new Map<Square, Target[]>();
  // Beraberlikte de oynanabilecek hamle kalır; oyun bittiği için gösterilmez.
  for (const move of ending ? [] : chess.moves({ verbose: true })) {
    const list = targets.get(move.from) ?? [];
    // Terfi aynı kareye dört hamledir; hangisi olduğu ayrıca sorulur.
    if (!list.some(({ to }) => to === move.to))
      list.push({
        to: move.to,
        capture: move.isCapture() || move.isEnPassant(),
        promotion: move.isPromotion(),
      });
    targets.set(move.from, list);
  }
  return {
    moves: played.map(({ san }) => san),
    fen: chess.fen(),
    turn: chess.turn(),
    pieces,
    targets,
    last: played.at(-1) ?? null,
    check: chess.isCheck()
      ? (chess.findPiece({ type: 'k', color: chess.turn() })[0] ?? null)
      : null,
    ending,
    seen: played.map(({ after }) => positionOf(after)),
  };
}

/** Hamle eklenmiş yeni liste; hamle kurala uymuyorsa `null`. */
export function withMove(moves: readonly string[], move: Choice): string[] | null {
  const chess = replay(moves)?.chess ?? new Chess();
  try {
    chess.move(move);
    return chess.history();
  } catch {
    return null;
  }
}

/** Geri alınınca kalan hamleler: sıra yine oyuncuya gelene kadar geri gidilir. */
export function takeBack(moves: readonly string[], side: Color): readonly string[] {
  const own = side === 'w' ? 0 : 1;
  const left = moves.length - (moves.length % 2 === own ? 2 : 1);
  return left < own ? moves : moves.slice(0, left);
}

export type Outcome = NonNullable<Play['outcome']>;

/** `turn` mat olunca sırası gelen, yani kaybeden taraftır. */
export function outcomeOf(ending: Ending, turn: Color, side: Color): Outcome {
  if (ending === 'resigned') return 'loss';
  if (ending !== 'mate') return 'draw';
  return turn === side ? 'loss' : 'win';
}

/** Oyunun PGN dosyası; başka satranç programlarında açılır. */
export function toPgn(
  { moves, side }: Pick<SavedGame, 'moves' | 'side'>,
  { opponent, date, outcome }: { opponent: string; date: Date; outcome: Outcome | null },
): string {
  const chess = replay(moves)?.chess ?? new Chess();
  const pad = (n: number) => String(n).padStart(2, '0');
  const whiteWon = (outcome === 'win') === (side === 'w');
  const headers = {
    Event: 'Ajanda, Mola',
    Site: '-',
    Date: `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`,
    White: side === 'w' ? 'Ben' : opponent,
    Black: side === 'w' ? opponent : 'Ben',
    Result: outcome === null ? '*' : outcome === 'draw' ? '1/2-1/2' : whiteWon ? '1-0' : '0-1',
  };
  for (const [name, value] of Object.entries(headers)) chess.setHeader(name, value);
  return `${chess.pgn({ maxWidth: 78 })}\n`;
}

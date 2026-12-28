/**
 * XOX'un kuralları ve bilgisayarın hamle seçimi. Oyun yalnız hamle listesi olarak tutulur; tahta,
 * sıra ve kazanan ondan hesaplanır. Geri almak bu yüzden listenin sonunu kesmektir.
 *
 * İnsan hep X, bilgisayar hep O'dur; kimin başladığı ayrıca seçilir.
 */
import { randomInt } from '@/lib/random';

export type Mark = 'X' | 'O';
/** Soldan sağa, yukarıdan aşağıya dokuz kare. */
export type Board = readonly (Mark | null)[];
export type Level = 'easy' | 'medium' | 'hard';
type Int = (max: number) => number;

export const SIZE = 3;
const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export interface Win {
  mark: Mark;
  line: readonly [number, number, number];
}

export interface GameState {
  mode: 'computer' | 'friend';
  level: Level;
  starter: Mark;
  moves: readonly number[];
}

export const other = (mark: Mark): Mark => (mark === 'X' ? 'O' : 'X');

const moverAt = (starter: Mark, index: number): Mark =>
  index % 2 === 0 ? starter : other(starter);

export function boardOf({ starter, moves }: Pick<GameState, 'starter' | 'moves'>): Board {
  const board = Array<Mark | null>(SIZE * SIZE).fill(null);
  for (const [i, cell] of moves.entries()) board[cell] = moverAt(starter, i);
  return board;
}

export const turnOf = ({ starter, moves }: Pick<GameState, 'starter' | 'moves'>): Mark =>
  moverAt(starter, moves.length);

export function winOf(board: Board): Win | null {
  for (const line of lines) {
    const mark = board[line[0]];
    if (mark && mark === board[line[1]] && mark === board[line[2]]) return { mark, line };
  }
  return null;
}

export const emptyCells = (board: Board): number[] =>
  board.flatMap((mark, cell) => (mark === null ? [cell] : []));

export const isOver = (board: Board): boolean =>
  winOf(board) !== null || emptyCells(board).length === 0;

/** Dolu kareye ya da bitmiş oyuna oynanmaz; durum olduğu gibi döner. */
export function play(state: GameState, cell: number): GameState {
  const board = boardOf(state);
  if (isOver(board) || board[cell] !== null) return state;
  return { ...state, moves: [...state.moves, cell] };
}

/**
 * Geri alınca kaç hamle kalacağı; alınamıyorsa `null`. Bilgisayara karşı onun cevabı da birlikte
 * gider, sıra yine sende olur. Biten oyunun sonucu yazıldığı için orada geri alma kapanır; yoksa
 * aynı oyun iki kez sayılırdı. İki kişilik oyun kaydedilmez, orada son hamle de geri alınır.
 */
function lengthAfterUndo(state: GameState): number | null {
  const { mode, moves } = state;
  if (mode === 'friend') return moves.length === 0 ? null : moves.length - 1;
  if (isOver(boardOf(state))) return null;
  // Sıra insandadır: sondaki bilgisayarın, bir önceki insanındır.
  return moves.length < 2 ? null : moves.length - 2;
}

export const canUndo = (state: GameState): boolean => lengthAfterUndo(state) !== null;

export function undo(state: GameState): GameState {
  const length = lengthAfterUndo(state);
  return length === null ? state : { ...state, moves: state.moves.slice(0, length) };
}

const place = (board: Board, cell: number, mark: Mark): Board =>
  board.map((old, i) => (i === cell ? mark : old));

const scores = new Map<string, number>();

/**
 * Minimax: iki taraf da en iyisini oynarsa `mark` için bu konumun değeri. Boş kare sayısı eklenir
 * ki çabuk kazanmak geç kazanmaktan, geç kaybetmek çabuk kaybetmekten iyi sayılsın. Değer yalnız
 * konuma bağlı olduğu için saklanır; bütün oyun birkaç bin konumdur.
 */
function score(board: Board, mark: Mark): number {
  const key = mark + board.map((cell) => cell ?? '-').join('');
  const known = scores.get(key);
  if (known !== undefined) return known;
  const empty = emptyCells(board);
  // Sıra `mark`ta olduğuna göre üçlüyü yalnız rakip tamamlamış olabilir.
  const value = winOf(board)
    ? -(1 + empty.length)
    : empty.length === 0
      ? 0
      : Math.max(...empty.map((cell) => -score(place(board, cell, mark), other(mark))));
  scores.set(key, value);
  return value;
}

/** Aynı değerdeki en iyi hamlelerin hepsi. */
export function bestCells(board: Board, mark: Mark): number[] {
  const rated = emptyCells(board).map((cell) => ({
    cell,
    value: -score(place(board, cell, mark), other(mark)),
  }));
  const best = Math.max(...rated.map(({ value }) => value));
  return rated.filter(({ value }) => value === best).map(({ cell }) => cell);
}

/** Oynanınca üçlüyü tamamlayan kareler. */
const winningCells = (board: Board, mark: Mark): number[] =>
  emptyCells(board).filter((cell) => winOf(place(board, cell, mark)) !== null);

/**
 * Bilgisayarın hamlesi. Kolay, dört hamleden üçünü rastgele oynar. Orta, bir hamle ötesini görür:
 * kazanıyorsa kazanır, kaybediyorsa kapatır, yoksa rastgele. Zor hep en iyisini oynar; eşit iyi
 * hamleler arasından rastgele seçer ki her oyun aynı gitmesin.
 */
export function chooseCell(board: Board, mark: Mark, level: Level, int: Int = randomInt): number {
  const any = (cells: readonly number[]): number => cells[int(cells.length)] ?? 0;
  const empty = emptyCells(board);
  if (level === 'hard') return any(bestCells(board, mark));
  if (level === 'easy') return any(int(4) < 3 ? empty : bestCells(board, mark));
  const win = winningCells(board, mark);
  if (win.length > 0) return any(win);
  const block = winningCells(board, other(mark));
  return any(block.length > 0 ? block : empty);
}

/** Yeni oyun; bilgisayar başlıyorsa ilk hamlesi yapılmış gelir. */
export function newGame(
  settings: Pick<GameState, 'mode' | 'level' | 'starter'>,
  int: Int = randomInt,
): GameState {
  const state: GameState = { ...settings, moves: [] };
  return state.mode === 'computer' ? reply(state, int) : state;
}

/** Sıra bilgisayardaysa oynar. */
export function reply(state: GameState, int: Int = randomInt): GameState {
  const board = boardOf(state);
  if (state.mode !== 'computer' || turnOf(state) !== 'O' || isOver(board)) return state;
  return play(state, chooseCell(board, 'O', state.level, int));
}

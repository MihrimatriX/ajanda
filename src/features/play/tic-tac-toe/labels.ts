/** XOX'un ekrandaki sözleri: durum satırı, kare adları ve düzeylerin açıklaması. */
import {
  boardOf,
  isOver,
  other,
  SIZE,
  turnOf,
  winOf,
  type Board,
  type GameState,
  type Level,
} from './engine';

export const levels = [
  { value: 'easy', label: 'Kolay', about: 'Çoğu hamlesini rastgele oynar.' },
  { value: 'medium', label: 'Orta', about: 'Üçlüyü görür, iki hamle sonrasını görmez.' },
  {
    value: 'hard',
    label: 'Zor',
    about: 'Hiç kaybetmez; ondan alabileceğin en iyi sonuç berabere.',
  },
] as const satisfies readonly { value: Level; label: string; about: string }[];

export const levelOf = (level: Level): (typeof levels)[number] =>
  levels.find(({ value }) => value === level) ?? levels[0];

const placeOf = (cell: number): string =>
  `${Math.floor(cell / SIZE) + 1}. satır ${(cell % SIZE) + 1}. sütun`;

/** Karenin okunan adı: “2. satır 3. sütun, boş”. */
export function cellName(board: Board, cell: number): string {
  const inLine = winOf(board)?.line.some((i) => i === cell) ?? false;
  return `${placeOf(cell)}, ${board[cell] ?? 'boş'}${inLine ? ', kazanan üçlüde' : ''}`;
}

export function stateLine(state: GameState): string {
  const board = boardOf(state);
  const win = winOf(board);
  if (state.mode === 'friend') {
    if (win) return `${win.mark} kazandı.`;
    if (isOver(board)) return 'Berabere.';
    return turnOf(state) === 'X' ? 'Sıra X’te.' : 'Sıra O’da.';
  }
  if (win) return win.mark === 'X' ? 'Kazandın.' : 'Bilgisayar kazandı.';
  return isOver(board) ? 'Berabere.' : 'Sıra sende.';
}

/** Yalnız okunur: gören kişi son hamleyi tahtada görür. */
export function lastMoveLine(state: GameState): string {
  const cell = state.moves.at(-1);
  if (cell === undefined) return '';
  const mark = other(turnOf(state));
  const who = state.mode === 'friend' ? mark : mark === 'O' ? 'Bilgisayar' : 'Sen';
  return `${who}: ${placeOf(cell)}. `;
}

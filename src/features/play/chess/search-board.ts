/**
 * Rakibin düşünürken kullandığı tahta: hamle üretir, oynar, geri alır.
 *
 * Oyunun kurallarını yine chess.js söyler (game.ts). İkinci bir tahta hız için var: chess.js'in açık
 * arayüzü saniyede birkaç bin konum gezer, üç dört hamle ileriyi görmek yüz binlercesini ister. İkisinin
 * aynı hamleleri ürettiğini search-board.test.ts sayarak denetler.
 *
 * Kareler 16 sütunlu dizidedir (“0x88”): tahtanın sağındaki sekiz sütun boştur, `kare & 0x88` sıfır
 * değilse taş dışarı taşmıştır. Beyaz taş artı, siyah taş eksi sayıdır.
 */
import type { Square } from 'chess.js';

export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

export type Side = 1 | -1;

/** Tek sayıya sığan hamle: 0-6. bit nereden, 7-13. bit nereye, üstü terfi. */
export type PackedMove = number;

export const fromOf = (move: PackedMove): number => move & 127;
export const toOf = (move: PackedMove): number => (move >> 7) & 127;
export const promotionOf = (move: PackedMove): number => move >> 14;

const letters = ' pnbrqk';
const pack = (from: number, to: number, promotion = 0): PackedMove =>
  from | (to << 7) | (promotion << 14);

export const squareName = (index: number): Square =>
  `${'abcdefgh'[index & 7]}${(index >> 4) + 1}` as Square;
const squareIndex = (name: string): number =>
  (Number(name[1]) - 1) * 16 + 'abcdefgh'.indexOf(name[0] ?? 'a');

export const letterOf = (kind: number): string => letters[kind] ?? '';

const knightSteps = [33, 31, 18, 14, -33, -31, -18, -14];
const bishopSteps = [17, 15, -17, -15];
const rookSteps = [16, 1, -16, -1];
const allSteps = [...rookSteps, ...bishopSteps];
const steps: readonly (readonly number[])[] = [
  [],
  [],
  knightSteps,
  bishopSteps,
  rookSteps,
  allSteps,
  allSteps,
];

/** Rok hakları bitlerle: K 1, Q 2, k 4, q 8. Şah ya da kale yerinden oynayınca hak düşer. */
const rightsLost = new Uint8Array(128);
rightsLost[4] = 3;
rightsLost[7] = 1;
rightsLost[0] = 2;
rightsLost[0x74] = 12;
rightsLost[0x77] = 4;
rightsLost[0x70] = 8;

export class SearchBoard {
  readonly cells = new Int8Array(128);
  side: Side = 1;
  private castling = 0;
  /** Geçerken alınabilecek kare; yoksa -1. */
  private passing = -1;
  private readonly kings = { white: 4, black: 0x74 };
  /** Geri almak için: alınan taş, eski rok hakları, eski geçerken alma karesi. */
  private readonly past: number[] = [];

  constructor(fen: string) {
    const [placement = '', turn = 'w', castling = '-', passing = '-'] = fen.split(' ');
    for (const [i, row] of placement.split('/').entries()) {
      let index = (7 - i) * 16;
      for (const letter of row) {
        const kind = letters.indexOf(letter.toLowerCase());
        if (kind < 1) {
          index += Number(letter);
        } else {
          const white = letter !== letter.toLowerCase();
          this.cells[index] = white ? kind : -kind;
          if (kind === KING) this.kings[white ? 'white' : 'black'] = index;
          index += 1;
        }
      }
    }
    this.side = turn === 'b' ? -1 : 1;
    for (const [i, letter] of [...'KQkq'].entries())
      if (castling.includes(letter)) this.castling |= 1 << i;
    this.passing = passing === '-' ? -1 : squareIndex(passing);
  }

  at(index: number): number {
    return this.cells[index] ?? 0;
  }

  /** Karşı tarafın `index`e vurup vurmadığı. */
  attacked(index: number, by: Side): boolean {
    for (const step of [15, 17]) {
      const from = index - step * by;
      if (!(from & 0x88) && this.at(from) === PAWN * by) return true;
    }
    for (const step of knightSteps) {
      const from = index + step;
      if (!(from & 0x88) && this.at(from) === KNIGHT * by) return true;
    }
    for (const step of allSteps) {
      const slider = step === 16 || step === 1 || step === -16 || step === -1 ? ROOK : BISHOP;
      let from = index + step;
      let near = true;
      while (!(from & 0x88)) {
        const kind = this.at(from) * by;
        if (kind !== 0) {
          if (kind === slider || kind === QUEEN || (near && kind === KING)) return true;
          break;
        }
        near = false;
        from += step;
      }
    }
    return false;
  }

  /** `side`ın şahı tehdit altında mı; verilmezse sırası gelenin. */
  inCheck(side: Side = this.side): boolean {
    return this.attacked(side === 1 ? this.kings.white : this.kings.black, side === 1 ? -1 : 1);
  }

  /**
   * Taşların gidebileceği yerler. Kendi şahını açıkta bırakanlar ayıklanmaz; arama hamleyi oynayıp
   * `inCheck` ile bakar, çoğu hamle hiç denenmediği için bu daha hızlıdır.
   */
  moves(capturesOnly = false): PackedMove[] {
    const { side } = this;
    const moves: PackedMove[] = [];
    for (let from = 0; from < 128; from += 1) {
      if (from & 0x88) {
        from += 7;
        continue;
      }
      const kind = this.at(from) * side;
      if (kind <= 0) continue;
      if (kind === PAWN) {
        this.pawnMoves(from, capturesOnly, moves);
        continue;
      }
      for (const step of steps[kind] ?? []) {
        let to = from + step;
        while (!(to & 0x88)) {
          const target = this.at(to) * side;
          if (target > 0) break;
          if (target < 0 || !capturesOnly) moves.push(pack(from, to));
          if (target < 0 || kind === KNIGHT || kind === KING) break;
          to += step;
        }
      }
      if (kind === KING && !capturesOnly) this.castlingMoves(from, moves);
    }
    return moves;
  }

  private pawnMoves(from: number, capturesOnly: boolean, moves: PackedMove[]): void {
    const { side } = this;
    const last = side === 1 ? 7 : 0;
    const add = (to: number) => {
      if (to >> 4 !== last) moves.push(pack(from, to));
      else for (const kind of [QUEEN, KNIGHT, ROOK, BISHOP]) moves.push(pack(from, to, kind));
    };
    for (const step of [15, 17]) {
      const to = from + step * side;
      if (!(to & 0x88) && (this.at(to) * side < 0 || to === this.passing)) add(to);
    }
    const one = from + 16 * side;
    if (this.at(one) !== 0) return;
    // Terfi, taş almasa da dengeyi değiştirir; yalnız alışlara bakan arama onu da görmeli.
    if (!capturesOnly || one >> 4 === last) add(one);
    const two = one + 16 * side;
    if (!capturesOnly && from >> 4 === (side === 1 ? 1 : 6) && this.at(two) === 0)
      moves.push(pack(from, two));
  }

  private castlingMoves(from: number, moves: PackedMove[]): void {
    const rights = this.side === 1 ? this.castling : this.castling >> 2;
    if (!(rights & 3) || this.inCheck()) return;
    const other: Side = this.side === 1 ? -1 : 1;
    const empty = (...squares: number[]) => squares.every((square) => this.at(square) === 0);
    if (rights & 1 && empty(from + 1, from + 2) && !this.attacked(from + 1, other))
      moves.push(pack(from, from + 2));
    if (rights & 2 && empty(from - 1, from - 2, from - 3) && !this.attacked(from - 1, other))
      moves.push(pack(from, from - 2));
  }

  /** Hamleyi oynar. Kendi şahını açıkta bırakıyorsa geri alıp `false` döner. */
  play(move: PackedMove): boolean {
    const { cells, side, passing, castling } = this;
    const from = fromOf(move);
    const to = toOf(move);
    const kind = this.at(from) * side;
    this.past.push((this.at(to) + 6) | (castling << 4) | ((passing + 1) << 8));
    cells[to] = (promotionOf(move) || kind) * side;
    cells[from] = 0;
    this.passing = -1;
    if (kind === PAWN) {
      if (to === passing) cells[to - 16 * side] = 0;
      if (Math.abs(to - from) === 32) this.passing = (from + to) >> 1;
    } else if (kind === KING) {
      this.kings[side === 1 ? 'white' : 'black'] = to;
      if (to - from === 2) this.shift(from + 3, from + 1);
      if (from - to === 2) this.shift(from - 4, from - 1);
    }
    this.castling = castling & ~((rightsLost[from] ?? 0) | (rightsLost[to] ?? 0));
    this.side = side === 1 ? -1 : 1;
    if (!this.inCheck(side)) return true;
    this.undo(move);
    return false;
  }

  undo(move: PackedMove): void {
    const { cells } = this;
    const before = this.past.pop() ?? 6;
    const from = fromOf(move);
    const to = toOf(move);
    this.side = this.side === 1 ? -1 : 1;
    const { side } = this;
    const kind = promotionOf(move) ? PAWN : this.at(to) * side;
    cells[from] = kind * side;
    cells[to] = (before & 15) - 6;
    this.castling = (before >> 4) & 15;
    this.passing = (before >> 8) - 1;
    if (kind === PAWN && to === this.passing) cells[to - 16 * side] = -PAWN * side;
    if (kind === KING) {
      this.kings[side === 1 ? 'white' : 'black'] = from;
      if (to - from === 2) this.shift(from + 1, from + 3);
      if (from - to === 2) this.shift(from - 1, from - 4);
    }
  }

  private shift(from: number, to: number): void {
    this.cells[to] = this.at(from);
    this.cells[from] = 0;
  }

  /** FEN'in ilk iki alanı: taşların yeri ve sıra. Tekrarlanan konumu bulmak için yeter. */
  position(): string {
    const rows: string[] = [];
    for (let rank = 7; rank >= 0; rank -= 1) {
      let row = '';
      let empty = 0;
      for (let file = 0; file < 8; file += 1) {
        const piece = this.at(rank * 16 + file);
        if (piece === 0) {
          empty += 1;
          continue;
        }
        if (empty > 0) row += empty;
        empty = 0;
        const letter = letterOf(Math.abs(piece));
        row += piece > 0 ? letter.toUpperCase() : letter;
      }
      rows.push(empty > 0 ? row + empty : row);
    }
    return `${rows.join('/')} ${this.side === 1 ? 'w' : 'b'}`;
  }
}

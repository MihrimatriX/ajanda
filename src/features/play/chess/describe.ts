/**
 * Satrancın Türkçesi: kare adları, durum cümleleri, hamle listesindeki harfler. Ekranda görünen ve
 * ekran okuyucunun duyduğu cümle aynıdır.
 */
import type { Color, Ending, Game, Move, Piece, Square, Target } from './game';
import type { Level } from './search';

export const levelNames: Record<Level, string> = { easy: 'Kolay', medium: 'Orta', hard: 'Zor' };
export const colorNames: Record<Color, string> = { w: 'beyaz', b: 'siyah' };
export const pieceNames: Record<Piece['type'], string> = {
  p: 'piyon',
  n: 'at',
  b: 'fil',
  r: 'kale',
  q: 'vezir',
  k: 'şah',
};
const possessed: Record<Piece['type'], string> = {
  p: 'piyonunu',
  n: 'atını',
  b: 'filini',
  r: 'kalesini',
  q: 'vezirini',
  k: 'şahını',
};

/** “f6’ya”: ek, satır rakamının okunuşuna uyar. */
const dative = ['e', 'ye', 'e', 'e', 'e', 'ya', 'ye', 'e'];
export const towards = (square: Square): string => `${square}’${dative[Number(square[1]) - 1]}`;

export function squareLabel({
  square,
  piece,
  target,
  selected,
  check,
}: {
  square: Square;
  piece: Piece | undefined;
  target: Target | undefined;
  selected: boolean;
  check: boolean;
}): string {
  return [
    square,
    piece ? `${colorNames[piece.color]} ${pieceNames[piece.type]}` : 'boş',
    selected && 'seçili',
    check && 'şah çekildi',
    target && (piece ? 'alabilirsin' : 'buraya gidebilirsin'),
  ]
    .filter(Boolean)
    .join(', ');
}

/** Rakibin son hamlesi, tek cümle. */
export function describeReply(move: Move): string {
  if (move.isKingsideCastle()) return 'Rakip kısa rok yaptı.';
  if (move.isQueensideCastle()) return 'Rakip uzun rok yaptı.';
  const parts = [`Rakip ${possessed[move.piece]} ${towards(move.to)} oynadı`];
  if (move.captured) parts.push(`${pieceNames[move.captured]} aldı`);
  if (move.promotion) parts.push(`piyon ${pieceNames[move.promotion]} oldu`);
  return `${parts.join(', ')}.`;
}

const draws: Record<Exclude<Ending, 'mate' | 'resigned'>, string> = {
  stalemate: 'Pat: şah tehdit altında değil ama oynayacak hamle yok. Berabere.',
  repetition: 'Aynı konum üçüncü kez geldi. Berabere.',
  material: 'İki tarafta da mat edecek taş kalmadı. Berabere.',
  fifty: 'Elli hamledir taş alınmadı, piyon oynanmadı. Berabere.',
};
export function describeEnding(ending: Ending, won: boolean): string {
  if (ending === 'mate') return won ? 'Mat. Kazandın.' : 'Mat. Rakip kazandı.';
  if (ending === 'resigned') return 'Oyunu bıraktın. Rakip kazandı.';
  return draws[ending];
}

const turkish: Record<string, string> = { K: 'Ş', Q: 'V', R: 'K', B: 'F', N: 'A' };
/** Hamle listesi Türk satrancının harfleriyle yazılır (Af3); kayıt ve PGN uluslararası kalır (Nf3). */
export const turkishMove = (san: string): string =>
  san.startsWith('O') ? san : san.replace(/[KQRBN]/g, (letter) => turkish[letter] ?? letter);

/** Sıra oyuncudayken durum satırı. */
export function describeTurn(game: Game, selected: Square | null): string {
  if (selected && !game.targets.has(selected)) return 'Bu taşın gidecek yeri yok. Başkasını seç.';
  if (selected) return 'Şimdi gideceği kareye bas.';
  const reply = game.last ? `${describeReply(game.last)} ` : '';
  if (game.check) return `${reply}Şah çekildi, şahını kurtar.`;
  return game.last
    ? `${reply}Sıra sende.`
    : 'İlk hamle senin. Bir taşına bas, sonra gideceği kareye.';
}

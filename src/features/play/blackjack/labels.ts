/** Yirmi birin ekrandaki sözleri: kart adları, durum satırı ve sonuçlar. */
import {
  isBust,
  isNatural,
  outcomeOf,
  totalOf,
  type Card,
  type Hand,
  type Outcome,
  type Rank,
  type Suit,
  type Table,
} from './engine';

const suitNames: Readonly<Record<Suit, string>> = {
  hearts: 'kupa',
  diamonds: 'karo',
  clubs: 'sinek',
  spades: 'maça',
};

const rankNames: Readonly<Record<Rank, string>> = {
  A: 'ası',
  2: 'ikilisi',
  3: 'üçlüsü',
  4: 'dörtlüsü',
  5: 'beşlisi',
  6: 'altılısı',
  7: 'yedilisi',
  8: 'sekizlisi',
  9: 'dokuzlusu',
  10: 'onlusu',
  J: 'valesi',
  Q: 'kızı',
  K: 'papazı',
};

/** “kupa kızı”, “maça ası”. */
export const cardName = ({ suit, rank }: Card): string => `${suitNames[suit]} ${rankNames[rank]}`;

const names = (cards: readonly Card[]): string => cards.map(cardName).join(', ');

/** Kasanın görünen kartları: ikinci kart sen bitirene kadar kapalıdır. */
export const visibleDealer = ({ phase, dealer }: Table): readonly Card[] =>
  phase === 'player' ? dealer.slice(0, 1) : dealer;

export const outcomeLabels: Readonly<Record<Outcome, string>> = {
  natural: 'Kazandı',
  win: 'Kazandı',
  draw: 'Berabere',
  loss: 'Kaybetti',
};

const change = (net: number): string => {
  if (net === 0) return 'Bahsin sende.';
  return net > 0 ? `${net} fiş kazandın.` : `${-net} fiş kaybettin.`;
};

/** Tek elin sonucu, nedeniyle birlikte. */
function resultLine(hand: Hand, table: Table): string {
  const outcome = outcomeOf(hand, table);
  const mine = totalOf(hand.cards).total;
  const theirs = totalOf(table.dealer).total;
  if (isBust(hand.cards)) return `Yirmi biri geçtin: ${mine}.`;
  if (outcome === 'natural') return 'İlk iki kartta yirmi bir.';
  if (isNatural(table.dealer))
    return outcome === 'draw'
      ? 'İkinizde de ilk iki kartta yirmi bir.'
      : 'Kasada ilk iki kartta yirmi bir.';
  if (isBust(table.dealer)) return `Kasa yirmi biri geçti: ${theirs}.`;
  return outcome === 'draw' ? `Berabere, ikiniz de ${mine}.` : `Sende ${mine}, kasada ${theirs}.`;
}

export function stateLine(table: Table): string {
  const { phase, hands, active, dealer, net } = table;
  const hand = hands[active];
  if (phase === 'bet' || !hand) return 'Bahsini seç, kartlar dağıtılsın.';
  if (phase === 'dealer') return `Kasa oynuyor: ${totalOf(dealer).total}.`;
  if (phase === 'player') {
    const { total } = totalOf(hand.cards);
    return hands.length === 1
      ? `Sıra sende, elin ${total}.`
      : `Sıra ${active + 1}. elinde: ${total}.`;
  }
  if (hands.length === 1) return `${resultLine(hand, table)} ${change(net)}`;
  return `Bölünen iki elin sonucu: ${net === 0 ? 'başa baş.' : change(net)}`;
}

/** Yalnız okunur: yeni açılan kartlar. Gören kişi onları masada görür. */
export function cardsLine(table: Table): string {
  const { phase, hands, active, dealer } = table;
  const hand = hands[active];
  if (phase === 'bet' || !hand) return '';
  if (phase === 'player' && hands.length === 1 && hand.cards.length === 2)
    return `Kartların ${names(hand.cards)}. Kasada ${names(visibleDealer(table))} ve kapalı bir kart. `;
  if (phase === 'player') return `Elinde ${names(hand.cards)}. `;
  return `Kasada ${names(dealer)}. `;
}

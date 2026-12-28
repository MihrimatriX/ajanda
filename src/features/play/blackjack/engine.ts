/**
 * Yirmi birin kuralları. Bütün el tek bir işlevden geçer: `(durum, hamle) => durum`. Kartlar
 * kutudan sırayla çekilir ve rastgelelik yalnız kutunun karılmasındadır; aynı kutu ve aynı hamleler
 * hep aynı eli verir. Sırası gelmeyen hamle durumu değiştirmez.
 *
 * Aşamalar: `bet` bahis, `player` senin sıran, `dealer` kasanın sırası, `done` sonuç.
 */
import { sum } from '@/lib/numbers';
import { randomInt, shuffle } from '@/lib/random';

export const suits = ['hearts', 'diamonds', 'clubs', 'spades'] as const;
export const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export type Suit = (typeof suits)[number];
export type Rank = (typeof ranks)[number];

export interface Card {
  /** Kutudaki yeri; altı destede aynı kart altı kez bulunur, ekranda bununla ayrılır. */
  id: number;
  suit: Suit;
  rank: Rank;
}

export interface Hand {
  cards: readonly Card[];
  bet: number;
  /** Oyuncu bu elde duruncaya, 21 bulana ya da 21'i geçinceye kadar `false`. */
  finished: boolean;
}

export interface Table {
  phase: 'bet' | 'player' | 'dealer' | 'done';
  /** Masaya sürülmemiş fişler. */
  chips: number;
  /** Kutuda kalan kartlar; sıradaki baştadır. */
  shoe: readonly Card[];
  dealer: readonly Card[];
  /** Bölünmediyse tek el. */
  hands: readonly Hand[];
  /** Sırası gelen el. */
  active: number;
  /** El bitince fişlerdeki değişim. */
  net: number;
}

export type Move = 'hit' | 'stand' | 'double' | 'split';

export type Action =
  | { type: 'deal'; chips: number; bet: number; shoe?: readonly Card[] }
  | { type: Move }
  /** Kasanın tek adımı: ya bir kart çeker ya da eli bitirir. */
  | { type: 'dealer' };

const DECKS = 6;
const TARGET = 21;
const DEALER_STANDS = 17;
/** Kutuda bundan az kart kalınca yeni el öncesi yeniden karılır: altı destenin dörtte biri. */
const RESHUFFLE_AT = 78;

export const emptyTable: Table = {
  phase: 'bet',
  chips: 0,
  shoe: [],
  dealer: [],
  hands: [],
  active: 0,
  net: 0,
};

/** Altı desteyi karar (Fisher-Yates, lib/random.ts). */
export const newShoe = (int: (max: number) => number = randomInt): Card[] =>
  shuffle(
    Array.from({ length: DECKS }, () =>
      suits.flatMap((suit) => ranks.map((rank) => ({ suit, rank }))),
    )
      .flat()
      .map((card, id) => ({ ...card, id })),
    int,
  );

export const needsShoe = ({ shoe }: Table): boolean => shoe.length < RESHUFFLE_AT;

const valueOf = (rank: Rank): number =>
  rank === 'A' ? 1 : rank === 'J' || rank === 'Q' || rank === 'K' ? 10 : Number(rank);

/**
 * Elin sayısı. Bütün aslar 1 sayılır, taşırmıyorsa biri 11'e çıkarılır; iki as birden 11
 * sayılamaz, 22 ederdi. `soft`, bir asın 11 sayıldığını söyler.
 */
export function totalOf(cards: readonly Card[]): { total: number; soft: boolean } {
  const low = sum(cards.map(({ rank }) => valueOf(rank)));
  const soft = cards.some(({ rank }) => rank === 'A') && low + 10 <= TARGET;
  return { total: soft ? low + 10 : low, soft };
}

export const isBust = (cards: readonly Card[]): boolean => totalOf(cards).total > TARGET;

/** İlk iki kartta 21. Bölünmüş elde sayılmaz: orada 21 sıradan bir 21'dir. */
export const isNatural = (cards: readonly Card[]): boolean =>
  cards.length === 2 && totalOf(cards).total === TARGET;

export type Outcome = 'natural' | 'win' | 'draw' | 'loss';

export function outcomeOf(hand: Hand, { dealer, hands }: Pick<Table, 'dealer' | 'hands'>): Outcome {
  if (isBust(hand.cards)) return 'loss';
  const natural = hands.length === 1 && isNatural(hand.cards);
  if (isNatural(dealer)) return natural ? 'draw' : 'loss';
  if (natural) return 'natural';
  const [mine, theirs] = [totalOf(hand.cards).total, totalOf(dealer).total];
  if (theirs > TARGET || mine > theirs) return 'win';
  return mine === theirs ? 'draw' : 'loss';
}

/**
 * Masadan dönen fiş, bahsin kendisi dahil. İlk iki kartta 21 bahsin bir buçuk katını kazandırır.
 * Yarım fiş yoktur, buçuk oyuncudan yana yukarı yuvarlanır: aşağı yuvarlansaydı 1 fişlik bahiste
 * 3:2 sıradan kazançla aynı olurdu. Ortada para olmadığı için kasayı korumak gerekmez.
 */
export function payout(outcome: Outcome, bet: number): number {
  if (outcome === 'natural') return bet + Math.ceil(bet * 1.5);
  if (outcome === 'win') return bet * 2;
  return outcome === 'draw' ? bet : 0;
}

export const stakeOf = ({ hands }: Pick<Table, 'hands'>): number =>
  sum(hands.map(({ bet }) => bet));

/** Şu an yapılabilecek hamleler; düğmeler ve tuşlar buna bakar. */
export function legalMoves({ phase, hands, active, chips }: Table): readonly Move[] {
  const hand = hands[active];
  if (phase !== 'player' || !hand) return [];
  const [first, second] = hand.cards;
  const fresh = hand.cards.length === 2 && chips >= hand.bet;
  const pair = first && second && valueOf(first.rank) === valueOf(second.rank);
  return [
    'hit',
    'stand',
    ...(fresh ? (['double'] as const) : []),
    ...(fresh && pair && hands.length === 1 ? (['split'] as const) : []),
  ];
}

/** Kutudan sıradaki `count` kart ve kalanı. */
function draw(shoe: readonly Card[], count: number): [cards: Card[], rest: readonly Card[]] {
  if (shoe.length < count) throw new RangeError('Kutuda kart kalmadı');
  return [shoe.slice(0, count), shoe.slice(count)];
}

const finish = (table: Table): Table => {
  const back = sum(table.hands.map((hand) => payout(outcomeOf(hand, table), hand.bet)));
  return {
    ...table,
    phase: 'done',
    chips: table.chips + back,
    net: back - stakeOf(table),
  };
};

/** Biten elden sonrakine, o da bittiyse kasaya geçer. Bütün eller taştıysa kasa kart çekmez. */
function advance(table: Table): Table {
  const active = table.hands.findIndex(({ finished }) => !finished);
  if (active !== -1) return { ...table, active };
  return table.hands.every(({ cards }) => isBust(cards))
    ? finish(table)
    : { ...table, phase: 'dealer' };
}

function deal(table: Table, { chips, bet, shoe }: Extract<Action, { type: 'deal' }>): Table {
  if (table.phase !== 'bet' && table.phase !== 'done') return table;
  if (!Number.isInteger(bet) || bet < 1 || bet > chips) return table;
  const [cards, rest] = draw(shoe ?? table.shoe, 4);
  // Masadaki sırayla: sana, kasaya, sana, kasaya.
  const mine = cards.filter((_, i) => i % 2 === 0);
  const dealer = cards.filter((_, i) => i % 2 === 1);
  const dealt: Table = {
    phase: 'player',
    chips: chips - bet,
    shoe: rest,
    dealer,
    hands: [{ cards: mine, bet, finished: false }],
    active: 0,
    net: 0,
  };
  // Kasa kapalı kartına baştan bakar: zaten bitmiş bir ele fazladan fiş sürülmez.
  return isNatural(mine) || isNatural(dealer) ? finish(dealt) : dealt;
}

/** Oyuncunun hamlesi; `move`un yapılabilir olduğu denetlenmiştir. */
function playMove(table: Table, hand: Hand, move: Move): Table {
  const replaced = (...hands: readonly Hand[]): readonly Hand[] =>
    table.hands.toSpliced(table.active, 1, ...hands);
  if (move === 'stand') return advance({ ...table, hands: replaced({ ...hand, finished: true }) });

  if (move === 'split') {
    const [drawn, shoe] = draw(table.shoe, 2);
    const aces = hand.cards[0]?.rank === 'A';
    const halves = hand.cards.map((card, i): Hand => {
      const cards = [card, ...drawn.slice(i, i + 1)];
      // Bölünen aslara birer kart verilir ve orada durulur; yoksa bölmek hep kazançlı olurdu.
      return { cards, bet: hand.bet, finished: aces || totalOf(cards).total === TARGET };
    });
    return advance({
      ...table,
      shoe,
      chips: table.chips - hand.bet,
      hands: replaced(...halves),
    });
  }

  const [drawn, shoe] = draw(table.shoe, 1);
  const cards = [...hand.cards, ...drawn];
  if (move === 'double')
    return advance({
      ...table,
      shoe,
      chips: table.chips - hand.bet,
      hands: replaced({ cards, bet: hand.bet * 2, finished: true }),
    });
  // 21'de sorulacak bir şey kalmaz, el kendiliğinden biter.
  const finished = totalOf(cards).total >= TARGET;
  return advance({ ...table, shoe, hands: replaced({ ...hand, cards, finished }) });
}

/** Kasa on yedinin altında çeker, on yedide ve üstünde durur; as 11 sayılsa da. */
function dealerStep(table: Table): Table {
  if (table.phase !== 'dealer') return table;
  if (totalOf(table.dealer).total >= DEALER_STANDS) return finish(table);
  const [drawn, shoe] = draw(table.shoe, 1);
  return { ...table, shoe, dealer: [...table.dealer, ...drawn] };
}

export function reduce(table: Table, action: Action): Table {
  if (action.type === 'deal') return deal(table, action);
  if (action.type === 'dealer') return dealerStep(table);
  const hand = table.hands[table.active];
  return hand && legalMoves(table).includes(action.type)
    ? playMove(table, hand, action.type)
    : table;
}

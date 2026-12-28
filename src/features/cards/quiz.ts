/**
 * Çoktan seçmeli sınavın sorularını kurar; `quiz-page.tsx` kullanır. Çeldiriciler destenin öbür
 * kartlarının cevaplarıdır: ayrıca şık yazmak gerekmez, buna karşılık destede en az dört farklı
 * cevap ister.
 *
 * Cevaplar `fold` ile karşılaştırılır; “Sığ” ile “sığ” iki ayrı şık olarak çıkmaz. `fold` nokta ve
 * çengelleri de attığı için “on” ile “ön” de aynı sayılır; iki doğru şık çıkmasından iyidir.
 */
import type { Card } from '@/db/schema';
import { randomInt, shuffle } from '@/lib/random';
import { fold } from '@/lib/text';

/** Şıklar karışık sırada; doğru olan `card.back`in kendisidir. */
export interface Question {
  card: Card;
  options: string[];
}

export const OPTION_COUNT = 4;

/** Birbirinden farklı cevap sayısı; dört şık çıkarmaya yetiyor mu diye bakılır. */
export const distinctAnswers = (cards: readonly Card[]): number =>
  new Set(cards.map((card) => fold(card.back))).size;

/**
 * Her soruya destedeki öbür kartların cevaplarından üç çeldirici koyar. Rastgelelik `int` ile
 * dışarıdan verilebilir; sıranın sabit olması istenirse kullanılır.
 */
export function makeQuiz(
  cards: readonly Card[],
  length: number,
  int: (max: number) => number = randomInt,
): Question[] {
  return shuffle(cards, int)
    .slice(0, length)
    .map((card) => {
      const others = new Map(cards.map((other) => [fold(other.back), other.back]));
      others.delete(fold(card.back));
      const wrong = shuffle([...others.values()], int).slice(0, OPTION_COUNT - 1);
      return { card, options: shuffle([card.back, ...wrong], int) };
    });
}

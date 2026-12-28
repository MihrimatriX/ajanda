/**
 * Kart bölümünün veri katmanı: `decks`, `cards` ve `reviews` tablolarının sorguları ve yazma
 * işleri. Ayrı bir store yok. Okuma canlı sorguyla, yazma düz async işlevlerle yapılır; yazılan
 * kayıt, o sorguyu izleyen bütün bileşenleri (öbür sekmedekileri de) kendiliğinden tazeler.
 *
 * Sorguların ikinci parametresi önbellek anahtarıdır ve uygulama genelinde tektir. Sorgunun bağlı
 * olduğu her değer anahtarda da olmalı; yoksa başka destenin kartları ekrana gelir.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { Application, Card, Deck } from '@/db/schema';
import type { DayKey } from '@/lib/dates';
import { newId } from '@/lib/random';
import { toast } from '@/ui/toast';
import { review, START_EASE, type Grade } from './srs';

export const useDecks = (): Deck[] =>
  useSuspendingLiveQuery(() => db.decks.orderBy('createdAt').toArray(), ['decks']);
export const useCards = (): Card[] => useSuspendingLiveQuery(() => db.cards.toArray(), ['cards']);
/** Deste silinmişse ya da adres yanlışsa `null`. */
export const useDeck = (id: string): Deck | null =>
  useSuspendingLiveQuery(async () => (await db.decks.get(id)) ?? null, ['deck', id]);
export const useDeckCards = (deckId: string): Card[] =>
  useSuspendingLiveQuery(
    () => db.cards.where('deckId').equals(deckId).sortBy('createdAt'),
    ['cards', deckId],
  );

/** Cevabı boş kart sorulmaz; mülakat destesindeki soruların cevabı sonradan yazılır. */
export const isReady = (card: Card): boolean => card.back.trim() !== '';
/** Bugün sorulacaklar, en çok gecikmiş olan önce. Gün anahtarları metin olarak sıralanabilir. */
export const dueCards = (cards: readonly Card[], today: DayKey): Card[] =>
  cards
    .filter((card) => isReady(card) && card.due <= today)
    .toSorted((a, b) => a.due.localeCompare(b.due));

/** Yeni kartın ilk tekrarı bugündür. */
const newCard = (
  deckId: string,
  front: string,
  back: string,
  today: DayKey,
  createdAt: number,
): Card => ({
  id: newId(),
  deckId,
  front,
  back,
  ease: START_EASE,
  interval: 0,
  repetitions: 0,
  due: today,
  createdAt,
});

export async function addDeck(title: string): Promise<string> {
  const id = newId();
  await db.decks.add({ id, title, applicationId: null, createdAt: Date.now() });
  return id;
}

export const addCard = (deckId: string, front: string, back: string, today: DayKey) =>
  db.cards.add(newCard(deckId, front, back, today, Date.now()));

export const updateCard = (id: string, change: Pick<Card, 'front' | 'back'>) =>
  db.cards.update(id, change);

/** `reviews` satırları kalır: geçmiş tekrarlar Özet'te sayılmaya devam eder. */
export async function deleteCard(card: Card): Promise<void> {
  await db.cards.delete(card.id);
  toast('Kart silindi.', () => db.cards.put(card));
}

/** Geri al, kayıtları aynı kimliklerle koyar; kartların takvimi ve başvuruyla bağ korunur. */
export async function deleteDeck(deck: Deck): Promise<void> {
  const cards = await db.cards.where('deckId').equals(deck.id).toArray();
  await db.transaction('rw', db.decks, db.cards, async () => {
    await db.decks.delete(deck.id);
    await db.cards.bulkDelete(cards.map((card) => card.id));
  });
  toast('Deste silindi.', () =>
    db.transaction('rw', db.decks, db.cards, async () => {
      await db.decks.put(deck);
      await db.cards.bulkPut(cards);
    }),
  );
}

/**
 * Çalışmada verilen cevap. Kartın takvimi ve tekrar günlüğü birlikte yazılır; Özet günlüğe bakar.
 */
export const gradeCard = (card: Card, grade: Grade, today: DayKey) =>
  db.transaction('rw', db.cards, db.reviews, async () => {
    await db.cards.update(card.id, review(card, grade, today));
    await db.reviews.add({
      id: newId(),
      cardId: card.id,
      deckId: card.deckId,
      day: today,
      remembered: grade !== 'again',
    });
  });

/** Sınavda yanlış yapılan kart bugünün tekrarına düşer; doğru cevap aralığı değiştirmez. */
export const recordAnswer = (card: Card, correct: boolean, today: DayKey) =>
  db.transaction('rw', db.cards, db.reviews, async () => {
    if (!correct) await db.cards.update(card.id, review(card, 'again', today));
    await db.reviews.add({
      id: newId(),
      cardId: card.id,
      deckId: card.deckId,
      day: today,
      remembered: correct,
    });
  });

/** Yaygın sekiz mülakat sorusu; şirket ve işin adı içine konur. */
export const interviewQuestions = (company: string, role: string): string[] => [
  'Kendinden kısaca bahseder misin?',
  `Neden ${company}?`,
  `${role} olarak en çok gurur duyduğun iş neydi, senin payın ne oldu?`,
  'Ekiple anlaşamadığın bir konuyu nasıl çözdün?',
  'Yetişmeyen bir işte ne yaptın, bugün olsa neyi farklı yapardın?',
  'İlanda istenen ama az bildiğin bir konu var mı, nasıl kapatırsın?',
  'Önümüzdeki iki yılda nerede olmak istiyorsun?',
  'Bize sormak istediklerin neler?',
];

/**
 * Başvuruya bağlı mülakat destesi. Soruları koyar, cevapları kullanıcı yazar. Deste zaten varsa onu
 * açar; arama ve ekleme aynı işlemde olduğu için düğmeye iki kez basmak ikinci deste kurmaz.
 */
export async function openInterviewDeck(
  { id, company, role }: Application,
  today: DayKey,
): Promise<string> {
  return db.transaction('rw', db.decks, db.cards, async () => {
    const existing = await db.decks.where('applicationId').equals(id).first();
    if (existing) return existing.id;
    const now = Date.now();
    const deck: Deck = {
      id: newId(),
      title: `${company} mülakatı`,
      applicationId: id,
      createdAt: now,
    };
    await db.decks.add(deck);
    // `now + i`: kartlar `createdAt` ile sıralanır, sorular yazıldığı sırada kalsın.
    await db.cards.bulkAdd(
      interviewQuestions(company, role).map((question, i) =>
        newCard(deck.id, question, '', today, now + i),
      ),
    );
    return deck.id;
  });
}

import { describe, expect, it } from 'vitest';
import type { Card } from '@/db/schema';
import { distinctAnswers, makeQuiz } from './quiz';
import { intervalLabel, review, START_EASE, type Grade } from './srs';

const today = '2026-12-28';
const start = { ease: START_EASE, interval: 0, repetitions: 0, due: today };
const play = (...answers: Grade[]) => {
  let card = start;
  // Her cevap, kartın günü geldiğinde verilir.
  return answers.map((grade) => (card = review(card, grade, card.due)).interval);
};

describe('aralıklı tekrar', () => {
  it('bildikçe aralığı açar', () => {
    expect(play('good', 'good', 'good', 'good')).toEqual([1, 6, 15, 38]);
  });

  it('kolay kart daha hızlı, zor kart daha yavaş uzaklaşır', () => {
    const last = (grade: Grade) => play('good', 'good', grade).at(-1) ?? 0;
    expect(last('easy')).toBeGreaterThan(last('good'));
    expect(last('hard')).toBeLessThan(last('good'));
    expect(last('hard')).toBeGreaterThanOrEqual(6);
  });

  it('bilinmeyen kart başa döner ve bugün yeniden sorulur', () => {
    const learned = { ...start, interval: 38, repetitions: 4 };
    expect(review(learned, 'again', today)).toMatchObject({
      interval: 0,
      repetitions: 0,
      due: today,
    });
  });

  it('günü gelmeden bilinen kartın takvimi uzamaz, bilinmeyeninki başa döner', () => {
    const early = { ...start, interval: 15, repetitions: 3, due: '2027-01-08' };
    expect(review(early, 'easy', today)).toEqual({
      ease: start.ease,
      interval: 15,
      repetitions: 3,
      due: '2027-01-08',
    });
    expect(review(early, 'again', today).due).toBe(today);
  });

  it('kolaylık katsayısı 1,3’ün altına inmez', () => {
    let card = start;
    for (let i = 0; i < 20; i += 1) card = review(card, 'again', today);
    expect(card.ease).toBe(1.3);
  });

  it('düğmede yazan aralık okunur', () => {
    expect([0, 6, 45, 400].map(intervalLabel)).toEqual(['bugün yine', '6 gün', '2 ay', '1,1 yıl']);
  });
});

describe('sınav', () => {
  const card = (id: string, back: string): Card => ({
    ...start,
    id,
    deckId: 'd',
    front: `soru ${id}`,
    back,
    createdAt: 0,
  });
  // “Sığ” ile “sığ” aynı cevaptır; iki şık olarak çıkmamalı.
  const cards = ['sığ', 'Sığ', 'titiz', 'kelepir', 'isteksiz', 'ertelemek'].map((back, i) =>
    card(String(i), back),
  );

  it('dört farklı şık çıkarır, doğru cevap hep içindedir', () => {
    expect(distinctAnswers(cards)).toBe(5);
    for (let round = 0; round < 50; round += 1) {
      const quiz = makeQuiz(cards, 6);
      expect(quiz).toHaveLength(6);
      for (const { card: asked, options } of quiz) {
        expect(options).toContain(asked.back);
        expect(new Set(options.map((option) => option.toLocaleLowerCase('tr'))).size).toBe(4);
      }
    }
  });

  it('aynı kartı iki kez sormaz', () => {
    const asked = makeQuiz(cards, 6).map((question) => question.card.id);
    expect(new Set(asked).size).toBe(6);
  });
});

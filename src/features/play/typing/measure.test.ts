import { describe, expect, it } from 'vitest';
import { isComplete, marksOf, measure, newTyping, type, type Typing } from './measure';

/** Alanı harf harf dolduruyormuş gibi. */
const keys = (state: Typing, text: string): Typing => {
  let next = state;
  for (let i = 1; i <= text.length; i += 1) next = type(next, text.slice(0, i));
  return next;
};
const marks = (state: Typing) => marksOf(state).map(({ mark, text }) => `${mark}:${text}`);

describe('Yazma ölçümü', () => {
  it('beş doğru karakter bir kelimedir, sonuç dakikaya çevrilir ve yuvarlanır', () => {
    const state = keys(newTyping('a'.repeat(200)), 'a'.repeat(100));
    expect(measure(state, 60_000)).toMatchObject({ wpm: 20, accuracy: 100, correct: 100 });
    expect(measure(state, 30_000).wpm).toBe(40);
    expect(measure(state, 7000).wpm).toBe(171);
    expect(measure(newTyping('a'), 0)).toMatchObject({ wpm: 0, accuracy: 0, confused: [] });
  });

  it('düzeltilen hata hızı düşürmez ama doğruluğa ve harf listesine yazılır', () => {
    let state = keys(newTyping('dağ başı'), 'dag');
    state = type(state, 'da');
    state = type(state, 'dağ');
    expect(state.strokes).toBe(4);
    expect(measure(state, 60_000)).toMatchObject({
      accuracy: 75,
      correct: 3,
      confused: [{ letter: 'ğ', count: 1 }],
    });
  });

  it('silmek ve aynı metni yeniden bildirmek hiçbir şey saymaz', () => {
    const state = keys(newTyping('merhaba'), 'mer');
    expect(type(state, 'mer').strokes).toBe(3);
    expect(type(state, 'm')).toMatchObject({ strokes: 3, misses: {}, typed: 'm' });
  });

  it('I ile ı, İ ile i ayrı harftir; hata Türkçe küçük harfin altında toplanır', () => {
    const state = keys(newTyping('Iİıi'), 'İIiı');
    expect(measure(state, 60_000)).toMatchObject({
      correct: 0,
      confused: [
        { letter: 'ı', count: 2 },
        { letter: 'i', count: 2 },
      ],
    });
  });

  it('bileşik tuşla yazılan â hata sayılmaz: oluşurken beklenir, bitince bakılır', () => {
    let state = keys(newTyping('rüzgâr'), 'rüzg');
    state = type(state, 'rüzg^', true);
    expect(state).toMatchObject({ strokes: 4, misses: {} });
    expect(marks(state)).toEqual(['right:rüzg', 'current:â', 'rest:r']);
    state = type(state, 'rüzgâ', true);
    state = type(state, 'rüzgâ');
    expect(state).toMatchObject({ strokes: 5, misses: {} });
    // İki parça gelen harf (a ve ayrı şapka) de tek harftir.
    expect(type(state, 'rüzga\u0302r')).toMatchObject({ strokes: 6, misses: {} });
    // Harf yanlış tamamlanırsa bir hatadır, iki değil.
    const wrong = type(type(keys(newTyping('ve'), 'v'), 'v^', true), 'vê');
    expect(wrong).toMatchObject({ strokes: 2, misses: { e: 1 } });
  });

  it('telefon kelimeyi toptan değiştirince yalnız değişen harfler sayılır', () => {
    const state = type(keys(newTyping('kapı açık'), 'kapi'), 'kapı ');
    expect(state).toMatchObject({ strokes: 6, misses: { ı: 1 } });
  });

  it('metin doğru, yanlış, sıradaki ve kalan parçalara ayrılır', () => {
    const state = keys(newTyping('bir iki'), 'bur i');
    expect(marks(state)).toEqual(['right:b', 'wrong:i', 'right:r i', 'current:k', 'rest:i']);
    expect(marks(newTyping('ev'))).toEqual(['current:e', 'rest:v']);
  });

  it('son karakterle biter; fazlası ve satır sonu alınmaz', () => {
    const state = type(newTyping('bir iki'), 'bir\niki ve üç');
    expect(state.typed).toBe('bir iki');
    expect(isComplete(state)).toBe(true);
    expect(marks(state)).toEqual(['right:bir iki']);
    expect(isComplete(type(newTyping('â'), '^', true))).toBe(false);
  });
});

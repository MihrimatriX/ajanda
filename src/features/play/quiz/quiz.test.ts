/** Testlerin saf kısmı: puanlama, ulaşılabilirlik, düzenleme, denetim ve örnek test. */
import { describe, expect, it } from 'vitest';
import { samplePlay } from '@/db/sample-play';
import type { Quiz } from '@/db/schema';
import { quizSchema } from '@/db/schema';
import { checkQuiz } from './check';
import {
  addOption,
  addQuestion,
  addResult,
  isSimpleQuiz,
  newQuiz,
  removeResult,
  restorePoints,
  restoreResult,
  setPoints,
  simplify,
} from './edit';
import { moveById } from './maker';
import { outcomeOf, reachOf, resultNames, type Answers } from './score';

/** `points[soru][şık]`: sonuç adından puana. Kimlikler sıradan çıkar: s0, s0-1 … */
const quizOf = (results: string[], points: Record<string, number>[][]): Quiz => ({
  id: 'q',
  title: 'Test',
  intro: '',
  results: results.map((id) => ({ id, title: id, text: 'metin' })),
  questions: points.map((options, q) => ({
    id: `s${q}`,
    text: 'soru',
    options: options.map((point, o) => ({ id: `s${q}-${o}`, text: 'şık', points: point })),
  })),
  updatedAt: 0,
});
const answer = (...options: number[]): Answers =>
  Object.fromEntries(options.map((option, q) => [`s${q}`, `s${q}-${option}`]));

/** Bütün cevap dizilerini tek tek dener; `reachOf`un doğruluğu bununla ölçülür. */
function bruteForce(quiz: Quiz): Set<string> {
  let all: number[][] = [[]];
  for (const { options } of quiz.questions)
    all = all.flatMap((sequence) => options.map((_, i) => [...sequence, i]));
  return new Set(all.map((sequence) => outcomeOf(quiz, answer(...sequence))!.winner.id));
}

describe('sonuç', () => {
  it('en çok puanı toplayan çıkar, puanlar toplanır', () => {
    const quiz = quizOf(
      ['a', 'b'],
      [
        [{ a: 1 }, { b: 2 }],
        [{ a: 1 }, { b: 1 }],
      ],
    );
    const outcome = outcomeOf(quiz, answer(1, 0))!;
    expect(outcome.winner.id).toBe('b');
    expect(outcome.totals.map(({ points }) => points)).toEqual([1, 2]);
    expect(outcome.tied).toEqual([]);
  });

  it('eşitlikte listede önce yazılan çıkar, eşit olan ayrıca söylenir', () => {
    const quiz = quizOf(
      ['a', 'b'],
      [
        [{ a: 1 }, { b: 1 }],
        [{ a: 1 }, { b: 1 }],
      ],
    );
    const outcome = outcomeOf(quiz, answer(1, 0))!;
    expect(outcome.winner.id).toBe('a');
    expect(outcome.tied.map(({ id }) => id)).toEqual(['b']);
  });

  it('cevapsız ya da silinmiş şık puan getirmez, sonuçsuz test `null` verir', () => {
    const quiz = quizOf(['a', 'b'], [[{ a: 1 }, { b: 1 }]]);
    expect(outcomeOf(quiz, { s0: 'silinmiş' })!.totals.map(({ points }) => points)).toEqual([0, 0]);
    expect(outcomeOf({ ...quiz, results: [] }, {})).toBeNull();
  });

  it('boş ve tekrar eden adlar birbirinden ayrılır', () => {
    const names = resultNames({
      results: [
        { id: '1', title: '', text: '' },
        { id: '2', title: 'Kedi', text: '' },
        { id: '3', title: ' Kedi ', text: '' },
      ],
    });
    expect([...names.values()]).toEqual(['1. sonuç', 'Kedi', 'Kedi (3)']);
  });
});

/** Sabit tohumlu üreteç: başarısız olursa aynı testle yeniden bulunur. */
const seeded = (start: number) => {
  let seed = start;
  return (max: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % max;
  };
};

describe('ulaşılabilirlik', () => {
  it('sonradan yazılan sonuç yalnız eşitliğe varabiliyorsa çıkamaz', () => {
    const quiz = quizOf(['a', 'b'], [[{ a: 1, b: 1 }, { a: 1 }]]);
    expect(reachOf(quiz, 'a')).toBe('yes');
    expect(reachOf(quiz, 'b')).toBe('no');
    expect(reachOf({ ...quiz, results: quiz.results.toReversed() }, 'b')).toBe('yes');
  });

  it('puan aldığı hâlde hep geride kalan sonucu bulur', () => {
    const quiz = quizOf(
      ['a', 'b', 'c'],
      [
        [
          { a: 2, c: 1 },
          { b: 2, c: 1 },
        ],
        [{ a: 2 }, { b: 2 }],
        [{ a: 1 }, { b: 1 }],
      ],
    );
    expect(quiz.results.map(({ id }) => reachOf(quiz, id))).toEqual(['yes', 'yes', 'no']);
  });

  it('bütün dizileri deneyen hesapla aynı sonucu verir', () => {
    const next = seeded(7);
    for (let round = 0; round < 150; round += 1) {
      const ids = ['a', 'b', 'c', 'd'].slice(0, 2 + next(3));
      const quiz = quizOf(
        ids,
        Array.from({ length: 2 + next(4) }, () =>
          Array.from({ length: 2 + next(3) }, () =>
            Object.fromEntries(ids.map((id) => [id, next(3) === 0 ? next(4) : 0])),
          ),
        ),
      );
      const reached = bruteForce(quiz);
      for (const id of ids) expect(reachOf(quiz, id)).toBe(reached.has(id) ? 'yes' : 'no');
    }
  });

  it('çok büyük testte de kısa sürer ve yanlış alarm vermez', () => {
    const next = seeded(11);
    const ids = Array.from({ length: 8 }, (_, i) => `r${i}`);
    const quiz = quizOf(
      ids,
      Array.from({ length: 25 }, () =>
        Array.from({ length: 6 }, () => Object.fromEntries(ids.map((id) => [id, next(4)]))),
      ),
    );
    const start = performance.now();
    expect(ids.map((id) => reachOf(quiz, id))).toEqual(ids.map(() => 'yes'));
    expect(performance.now() - start).toBeLessThan(3000);
  });
});

describe('düzenleme', () => {
  it('yeni test ilk hâliyle çözülebilir: her sonuca bir yol vardır', () => {
    const quiz = { ...newQuiz('Hangi mevsimsin?'), updatedAt: 0 };
    expect(quiz.results).toHaveLength(2);
    expect(quiz.questions).toHaveLength(2);
    expect(quiz.results.map(({ id }) => reachOf(quiz, id))).toEqual(['yes', 'yes']);
    expect(quizSchema.safeParse(quiz).success).toBe(true);
  });

  it('eklenen soru her sonuca bir şık verir, eklenen şık boşta kalan sonuca gider', () => {
    const wide = addQuestion(addResult({ ...newQuiz('Test'), updatedAt: 0 }));
    const [, , third] = wide.results;
    expect(wide.questions.at(-1)!.options.map(({ points }) => Object.keys(points)[0])).toEqual(
      wide.results.map(({ id }) => id),
    );
    const more = addOption(wide, wide.questions[0]!.id);
    expect(more.questions[0]!.options.at(-1)!.points).toEqual({ [third!.id]: 1 });
  });

  it('silinen sonucun puanları da gider; geri alınca yeri ve puanlarıyla döner', () => {
    const quiz = quizOf(['a', 'b', 'c'], [[{ a: 1 }, { b: 2, c: 1 }]]);
    const without = removeResult(quiz, 'b');
    expect(without.results.map(({ id }) => id)).toEqual(['a', 'c']);
    expect(without.questions[0]!.options[1]!.points).toEqual({ c: 1 });
    expect(restoreResult(without, quiz, 'b')).toEqual(quiz);
  });

  it('ayrıntılı puan basitleşir ve geri alınır', () => {
    const quiz = quizOf(['a', 'b'], [[{ a: 1, b: 3 }, {}]]);
    expect(isSimpleQuiz(quiz)).toBe(false);
    const simple = simplify(quiz);
    expect(simple.questions[0]!.options.map(({ points }) => points)).toEqual([{ b: 1 }, {}]);
    expect(isSimpleQuiz(simple)).toBe(true);
    expect(restorePoints(simple, quiz)).toEqual(quiz);
    expect(setPoints({ a: 2 }, 'a', 0)).toEqual({});
  });

  it('uçtaki öğe taşınmaz, ortadaki yer değiştirir', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(moveById(items, 'a', -1)).toEqual(items);
    expect(moveById(items, 'b', 1).map(({ id }) => id)).toEqual(['a', 'c', 'b']);
  });
});

describe('denetim', () => {
  it('boş metni, puansız şıkkı ve çıkmayan sonucu yerleriyle söyler', () => {
    const quiz = quizOf(
      ['a', 'b'],
      [
        [{ a: 1 }, {}],
        [{ a: 1 }, { a: 1 }],
      ],
    );
    quiz.questions[1]!.text = ' ';
    expect(checkQuiz(quiz).map(({ place }) => place)).toEqual([
      'result:b',
      'question:s1',
      'points:s0-1',
    ]);
  });

  it('örnek testte eksik yoktur ve her sonuç çıkabilir', () => {
    const [quiz] = samplePlay('2026-12-28').quizzes;
    expect(quiz!.id).toBe('ornek-test-mola');
    expect(quiz!.questions).toHaveLength(5);
    expect(quiz!.questions.every(({ options }) => options.length === 4)).toBe(true);
    expect(checkQuiz(quiz!)).toEqual([]);
    expect(isSimpleQuiz(quiz!)).toBe(true);
  });
});

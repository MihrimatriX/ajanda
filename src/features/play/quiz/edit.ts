/**
 * Test düzenleyicisinin değişiklikleri: `(test) => yeni test`. Kaydetme quizzes.ts'dedir.
 *
 * Yeni şık, sonuçlardan birine 1 puanla gelir; kullanıcı puanlamayı hiç düşünmeden çalışan bir test
 * elde eder. Ayrıntılı puan isteyen aynı kayda 0 ile 3 arası değer yazar, biçim değişmez.
 */
import type { Quiz } from '@/db/schema';
import { clamp } from '@/lib/numbers';
import { newId } from '@/lib/random';
import { removeById, replaceById } from './maker';
import type { Option, Question, Result } from './score';

export const MIN_RESULTS = 2;
export const MIN_QUESTIONS = 2;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;
export const MAX_POINTS = 3;

const newResult = (): Result => ({ id: newId(), title: '', text: '' });
const newOption = (resultId: string | undefined): Option => ({
  id: newId(),
  text: '',
  points: resultId ? { [resultId]: 1 } : {},
});

/** Her sonuca bir şık düşer: soru eklenir eklenmez bütün sonuçlara yol vardır. */
const newQuestion = (results: readonly Result[]): Question => ({
  id: newId(),
  text: '',
  options: Array.from({ length: clamp(results.length, MIN_OPTIONS, MAX_OPTIONS) }, (_, i) =>
    newOption(results[i]?.id),
  ),
});

export function newQuiz(title: string): Omit<Quiz, 'updatedAt'> {
  const results = [newResult(), newResult()];
  return {
    id: newId(),
    title,
    intro: '',
    results,
    questions: [newQuestion(results), newQuestion(results)],
  };
}

export const editResult = (quiz: Quiz, id: string, change: Partial<Omit<Result, 'id'>>): Quiz => ({
  ...quiz,
  results: replaceById(quiz.results, id, (result) => ({ ...result, ...change })),
});

export const editQuestion = (
  quiz: Quiz,
  id: string,
  change: (question: Question) => Question,
): Quiz => ({ ...quiz, questions: replaceById(quiz.questions, id, change) });

export const editOption = (
  quiz: Quiz,
  questionId: string,
  optionId: string,
  change: Partial<Omit<Option, 'id'>>,
): Quiz =>
  editQuestion(quiz, questionId, (question) => ({
    ...question,
    options: replaceById(question.options, optionId, (option) => ({ ...option, ...change })),
  }));

export const addResult = (quiz: Quiz): Quiz => ({
  ...quiz,
  results: [...quiz.results, newResult()],
});
export const addQuestion = (quiz: Quiz): Quiz => ({
  ...quiz,
  questions: [...quiz.questions, newQuestion(quiz.results)],
});

/** Yeni şık, bu soruda henüz puan almayan ilk sonuca verilir. */
export const addOption = (quiz: Quiz, questionId: string): Quiz =>
  editQuestion(quiz, questionId, (question) => {
    const missing = quiz.results.find(
      ({ id }) => !question.options.some(({ points }) => (points[id] ?? 0) > 0),
    );
    return {
      ...question,
      options: [...question.options, newOption((missing ?? quiz.results[0])?.id)],
    };
  });

/** Şıkların o sonuca verdiği puanlar da gider; kalsaydı görünmeyen bir sonuca yazılırlardı. */
export const removeResult = (quiz: Quiz, id: string): Quiz => ({
  ...quiz,
  results: removeById(quiz.results, id),
  questions: quiz.questions.map((question) => ({
    ...question,
    options: question.options.map((option) => ({
      ...option,
      points: setPoints(option.points, id, 0),
    })),
  })),
});

/** Silinen sonucu eski yerine, duran şıklardaki puanlarıyla geri koyar. */
export function restoreResult(quiz: Quiz, before: Quiz, id: string): Quiz {
  const index = before.results.findIndex((result) => result.id === id);
  const result = before.results[index];
  if (!result) return quiz;
  const points = new Map(
    before.questions.flatMap(({ options }) =>
      options.map((option) => [option.id, option.points[id] ?? 0]),
    ),
  );
  return {
    ...quiz,
    results: quiz.results.toSpliced(index, 0, result),
    questions: quiz.questions.map((question) => ({
      ...question,
      options: question.options.map((option) => ({
        ...option,
        points: setPoints(option.points, id, points.get(option.id) ?? 0),
      })),
    })),
  };
}

/** Sıfır puan yazılmaz, satırı silinir. */
export function setPoints(
  points: Option['points'],
  resultId: string,
  value: number,
): Option['points'] {
  const { [resultId]: _, ...rest } = points;
  return value === 0 ? rest : { ...rest, [resultId]: value };
}

/** “Bu şık şu sonuca 1 puan” diye anlatılabiliyor mu? Puansız şık da basittir. */
export const isSimple = ({ points }: Option): boolean => {
  const values = Object.values(points);
  return values.length === 0 || (values.length === 1 && values[0] === 1);
};
export const isSimpleQuiz = (quiz: Quiz): boolean =>
  quiz.questions.every(({ options }) => options.every(isSimple));

/** Ayrıntılı puanı bırakır: her şık, en çok puan verdiği sonuca 1 puan verir. */
export const simplify = (quiz: Quiz): Quiz => ({
  ...quiz,
  questions: quiz.questions.map((question) => ({
    ...question,
    options: question.options.map((option) => {
      const top = quiz.results.reduce<Result | null>(
        (best, result) =>
          (option.points[result.id] ?? 0) > (best ? (option.points[best.id] ?? 0) : 0)
            ? result
            : best,
        null,
      );
      return { ...option, points: top ? { [top.id]: 1 } : {} };
    }),
  })),
});

/** `simplify`ın geri alması: yalnız puanları eski hâline çevirir, arada yazılan metin kalır. */
export function restorePoints(quiz: Quiz, before: Quiz): Quiz {
  const points = new Map(
    before.questions.flatMap(({ options }) => options.map((option) => [option.id, option.points])),
  );
  return {
    ...quiz,
    questions: quiz.questions.map((question) => ({
      ...question,
      options: question.options.map((option) => ({
        ...option,
        points: points.get(option.id) ?? option.points,
      })),
    })),
  };
}

/**
 * Testlerin veri katmanı: `quizzes` tablosu. Çözülen testin sonucu saklanmaz.
 *
 * Bir test tek satırdır; soruları ve şıkları içindedir. Bu yüzden değişiklik, kaydın son hâli
 * işlemin içinde yeniden okunarak uygulanır: arka arkaya iki tuş birbirinin üstüne yazmaz.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { Quiz } from '@/db/schema';
import { toast } from '@/ui/toast';
import { newQuiz } from './edit';

/** Son düzenlenen önce. */
export const useQuizzes = (): Quiz[] =>
  useSuspendingLiveQuery(() => db.quizzes.orderBy('updatedAt').reverse().toArray(), ['quizzes']);

/** Test silinmişse ya da adres yanlışsa `null`. */
export const useQuiz = (id: string): Quiz | null =>
  useSuspendingLiveQuery(async () => (await db.quizzes.get(id)) ?? null, ['quiz', id]);

export async function addQuiz(title: string): Promise<string> {
  const quiz = { ...newQuiz(title), updatedAt: Date.now() };
  await db.quizzes.add(quiz);
  return quiz.id;
}

export const editQuiz = (id: string, change: (quiz: Quiz) => Quiz): Promise<void> =>
  db.transaction('rw', db.quizzes, async () => {
    const quiz = await db.quizzes.get(id);
    if (quiz) await db.quizzes.put({ ...change(quiz), updatedAt: Date.now() });
  });

export async function deleteQuiz(quiz: Quiz): Promise<void> {
  await db.quizzes.delete(quiz.id);
  toast('Test silindi.', () => db.quizzes.put(quiz));
}

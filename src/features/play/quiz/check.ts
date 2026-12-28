/**
 * Testin eksikleri. Kaydetmeyi ve çözmeyi engellemez, yalnız düzenleyicide sayar: yarım test de
 * denenebilsin.
 */
import type { Quiz } from '@/db/schema';
import type { Issue } from './maker';
import { reachOf, resultNames } from './score';

const blank = (text: string) => text.trim() === '';

export function checkQuiz(quiz: Quiz): Issue[] {
  const names = resultNames(quiz);
  const texts = [
    ...(blank(quiz.title) ? [{ place: 'title', message: 'Testin adı boş.' }] : []),
    ...quiz.results.flatMap(({ id, title, text }, index): Issue[] => {
      if (blank(title))
        return [{ place: `result:${id}`, message: `${index + 1}. sonucun adı boş.` }];
      if (blank(text))
        return [{ place: `result-text:${id}`, message: `“${title.trim()}” sonucunun metni boş.` }];
      return [];
    }),
    // Soru başına tek satır: yeni bir sorunun beş boş alanı beş ayrı uyarı olmasın.
    ...quiz.questions.flatMap(({ id, text, options }, index): Issue[] => {
      if (blank(text)) return [{ place: `question:${id}`, message: `${index + 1}. soru boş.` }];
      const empty = options.find((option) => blank(option.text));
      return empty
        ? [{ place: `option:${empty.id}`, message: `${index + 1}. soruda boş şık var.` }]
        : [];
    }),
  ];
  const pointless = quiz.questions.flatMap(({ options }, index) =>
    options.flatMap(({ id, points }, i) =>
      quiz.results.some((result) => (points[result.id] ?? 0) !== 0)
        ? []
        : [
            {
              place: `points:${id}`,
              message: `${index + 1}. sorunun ${i + 1}. şıkkı hiçbir sonuca puan vermiyor.`,
            },
          ],
    ),
  );
  const unreachable = quiz.results.flatMap(({ id }): Issue[] => {
    const reach = reachOf(quiz, id);
    if (reach === 'yes') return [];
    const name = names.get(id) ?? '';
    return [
      {
        place: `result:${id}`,
        message:
          reach === 'no'
            ? `“${name}” hiç çıkmıyor: hangi şıklar seçilirse seçilsin öne geçemiyor. Ona puan veren şık ekle.`
            : `“${name}” çıkmayabilir. Test büyük olduğu için bütün olasılıklar denenmedi; denenenlerde öne geçemedi.`,
      },
    ];
  });
  return [...unreachable, ...texts, ...pointless];
}

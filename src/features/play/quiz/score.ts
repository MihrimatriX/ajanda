/**
 * “Hangisisin” testinin kuralları: puanları toplamak, kazananı bulmak, bir sonucun hiç çıkıp
 * çıkamayacağını hesaplamak.
 *
 * Eşitlik kuralı: listede önce yazılan sonuç kazanır. Rastgele seçim olsaydı aynı cevaplar iki
 * kişide iki ayrı sonuç verirdi.
 */
import type { Quiz } from '@/db/schema';
import { sum } from '@/lib/numbers';

export type Result = Quiz['results'][number];
export type Question = Quiz['questions'][number];
export type Option = Question['options'][number];

/** Sorunun kimliğinden, seçilen şıkkın kimliğine. */
export type Answers = Readonly<Record<string, string>>;

/** Ekrandaki adlar. Boş ad yerini sırasına bırakır, tekrar eden ad sırasıyla ayrılır. */
export function resultNames({ results }: Pick<Quiz, 'results'>): Map<string, string> {
  const seen = new Set<string>();
  return new Map(
    results.map(({ id, title }, index) => {
      let name = title.trim() || `${index + 1}. sonuç`;
      if (seen.has(name)) name = `${name} (${index + 1})`;
      seen.add(name);
      return [id, name];
    }),
  );
}

export interface Outcome {
  winner: Result;
  /** Kazananla aynı puanı alan öbür sonuçlar. */
  tied: Result[];
  totals: { result: Result; points: number }[];
}

/** Sonuç listesi boşsa `null`. Silinmiş şıkka verilen cevap puan getirmez. */
export function outcomeOf(quiz: Quiz, answers: Answers): Outcome | null {
  const chosen = quiz.questions.flatMap(({ id, options }) =>
    options.filter((option) => option.id === answers[id]),
  );
  const totals = quiz.results.map((result) => ({
    result,
    points: sum(chosen.map(({ points }) => points[result.id] ?? 0)),
  }));
  const best = Math.max(...totals.map(({ points }) => points));
  const [first, ...tied] = totals.filter(({ points }) => points === best);
  return first ? { winner: first.result, tied: tied.map(({ result }) => result), totals } : null;
}

type Margins = readonly number[];

const covers = (a: Margins, b: Margins) => a.every((value, i) => value >= (b[i] ?? 0));

/** Bir başkasından hiçbir yönden iyi olmayan durumları atar. */
function best(states: readonly Margins[]): Margins[] {
  const kept: Margins[] = [];
  // Toplamı büyük olan, küçüğün altında kalamaz; büyükten başlayınca geriye bakmak yeter.
  for (const state of states.toSorted((a, b) => sum(b) - sum(a)))
    if (!kept.some((other) => covers(other, state))) kept.push(state);
  return kept;
}

/**
 * Elde tutulan durum sayısının sınırları. Çıkabilen sonucun yolu neredeyse hep dar aramada bulunur;
 * geniş arama yalnız bulunamayınca yapılır, düzenleyici her tuşta beklemesin.
 */
const STATE_LIMITS = [10, 200];

/**
 * Sonucu kazandıran bir cevap dizisi var mı?
 *
 * Bütün diziler tek tek denenmez: on soruda bir milyonu geçerler. Soru soru ilerlenir ve yalnız
 * sonucun rakiplerine farkı tutulur. Fark ne kadar büyükse o kadar iyi olduğundan, her yönden geride
 * kalan durum atılabilir; cevap yine kesindir. Durumlar sınırı aşarsa en umutluları kalır: o zaman
 * bulunan yol yine geçerlidir, bulunamaması ise `unknown` demektir.
 */
export function reachOf(quiz: Quiz, resultId: string): 'yes' | 'no' | 'unknown' {
  const place = quiz.results.findIndex(({ id }) => id === resultId);
  const rivals = quiz.results.flatMap(({ id }, index) =>
    // Önce yazılan rakip eşitlikte kazanır; onu geçmek gerekir.
    index === place ? [] : [{ id, mustPass: index < place }],
  );
  const gains = quiz.questions
    .filter(({ options }) => options.length > 0)
    .map(({ options }) =>
      options.map(({ points }) =>
        rivals.map(({ id }) => (points[resultId] ?? 0) - (points[id] ?? 0)),
      ),
    );

  for (const limit of STATE_LIMITS) {
    let states: Margins[] = [rivals.map(() => 0)];
    let complete = true;
    for (const options of gains) {
      states = best(
        options.flatMap((gain) =>
          states.map((state) => state.map((value, i) => value + (gain[i] ?? 0))),
        ),
      );
      if (states.length <= limit) continue;
      complete = false;
      states = states.toSorted((a, b) => Math.min(...b) - Math.min(...a)).slice(0, limit);
    }
    const wins = states.some((state) =>
      state.every((value, i) => (rivals[i]?.mustPass ? value > 0 : value >= 0)),
    );
    if (wins) return 'yes';
    if (complete) return 'no';
  }
  return 'unknown';
}

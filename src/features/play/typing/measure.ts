/**
 * Yazma hızının kuralları: ne doğru, ne yanlış, sonuç kaç. Girdi tuş değil, alanın içindeki metindir;
 * telefon klavyesi, bileşik tuşlar (^ ile â) ve silme aynı yoldan geçer.
 */
import { lower } from '@/lib/text';

export interface Typing {
  target: string;
  /** Alanda görünen metin. */
  typed: string;
  /** `typed`ın sayılmış kısmı; bileşik harf tamamlanana kadar son karakter bekler. */
  counted: string;
  /** Basılan karakter; silip yeniden yazılan yeniden sayılır. */
  strokes: number;
  /** Beklenen harften, onun yerine kaç kez yanlış basıldığına. */
  misses: Readonly<Record<string, number>>;
}

export const newTyping = (target: string): Typing => ({
  target,
  typed: '',
  counted: '',
  strokes: 0,
  misses: {},
});

const sharedLength = (a: string, b: string): number => {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return i;
};

/**
 * Alanın yeni içeriğini işler. `composing`: harf daha oluşuyor (`^` basıldı, `a` bekleniyor ya da
 * telefon kelimeyi tamamlamadı). O sırada son karakter yanlışsa hata sayılmaz, tamamlanınca bakılır.
 */
export function type(state: Typing, value: string, composing = false): Typing {
  const { target } = state;
  // Bazı klavyeler â'yı harf ve işaret olarak iki parça yollar; NFC birleştirir.
  const typed = value.normalize('NFC').replaceAll('\n', ' ').slice(0, target.length);
  const last = typed.length - 1;
  const counted = composing && typed[last] !== target[last] ? typed.slice(0, -1) : typed;
  const misses = { ...state.misses };
  let { strokes } = state;
  for (let i = sharedLength(state.counted, counted); i < counted.length; i += 1) {
    strokes += 1;
    const expected = target[i] ?? '';
    if (counted[i] === expected) continue;
    // Türkçe küçük harfle toplanır: “I” ile “ı”, “İ” ile “i” aynı satırdadır.
    const letter = lower(expected);
    misses[letter] = (misses[letter] ?? 0) + 1;
  }
  return { target, typed, counted, strokes, misses };
}

/** Son karaktere kadar yazıldı mı; oluşmakta olan harf beklenir. */
export const isComplete = ({ target, counted }: Typing): boolean =>
  counted.length === target.length;

export type Mark = 'right' | 'wrong' | 'current' | 'rest';

/** Ekrandaki parçalar: aynı durumdaki komşu harfler tek parçadır, yüzlerce öğe çizilmez. */
export function marksOf({
  target,
  typed,
  counted,
}: Typing): { at: number; mark: Mark; text: string }[] {
  const marks: { at: number; mark: Mark; text: string }[] = [];
  const add = (at: number, mark: Mark, text: string) => {
    const previous = marks.at(-1);
    if (previous?.mark === mark) previous.text += text;
    else if (text) marks.push({ at, mark, text });
  };
  for (let i = 0; i < counted.length; i += 1)
    add(i, typed[i] === target[i] ? 'right' : 'wrong', target[i] ?? '');
  add(counted.length, 'current', target[counted.length] ?? '');
  add(counted.length + 1, 'rest', target.slice(counted.length + 1));
  return marks;
}

export interface Result {
  /** Dakikada kelime; bir kelime beş doğru karakter sayılır. */
  wpm: number;
  /** Yüzde: basılan karakterlerin kaçı ilk seferde doğruydu. */
  accuracy: number;
  correct: number;
  strokes: number;
  /** En çok yanlış basılan harfler, çoktan aza. */
  confused: readonly { letter: string; count: number }[];
}

export function measure(state: Typing, ms: number): Result {
  const { target, counted, strokes, misses } = state;
  let correct = 0;
  for (let i = 0; i < counted.length; i += 1) if (counted[i] === target[i]) correct += 1;
  const wrong = Object.values(misses).reduce((a, b) => a + b, 0);
  return {
    wpm: ms <= 0 ? 0 : Math.round(correct / 5 / (ms / 60_000)),
    accuracy: strokes === 0 ? 0 : Math.round(((strokes - wrong) / strokes) * 100),
    correct,
    strokes,
    confused: Object.entries(misses)
      .map(([letter, count]) => ({ letter, count }))
      .toSorted((a, b) => b.count - a.count || a.letter.localeCompare(b.letter, 'tr'))
      .slice(0, 5),
  };
}

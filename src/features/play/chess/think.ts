/**
 * Rakibe soru sormak. Her soru kendi Worker'ını açar: vazgeçmek onu kapatmaktır, geç gelen yanıtı
 * ayıklamak gerekmez.
 */
import type { Choice, Question } from './search';

/** Kolay düzey anında yanıtlar; bu kadar beklenir ki hamlenin oynandığı görülsün. */
const SHORTEST_MS = 450;
/** Worker yoksa arama sayfayı durdurur; o zaman Zor da kısa düşünür. */
const BLOCKING_MS = 300;

/** Dönen işlev vazgeçer; ondan sonra `done` çağrılmaz. */
export function think(question: Question, done: (choice: Choice | null) => void): () => void {
  const from = performance.now();
  let worker: Worker | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancelled = false;

  const answer = (choice: Choice | null) => {
    worker?.terminate();
    if (cancelled) return;
    timer = setTimeout(() => done(choice), Math.max(0, SHORTEST_MS - (performance.now() - from)));
  };
  const thinkHere = async () => {
    const { chooseMove } = await import('./search');
    if (!cancelled) answer(chooseMove(question, { ms: BLOCKING_MS }));
  };

  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', (event: MessageEvent<Choice | null>) => answer(event.data));
    // Betik inmediğinde.
    worker.addEventListener('error', () => void thinkHere(), { once: true });
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- alıcı pencere değil, Worker
    worker.postMessage(question);
  } catch {
    // Worker yok ya da tarayıcı kurulmasına izin vermiyor.
    void thinkHere();
  }
  return () => {
    cancelled = true;
    clearTimeout(timer);
    worker?.terminate();
  };
}

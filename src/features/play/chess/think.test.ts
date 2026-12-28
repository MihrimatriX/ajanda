import { Chess } from 'chess.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Choice, Question } from './search';
import { think } from './think';

const question: Question = { fen: new Chess().fen(), level: 'easy', seen: [] };
const ask = () => new Promise<Choice | null>((resolve) => think(question, resolve));

/** Testin yanıtını elle verdiği Worker. */
class FakeWorker extends EventTarget {
  static last: FakeWorker | null = null;
  asked: unknown = null;
  terminate = vi.fn<() => void>();
  constructor() {
    super();
    FakeWorker.last = this;
  }
  postMessage(message: unknown) {
    this.asked = message;
  }
}

afterEach(() => vi.unstubAllGlobals());

describe('Rakibe soru', () => {
  it('Worker yoksa hamle yine gelir', async () => {
    expect(await ask()).toMatchObject({ from: expect.any(String), to: expect.any(String) });
  });

  it('Worker açılıp betiği inmezse hamle sayfada aranır', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const answer = ask();
    FakeWorker.last?.dispatchEvent(new Event('error'));
    expect(await answer).not.toBeNull();
  });

  it('Worker’ın yanıtı verilir ve Worker kapatılır', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const answer = ask();
    expect(FakeWorker.last?.asked).toEqual(question);
    const choice = { from: 'e2', to: 'e4' };
    FakeWorker.last?.dispatchEvent(new MessageEvent('message', { data: choice }));
    expect(await answer).toEqual(choice);
    expect(FakeWorker.last?.terminate).toHaveBeenCalledWith();
  });

  it('vazgeçilen soru yanıtlanmaz', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const done = vi.fn<(choice: Choice | null) => void>();
    const cancel = think(question, done);
    FakeWorker.last?.dispatchEvent(new MessageEvent('message', { data: null }));
    cancel();
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(done).not.toHaveBeenCalled();
    expect(FakeWorker.last?.terminate).toHaveBeenCalledWith();
  });
});

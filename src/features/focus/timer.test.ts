import { beforeEach, describe, expect, it } from 'vitest';
import { db, emptyDocuments, readDocument, writeDocument } from '@/db/db';
import {
  goToPhase,
  nextPhase,
  pauseTimer,
  remainingSeconds,
  setMinutes,
  settleTimer,
  skipPhase,
  startTimer,
} from './timer';

const NOW = new Date(2026, 11, 28, 10, 0).getTime();
const fresh = emptyDocuments.timer;

describe('sayaç', () => {
  it('kalanı bitiş anından bulur; arada kaç saniye uyuduğunun önemi yoktur', () => {
    const running = startTimer(fresh, NOW);
    expect(remainingSeconds(running, NOW + 60_000)).toBe(24 * 60);
    expect(remainingSeconds(running, NOW + 10 * 3_600_000)).toBe(0);
  });

  it('duraklatıp sürdürünce kaldığı yerden gider', () => {
    const paused = pauseTimer(startTimer(fresh, NOW), NOW + 5 * 60_000);
    expect(paused).toMatchObject({ endsAt: null, remaining: 20 * 60 });
    const again = startTimer(paused, NOW + 3_600_000);
    expect(remainingSeconds(again, NOW + 3_600_000)).toBe(20 * 60);
  });

  it('dört odakta bir uzun molaya geçer', () => {
    const phases = [];
    let timer = fresh;
    for (let i = 0; i < 8; i += 1) {
      timer = nextPhase(timer);
      phases.push(timer.phase);
    }
    expect(phases).toEqual(['short', 'focus', 'short', 'focus', 'short', 'focus', 'long', 'focus']);
  });

  it('çalışan sürenin altından süreyi çekmez', () => {
    const running = startTimer(fresh, NOW);
    expect(setMinutes(running, 'focus', 50).endsAt).toBe(running.endsAt);
    expect(setMinutes(fresh, 'focus', 50).remaining).toBe(50 * 60);
    expect(setMinutes(fresh, 'short', 10).remaining).toBe(25 * 60);
    // Yeni süre sıradaki tura kalır.
    expect(nextPhase(nextPhase(setMinutes(running, 'focus', 50))).remaining).toBe(50 * 60);
  });
});

describe('kayıt', () => {
  beforeEach(() => writeDocument('timer', { ...startTimer(fresh, NOW), taskId: 'gorev' }));

  it('süre ayarı çalışırken değişse de yapılan dakikayı yazar', async () => {
    await writeDocument('timer', setMinutes(await readDocument('timer'), 'focus', 50));
    expect(await settleTimer(NOW + 25 * 60_000)).toBe('focus');
    expect(await db.focusSessions.toArray()).toMatchObject([{ minutes: 25, startedAt: NOW }]);
  });

  it('süresi dolan odağı bir kez yazar', async () => {
    const end = NOW + 25 * 60_000;
    expect(await settleTimer(end - 1)).toBeNull();
    // İki sekme aynı anda fark eder.
    const results = await Promise.all([settleTimer(end + 5), settleTimer(end + 5)]);
    expect(results.toSorted((a, b) => Number(a === null) - Number(b === null))).toEqual([
      'focus',
      null,
    ]);
    expect(await db.focusSessions.toArray()).toMatchObject([
      { taskId: 'gorev', minutes: 25, startedAt: NOW, day: '2026-12-28' },
    ]);
    expect(await readDocument('timer')).toMatchObject({ phase: 'short', endsAt: null });
  });

  it('erken bitirilen odağın geçen dakikalarını yazar', async () => {
    await skipPhase(NOW + 12.6 * 60_000);
    expect(await db.focusSessions.toArray()).toMatchObject([{ minutes: 12 }]);
  });

  it('bir dakikayı bulmayan denemeyi yazmaz ve turdan saymaz', async () => {
    await skipPhase(NOW + 20_000);
    expect(await db.focusSessions.count()).toBe(0);
    expect((await readDocument('timer')).completed).toBe(0);
  });

  it('moladan kayıt çıkmaz', async () => {
    await writeDocument('timer', startTimer(goToPhase(fresh, 'short'), NOW));
    expect(await settleTimer(NOW + 6 * 60_000)).toBe('short');
    expect(await db.focusSessions.count()).toBe(0);
  });
});

/**
 * Odak sayacının kuralları. Durum `documents` tablosundaki tek `timer` kaydıdır; bileşende değil
 * veritabanında durduğu için sayfa yenilense de sürer, açık bütün sekmeler aynı süreyi görür.
 *
 * Dosyanın üst yarısı saf işlevlerdir: sayacı ve anı (`now`) alır, yeni sayacı verir; saat
 * dışarıdan geldiği için testler beklemeden çalışır. Alt yarıdaki iki işlev, sayaçla birlikte odak
 * kaydını da aynı işlemde (transaction) yazar.
 */
import { db, readDocument, writeDocument } from '@/db/db';
import type { Timer } from '@/db/schema';
import { toDayKey } from '@/lib/dates';
import { newId } from '@/lib/random';

export type Phase = Timer['phase'];

export const phaseNames: Record<Phase, string> = {
  focus: 'Odak',
  short: 'Kısa mola',
  long: 'Uzun mola',
};

/** Uzun mola kaç odakta bir gelir. */
export const ROUND = 4;

/** Süren aşamanın bütün süresi, saniye. */
export const phaseSeconds = (timer: Timer): number => timer.length * 60;

/**
 * Kalan süre bitiş anından hesaplanır, geri sayılarak değil: sekme uyusa, sayfa yenilense
 * ya da bilgisayar kapansa bile doğru kalır.
 */
export const remainingSeconds = (timer: Timer, now: number): number =>
  timer.endsAt === null ? timer.remaining : Math.max(0, (timer.endsAt - now) / 1000);

/** Zaten çalışıyorsa dokunmaz: iki sekmede birden “Başlat”a basmak bitişi ötelemez. */
export const startTimer = (timer: Timer, now: number): Timer =>
  timer.endsAt === null ? { ...timer, endsAt: now + timer.remaining * 1000 } : timer;

export const pauseTimer = (timer: Timer, now: number): Timer => ({
  ...timer,
  remaining: Math.ceil(remainingSeconds(timer, now)),
  endsAt: null,
});

/** Aşamaya baştan ve durmuş olarak geçer; “Başa al” da budur. */
export const goToPhase = (timer: Timer, phase: Phase): Timer => ({
  ...timer,
  phase,
  endsAt: null,
  length: timer.minutes[phase],
  remaining: timer.minutes[phase] * 60,
});

/** Süre bitince sıradaki aşama. Kendiliğinden başlamaz, kullanıcı başlatır. */
export function nextPhase(timer: Timer): Timer {
  if (timer.phase !== 'focus') return goToPhase(timer, 'focus');
  const completed = timer.completed + 1;
  return goToPhase({ ...timer, completed }, completed % ROUND === 0 ? 'long' : 'short');
}

export function setMinutes(timer: Timer, phase: Phase, minutes: number): Timer {
  const next = { ...timer, minutes: { ...timer.minutes, [phase]: minutes } };
  // Çalışan ya da yarıda duran tur kendi süresiyle (`length`) biter ve o süreyle kaydedilir; yalnız
  // el değmemiş aşama hemen uyar.
  const untouched = timer.endsAt === null && timer.remaining === phaseSeconds(timer);
  return phase === timer.phase && untouched ? goToPhase(next, phase) : next;
}

/** Kaydın günü bitiş anından gelir: gece yarısını geçen odak, bittiği güne yazılır. */
const logSession = (timer: Timer, minutes: number, endedAt: number) =>
  db.focusSessions.add({
    id: newId(),
    taskId: timer.taskId,
    day: toDayKey(new Date(endedAt)),
    startedAt: endedAt - minutes * 60_000,
    minutes,
  });

/**
 * Süresi dolan aşamayı kapatır: odaksa kaydeder, sıradakine geçer. Tek işlemde olduğu için
 * iki sekme aynı anda çağırsa da kayıt bir kez yazılır.
 */
export function settleTimer(now: number): Promise<Phase | null> {
  return db.transaction('rw', db.documents, db.focusSessions, async () => {
    const timer = await readDocument('timer');
    if (timer.endsAt === null || timer.endsAt > now) return null;
    if (timer.phase === 'focus') await logSession(timer, timer.length, timer.endsAt);
    await writeDocument('timer', nextPhase(timer));
    return timer.phase;
  });
}

/**
 * Aşamayı erken bitirir. Odağın tamamlanan dakikaları kaydedilir. Bir dakikayı bulmayan odak hiç
 * sayılmaz: kaydı da yoktur, dört odakta bir gelen uzun molaya da yaklaştırmaz.
 */
export function skipPhase(now: number): Promise<void> {
  return db.transaction('rw', db.documents, db.focusSessions, async () => {
    const timer = await readDocument('timer');
    const elapsed = Math.floor((phaseSeconds(timer) - remainingSeconds(timer, now)) / 60);
    if (timer.phase === 'focus' && elapsed >= 1) await logSession(timer, elapsed, now);
    await writeDocument(
      'timer',
      timer.phase === 'focus' && elapsed < 1 ? goToPhase(timer, 'short') : nextPhase(timer),
    );
  });
}

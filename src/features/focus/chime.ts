import { audio, tone } from '@/lib/audio';

/**
 * İki notalık kısa zil. Sayaç, sayfada hiçbir şeye basılmadan biterse tarayıcı sesi başlatmaz;
 * sorun değil, aynı anda ekranda da yazıyor.
 */
export function chime(): void {
  const target = audio();
  if (!target) return;
  tone(target, { frequency: 660, length: 0.35 });
  tone(target, { frequency: 880, at: target.currentTime + 0.22, length: 0.5 });
}

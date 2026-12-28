/**
 * Ses üretmenin ortak ayağı: tek `AudioContext`, birkaç kısa oyun sesi ve elle basılan notalar.
 * Ses dosyası yoktur, hepsini Web Audio üretir.
 *
 * Bağlam ilk basışta açılır ve açık kalır: tarayıcılar aynı anda birkaç taneden fazlasına izin
 * vermez, her seste yenisini açmak da ilk notayı geciktirir. Kullanıcı sayfada hiçbir şeye
 * basmadan çağrılırsa tarayıcı sesi başlatmaz; o durumda sessizce geçilir.
 */
let context: AudioContext | null = null;

/**
 * Ses bağlamı; tarayıcı vermiyorsa `null`. Yalnız olay işleyicisinden çağrılmalı, çünkü `resume`
 * kullanıcının basışını ister.
 */
export function audio(): AudioContext | null {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

/** Tek nota: `at` ses saatine göre saniye, `length` saniye. */
export function tone(
  target: AudioContext,
  {
    frequency,
    at = target.currentTime,
    length = 0.15,
    volume = 0.12,
    type = 'sine',
  }: {
    frequency: number;
    at?: number;
    length?: number;
    volume?: number;
    type?: OscillatorType;
  },
): void {
  const gain = target.createGain();
  gain.connect(target.destination);
  // Üstel iniş sıfıra varamaz; duyulmayacak kadar küçük bir değerde biter.
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  const oscillator = target.createOscillator();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  oscillator.connect(gain);
  oscillator.start(at);
  oscillator.stop(at + length);
  oscillator.addEventListener('ended', () => gain.disconnect());
}

const effects = {
  move: [[440, 0]],
  hit: [[180, 0]],
  win: [
    [523, 0],
    [659, 0.12],
    [784, 0.24],
  ],
  loss: [
    [330, 0],
    [247, 0.16],
  ],
  draw: [
    [392, 0],
    [392, 0.14],
  ],
} as const satisfies Record<string, readonly (readonly [frequency: number, delay: number])[]>;

export type Effect = keyof typeof effects;

/** Kısa oyun sesi. Bilgiyi tek başına taşımaz; aynı şey ekranda da yazar. */
export function playEffect(name: Effect): void {
  const target = audio();
  if (!target) return;
  for (const [frequency, delay] of effects[name])
    tone(target, { frequency, at: target.currentTime + delay, type: 'triangle' });
}

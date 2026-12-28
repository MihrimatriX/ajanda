/**
 * İki notalık kısa zil: sesi Web Audio üretir, inecek bir ses dosyası yoktur. Tarayıcılar, sayfada
 * hiçbir şeye basılmadıysa sesi başlatmaz; o durumda sessizce geçilir.
 */
export function chime(): void {
  try {
    const context = new AudioContext();
    const gain = context.createGain();
    gain.connect(context.destination);
    [660, 880].forEach((frequency, i) => {
      const at = context.currentTime + i * 0.22;
      const oscillator = context.createOscillator();
      oscillator.frequency.value = frequency;
      oscillator.connect(gain);
      oscillator.start(at);
      oscillator.stop(at + 0.2);
    });
    // Üstel iniş sıfıra varamaz; duyulmayacak kadar küçük bir değerde biter.
    gain.gain.setValueAtTime(0.12, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.7);
    // Kapatılmayan her AudioContext sekmede yer tutar.
    setTimeout(() => void context.close(), 1000);
  } catch {
    // Ses, bilginin tek taşıyıcısı değil: aynı anda ekranda da yazıyor.
  }
}

/** Davul ile piyanonun ortak yanı: seslerin çıkışı ve klavyenin çalgıya mı yazıya mı ait olduğu. */

const speakers = new WeakMap<AudioContext, AudioNode>();

/**
 * Bütün seslerin çıkışı. Üst üste binen sesler hoparlörü çatlatmasın diye sıkıştırıcıdan geçer.
 * Hazır ayarı kısık sesleri de bastırıp yükseltir, zil bas davul kadar gürler; bu yüzden eşik
 * yüksektir ve yalnız taşan tepeler kısılır.
 */
export function speaker(context: AudioContext): AudioNode {
  let node = speakers.get(context);
  if (!node) {
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 3;
    limiter.ratio.value = 16;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.15;
    limiter.connect(context.destination);
    node = limiter;
    speakers.set(context, node);
  }
  return node;
}

/**
 * Basış çalgı için mi: kısayollar, yazı alanları ve açık pencere hariç. Sürgü ve kutucuk yazı
 * istemez; tempo ayarlandıktan sonra odak sürgüde kalsa da tuşlar çalar.
 */
export function isInstrumentKey(event: KeyboardEvent): boolean {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return false;
  if (document.querySelector('dialog[open]')) return false;
  return !(
    event.target instanceof Element &&
    event.target.closest('input:not([type="range"], [type="checkbox"], [type="radio"]), textarea')
  );
}

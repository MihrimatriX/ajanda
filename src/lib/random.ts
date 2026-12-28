/**
 * Rastgelelik ve kayıt kimlikleri. Parola üreticisi güvenli kaynak ister; ikinci bir kaynak
 * tutmamak için sınavdaki karıştırma ve alıntı seçimi de `Math.random` yerine bunu kullanır.
 */

/**
 * 0..max-1 arası, eşit olasılıklı, kriptografik rastgele sayı.
 * `% max` küçük sayılara kayar; o yüzden taşan değerler atılır (rejection sampling).
 */
export function randomInt(max: number): number {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0] ?? 0;
  } while (value >= limit);
  return value % max;
}

/** Listeden eşit olasılıkla bir öğe; boş listede hata fırlatır. */
export function pick<T>(items: readonly [T, ...T[]] | readonly T[]): T {
  const item = items[randomInt(items.length)];
  if (item === undefined) throw new RangeError('Boş listeden seçim yapılamaz');
  return item;
}

/**
 * Fisher-Yates karıştırması, kopya üzerinde. `int` testte sabit sıra vermek için değiştirilebilir.
 */
export function shuffle<T>(items: readonly T[], int: (max: number) => number = randomInt): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = int(i + 1);
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

/**
 * Yeni kaydın kimliği. Sayaç değil UUID: yedekten dönen ya da başka cihazdan gelen kayıtla
 * çakışmaz.
 *
 * `randomUUID` yalnız güvenli adreste vardır (https ya da localhost). Geliştirme sunucusu telefondan
 * `http://192.168…` ile açılınca aynı biçim (UUID sürüm 4) elle kurulur.
 */
export function newId(): string {
  if ('randomUUID' in crypto) return crypto.randomUUID();
  const bytes = (crypto as Crypto).getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

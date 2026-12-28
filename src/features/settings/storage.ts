/**
 * Tarayıcının depolama yöneticisi; Ayarlar'daki “Tarayıcıdaki yer” kullanır. Kayıtlar yalnız burada
 * durduğu için önemli: kalıcı yer istenmezse tarayıcı, disk dolunca siteyi sormadan temizleyebilir.
 */
export interface StorageState {
  /** Tarayıcı, yer azalınca bu sitenin kayıtlarını silmeyeceğine söz verdi mi. */
  persisted: boolean;
  bytes: number;
}

/** Eski tarayıcıda ya da `http` adreste depolama yöneticisi yoktur; o zaman `null`. */
export async function readStorage(): Promise<StorageState | null> {
  const storage = navigator.storage as StorageManager | undefined;
  if (!storage?.persisted) return null;
  const [persisted, estimate] = await Promise.all([storage.persisted(), storage.estimate()]);
  return { persisted, bytes: estimate.usage ?? 0 };
}

/** Kararı tarayıcı verir. Chrome sormadan sitenin kullanımına bakar, Firefox kullanıcıya sorar. */
export const askToPersist = (): Promise<boolean> => navigator.storage.persist();

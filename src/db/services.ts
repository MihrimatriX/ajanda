/**
 * Dış servisler: izin, önbellek ve yenileme. Dört servisin hepsi kapalı başlar; kullanıcı
 * Ayarlar'dan açmadan `useRemote` hiçbir istek yapmaz.
 *
 * Son yanıt `remoteCache` tablosunda durur. Uygulama çevrimdışıyken de açılır: önce eldeki değer
 * çizilir, eskidiyse arkadan yenilenir, yenilenemezse eski değer saatiyle birlikte ekranda kalır.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { remoteReason, type RemoteReason } from '@/lib/remote';
import { db, readDocument, updateDocument, useStoredDocument } from './db';
import type { ServiceName } from './schema';

/** Ayarlar'da gösterilen bilgi: servis neye yarar, ona ne gider. */
export const serviceInfo: Record<
  ServiceName,
  {
    label: string;
    /** Kapalıyken sayfada duran düğmenin adı. */
    enable: string;
    provider: string;
    url: string;
    purpose: string;
    sends: string;
  }
> = {
  weather: {
    label: 'Hava durumu',
    enable: 'Hava durumunu aç',
    provider: 'Open-Meteo',
    url: 'https://open-meteo.com/',
    purpose: 'Yaşam › Hava sayfası ve Bugün’deki kısa satır.',
    sends: 'Seçtiğin yerin enlemi ve boylamı, yer ararken yazdığın ad ve IP adresin.',
  },
  github: {
    label: 'GitHub profili',
    enable: 'GitHub aramasını aç',
    provider: 'GitHub',
    url: 'https://github.com/',
    purpose: 'Kariyer › GitHub sayfası: profili bulma ve depoları CV’ye alma.',
    sends: 'Aradığın kullanıcı adı ve IP adresin.',
  },
  cats: {
    label: 'Kedi resmi',
    enable: 'Kedi resmini aç',
    provider: 'Cats as a Service',
    url: 'https://cataas.com/',
    purpose: 'Mola › Kısa ara: rastgele bir kedi fotoğrafı.',
    sends: 'IP adresin.',
  },
  jokes: {
    label: 'Chuck Norris şakası',
    enable: 'Şakaları aç',
    provider: 'chucknorris.io',
    url: 'https://api.chucknorris.io/',
    purpose: 'Mola › Kısa ara: İngilizce, rastgele bir şaka.',
    sends: 'IP adresin.',
  },
};

export const serviceNames = [
  'weather',
  'github',
  'cats',
  'jokes',
] as const satisfies readonly ServiceName[];

export const useServices = () => useStoredDocument('services');

/** Servisi açar ya da kapatır. Kapatınca o servisten kalan yanıtlar da silinir. */
export async function setService(name: ServiceName, on: boolean): Promise<void> {
  await updateDocument('services', (services) => ({ ...services, [name]: on }));
  if (!on) await db.remoteCache.where('key').startsWith(`${name}:`).delete();
}

export interface Remote<T> {
  /** Eldeki son değer; hiç gelmediyse `null`. */
  value: T | null;
  fetchedAt: number | null;
  loading: boolean;
  /** Son denemenin hatası; ekranda `remoteMessages` ile okunur. */
  error: RemoteReason | null;
  refresh: () => Promise<void>;
}

/** Servise gider, yanıtı saklar. Hata fırlatmaz, nedenini döner. */
async function renew<T>(
  service: ServiceName,
  query: string,
  load: (query: string) => Promise<T>,
): Promise<RemoteReason | null> {
  try {
    const value = await load(query);
    // İstek sürerken servis kapatıldıysa yanıt saklanmaz.
    if ((await readDocument('services'))[service])
      await db.remoteCache.put({ key: `${service}:${query}`, value, fetchedAt: Date.now() });
    return null;
  } catch (error) {
    return remoteReason(error);
  }
}

/**
 * Bir servisin yanıtını önbellekle okur. `query` yoksa (yer seçilmemiş, ad yazılmamış) istek
 * yapılmaz. `load` bileşenin dışında tanımlı olmalıdır: çizimde kurulan işlev her seferinde yeni
 * sayılır ve istek yinelenir.
 *
 * `maxAge` milisaniyedir: ondan yeni bir değer varsa ağa gidilmez.
 */
export function useRemote<T>(
  service: ServiceName,
  query: string | null,
  load: (query: string) => Promise<T>,
  maxAge: number,
): Remote<T> {
  const on = useServices()[service];
  const key = query === null || !on ? null : `${service}:${query}`;
  const cached = useSuspendingLiveQuery(
    async () => (key === null ? null : ((await db.remoteCache.get(key)) ?? null)),
    ['remote', key],
  );
  // Yükleme durumu hangi anahtara aitse onunla durur; başka yere geçince eski hata görünmez.
  const [status, setStatus] = useState<{
    key: string;
    loading: boolean;
    error: RemoteReason | null;
  } | null>(null);

  const fetchedAt = cached?.fetchedAt ?? null;
  useEffect(() => {
    if (key === null || query === null) return;
    if (fetchedAt !== null && Date.now() - fetchedAt <= maxAge) return;
    const update = async () => {
      const error = await renew(service, query, load);
      setStatus({ key, loading: false, error });
    };
    void update();
  }, [fetchedAt, key, load, maxAge, query, service]);

  const current = status?.key === key ? status : null;
  return {
    value: (cached?.value ?? null) as T | null,
    fetchedAt,
    loading: current?.loading ?? (key !== null && fetchedAt === null),
    error: current?.error ?? null,
    refresh: async () => {
      if (key === null || query === null) return;
      setStatus({ key, loading: true, error: null });
      const error = await renew(service, query, load);
      setStatus({ key, loading: false, error });
    },
  };
}

/**
 * Dış servisten JSON okuma: zaman sınırı, durum kodları ve gelen verinin şemayla denetimi. Ağla
 * konuşan tek yer burasıdır. Hangi servise ne zaman gidileceğine `db/services.ts` karar verir.
 *
 * Hatalar tek sınıftır ve `reason` taşır; ekran, kullanıcıya ne yapacağını buna bakarak söyler.
 */
import type { z } from 'zod';

export type RemoteReason = 'offline' | 'timeout' | 'missing' | 'limit' | 'shape' | 'failed';

export class RemoteError extends Error {
  readonly reason: RemoteReason;
  constructor(reason: RemoteReason, options?: ErrorOptions) {
    super(reason, options);
    this.name = 'RemoteError';
    this.reason = reason;
  }
}

/** Hatanın ekranda okunacak cümlesi. */
export const remoteMessages: Record<RemoteReason, string> = {
  offline: 'Servise ulaşılamadı. İnternet bağlantını denetle ya da biraz sonra yeniden dene.',
  timeout: 'Servis yanıt vermedi. Biraz sonra yeniden dene.',
  missing: 'Aranan bulunamadı.',
  limit: 'Servisin saatlik sınırına gelindi. Bir süre sonra yeniden dene.',
  shape: 'Servisten beklenmeyen bir yanıt geldi; servis değişmiş olabilir.',
  failed: 'Servis şu an çalışmıyor. Biraz sonra yeniden dene.',
};

/** Yakalanan hatanın nedeni; tanınmayan hata “servis çalışmıyor” sayılır. */
export const remoteReason = (error: unknown): RemoteReason =>
  error instanceof RemoteError ? error.reason : 'failed';

function reasonOf(status: number): RemoteReason {
  if (status === 404) return 'missing';
  // GitHub sınırı 403 ile de bildirir.
  if (status === 429 || status === 403) return 'limit';
  return 'failed';
}

/**
 * Adresi okur, şemadan geçirir. Çerez ve gelinen sayfanın adresi gönderilmez; servis yalnız isteğin
 * kendisini ve IP adresini görür.
 */
export async function fetchJson<T extends z.ZodType>(
  url: URL | string,
  schema: T,
  { timeout = 10_000, headers = {} }: { timeout?: number; headers?: Record<string, string> } = {},
): Promise<z.output<T>> {
  let body: unknown;
  try {
    const response = await fetch(url, {
      headers,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) throw new RemoteError(reasonOf(response.status));
    body = await response.json();
  } catch (cause) {
    if (cause instanceof RemoteError) throw cause;
    if (cause instanceof SyntaxError) throw new RemoteError('shape', { cause });
    const timedOut = cause instanceof DOMException && cause.name === 'TimeoutError';
    throw new RemoteError(timedOut ? 'timeout' : 'offline', { cause });
  }
  const result = schema.safeParse(body);
  if (!result.success) throw new RemoteError('shape', { cause: result.error });
  return result.data;
}

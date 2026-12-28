/** Dış veriden gelen her bölümün altındaki satır: kaynak, ne zaman alındığı, yenileme ve hata. */
import type { ServiceName } from '@/db/schema';
import { serviceInfo, type Remote } from '@/db/services';
import { formatClock, relativeDay, toDayKey } from '@/lib/dates';
import { remoteMessages, type RemoteReason } from '@/lib/remote';
import { useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import styles from './source-line.module.css';

export function SourceLine({
  name,
  remote,
  action = 'Yenile',
  messages,
}: {
  name: ServiceName;
  remote: Remote<unknown>;
  action?: string;
  /** Bu sayfada daha açık anlatılabilen hatalar. */
  messages?: Partial<Record<RemoteReason, string>>;
}) {
  const today = useToday();
  const { provider, url } = serviceInfo[name];
  const { fetchedAt, loading, error, refresh } = remote;
  const at = fetchedAt === null ? null : new Date(fetchedAt);
  const day = at && toDayKey(at);
  return (
    <div className={styles.line}>
      <p className="small muted">
        <a href={url} target="_blank" rel="noreferrer">
          {provider}
        </a>
        {at && day && (
          <>
            {', '}
            {day !== today && `${relativeDay(day, today)} `}
            {formatClock(at)}
          </>
        )}
      </p>
      <Button size="s" icon="reset" disabled={loading} onClick={() => void refresh()}>
        {loading ? 'Alınıyor…' : action}
      </Button>
      {error && (
        <p role="alert" className={styles.error}>
          {messages?.[error] ?? remoteMessages[error]}
          {at && ' Ekrandaki, son alınan bilgi.'}
        </p>
      )}
    </div>
  );
}

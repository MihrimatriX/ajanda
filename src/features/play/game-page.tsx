/**
 * Mola'daki sayfaların ortak çerçevesi: başlık, Mola'ya dönüş, oyun sesi anahtarı ve altta
 * açılıp kapanan kurallar. Sonucu tutulan oyunlarda `Score` da buradan gelir.
 */
import type { ReactNode } from 'react';
import type { Game } from '@/db/schema';
import { formatNumber } from '@/lib/numbers';
import { setPreferences, usePreferences } from '@/lib/preferences';
import { Button, IconButton } from '@/ui/button';
import { Page } from '@/ui/page';
import { clearPlays, useStats } from './plays';
import styles from './game-page.module.css';

/** `sound` verilen sayfada ses anahtarı görünür; sesi `use-sound.ts` çalar. */
export function GamePage({
  title,
  width = 'medium',
  sound = false,
  actions,
  help,
  helpTitle = 'Nasıl oynanır',
  children,
}: {
  title: string;
  /** Tahtası ya da klavyesi olmayan, tek sütunluk sayfa `narrow` ister. */
  width?: 'narrow' | 'medium';
  sound?: boolean;
  actions?: ReactNode;
  /** Kurallar ve klavye; sayfanın altında kapalı durur. */
  help?: ReactNode;
  /** Oyun olmayan sayfalarda (piyano, görsel şaka) başlık değişir. */
  helpTitle?: string;
  children: ReactNode;
}) {
  const { sound: on } = usePreferences();
  return (
    <Page
      title={title}
      back={{ to: '/mola', label: 'Mola' }}
      width={width}
      actions={
        <>
          {actions}
          {sound && (
            <IconButton
              label={on ? 'Sesi kapat' : 'Sesi aç'}
              icon={on ? 'sound' : 'mute'}
              onClick={() => setPreferences({ sound: !on })}
            />
          )}
        </>
      }
    >
      {children}
      {help && (
        <details className={styles.help}>
          <summary>{helpTitle}</summary>
          <div className="stack">{help}</div>
        </details>
      )}
    </Page>
  );
}

/** Kurallar bölümündeki tuş listesi. */
export function Keys({ items }: { items: readonly (readonly [keys: string, action: string])[] }) {
  return (
    <dl className={styles.keys}>
      {items.map(([keys, action]) => (
        <div key={keys}>
          <dt>
            <kbd>{keys}</kbd>
          </dt>
          <dd>{action}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Şimdiye kadarki sonuçlar. `kind="match"` galibiyet, beraberlik, yenilgi; `kind="score"` en iyi ve
 * son puanı gösterir. Hiç oynanmadıysa çizilmez.
 */
export function Score({
  game,
  kind,
  format = formatNumber,
}: {
  game: Game;
  kind: 'match' | 'score';
  format?: (score: number) => string;
}) {
  const { count, wins, draws, losses, best, last } = useStats(game);
  if (count === 0) return null;
  const items =
    kind === 'match'
      ? [
          ['Galibiyet', formatNumber(wins)],
          // Taş kâğıt makas maçı berabere bitemez; hiç olmamış sonuç yer kaplamaz.
          ...(draws > 0 ? [['Beraberlik', formatNumber(draws)] as const] : []),
          ['Yenilgi', formatNumber(losses)],
        ]
      : [
          ['En iyi', best === null ? '' : format(best)],
          ['Son', format(last?.score ?? 0)],
          ['Oyun', formatNumber(count)],
        ];
  return (
    <section aria-label="Sonuçların" className={styles.score}>
      <dl>
        {items.map(([label, value]) => (
          <div key={label}>
            <dt className="small muted">{label}</dt>
            <dd className="numeral">{value}</dd>
          </div>
        ))}
      </dl>
      <Button variant="quiet" size="s" onClick={() => void clearPlays(game)}>
        Sıfırla
      </Button>
    </section>
  );
}

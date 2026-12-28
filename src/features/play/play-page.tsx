/**
 * `/mola`: moladaki sayfaların içindekiler listesi. Her sayfa bir fiştir; varsa en iyi sonuç fişin
 * altında yazar. Sonuçlar tek sorguyla okunur.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { db } from '@/db/db';
import type { Play } from '@/db/schema';
import { formatNumber } from '@/lib/numbers';
import { Icon } from '@/ui/icon';
import { Page, Section } from '@/ui/page';
import { playGroups, type PlayItem } from './play-list';
import { statsOf } from './plays';
import styles from './play-page.module.css';

function resultOf({ unit }: PlayItem, plays: readonly Play[]): string {
  const { count, wins, best } = statsOf(plays);
  if (count === 0) return '';
  if (unit && best !== null) return `${formatNumber(best)} ${unit}`;
  return `${count} oyun, ${wins} galibiyet`;
}

export function PlayPage() {
  const plays = useSuspendingLiveQuery(() => db.plays.toArray(), ['plays']);
  const byGame = Map.groupBy(plays, ({ game }) => game);
  return (
    <Page title="Mola">
      <p className={styles.intro}>
        Kısa aralar için. İş sayfalarından ayrı durur, bildirim göndermez.
      </p>
      <div className={styles.groups}>
        {playGroups.map(({ title, items }) => (
          <Section key={title} title={title}>
            <ul className="tiles">
              {items.map((item) => {
                const result = item.game && resultOf(item, byGame.get(item.game) ?? []);
                return (
                  <li key={item.to} data-tone={item.tone} className={`tile ${styles.item}`}>
                    <Icon name={item.icon} size={28} />
                    <span>
                      <Link to={item.to}>{item.label}</Link>
                      <span className="muted small">{item.about}</span>
                      {result && <strong className="small tabular">{result}</strong>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Section>
        ))}
      </div>
    </Page>
  );
}

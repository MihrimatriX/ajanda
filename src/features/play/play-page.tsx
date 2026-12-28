/**
 * `/mola`: moladaki sayfaların içindekiler listesi. Basılı bir kitabın içindekileri gibi ad solda,
 * en iyi sonuç sağdadır; sonuçlar tek sorguyla okunur.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { db } from '@/db/db';
import type { Play } from '@/db/schema';
import { formatNumber } from '@/lib/numbers';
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
            <ul className={styles.list}>
              {items.map((item) => (
                <li key={item.to}>
                  <Link to={item.to}>{item.label}</Link>
                  <span className="muted small tabular">
                    {item.game && resultOf(item, byGame.get(item.game) ?? [])}
                  </span>
                  <span className="muted">{item.about}</span>
                </li>
              ))}
            </ul>
          </Section>
        ))}
      </div>
    </Page>
  );
}

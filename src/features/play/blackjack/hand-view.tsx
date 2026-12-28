/** Masadaki bir el: sahibi, sayısı ve kartları. Kasa ile oyuncunun elleri aynı biçimde çizilir. */
import type { ReactNode } from 'react';
import { CardBack, CardView } from './card-view';
import type { Card } from './engine';
import styles from './blackjack.module.css';

export function HandView({
  name,
  total,
  cards,
  hidden = false,
  active = false,
  children,
}: {
  name: string;
  total: number;
  cards: readonly Card[];
  /** Kasanın ikinci kartı kapalıysa yerine kart sırtı konur. */
  hidden?: boolean;
  /** Bölünmüş oyunda sırası gelen el. */
  active?: boolean;
  /** Sayının yanındaki bilgi: bahis ya da sonuç. */
  children?: ReactNode;
}) {
  return (
    <section aria-label={name} className={styles.hand} data-active={active}>
      <p className={styles.total}>
        <span>{name}</span>
        <span className="numeral">{total}</span>
        <span className="small muted">{children}</span>
      </p>
      <ul className={styles.cards}>
        {cards.map((card) => (
          <li key={card.id}>
            <CardView card={card} />
          </li>
        ))}
        {hidden && (
          <li>
            <CardBack />
          </li>
        )}
      </ul>
    </section>
  );
}

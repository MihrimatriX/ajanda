/**
 * Satranç taşları. Hazır bir takım ya da satranç yazı tipi yerine altı kısa çizim: hepsi aynı kaide
 * üstünde durur, aynı kalınlıkta çizilir. İki renk aynı yolu kullanır, renkleri board.module.css verir.
 */
import type { Piece } from './game';
import styles from './board.module.css';

/** 40 birimlik kare. `body` dolu yüzey, `lines` üstündeki ayrıntı çizgisidir. */
const shapes: Record<Piece['type'], { body: string; lines: string }> = {
  p: {
    body: 'M20 9.5a5 5 0 0 1 3.3 8.8h1.9v2.6h-1.9c.5 4 2 6.6 4.2 8.6h-15c2.2-2 3.7-4.6 4.2-8.6h-1.9v-2.6h1.9A5 5 0 0 1 20 9.5z',
    lines: 'M17 20.9h6',
  },
  r: {
    body: 'M11 8.5h4.5v3h2.5v-3h4v3h2.5v-3H29v7.5l-3 2.5 1 11H13l1-11-3-2.5z',
    lines: 'M14.5 18.5h11',
  },
  n: {
    body: 'M18.5 6l2.5 3.3c6 .9 9 6.2 8.6 13-.1 2.8-.8 5-1.6 7.2H13.5c.2-5.5 5.2-7.3 5.6-11.7-2 1.6-4.1 2.2-6 3.9l-3.3-3.2c1.5-2.7 3-5.2 5.2-7.3z',
    lines: 'M17.5 13h.01M24.5 13c1.8 2.3 2.3 5.2 2 8.5',
  },
  b: {
    body: 'M20 4.5a2 2 0 0 1 1.5 3.3c3.4 2.7 5.5 6 5.5 9.7 0 2.9-1.3 5-3.4 6.3l1.4 5.7H15l1.4-5.7C14.3 22.5 13 20.4 13 17.5c0-3.7 2.1-7 5.5-9.7A2 2 0 0 1 20 4.5z',
    lines: 'M22.5 11.5L19 17M16.5 23.8h7',
  },
  q: {
    body: 'M9 10a2 2 0 0 1 1.9 2.7l4 4.8 3.7-7.7a2 2 0 1 1 2.8 0l3.7 7.7 4-4.8A2 2 0 1 1 32 14l-4.5 15.5h-15L8 14a2 2 0 0 1 1-4z',
    lines: 'M12.5 24.5h15',
  },
  k: {
    body: 'M18.5 4h3v3.2H25v3h-3.5v4.5c3.5.2 6.3 1 8.5 2.6l-2.5 12.2h-15L10 17.3c2.2-1.6 5-2.4 8.5-2.6v-4.5H15v-3h3.5z',
    lines: 'M12.5 24.5h15M20 15v5',
  },
};
const plinth = 'M10.5 29.5h19l1.5 5H9z';

export function PieceShape({ piece }: { piece: Piece }) {
  const { body, lines } = shapes[piece.type];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      className={styles.piece}
      data-color={piece.color}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={`${body}${plinth}`} />
      <path d={lines} className={styles.detail} />
    </svg>
  );
}

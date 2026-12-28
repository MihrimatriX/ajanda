/**
 * Oyun kartları: köşede sıra ve işaret, sağ altta büyük işaret; vale, kız ve papazda bir başlık.
 * İşaretler yazı karakteri değil çizimdir: bazı telefonlar ♥ karakterini renkli emojiye çevirir.
 *
 * Kartlar sığmayınca üst üste biner, sol üst köşeleri açıkta kalır (blackjack.module.css).
 */
import type { Card, Rank, Suit } from './engine';
import { cardName } from './labels';
import styles from './blackjack.module.css';

/** 100 birimlik karede dört işaret. */
const suitPaths: Readonly<Record<Suit, string>> = {
  hearts:
    'M50 90C20 66 8 50 8 33C8 19 18 10 29 10C39 10 46 16 50 25C54 16 61 10 71 10C82 10 92 19 92 33C92 50 80 66 50 90Z',
  diamonds: 'M50 5C59 23 69 37 84 50C69 63 59 77 50 95C41 77 31 63 16 50C31 37 41 23 50 5Z',
  clubs:
    'M50 7C62 7 71 16 71 27C71 33 68 38 64 42C67 40 71 39 75 39C86 39 95 47 95 58C95 69 86 77 75 77C66 77 58 72 54 65C55 78 59 87 66 94H34C41 87 45 78 46 65C42 72 34 77 25 77C14 77 5 69 5 58C5 47 14 39 25 39C29 39 33 40 36 42C32 38 29 33 29 27C29 16 38 7 50 7Z',
  spades:
    'M50 6C60 25 91 40 91 62C91 74 82 82 71 82C63 82 57 78 54 71C55 82 59 89 66 95H34C41 89 45 82 46 71C43 78 37 82 29 82C18 82 9 74 9 62C9 40 40 25 50 6Z',
};

/** Resimli kartların başlığı: tüylü şapka, incili taç, sivri taç. */
const headwear: Partial<Record<Rank, string>> = {
  J: 'M22 78H78M27 78C27 52 42 42 73 46L70 78M73 46C84 38 88 28 86 14C74 20 66 30 62 44',
  Q: 'M20 78H80M24 78L16 36C28 44 34 48 38 56C41 44 45 34 50 24C55 34 59 44 62 56C66 48 72 44 84 36L76 78M50 14V14.1M14 26V26.1M86 26V26.1',
  K: 'M20 80H80M20 68H80M20 68L14 28L34 48L50 18L66 48L86 28L80 68',
};

export function CardView({ card }: { card: Card }) {
  const { suit, rank } = card;
  const hat = headwear[rank];
  return (
    <svg
      role="img"
      aria-label={cardName(card)}
      viewBox="0 0 100 140"
      className={styles.card}
      data-red={suit === 'hearts' || suit === 'diamonds'}
    >
      <rect x="0.75" y="0.75" width="98.5" height="138.5" rx="7" />
      <text x="9" y="37" className="numeral">
        {rank}
      </text>
      <path d={suitPaths[suit]} transform="translate(9 45) scale(0.2)" />
      {hat && <path d={hat} className={styles.hat} transform="translate(43 28) scale(0.46)" />}
      <path d={suitPaths[suit]} transform="translate(43 81) scale(0.48)" />
    </svg>
  );
}

/** Kasanın kapalı kartı. */
export function CardBack() {
  return (
    <svg role="img" aria-label="kapalı kart" viewBox="0 0 100 140" className={styles.back}>
      <rect x="0.75" y="0.75" width="98.5" height="138.5" rx="7" />
      <path d="M12 12H88V128H12ZM12 41L88 70M12 70L88 99M12 99L88 128M12 12L88 41M88 12L12 41M88 41L12 70M88 70L12 99M88 99L12 128" />
    </svg>
  );
}

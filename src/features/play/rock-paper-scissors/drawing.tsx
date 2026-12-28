/** Üç nesnenin çizimi: taş, köşesi kıvrık kâğıt, açık makas. Anlamı hep yanındaki yazı taşır. */
import type { Move } from './engine';

const paths: Readonly<Record<Move, readonly string[]>> = {
  rock: [
    'M11 65C12 57 15 48 20 41C26 35 33 28 41 23C49 20 57 20 65 23C73 29 80 36 86 44C89 51 90 58 90 66C86 72 81 77 75 80C59 83 43 83 26 81C20 77 15 72 11 65Z',
    'M41 23C42 31 43 38 46 45C37 46 28 44 20 41',
    'M46 45C53 50 60 52 68 52',
    'M46 45C43 52 40 58 34 63',
  ],
  paper: [
    'M24 15L62 11L80 28L85 83L30 89Z',
    'M62 11L64 30L80 28',
    'M37 43L68 40',
    'M38 55L70 52',
    'M39 67L60 65',
  ],
  scissors: [
    'M58 61L30 11C24 21 26 33 33 42L50 65',
    'M42 61L70 11C76 21 74 33 67 42L50 65',
    'M50 65L44 72M50 65L56 72',
    'M34 90C26 90 21 84 23 77C25 70 33 66 40 68C46 70 48 76 45 82C43 87 39 90 34 90Z',
    'M66 90C74 90 79 84 77 77C75 70 67 66 60 68C54 70 52 76 55 82C57 87 61 90 66 90Z',
  ],
};

/** Her nesnenin ilk kaç yolu dış hattır. */
const outlines: Readonly<Record<Move, number>> = { rock: 1, paper: 2, scissors: 5 };

/** Küçük çizimde iç çizgiler birbirine karışır; yalnız dış hat kalır. */
const SMALL = 40;

export function Drawing({ move, size }: { move: Move; size?: number }) {
  const small = size !== undefined && size < SMALL;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={small ? 6 : 3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {(small ? paths[move].slice(0, outlines[move]) : paths[move]).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

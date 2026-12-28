/** Taş, kâğıt, makasın ekrandaki sözleri ve tuşları. */
import { lower } from '@/lib/text';
import { beats, resultOf, scoreOf, type Match, type Move, type Rival, type Round } from './engine';

export const moveLabels: Readonly<Record<Move, string>> = {
  rock: 'Taş',
  paper: 'Kâğıt',
  scissors: 'Makas',
};

export const moveKeys: Readonly<Record<string, Move>> = {
  t: 'rock',
  k: 'paper',
  m: 'scissors',
  1: 'rock',
  2: 'paper',
  3: 'scissors',
};

export const rivals = [
  {
    value: 'chance',
    label: 'Şans',
    about: 'Üç hamleden birini eşit olasılıkla seçer, sana bakmaz.',
  },
  {
    value: 'predictor',
    label: 'Tahminci',
    about: 'Son hamlenden sonra en çok ne oynadığına bakar, onu yenen hamleyi seçer.',
  },
] as const satisfies readonly { value: Rival; label: string; about: string }[];

export const rivalOf = (rival: Rival): (typeof rivals)[number] =>
  rivals.find(({ value }) => value === rival) ?? rivals[0];

export function stateLine(match: Match): string {
  const last = match.rounds.at(-1);
  if (!last) return 'Hamleni seç.';
  const { mine, theirs, outcome } = last;
  if (outcome === 'draw') return `İkiniz de ${lower(moveLabels[mine])} seçtiniz, el sayılmaz.`;
  const why = beats[mine][theirs] ?? beats[theirs][mine] ?? '';
  const result = resultOf(match);
  if (!result) return `${why} El ${outcome === 'win' ? 'senin' : 'rakibin'}.`;
  const score = scoreOf(match);
  return `${why} Maçı ${result === 'win' ? 'kazandın' : 'kaybettin'}: ${score.mine}-${score.theirs}.`;
}

/** Her elin ardından oluşan skor: “1-0”, “1-1”… */
export function runningScores(rounds: readonly Round[]): string[] {
  return rounds.map((_, i) => {
    const { mine, theirs } = scoreOf({ rounds: rounds.slice(0, i + 1) });
    return `${mine}-${theirs}`;
  });
}

/**
 * Hesap çubuğuna yazılan satırı yorumlar. React'ten habersizdir; bugünü ve kurları `Context` ile
 * dışarıdan alır, o yüzden ekransız sınanır.
 *
 * Her komut küçük bir işlevdir: satır onunsa `Result`, değilse `null` döner ve sıradaki denenir.
 * Komut adından işleve giden bir tablo kurulmadı, çünkü “72 f c” ve “100 usd” gibi satırlar bir
 * komut adıyla başlamaz. Yeni komut ekleme adımları: docs/bolumler/komut-satiri.md
 */
import { sections, utilities } from '@/app/nav';
import type { Rate } from '@/db/schema';
import { ageOn, formatDay, parseTurkishDate, type DayKey } from '@/lib/dates';
import { clamp, formatNumber, parseNumber } from '@/lib/numbers';
import { fold, matches } from '@/lib/text';
import { convert } from '../money/rates';
import { playGroups } from '../play/play-list';
import { calculate } from './calculate';
import {
  makePassphrase,
  makePassword,
  MAX_LENGTH,
  MIN_LENGTH,
  strength,
  type Password,
} from './password';
import { makePeople, MAX_PEOPLE, peopleText } from './person';

/** `kind`, satır seçilince ne olacağını belirler; karşılığı command-bar.tsx içindeki `run`. */
export type Result =
  | { kind: 'value'; title: string; detail: string; copy: string }
  | { kind: 'password'; title: string; detail: string; copy: string }
  | { kind: 'person'; title: string; detail: string; copy: string }
  | { kind: 'info'; title: string; detail: string }
  | { kind: 'go'; title: string; detail: string; to: string }
  | { kind: 'task'; title: string; detail: string; text: string };

export interface Context {
  today: DayKey;
  rates: readonly Rate[];
}

/** Yan sekmelerdeki bölümler ve orada görünmeyen alt sayfalar. */
const pages = [
  ...sections,
  { to: '/para/birikim', label: 'Birikim hesabı' },
  { to: '/para/bolusme', label: 'Hesap bölüşme' },
  { to: '/para/kur', label: 'Kur çevirme' },
  { to: '/kariyer/cv', label: 'CV' },
  { to: '/kariyer/fotograf', label: 'Fotoğraf' },
  { to: '/kariyer/kartvizit', label: 'Kartvizit ve karekod' },
  { to: '/kariyer/imza', label: 'İmza' },
  { to: '/kariyer/github', label: 'GitHub profili' },
  { to: '/yasam', label: 'Tarifler' },
  { to: '/yasam/antrenman', label: 'Antrenman' },
  { to: '/yasam/hava', label: 'Hava durumu' },
  ...playGroups.flatMap(({ items }) => items),
  ...utilities,
];

/** Yalnız sayıya benzeyeni ayırır; geçerli olup olmadığına `parseNumber` karar verir. */
const number = String.raw`-?[\d.,]+`;

function age(query: string, { today }: Context): Result | null {
  const text = /^yas\s+(.+)$/.exec(query)?.[1];
  const birth = text ? parseTurkishDate(text) : null;
  const result = birth && ageOn(birth, today);
  if (!birth || !result) return null;
  const title = `${result.years} yaş, ${result.months} ay, ${result.days} gün`;
  const next =
    result.nextBirthdayIn === 0
      ? 'doğum günü bugün'
      : `sıradaki doğum gününe ${result.nextBirthdayIn} gün`;
  return {
    kind: 'value',
    title,
    detail: `${formatDay(birth, 'full')} doğumlu; ${formatNumber(result.totalDays)}. gün, ${next}`,
    copy: title,
  };
}

const bmiRanges = [
  [18.5, 'zayıf'],
  [25, 'normal'],
  [30, 'fazla kilolu'],
  [Infinity, 'obez'],
] as const;

function bodyMassIndex(query: string): Result | null {
  const match = new RegExp(`^vki\\s+(${number})\\s*(?:kg)?\\s+(${number})\\s*(?:cm|m)?$`).exec(
    query,
  );
  const weight = parseNumber(match?.[1] ?? '');
  const typed = parseNumber(match?.[2] ?? '');
  if (weight === null || typed === null) return null;
  // 3'ten büyük boy santimetredir: “178” ile “1,78” aynı sonucu verir.
  const height = typed > 3 ? typed / 100 : typed;
  if (weight < 20 || weight > 400 || height < 1 || height > 2.6) return null;
  const index = weight / height ** 2;
  const range = bmiRanges.find(([limit]) => index < limit)?.[1] ?? '';
  const title = formatNumber(index, 1);
  return {
    kind: 'value',
    title: `Vücut kitle indeksi ${title}`,
    detail: `Dünya Sağlık Örgütü'nün yetişkin aralıklarında “${range}”. Kas ve yaş hesaba girmez.`,
    copy: title,
  };
}

// Her çevirme santigrattan geçer; ikişer ikişer altı formül yerine ölçek başına iki tane yeter.
const toCelsius = {
  c: (v: number) => v,
  f: (v: number) => ((v - 32) * 5) / 9,
  k: (v: number) => v - 273.15,
};
const fromCelsius = {
  c: (v: number) => v,
  f: (v: number) => (v * 9) / 5 + 32,
  k: (v: number) => v + 273.15,
};
type Scale = keyof typeof toCelsius;
const scaleNames: Record<Scale, string> = { c: '°C', f: '°F', k: 'K' };

function temperature(query: string): Result | null {
  const match = new RegExp(`^(${number})\\s*°?([cfk])(?:\\s+°?([cfk]))?$`).exec(query);
  const value = parseNumber(match?.[1] ?? '');
  if (!match || value === null) return null;
  const from = match[2] as Scale;
  // Hedef yazılmadıysa: santigrattan fahrenhayta, öbürlerinden santigrata.
  const to = (match[3] as Scale | undefined) ?? (from === 'c' ? 'f' : 'c');
  const celsius = toCelsius[from](value);
  if (celsius < -273.15)
    return {
      kind: 'info',
      title: 'Bu sıcaklık olamaz',
      detail: 'Mutlak sıfırın (-273,15 °C) altında.',
    };
  const title = `${formatNumber(fromCelsius[to](celsius))} ${scaleNames[to]}`;
  return {
    kind: 'value',
    title,
    detail: `${formatNumber(value)} ${scaleNames[from]}`,
    copy: title,
  };
}

const passwordResult = ({ text, bits }: Password): Result => ({
  kind: 'password',
  title: text,
  detail: `${bits} bit, ${strength(bits)}. Yalnız bu cihazda üretildi, hiçbir yere kaydedilmedi.`,
  copy: text,
});

function password(query: string): Result | null {
  const phrase = /^parola kelime(?:\s+(\d+))?$/.exec(query);
  if (phrase) return passwordResult(makePassphrase(clamp(Number(phrase[1] ?? 6), 4, 12)));
  const plain = /^parola(?:\s+(\d+))?$/.exec(query);
  if (plain)
    return passwordResult(makePassword(clamp(Number(plain[1] ?? 20), MIN_LENGTH, MAX_LENGTH)));
  return null;
}

/** “kişi” tek, “kişi 5” beş uydurma kişi verir. */
function person(query: string, { today }: Context): Result | null {
  const match = /^kisi(?:\s+(\d+))?$/.exec(query);
  if (!match) return null;
  const people = makePeople(clamp(Number(match[1] ?? 1), 1, MAX_PEOPLE), today);
  const [first] = people;
  if (!first) return null;
  return {
    kind: 'person',
    title:
      people.length === 1 ? first.name : `${people.length} uydurma kişi: ${first.name} ve ötekiler`,
    detail:
      people.length === 1
        ? `${first.age} yaşında, ${first.city}, ${first.email}. Uydurmadır, kimseyi göstermez.`
        : 'Tabloya yapıştırılabilir: ad, e-posta, doğum günü, şehir.',
    copy: peopleText(people),
  };
}

/** Tarayıcının bildiği ISO kodları; liste elle tutulmaz. “3 gün” para birimi sanılmasın diye var. */
const currencyCodes = new Set(Intl.supportedValuesOf('currency'));

function currency(query: string, { rates }: Context): Result | null {
  const match = new RegExp(`^(${number})\\s*([a-z]{3}|tl)(?:\\s+([a-z]{3}|tl))?$`).exec(query);
  const amount = parseNumber(match?.[1] ?? '');
  if (!match?.[2] || amount === null) return null;
  const code = (text: string) => (text === 'tl' ? 'TRY' : text.toUpperCase());
  const from = code(match[2]);
  const to = match[3] ? code(match[3]) : 'TRY';
  // Elle girilen kur listede olmayan bir koda da ait olabilir: BTC gibi.
  const known = (text: string) =>
    currencyCodes.has(text) || rates.some((rate) => rate.code === text);
  if (from === to || !known(from) || !known(to)) return null;
  const result = convert(amount, from, to, rates);
  if (result) {
    const title = `${formatNumber(result.value)} ${to}`;
    return {
      kind: 'value',
      title,
      detail: `${formatNumber(amount)} ${from}, senin girdiğin ${formatDay(result.day, 'full')} kuruyla`,
      copy: title,
    };
  }
  return {
    kind: 'go',
    title: `${from}, ${to} için kur girilmemiş`,
    detail: 'Kur sayfasında bir kez gir, burada kullan',
    to: '/para/kur',
  };
}

function calculation(text: string): Result | null {
  const result = calculate(text.replace(/=\s*$/, ''));
  if (!result) return null;
  if (!result.ok) return { kind: 'info', title: result.message, detail: text };
  const title = formatNumber(result.value, 10);
  return { kind: 'value', title, detail: `${text.trim()} =`, copy: title };
}

/**
 * Yazılanı sırayla her komuta sorar. Parola ve kişi rastgele üretildiği için bu işlev çizim
 * sırasında değil, yazma olayında çağrılır.
 */
export function evaluate(input: string, context: Context): Result[] {
  const text = input.trim();
  if (!text) return [];

  // Görev, harfler sadeleştirilmeden ayrılır; başlık yazıldığı gibi kaydedilmeli.
  const task = /^görev(?:\s*:\s*|\s+)(.+)$/iu.exec(text)?.[1];
  if (task)
    return [{ kind: 'task', title: `Görev ekle: ${task}`, detail: 'Bugün listesine', text: task }];

  // “YAŞ”, “yaş” ve “yas” aynı komuttur.
  const query = fold(text);
  const result =
    age(query, context) ??
    bodyMassIndex(query) ??
    temperature(query) ??
    password(query) ??
    person(query, context) ??
    currency(query, context) ??
    calculation(text);
  const go = pages
    .filter((page) => matches(page.label, text))
    .map(({ label, to }): Result => ({ kind: 'go', title: label, detail: 'Sayfaya git', to }));
  return result ? [result, ...go] : go;
}

/** Boş çubukta gösterilen örnekler; basınca alana yazılır. */
export const examples = [
  { text: '1250 + %20', about: 'Yüzdeli hesap' },
  { text: 'yaş 12.05.1994', about: 'Bugünkü yaş' },
  { text: '72 f c', about: 'Sıcaklık çevirme' },
  { text: 'vki 72 178', about: 'Vücut kitle indeksi: kilo, boy' },
  { text: '100 usd try', about: 'Kendi girdiğin kurla' },
  { text: 'parola 20', about: 'Rastgele parola' },
  { text: 'parola kelime 6', about: 'Akılda kalan parola' },
  { text: 'kişi 5', about: 'Form denemek için uydurma kişiler' },
  { text: 'görev: ', about: 'Bugüne görev ekle' },
] as const;

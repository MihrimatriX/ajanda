/**
 * Nota hesapları: ad, frekans, klavyedeki yeri. İçeride nota MIDI numarasıdır (orta Do 60, her yarım
 * ses bir artar); böylece aralık ve oktav toplama işidir. Kayda ise “C#4” gibi uluslararası adıyla
 * yazılır, yedeği açan başka bir program da okuyabilsin.
 */

/** Klavyenin ilk notası, Do 4. */
export const FIRST = 60;
export const OCTAVES = 2;
const LAST = FIRST + OCTAVES * 12 - 1;

const names = [
  'Do',
  'Do diyez',
  'Re',
  'Re diyez',
  'Mi',
  'Fa',
  'Fa diyez',
  'Sol',
  'Sol diyez',
  'La',
  'La diyez',
  'Si',
];
const ids = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const pitch = (midi: number) => midi % 12;
export const octaveOf = (midi: number): number => Math.floor(midi / 12) - 1;

/** Oktavsız ad: “Fa diyez”. */
export const shortName = (midi: number): string => names[pitch(midi)] ?? '';
export const noteName = (midi: number): string => `${shortName(midi)} ${octaveOf(midi)}`;
export const isBlack = (midi: number): boolean => noteId(midi).includes('#');

/** Kayıttaki ad: “F#4”. */
export const noteId = (midi: number): string => `${ids[pitch(midi)] ?? ''}${octaveOf(midi)}`;

/** Kayıttaki addan numara; tanınmayan ad `null`. */
export function parseNote(id: string): number | null {
  const [, letter = '', octave = ''] = /^([A-G]#?)(\d)$/.exec(id) ?? [];
  const index = ids.indexOf(letter);
  return index === -1 ? null : (Number(octave) + 1) * 12 + index;
}

/** Eşit aralıklı düzen, La 4 = 440 Hz. */
export const frequencyOf = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Klavyedeki oktavlar, her biri on iki nota. */
export const octaves: readonly (readonly number[])[] = Array.from({ length: OCTAVES }, (_, i) =>
  Array.from({ length: 12 }, (_, step) => FIRST + i * 12 + step),
);

/** Notanın oktavında solunda kalan beyaz tuş sayısı; siyah tuş tam bu çizginin üstünde durur. */
export const whitesBefore = (midi: number): number => {
  const start = midi - pitch(midi);
  return Array.from({ length: pitch(midi) }, (_, step) => start + step).filter(
    (note) => !isBlack(note),
  ).length;
};

/**
 * Bilgisayar klavyesi: alt sıra ilk oktav, üst sıra ikinci; siyah tuşlar bir üst sıradadır.
 * `event.code` tuşun yeridir, harfi değil; Q ve F klavyede aynı yere basılır.
 */
const codes = (
  'KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM ' +
  'KeyQ Digit2 KeyW Digit3 KeyE KeyR Digit5 KeyT Digit6 KeyY Digit7 KeyU'
).split(' ');

const letters = { q: 'ZSXDCVGBHNJMQ2W3ER5T6Y7U', f: 'JİÖEVCÜÇTZKSF2G3ĞI5O6D7R' } as const;
export type Layout = keyof typeof letters;

export function noteOfCode(code: string): number | null {
  const index = codes.indexOf(code);
  return index === -1 ? null : FIRST + index;
}

/** Tuşun üstüne yazılacak harf. */
export const letterOf = (midi: number, layout: Layout): string =>
  letters[layout][midi - FIRST] ?? '';

/**
 * Klavyenin düzeni sorulamaz, ama ilk basıştan anlaşılır: aynı yerdeki tuş Q'da “z”, F'de “j” verir.
 * İkisine de uymayan ya da ikisinde de aynı olan (rakamlar) basışta `null`.
 */
export function detectLayout(code: string, key: string): Layout | null {
  const index = codes.indexOf(code);
  const letter = key.toLocaleUpperCase('tr-TR');
  if (index === -1 || letters.q[index] === letters.f[index]) return null;
  if (letter === letters.q[index]) return 'q';
  return letter === letters.f[index] ? 'f' : null;
}

/** Odaktaki tuştan ok tuşlarıyla gidilen nota: yanlara yarım ses, yukarı ve aşağı bir oktav. */
export function moveNote(midi: number, key: string): number | null {
  const steps: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowDown: -12,
    ArrowUp: 12,
  };
  const step = steps[key];
  if (step === undefined) return null;
  const next = midi + step;
  return next < FIRST || next > LAST ? midi : next;
}

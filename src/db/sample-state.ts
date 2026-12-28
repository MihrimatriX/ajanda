/**
 * Ajandada örnek kayıt var mı. Kabuktaki şerit bunu her açılışta sorar; örneklerin kendisi
 * (sample.ts) ise yalnız istenince iner. İkisi bu yüzden ayrı dosyadadır.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from './db';

/** Örnek kayıtların kimlikleri bununla başlar (bkz. sample.ts). */
export const SAMPLE_PREFIX = 'ornek-';

/**
 * Boş ajanda sorusunda sayılan tablolar. Bütçe, kur ve belgeler sayılmaz: yalnız CV'sini doldurmuş
 * birine ajanda “boş” görünür ve ana sayfada örnek teklif edilir.
 */
const contentTables = () => [
  db.tasks,
  db.notes,
  db.entries,
  db.decks,
  db.applications,
  db.goals,
  db.habits,
  db.countdowns,
  db.recipes,
  db.programs,
];

/** Ajandada ne var: hiç kayıt yok, örnekler duruyor ya da yalnız kullanıcının kayıtları. */
export type ContentState = 'empty' | 'sample' | 'own';

export async function readContentState(): Promise<ContentState> {
  const tables = contentTables();
  const samples = await Promise.all(
    tables.map((table) => table.where('id').startsWith(SAMPLE_PREFIX).count()),
  );
  if (samples.some((count) => count > 0)) return 'sample';
  const counts = await Promise.all(tables.map((table) => table.count()));
  return counts.every((count) => count === 0) ? 'empty' : 'own';
}

export const useContentState = (): ContentState =>
  useSuspendingLiveQuery(readContentState, ['content-state']);

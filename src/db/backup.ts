/**
 * Yedek: bütün kayıtlar tek bir JSON dosyasına, dosyadan geri. Dosyayı Ayarlar indirir ve yükler;
 * yedek yüklemenin ve “Hepsini sil”in geri alması da aynı yoldur: önce `createBackup`, geri alınınca
 * `restoreBackup`.
 *
 * Dexie'nin dışa aktarma eklentisi yerine elle yazıldı: gelen dosya, tiplerin de çıktığı şemalarla
 * denetlenir ve kullanıcıya dosyanın neresinin bozuk olduğu söylenebilir.
 */
import { z } from 'zod';
import { db } from './db';
import {
  applicationSchema,
  budgetSchema,
  cardSchema,
  countdownSchema,
  deckSchema,
  documentSchemas,
  entrySchema,
  focusSessionSchema,
  goalLogSchema,
  goalSchema,
  habitLogSchema,
  habitSchema,
  noteSchema,
  playSchema,
  programSchema,
  quizSchema,
  rateSchema,
  recipeSchema,
  reviewSchema,
  storySaveSchema,
  storySchema,
  taskSchema,
  workoutSchema,
} from './schema';

/**
 * Yedeğe giren tablolar. db.ts'ye eklenen tablo buraya da eklenmelidir: yoksa yedekte eksik kalır,
 * `restoreBackup` ise onu yine de boşaltır. Tek istisna `remoteCache`tir: dış servislerin yanıtı
 * kullanıcının kaydı değildir, yeniden indirilir.
 */
const tableSchemas = {
  tasks: z.array(taskSchema),
  goals: z.array(goalSchema),
  goalLogs: z.array(goalLogSchema),
  habits: z.array(habitSchema),
  habitLogs: z.array(habitLogSchema),
  countdowns: z.array(countdownSchema),
  notes: z.array(noteSchema),
  entries: z.array(entrySchema),
  budgets: z.array(budgetSchema),
  rates: z.array(rateSchema),
  decks: z.array(deckSchema),
  cards: z.array(cardSchema),
  reviews: z.array(reviewSchema),
  applications: z.array(applicationSchema),
  focusSessions: z.array(focusSessionSchema),
  // Sonradan eklenen tablolar. `default`: onlardan önce alınmış yedek de yüklenebilsin.
  recipes: z.array(recipeSchema).default([]),
  programs: z.array(programSchema).default([]),
  workouts: z.array(workoutSchema).default([]),
  plays: z.array(playSchema).default([]),
  quizzes: z.array(quizSchema).default([]),
  stories: z.array(storySchema).default([]),
  storySaves: z.array(storySaveSchema).default([]),
};

const backupSchema = z.object({
  app: z.literal('ajanda'),
  /** Dosya biçiminin sürümü; veritabanının `version(n)`inden ayrıdır. */
  version: z.literal(1),
  createdAt: z.string(),
  tables: z.object(tableSchemas),
  // Hiç dokunulmamış belge saklanmaz, yedekte de yoktur.
  documents: z.object(documentSchemas).partial(),
});

export type Backup = z.infer<typeof backupSchema>;
type TableName = keyof typeof tableSchemas;
const tableNames = Object.keys(tableSchemas) as TableName[];

/** Tek okuma işleminde alınır; tablolar birbirinden farklı anları göstermez. */
export function createBackup(): Promise<Backup> {
  return db.transaction('r', db.tables, async () => {
    const tables = Object.fromEntries(
      await Promise.all(tableNames.map(async (name) => [name, await db.table(name).toArray()])),
    ) as Backup['tables'];
    const stored = await db.documents.toArray();
    return {
      app: 'ajanda',
      version: 1,
      createdAt: new Date().toISOString(),
      tables,
      documents: Object.fromEntries(stored.map((d) => [d.key, d.value])),
    };
  });
}

export type ReadBackupResult =
  /** `count` yalnız tablolardaki kayıtları sayar, belgeleri değil. */
  | { readonly ok: true; readonly backup: Backup; readonly count: number }
  | { readonly ok: false; readonly message: string };

/** Dosyayı yalnız denetler, kayıtlara dokunmaz. Bozuksa ilk hatanın yerini söyler. */
export function readBackup(text: string): ReadBackupResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, message: 'Bu dosya bir Ajanda yedeği değil: içeriği okunamadı.' };
  }
  const result = backupSchema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    return {
      ok: false,
      message: `Yedek dosyası bozuk ya da başka bir sürümden (${issue?.path.join(' › ') || 'kök'}).`,
    };
  }
  const count = tableNames.reduce((total, name) => total + result.data.tables[name].length, 0);
  return { ok: true, backup: result.data, count };
}

/** Tüm kayıtları yedektekilerle değiştirir. Tek işlem: yarıda kalırsa eski kayıtlar durur. */
export function restoreBackup(backup: Backup): Promise<void> {
  return db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()));
    await Promise.all(
      tableNames.map((name) => db.table<unknown>(name).bulkAdd(backup.tables[name])),
    );
    await Promise.all(
      Object.entries(backup.documents).map(([key, value]) =>
        db.table('documents').put({ key, value }),
      ),
    );
  });
}

export const clearAll = (): Promise<void> =>
  db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()));
  });

/**
 * IndexedDB bağlantısı (Dexie) ve tek kopya belgelerin okunup yazılması. Tablo sorguları burada
 * değil, kaydı kullanan bölümdedir (features/today/tasks.ts, features/notebook/notes.ts …).
 *
 * Neden IndexedDB ve canlı sorgu; neden localStorage, sunucu ya da bir durum kütüphanesi değil:
 * docs/veri-modeli.md.
 */
import Dexie, { type EntityTable, type Table } from 'dexie';
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import type {
  Application,
  Budget,
  Card,
  Countdown,
  Deck,
  DocumentKey,
  Documents,
  Entry,
  FocusSession,
  Goal,
  GoalLog,
  Habit,
  HabitLog,
  Note,
  Play,
  Program,
  Quiz,
  Rate,
  Recipe,
  Review,
  Story,
  StorySave,
  Task,
  Workout,
} from './schema';

/** CV, kartvizit, sayaç gibi listesi olmayan kayıtların satırı. */
interface StoredDocument {
  key: DocumentKey;
  value: Documents[DocumentKey];
}

/**
 * Dış servisten gelen son yanıt. Kullanıcının kaydı değildir, yeniden indirilebilir; bu yüzden
 * yedeğe girmez (backup.ts). `value`yu okuyan, kendi şemasıyla denetler.
 */
export interface CachedResponse {
  key: string;
  value: unknown;
  fetchedAt: number;
}

class AjandaDatabase extends Dexie {
  // `declare` yalnız tipi bildirir, sınıfa alan eklemez; tabloları aşağıdaki `stores` kurar.
  declare tasks: EntityTable<Task, 'id'>;
  declare goals: EntityTable<Goal, 'id'>;
  declare goalLogs: EntityTable<GoalLog, 'id'>;
  declare habits: EntityTable<Habit, 'id'>;
  declare habitLogs: EntityTable<HabitLog, 'id'>;
  declare countdowns: EntityTable<Countdown, 'id'>;
  declare notes: EntityTable<Note, 'id'>;
  declare entries: EntityTable<Entry, 'id'>;
  declare budgets: EntityTable<Budget, 'category'>;
  declare rates: EntityTable<Rate, 'code'>;
  declare decks: EntityTable<Deck, 'id'>;
  declare cards: EntityTable<Card, 'id'>;
  declare reviews: EntityTable<Review, 'id'>;
  declare applications: EntityTable<Application, 'id'>;
  declare focusSessions: EntityTable<FocusSession, 'id'>;
  declare recipes: EntityTable<Recipe, 'id'>;
  declare programs: EntityTable<Program, 'id'>;
  declare workouts: EntityTable<Workout, 'id'>;
  declare plays: EntityTable<Play, 'id'>;
  declare quizzes: EntityTable<Quiz, 'id'>;
  declare stories: EntityTable<Story, 'id'>;
  declare storySaves: EntityTable<StorySave, 'storyId'>;
  declare remoteCache: EntityTable<CachedResponse, 'key'>;
  declare documents: Table<StoredDocument, DocumentKey>;

  constructor() {
    super('ajanda');
    // Şema değişince yeni bir version(n) eklenir; eskisi silinmez, Dexie sırayla yükseltir. İlk ad
    // birincil anahtar, kalanı dizindir; `*tags` dizideki her etiketi ayrı dizinler. Dizinsiz
    // alanlar burada yazılmaz, kaydın tam biçimi schema.ts'dedir.
    this.version(1).stores({
      tasks: 'id, day, doneDay',
      goals: 'id, order',
      goalLogs: 'id, day, goalId',
      habits: 'id, order',
      habitLogs: 'id, day, habitId',
      countdowns: 'id, day',
      notes: 'id, updatedAt, *tags',
      entries: 'id, day',
      budgets: 'category',
      rates: 'code',
      decks: 'id, createdAt, applicationId',
      cards: 'id, deckId, due',
      reviews: 'id, day, deckId, cardId',
      applications: 'id, stage',
      focusSessions: 'id, day, taskId',
      documents: 'key',
    });
    // Yaşam ve Mola bölümleri. Yalnız yeni tablolar yazılır, öbürleri olduğu gibi kalır.
    this.version(2)
      .stores({
        recipes: 'id, title',
        programs: 'id, order',
        workouts: 'id, day, programId',
        plays: 'id, game, day',
        quizzes: 'id, updatedAt',
        stories: 'id, updatedAt',
        storySaves: 'storyId',
        remoteCache: 'key',
      })
      .upgrade((transaction) =>
        transaction
          .table<Application>('applications')
          .toCollection()
          .modify((application) => {
            application.email ??= '';
          }),
      );
  }
}

export const db = new AjandaDatabase();

/** Belgelerin ilk hâli. Depoya yazılmaz; kayıt yokken okuyana bu döner. */
export const emptyDocuments: Documents = {
  cv: {
    name: '',
    title: '',
    email: '',
    phone: '',
    city: '',
    website: '',
    summary: '',
    skills: '',
    languages: '',
    experience: [],
    education: [],
    showPhoto: true,
    showSignature: false,
  },
  businessCard: { pattern: 'plain', from: '#5f2eea', to: '#3a1699', angle: 135, company: '' },
  signature: [],
  photo: '',
  bill: { people: [], items: [], tipPercent: 0 },
  savings: { initial: 50_000, monthly: 5000, annualRate: 30, years: 5 },
  timer: {
    phase: 'focus',
    endsAt: null,
    remaining: 25 * 60,
    length: 25,
    completed: 0,
    taskId: null,
    minutes: { focus: 25, short: 5, long: 15 },
  },
  services: { weather: false, github: false, cats: false, jokes: false },
  weatherPlace: null,
  chess: { moves: [], side: 'w', level: 'easy' },
  blackjack: { chips: 100 },
  drums: { bpm: 96, steps: {} },
  piano: { notes: [] },
};

/**
 * Saklanan belgeyi olduğu gibi verir, eksik alanını ilk hâlden tamamlamaz. Bir belgeye alan
 * eklenince eskiler `version(n).upgrade` ile doldurulmalıdır.
 */
export async function readDocument<K extends DocumentKey>(key: K): Promise<Documents[K]> {
  const stored = await db.documents.get(key);
  return (stored?.value as Documents[K] | undefined) ?? emptyDocuments[key];
}

/** Belgenin yerine yenisini koyar. Var olanın bir alanı değişiyorsa `updateDocument` kullanılır. */
export const writeDocument = <K extends DocumentKey>(
  key: K,
  value: Documents[K],
): Promise<unknown> => db.documents.put({ key, value });

/** Okuma ve yazma aynı işlemde: iki sekme aynı anda yazsa da değişiklik kaybolmaz. */
export function updateDocument<K extends DocumentKey>(
  key: K,
  change: (current: Documents[K]) => Documents[K],
): Promise<unknown> {
  return db.transaction('rw', db.documents, async () => {
    await writeDocument(key, change(await readDocument(key)));
  });
}

/**
 * Belgeyi canlı okur: ilk değer gelene kadar Suspense'e düşer, sonra her yazmada (başka sekmeden
 * de) yenilenir. İkinci argüman bağımlılık listesi değil, bütün uygulamada tekil olması gereken
 * önbellek anahtarıdır; sorgunun kullandığı her değişken içinde bulunmalıdır.
 */
export const useStoredDocument = <K extends DocumentKey>(key: K): Documents[K] =>
  useSuspendingLiveQuery(() => readDocument(key), ['document', key]);

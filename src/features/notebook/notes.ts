/**
 * Defterin veri katmanı: `notes` tablosuna yazan işlevler, listeyi okuyan hook ve süzme. Metin notu
 * ile çizim aynı tabloda durur, `kind` ile ayrılır; arama, iğne ve silme ikisi için de ortaktır.
 *
 * Etiketler ayrı girilmez, gövdedeki `#etiket`lerden çıkar ve kayda yazılır. Tabloda `*tags` dizini
 * olduğu için Bugün'deki alıntı, bütün notları okumadan etiketle bulunur.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { Note } from '@/db/schema';
import { newId } from '@/lib/random';
import { extractTags, matches } from '@/lib/text';
import { toast } from '@/ui/toast';

/**
 * Bütün notlar, son düzenlenen önce. Süzme bellekte yapılır; arama metni IndexedDB'de dizinlenemez.
 */
export const useNotes = (): Note[] =>
  useSuspendingLiveQuery(() => db.notes.orderBy('updatedAt').reverse().toArray(), ['notes']);

export interface NoteFilter {
  query: string;
  tag: string | null;
}

/** Aranan metin başlıkta ya da gövdede geçen notlar; iğnelenenler başta. */
export function filterNotes(notes: readonly Note[], { query, tag }: NoteFilter): Note[] {
  return notes
    .filter(
      (note) =>
        (tag === null || note.tags.includes(tag)) && matches(`${note.title}\n${note.body}`, query),
    )
    .toSorted((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
}

/** Etiketler, en çok kullanılan önce. */
export function countTags(notes: readonly Note[]): [tag: string, count: number][] {
  const counts = new Map<string, number>();
  for (const tag of notes.flatMap((note) => note.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'));
}

/** Boş ya da dolu yeni not; adresine gidilebilsin diye kimliğini verir. */
export async function createNote(
  kind: Note['kind'],
  content: Partial<Pick<Note, 'title' | 'body'>> = {},
): Promise<string> {
  const now = Date.now();
  const body = content.body ?? '';
  const note: Note = {
    id: newId(),
    kind,
    title: content.title ?? '',
    body,
    tags: extractTags(body),
    strokes: [],
    pinned: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.notes.add(note);
  return note.id;
}

export type NoteChange = Partial<Pick<Note, 'title' | 'body' | 'strokes'>>;

/** Yalnız verilen alanları değiştirir; gövde değişince etiketler de yeniden çıkarılır. */
export const updateNote = (id: string, change: NoteChange) =>
  db.notes.update(id, {
    ...change,
    ...(change.body !== undefined && { tags: extractTags(change.body) }),
    updatedAt: Date.now(),
  });

/** İğnelemek düzenlemek değildir; `updatedAt` değişmez. */
export const togglePin = (note: Note) => db.notes.update(note.id, { pinned: !note.pinned });

/** Sormadan siler; “Geri al” kaydı aynı kimlikle, olduğu gibi geri koyar. */
export async function deleteNote(note: Note): Promise<void> {
  await db.notes.delete(note.id);
  toast('Not silindi.', () => db.notes.put(note));
}

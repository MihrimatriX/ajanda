/**
 * Süren oyunun kaydı ve sonucu. Biten oyunun hamleleri belgeden silinir, sonuç aynı işlemde (transaction)
 * yazılır: sayfa yenilense ya da iki sekme açık olsa da bir oyun bir kez sayılır.
 */
import { db, readDocument, writeDocument } from '@/db/db';
import { toast } from '@/ui/toast';
import { addPlay } from '../plays';
import { levelNames } from './describe';
import type { Outcome, SavedGame } from './game';

const sameMoves = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((move, i) => move === b[i]);

/**
 * `before`dan `after`a geçer. Belge bu arada değişmişse (başka sekme oynamışsa) dokunmaz ve `false`
 * döner. `outcome` verilirse oyun bitmiştir.
 */
export function saveMoves(
  before: readonly string[],
  after: readonly string[],
  outcome: Outcome | null = null,
): Promise<boolean> {
  return db.transaction('rw', db.documents, db.plays, async () => {
    const saved = await readDocument('chess');
    if (!sameMoves(saved.moves, before)) return false;
    await writeDocument('chess', { ...saved, moves: outcome ? [] : [...after] });
    if (outcome) await addPlay('chess', { outcome, detail: levelNames[saved.level] });
    return true;
  });
}

/** Süren oyunu sonuç yazmadan kaldırır; bildirimden geri gelir. */
export async function discardGame(game: SavedGame): Promise<void> {
  await writeDocument('chess', { ...game, moves: [] });
  toast('Süren oyun silindi.', () => writeDocument('chess', game));
}

/** Oyunu bırakır, yenilgi yazar. Geri alınınca oyun kaldığı yerden sürer, sonuç da silinir. */
export async function resignGame(game: SavedGame): Promise<void> {
  const id = await db.transaction('rw', db.documents, db.plays, async () => {
    await writeDocument('chess', { ...game, moves: [] });
    return addPlay('chess', { outcome: 'loss', detail: levelNames[game.level] });
  });
  toast('Oyunu bıraktın.', async () => {
    if (typeof id === 'string') await db.plays.delete(id);
    await writeDocument('chess', game);
  });
}

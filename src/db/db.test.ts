import { describe, expect, it } from 'vitest';
import { createBackup, readBackup, restoreBackup } from './backup';
import { db, emptyDocuments, readDocument, writeDocument } from './db';
import { clearSample, loadSample } from './sample';
import { readContentState } from './sample-state';

const TODAY = '2026-12-28';

/** Bütün tabloların kayıt sayısı; “hiçbir şey kaybolmadı” demenin kısa yolu. */
const countAll = async () =>
  Object.fromEntries(
    await Promise.all(db.tables.map(async (table) => [table.name, await table.count()] as const)),
  );

const ownTask = {
  id: 'benim',
  title: 'Benim görevim',
  day: TODAY,
  order: 1,
  doneAt: null,
  doneDay: null,
};

describe('yedek', () => {
  it('yedekten dönen kayıtlar yedeklenenlerin aynısıdır', async () => {
    await loadSample(TODAY);
    const before = await createBackup();
    await db.tasks.clear();
    await writeDocument('cv', { ...emptyDocuments.cv, name: 'Başkası' });

    const read = readBackup(JSON.stringify(before));
    if (!read.ok) throw new Error(read.message);
    await restoreBackup(read.backup);

    const after = await createBackup();
    expect(after.tables).toEqual(before.tables);
    expect(after.documents).toEqual(before.documents);
  });

  it('bozuk dosyada eski kayıtlara dokunmaz ve nerede bozulduğunu söyler', async () => {
    await db.tasks.add(ownTask);
    expect(readBackup('merhaba')).toMatchObject({ ok: false });
    expect(readBackup('{}')).toMatchObject({ ok: false });

    const backup = await createBackup();
    const broken = structuredClone(backup) as unknown as { tables: { tasks: { day: string }[] } };
    broken.tables.tasks[0]!.day = '2026-02-31';
    const result = readBackup(JSON.stringify(broken));
    expect(result.ok).toBe(false);
    expect(!result.ok && result.message).toContain('tasks › 0 › day');
    expect(await db.tasks.toArray()).toEqual([ownTask]);
  });
});

describe('örnek kayıtlar', () => {
  it('kullanıcının kayıtlarının yanına eklenir, silinince yalnız kendileri gider', async () => {
    expect(await readContentState()).toBe('empty');
    await db.tasks.add(ownTask);
    await writeDocument('cv', { ...emptyDocuments.cv, name: 'Benim adım' });

    await loadSample(TODAY);
    expect(await readContentState()).toBe('sample');
    expect(await db.tasks.count()).toBeGreaterThan(1);
    expect((await readDocument('cv')).name).toBe('Benim adım');
    const full = await countAll();

    const undo = await clearSample();
    expect(await db.tasks.toArray()).toEqual([ownTask]);
    expect((await readDocument('cv')).name).toBe('Benim adım');
    expect(await readContentState()).toBe('own');
    expect(await db.entries.count()).toBe(0);
    expect(await db.budgets.count()).toBe(0);

    // Silmeyle geri alma arasında yazılan kayıt da kalır.
    await db.tasks.add({ ...ownTask, id: 'sonraki', order: 2 });
    await undo();
    expect(await countAll()).toEqual({ ...full, tasks: (full.tasks ?? 0) + 1 });
  });
});

import { describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import type { Note } from '@/db/schema';
import { joinPdfItems, markdownToHtml } from './convert';
import { emojiGroups, searchEmoji } from './emoji';
import { countTags, createNote, filterNotes, togglePin, updateNote } from './notes';

const note = (id: string, change: Partial<Note> = {}): Note => ({
  id,
  kind: 'text',
  title: id,
  body: '',
  tags: [],
  strokes: [],
  pinned: false,
  createdAt: 0,
  updatedAt: 0,
  ...change,
});

describe('notlar', () => {
  const notes = [
    note('eski', { updatedAt: 1, tags: ['iş'], body: 'Toplantı IŞIK hakkında' }),
    note('yeni', { updatedAt: 3, tags: ['iş', 'ev'] }),
    note('iğneli', { updatedAt: 2, pinned: true, tags: ['ev'] }),
  ];

  it('iğneliyi başa, son düzenleneni öne alır; Türkçe harflerle arar', () => {
    const ids = (query: string, tag: string | null = null) =>
      filterNotes(notes, { query, tag }).map(({ id }) => id);
    expect(ids('')).toEqual(['iğneli', 'yeni', 'eski']);
    expect(ids('ışık')).toEqual(['eski']);
    expect(ids('', 'ev')).toEqual(['iğneli', 'yeni']);
  });

  it('etiketleri kullanım sayısına göre dizer', () => {
    expect(countTags(notes)).toEqual([
      ['ev', 2],
      ['iş', 2],
    ]);
  });

  it('etiketleri gövdeden çıkarır; iğnelemek tarihi değiştirmez', async () => {
    const id = await createNote('text', { body: 'Bir #fikir' });
    expect((await db.notes.get(id))?.tags).toEqual(['fikir']);
    await updateNote(id, { body: 'Artık #karar' });
    const updated = (await db.notes.get(id))!;
    expect(updated.tags).toEqual(['karar']);
    await togglePin(updated);
    expect(await db.notes.get(id)).toMatchObject({ pinned: true, updatedAt: updated.updatedAt });
  });
});

describe('dönüştürücüler', () => {
  it('Markdown’ı HTML’e çevirir, içindeki ham HTML’i geçirmez', async () => {
    const html = await markdownToHtml('# Başlık\n\n- [x] bitti\n\n<script>alert(1)</script>');
    expect(html).toContain('<h1>Başlık</h1>');
    expect(html).toContain('type="checkbox"');
    expect(html).not.toContain('<script>');
  });

  it('PDF satırlarını toplar, tireyle bölünmüş kelimeyi birleştirir', () => {
    expect(
      joinPdfItems([
        { str: 'Uzun bir keli-', hasEOL: true },
        { str: 'me ve ', hasEOL: false },
        { str: 'devamı ', hasEOL: true },
        { str: '', hasEOL: true },
        { str: '', hasEOL: true },
        { str: '', hasEOL: true },
        { str: 'Yeni paragraf', hasEOL: false },
      ]),
    ).toBe('Uzun bir kelime ve devamı\n\nYeni paragraf');
  });
});

describe('emoji listesi', () => {
  const all = emojiGroups.flatMap(({ items }) => items);

  it('her emoji bir kez geçer, adı vardır, gruplar boş değildir', () => {
    expect(new Set(all.map(({ char }) => char)).size).toBe(all.length);
    expect(new Set(all.map(({ name }) => name)).size).toBe(all.length);
    expect(emojiGroups.every(({ items }) => items.length > 0)).toBe(true);
  });

  it('Türkçe kelimeyle arar; işaretsiz ve büyük yazım da bulur', () => {
    const found = (query: string) =>
      searchEmoji(query).flatMap(({ items }) => items.map(({ char }) => char));
    expect(found('kahve')).toContain('☕');
    expect(found('KOPEK')).toContain('🐕');
    expect(found('  ')).toHaveLength(all.length);
    expect(found('böyle bir emoji yok')).toEqual([]);
  });
});

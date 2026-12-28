/**
 * Bugün sayfasının alıntısı. Ayrı bir alıntı kaydı yoktur; kaynağı Defter'deki etikettir, böylece
 * alıntı eklemek için öğrenilecek ikinci bir yer olmaz.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router';
import { db } from '@/db/db';
import { excerpt } from '@/lib/text';
import { randomInt } from '@/lib/random';
import { IconButton } from '@/ui/button';
import { Section } from '@/ui/page';
import styles from './quote.module.css';

/** Defterde `#alıntı` etiketli notlardan rastgele biri. Not yoksa bölüm hiç görünmez. */
export function Quote() {
  const notes = useSuspendingLiveQuery(
    () => db.notes.where('tags').equals('alıntı').toArray(),
    ['notes', 'quotes'],
  );
  // Dizin değil sayı tutulur: not eklenip silinse de `seed % length` geçerli bir dizindir.
  const [seed, setSeed] = useState(() => randomInt(1_000_000));
  const note = notes[seed % notes.length];
  if (!note) return null;
  return (
    <Section
      title="Defterden"
      tone="pink"
      actions={
        notes.length > 1 && (
          <IconButton
            icon="dice"
            size="s"
            label="Başka bir alıntı"
            // En az 1, en çok (sayı - 1) ilerler; aynı alıntı üst üste gelmez.
            onClick={() => setSeed(seed + 1 + randomInt(notes.length - 1))}
          />
        )
      }
    >
      <blockquote className={styles.quote}>
        <p>{excerpt(note.body, 280)}</p>
        <footer className="small">
          <Link to={`/defter/${note.id}`}>{note.title || 'Adsız not'}</Link>
        </footer>
      </blockquote>
    </Section>
  );
}

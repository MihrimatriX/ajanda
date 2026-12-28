/**
 * Defter (`/defter/:noteId?`): solda liste, sağda açık not. İkisi tek yolun içinde olduğu için not
 * değişince liste yerinde kalır. Arama ve etiket adreste durur (`?ara=`, `?etiket=`): not açılınca
 * ya da sayfa yenilenince süzgeç kaybolmaz. Dar ekranda CSS, not açıkken listeyi, değilken
 * düzenleyiciyi gizler (notebook-page.module.css, `data-open`).
 */
import { useRef, useState, type ChangeEvent } from 'react';
import { NavLink, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import type { Note } from '@/db/schema';
import { formatDay, toDayKey } from '@/lib/dates';
import { excerpt } from '@/lib/text';
import { Button } from '@/ui/button';
import { TextField } from '@/ui/field';
import { Icon } from '@/ui/icon';
import { Empty, Page } from '@/ui/page';
import { Ink } from '../ink/ink';
import { PdfReaderMissing, pdfToText } from './convert';
import { NoteEditor } from './note-editor';
import { countTags, createNote, filterNotes, useNotes } from './notes';
import styles from './notebook-page.module.css';

function NoteLink({ note }: { note: Note }) {
  const { search } = useLocation();
  const summary = excerpt(note.body);
  return (
    <li>
      <NavLink to={{ pathname: `/defter/${note.id}`, search }} className={styles.note}>
        <span className={styles.noteTitle}>
          {note.title ||
            summary.slice(0, 40) ||
            (note.kind === 'drawing' ? 'Adsız çizim' : 'Adsız not')}
          {note.pinned && (
            <>
              <Icon name="pin" size={16} />
              <span className="sr-only">, iğneli</span>
            </>
          )}
        </span>
        {note.kind === 'drawing' ? (
          <Ink strokes={note.strokes} label="Çizimin küçük hâli" className={styles.thumb} />
        ) : (
          summary && note.title && <span className={styles.excerpt}>{summary}</span>
        )}
        <span className="muted small">
          {formatDay(toDayKey(new Date(note.updatedAt)), 'short')}
        </span>
      </NavLink>
    </li>
  );
}

/** Yerel dosya seçiciyi açan düğme. Metin bulunursa dosyanın adıyla yeni bir not olur. */
function PdfButton() {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<{ busy: boolean; error: string }>({ busy: false, error: '' });

  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Aynı dosya yeniden seçilirse `change` olayı yine gelsin.
    event.target.value = '';
    if (!file) return;
    setState({ busy: true, error: '' });
    try {
      const body = await pdfToText(file);
      if (!body) {
        setState({ busy: false, error: 'Bu PDF’te metin yok; taranmış bir görüntü olabilir.' });
        return;
      }
      setState({ busy: false, error: '' });
      await navigate(
        `/defter/${await createNote('text', { title: file.name.replace(/\.pdf$/i, ''), body })}`,
      );
    } catch (error) {
      setState({
        busy: false,
        error:
          error instanceof PdfReaderMissing
            ? 'PDF okuyucu indirilemedi. Bağlantını denetleyip yeniden dene.'
            : 'Dosya PDF olarak açılamadı; bozuk ya da parolalı olabilir.',
      });
    }
  };

  return (
    <>
      <Button icon="file" disabled={state.busy} onClick={() => input.current?.click()}>
        {state.busy ? (
          'Okunuyor…'
        ) : (
          // Telefonda yalnız “PDF” görünür, üç düğme tek satıra sığar; adı ekran okuyucuda tamdır.
          <span>
            PDF<span className={styles.rest}>’ten not</span>
          </span>
        )}
      </Button>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        aria-label="PDF dosyası seç"
        onChange={onChange}
      />
      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}
    </>
  );
}

export function NotebookPage() {
  const navigate = useNavigate();
  const { noteId } = useParams();
  const [params, setParams] = useSearchParams();
  const notes = useNotes();
  const query = params.get('ara') ?? '';
  const tag = params.get('etiket');
  const visible = filterNotes(notes, { query, tag });
  const open = notes.find((note) => note.id === noteId);

  // `replace`: her harf geçmişe ayrı bir adım yazmasın; geri tuşu aramadan önceki sayfaya gitsin.
  // `flushSync`: arama kutusunun değeri adresten gelir. Adres geç değişseydi React kutuyu eski
  // değerine döndürür, ortaya yazarken imleç sona atlardı.
  const setFilter = (key: 'ara' | 'etiket', value: string | null) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true, preventScrollReset: true, flushSync: true },
    );
  const create = async (kind: Note['kind']) => navigate(`/defter/${await createNote(kind)}`);

  return (
    <Page
      title="Defter"
      actions={
        <>
          <Button variant="primary" icon="add" onClick={() => create('text')}>
            Yeni not
          </Button>
          <Button icon="pen" onClick={() => create('drawing')}>
            Çizim
          </Button>
          <PdfButton />
        </>
      }
    >
      <div className={styles.page} data-open={noteId !== undefined || undefined}>
        <section aria-label="Notlar" className={styles.list}>
          <TextField
            label="Notlarda ara"
            type="search"
            hideLabel
            placeholder="Notlarda ara"
            value={query}
            onChange={(event) => setFilter('ara', event.target.value)}
          />
          <div className={styles.tags}>
            {countTags(notes).map(([name, count]) => (
              <button
                key={name}
                type="button"
                aria-pressed={tag === name}
                onClick={() => setFilter('etiket', tag === name ? null : name)}
              >
                #{name} <span className="tabular">{count}</span>
              </button>
            ))}
          </div>
          {notes.length === 0 ? (
            <Empty>Defterin boş. Yazdığın her şey anında bu cihaza kaydedilir.</Empty>
          ) : (
            visible.length === 0 && <Empty>Buna uyan not yok.</Empty>
          )}
          <ul>
            {visible.map((note) => (
              <NoteLink key={note.id} note={note} />
            ))}
          </ul>
        </section>
        <div className={styles.sheet}>
          {open ? (
            // `key`: düzenleyicinin alanları bağımsızdır, başka notta baştan kurulmalı.
            <NoteEditor key={open.id} note={open} />
          ) : (
            <p className={styles.nothing}>
              {noteId ? 'Bu not yok; silinmiş olabilir.' : 'Okumak için soldan bir not seç.'}
            </p>
          )}
        </div>
      </div>
    </Page>
  );
}

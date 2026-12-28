/**
 * Açık notun düzenleyicisi: başlık, metin ya da çizim, emoji, iğne, silme, HTML kopyalama.
 *
 * Alanlar bilerek `defaultValue` ile, yani React'e bağlı olmadan çalışır. Her tuş veritabanına
 * yazılır ve not canlı sorgudan geri gelir; `value` ile bağlansaydı gecikmeli dönen metin imleci
 * sona atardı. Bunun gereği olarak çağıran, not değişince `key` ile düzenleyiciyi yeniden kurar.
 */
import { Activity, lazy, Suspense, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import type { Note } from '@/db/schema';
import { copyText, downloadBlob, slug, svgToPng } from '@/lib/files';
import { formatNumber } from '@/lib/numbers';
import { textStats } from '@/lib/text';
import { Button, ButtonLink, IconButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Segmented, TextArea } from '@/ui/field';
import { Loading } from '@/ui/page';
import { toast } from '@/ui/toast';
import { InkEditor } from '../ink/ink-editor';
import { strokesToSvg, type Size } from '../ink/strokes';
import { markdownToHtml } from './convert';
import { EmojiPicker } from './emoji-picker';
import { deleteNote, togglePin, updateNote } from './notes';
import styles from './note-editor.module.css';

/** Okuma görünümünün kodu ilk “Oku”da iner. */
const NoteMarkdown = lazy(() => import('./markdown'));

/** Çizim notunun kâğıdı; çizgiler bu birimde kaydedilir, ekranda sığdığı kadar küçülür. */
const sheet: Size = { width: 1200, height: 800 };
const modes = [
  { value: 'write', label: 'Yaz' },
  { value: 'read', label: 'Oku' },
] as const;

function Stats({ body }: { body: string }) {
  const { words, characters, readingMinutes } = textStats(body);
  return (
    <p className="muted small tabular">
      {formatNumber(words)} kelime, {formatNumber(characters)} karakter
      {readingMinutes > 0 && `, okuması ${readingMinutes} dk`}
    </p>
  );
}

function TextNote({
  note,
  mode,
  ref,
}: {
  note: Note;
  mode: 'write' | 'read';
  ref: RefObject<HTMLTextAreaElement | null>;
}) {
  return (
    <>
      {/* Gizlenen yazı alanı sökülmez: Oku'dan dönünce imleç ve geri al geçmişi yerindedir. */}
      <Activity mode={mode === 'write' ? 'visible' : 'hidden'}>
        <textarea
          ref={ref}
          aria-label="Not"
          className={styles.body}
          placeholder="Markdown yazabilirsin. #etiket yazarsan not onunla bulunur."
          defaultValue={note.body}
          onChange={(event) => void updateNote(note.id, { body: event.target.value })}
        />
      </Activity>
      {mode === 'read' && (
        <Suspense fallback={<Loading />}>
          <NoteMarkdown>{note.body || '*Bu not henüz boş.*'}</NoteMarkdown>
        </Suspense>
      )}
      <Stats body={note.body} />
    </>
  );
}

function DrawingNote({ note }: { note: Note }) {
  const exportPng = async () => {
    const svg = strokesToSvg(note.strokes, { x: 0, y: 0, ...sheet }, '#ffffff');
    downloadBlob(
      await svgToPng(svg, sheet.width * 2, sheet.height * 2),
      `${slug(note.title || 'cizim')}.png`,
    );
  };
  return (
    <InkEditor
      strokes={note.strokes}
      size={sheet}
      label="Çizim"
      onChange={(strokes) => void updateNote(note.id, { strokes })}
      actions={
        <Button size="s" icon="download" disabled={note.strokes.length === 0} onClick={exportPng}>
          PNG indir
        </Button>
      }
    />
  );
}

/** Kaydet düğmesi yok: her değişiklik anında yazılır. */
export function NoteEditor({ note }: { note: Note }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const [mode, setMode] = useState<'write' | 'read'>('write');
  const [html, setHtml] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const body = useRef<HTMLTextAreaElement>(null);

  /** Emoji, imlecin olduğu yere girer; yazı seçiliyse onun yerine geçer. */
  const insert = (char: string) => {
    // Pencere hemen kapanır ve odağı düğmeye verir; yazı alanına ondan sonra geçilebilir.
    flushSync(() => setPicking(false));
    const field = body.current;
    if (!field) return;
    field.setRangeText(char, field.selectionStart, field.selectionEnd, 'end');
    // `setRangeText` `onChange`i tetiklemez; kayıt burada elle yazılır.
    void updateNote(note.id, { body: field.value });
    field.focus();
  };

  const copyHtml = async () => {
    // Çevirici inerken geçen sürede bazı tarayıcılar tıklamanın iznini düşürür; o zaman metin
    // gösterilir.
    const result = await markdownToHtml(note.body);
    if (await copyText(result)) toast('HTML kopyalandı.');
    else setHtml(result);
  };

  return (
    <article className={styles.editor} aria-label={note.title || 'Adsız not'}>
      <div className={styles.bar}>
        <ButtonLink
          to={{ pathname: '/defter', search }}
          variant="quiet"
          icon="left"
          className={styles.back}
        >
          Notlar
        </ButtonLink>
        {note.kind === 'text' && (
          <>
            <Segmented label="Görünüm" options={modes} value={mode} onChange={setMode} />
            <Button icon="copy" disabled={!note.body.trim()} onClick={copyHtml}>
              HTML kopyala
            </Button>
          </>
        )}
        <span className={styles.end}>
          {note.kind === 'text' && mode === 'write' && (
            <IconButton icon="smile" label="Emoji ekle" onClick={() => setPicking(true)} />
          )}
          <IconButton
            icon="pin"
            label={note.pinned ? 'İğneyi kaldır' : 'Başa iğnele'}
            aria-pressed={note.pinned}
            onClick={() => togglePin(note)}
          />
          <IconButton
            icon="trash"
            label="Notu sil"
            onClick={async () => {
              // Önce sayfadan çıkılır; ters sırada “Bu not yok” yazısı bir an görünürdü.
              await navigate({ pathname: '/defter', search }, { replace: true });
              await deleteNote(note);
            }}
          />
        </span>
      </div>
      <input
        aria-label="Notun başlığı"
        placeholder="Başlık"
        autoComplete="off"
        className={styles.title}
        defaultValue={note.title}
        onChange={(event) => void updateNote(note.id, { title: event.target.value })}
      />
      {note.kind === 'text' ? (
        <TextNote ref={body} note={note} mode={mode} />
      ) : (
        <DrawingNote note={note} />
      )}
      {picking && <EmojiPicker onPick={insert} onClose={() => setPicking(false)} />}
      {html !== null && (
        <Dialog title="Notun HTML hâli" onClose={() => setHtml(null)} wide>
          <TextArea
            label="Tarayıcı kopyalamaya izin vermedi. Hepsini seçip kopyalayabilirsin."
            readOnly
            rows={12}
            value={html}
            onFocus={(event) => event.target.select()}
          />
        </Dialog>
      )}
    </article>
  );
}

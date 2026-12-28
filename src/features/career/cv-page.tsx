/**
 * `/kariyer/cv`: solda form, sağda A4 önizleme. CV tek bir belgedir (`documents` tablosunda `cv`)
 * ve yazıldıkça kaydedilir. Alanların neden `defaultValue` kullandığı `application-page.tsx`in
 * başında yazar.
 *
 * PDF üreten bir kütüphane yerine tarayıcının yazdırma penceresi kullanılır: yazı seçilebilir
 * kalır, önizleme ile çıktı aynı bileşendir, ek kod inmez. Karşılığı, son ayarların tarayıcıda
 * olmasıdır.
 */
import { useState } from 'react';
import { Link } from 'react-router';
import { updateDocument, useStoredDocument } from '@/db/db';
import type { Cv, CvItem } from '@/db/schema';
import { shifted } from '@/lib/order';
import { newId } from '@/lib/random';
import { Button, IconButton } from '@/ui/button';
import { Checkbox, Segmented, SelectField, TextArea, TextField } from '@/ui/field';
import { Empty, Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import { useApplications } from './applications';
import { CvSheet } from './cv-sheet';
import { KeywordMatch } from './keyword-match';
import styles from './cv-page.module.css';

/** Değişiklik, işlemin içinde okunan son CV'ye uygulanır; hızlı yazarken önceki harf kaybolmaz. */
const change = (next: (cv: Cv) => Cv) => updateDocument('cv', next);
const set = (part: Partial<Cv>) => void change((cv) => ({ ...cv, ...part }));

type ListKey = 'experience' | 'education';

const listTexts = {
  experience: {
    title: 'Deneyim',
    add: 'İş ekle',
    name: 'Ne iş yaptın',
    place: 'Nerede',
    detail: 'Neler yaptın',
  },
  education: {
    title: 'Eğitim',
    add: 'Okul ekle',
    name: 'Bölüm ya da program',
    place: 'Okul',
    detail: 'Eklemek istediklerin',
  },
} satisfies Record<ListKey, Record<string, string>>;

/** Deneyim ve eğitim aynı düzendedir; yalnız metinleri değişir. Yeni kayıt başa gelir. */
function ItemList({ list, items }: { list: ListKey; items: CvItem[] }) {
  const texts = listTexts[list];
  const update = (id: string, part: Partial<CvItem>) =>
    void change((cv) => ({
      ...cv,
      [list]: cv[list].map((item) => (item.id === id ? { ...item, ...part } : item)),
    }));
  const reorder = (id: string, by: -1 | 1) =>
    change((cv) => {
      const byId = new Map(cv[list].map((item) => [item.id, item]));
      const ids = shifted([...byId.keys()], id, by);
      return { ...cv, [list]: ids.flatMap((key) => byId.get(key) ?? []) };
    });
  const add = () =>
    change((cv) => ({
      ...cv,
      [list]: [{ id: newId(), title: '', place: '', period: '', detail: '' }, ...cv[list]],
    }));

  return (
    <Section
      title={texts.title}
      actions={
        <Button size="s" icon="add" onClick={add}>
          {texts.add}
        </Button>
      }
    >
      {items.map((item, index) => {
        const name = item.title || item.place || texts.title;
        return (
          <fieldset key={item.id} className={styles.item}>
            <legend className="sr-only">{name}</legend>
            <TextField
              label={texts.name}
              defaultValue={item.title}
              onChange={(event) => update(item.id, { title: event.target.value })}
            />
            <TextField
              label={texts.place}
              defaultValue={item.place}
              onChange={(event) => update(item.id, { place: event.target.value })}
            />
            <TextField
              label="Ne zaman"
              placeholder="2021 – 2024"
              defaultValue={item.period}
              onChange={(event) => update(item.id, { period: event.target.value })}
            />
            <TextArea
              label={texts.detail}
              hint="Her satır bir madde olur."
              className={styles.wide}
              defaultValue={item.detail}
              onChange={(event) => update(item.id, { detail: event.target.value })}
            />
            <div className={styles.itemActions}>
              <IconButton
                icon="up"
                size="s"
                label={`Yukarı taşı: ${name}`}
                disabled={index === 0}
                onClick={() => reorder(item.id, -1)}
              />
              <IconButton
                icon="down"
                size="s"
                label={`Aşağı taşı: ${name}`}
                disabled={index === items.length - 1}
                onClick={() => reorder(item.id, 1)}
              />
              <IconButton
                icon="trash"
                size="s"
                label={`Sil: ${name}`}
                onClick={async () => {
                  await change((cv) => ({
                    ...cv,
                    [list]: cv[list].filter(({ id }) => id !== item.id),
                  }));
                  toast(`Silindi: ${name}`, () =>
                    change((cv) => ({ ...cv, [list]: cv[list].toSpliced(index, 0, item) })),
                  );
                }}
              />
            </div>
          </fieldset>
        );
      })}
    </Section>
  );
}

function Editor({
  cv,
  hasPhoto,
  hasSignature,
}: {
  cv: Cv;
  hasPhoto: boolean;
  hasSignature: boolean;
}) {
  return (
    <div className={styles.editor}>
      <Section title="Kişisel bilgiler">
        <div className={styles.fields}>
          <TextField
            label="Ad soyad"
            autoComplete="name"
            defaultValue={cv.name}
            onChange={(e) => set({ name: e.target.value })}
          />
          <TextField
            label="Unvan"
            autoComplete="organization-title"
            defaultValue={cv.title}
            onChange={(e) => set({ title: e.target.value })}
          />
          <TextField
            label="E-posta"
            type="email"
            autoComplete="email"
            defaultValue={cv.email}
            onChange={(e) => set({ email: e.target.value })}
          />
          <TextField
            label="Telefon"
            type="tel"
            autoComplete="tel"
            defaultValue={cv.phone}
            onChange={(e) => set({ phone: e.target.value })}
          />
          <TextField
            label="Şehir"
            autoComplete="address-level1"
            defaultValue={cv.city}
            onChange={(e) => set({ city: e.target.value })}
          />
          <TextField
            label="Web sitesi"
            inputMode="url"
            autoComplete="url"
            defaultValue={cv.website}
            onChange={(e) => set({ website: e.target.value })}
          />
          <TextArea
            label="Özet"
            hint="İki üç cümle: ne yaparsın, neyi iyi yaparsın."
            className={styles.wide}
            defaultValue={cv.summary}
            onChange={(e) => set({ summary: e.target.value })}
          />
        </div>
        <div className={styles.toggles}>
          {hasPhoto ? (
            <Checkbox
              label="Fotoğraf görünsün"
              checked={cv.showPhoto}
              onChange={(e) => set({ showPhoto: e.target.checked })}
            />
          ) : (
            <Link to="/kariyer/fotograf">Fotoğraf ekle</Link>
          )}
          {hasSignature ? (
            <Checkbox
              label="İmza görünsün"
              checked={cv.showSignature}
              onChange={(e) => set({ showSignature: e.target.checked })}
            />
          ) : (
            <Link to="/kariyer/imza">İmza ekle</Link>
          )}
        </div>
      </Section>
      <ItemList list="experience" items={cv.experience} />
      <ItemList list="education" items={cv.education} />
      <Section title="Beceriler ve diller">
        <TextArea
          label="Beceriler"
          placeholder="C#, .NET, React, TypeScript, PostgreSQL"
          defaultValue={cv.skills}
          onChange={(e) => set({ skills: e.target.value })}
        />
        <TextArea
          label="Diller"
          rows={2}
          placeholder="Türkçe (ana dil), İngilizce (B2)"
          defaultValue={cv.languages}
          onChange={(e) => set({ languages: e.target.value })}
        />
      </Section>
    </div>
  );
}

/** İlan metni olan başvurular arasından seçtirir; seçim saklanmaz, ilkiyle açılır. */
function Compare({ cv }: { cv: Cv }) {
  const applications = useApplications().filter((item) => item.ad.trim());
  const [id, setId] = useState('');
  const chosen = applications.find((item) => item.id === id) ?? applications[0];
  return (
    <Section title="Bir ilanla karşılaştır" className={styles.compare}>
      {chosen ? (
        <>
          <SelectField
            label="İlan"
            value={chosen.id}
            onChange={(event) => setId(event.target.value)}
          >
            {applications.map(({ id: value, company, role }) => (
              <option key={value} value={value}>
                {company}, {role}
              </option>
            ))}
          </SelectField>
          <KeywordMatch ad={chosen.ad} cv={cv} />
        </>
      ) : (
        <Empty>
          Bir başvuruya ilanın metnini eklersen, ilandaki kelimelerin CV’nde geçip geçmediğini
          burada görürsün.
        </Empty>
      )}
    </Section>
  );
}

const views = [
  { value: 'edit', label: 'Düzenle' },
  { value: 'sheet', label: 'Kâğıt' },
] as const;

/**
 * Dar ekranda form ya da kâğıt görünür. Görünmeyeni koşullu çizim ya da `<Activity>` değil CSS
 * gizler: yazdırma stili kâğıdı ancak böyle, form açıkken de geri getirebilir.
 */
export function CvPage() {
  const cv = useStoredDocument('cv');
  const photo = useStoredDocument('photo');
  const signature = useStoredDocument('signature');
  const [view, setView] = useState<'edit' | 'sheet'>('edit');
  return (
    <>
      <div className={styles.bar}>
        <span className={styles.switch}>
          <Segmented label="Görünüm" options={views} value={view} onChange={setView} />
        </span>
        <Button icon="print" onClick={() => window.print()}>
          Yazdır ya da PDF kaydet
        </Button>
      </div>
      <div className={styles.page} data-view={view}>
        <Editor cv={cv} hasPhoto={photo !== ''} hasSignature={signature.length > 0} />
        <div className={styles.sheet}>
          <CvSheet cv={cv} photo={photo} signature={signature} />
          <Compare cv={cv} />
        </div>
      </div>
    </>
  );
}

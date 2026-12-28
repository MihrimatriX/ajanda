/**
 * CV'nin kâğıdı. Önizlemede ve yazıcıda aynı bileşendir; `cv-page.tsx` kullanır. Doldurulmamış
 * bölüm ve kayıt basılmaz, başlığı da çıkmaz.
 */
import type { ReactNode } from 'react';
import type { Cv, CvItem, Stroke } from '@/db/schema';
import { Ink } from '../ink/ink';
import { webAddress } from './contact';
import styles from './cv-sheet.module.css';

/** Her satır bir madde. Yapıştırılan metnin başındaki “-”, “•” ve “*” atılır. */
const lines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean);

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.block}>
      <h3>{title}</h3>
      <div>{children}</div>
    </section>
  );
}

const Items = ({ items }: { items: readonly CvItem[] }) =>
  items.map((item) => (
    <article key={item.id} className={styles.item}>
      <header>
        <h4>{item.title}</h4>
        <span>{item.period}</span>
      </header>
      {item.place && <p className={styles.place}>{item.place}</p>}
      {lines(item.detail).length > 0 && (
        <ul>
          {lines(item.detail).map((line, i) => (
            // oxlint-disable-next-line react/no-array-index-key -- aynı satır iki kez yazılabilir, satırların kimliği yok
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}
    </article>
  ));

/** A4 kâğıt. Ölçüler milimetredir; ekranda genişliğe göre küçülür, yazıcıda gerçek boyuttadır. */
export function CvSheet({
  cv,
  photo,
  signature,
}: {
  cv: Cv;
  photo: string;
  signature: readonly Stroke[];
}) {
  const {
    name,
    title,
    email,
    phone,
    city,
    website,
    summary,
    skills,
    languages,
    experience,
    education,
  } = cv;
  const filled = (items: readonly CvItem[]) =>
    items.filter((item) => item.title.trim() || item.place.trim());
  const [work, school] = [filled(experience), filled(education)];
  return (
    <div className={styles.paper}>
      <div className={styles.cv}>
        <header className={styles.head}>
          <div>
            <h2>{name || 'Adın Soyadın'}</h2>
            {title && <p className={styles.title}>{title}</p>}
            <ul className={styles.contact}>
              {email && (
                <li>
                  <a href={`mailto:${email}`}>{email}</a>
                </li>
              )}
              {phone && (
                <li>
                  <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
                </li>
              )}
              {website && (
                <li>
                  <a href={webAddress(website)}>{website.replace(/^https?:\/\//, '')}</a>
                </li>
              )}
              {city && <li>{city}</li>}
            </ul>
          </div>
          {cv.showPhoto && photo && <img src={photo} alt={`${name || 'CV sahibi'}, vesikalık`} />}
        </header>
        {summary.trim() && (
          <Block title="Özet">
            <p>{summary}</p>
          </Block>
        )}
        {work.length > 0 && (
          <Block title="Deneyim">
            <Items items={work} />
          </Block>
        )}
        {school.length > 0 && (
          <Block title="Eğitim">
            <Items items={school} />
          </Block>
        )}
        {skills.trim() && (
          <Block title="Beceriler">
            <p>{skills}</p>
          </Block>
        )}
        {languages.trim() && (
          <Block title="Diller">
            <p>{languages}</p>
          </Block>
        )}
        {cv.showSignature && signature.length > 0 && (
          <Ink
            strokes={signature}
            label={`${name || 'CV sahibi'}, imza`}
            className={styles.signature}
          />
        )}
      </div>
    </div>
  );
}

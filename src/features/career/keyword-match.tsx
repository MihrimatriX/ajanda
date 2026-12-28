/** İlan ve CV eşleşmesinin görünümü; başvuru sayfasında da CV sayfasında da bu bileşen durur. */
import { useDeferredValue } from 'react';
import type { Cv } from '@/db/schema';
import { Icon } from '@/ui/icon';
import { cvText, matchKeywords } from './keywords';
import styles from './keyword-match.module.css';

/** İlandaki kelimeleri CV'de arar. Yargı vermez, yalnız neyin geçip neyin geçmediğini gösterir. */
export function KeywordMatch({ ad, cv }: { ad: string; cv: Cv }) {
  // İlan metni yazılırken sayım bir adım geriden gelir, klavye takılmaz.
  const text = useDeferredValue(ad);
  const content = cvText(cv);
  if (!text.trim())
    return <p className="muted">İlanın metnini yapıştırınca, içindeki kelimeler CV’nde aranır.</p>;
  if (!content.trim()) return <p className="muted">Karşılaştırmak için önce CV’ni doldur.</p>;

  const keywords = matchKeywords(text, content);
  const missing = keywords.filter(({ found }) => !found);
  const list = (items: typeof keywords, found: boolean) => (
    <ul className={styles.words} data-found={found || undefined}>
      {items.map(({ word, count }) => (
        <li key={word}>
          <Icon name={found ? 'check' : 'add'} size={16} />
          {word}
          {count > 1 && <span className="muted small tabular">{count} kez</span>}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="stack">
      <p>
        İlanda öne çıkan {keywords.length} kelimenin {keywords.length - missing.length} tanesi
        CV’nde var.{' '}
        <span className="muted">
          Kelime sayımıdır, yapay zekâ değil. Bilmediğin bir şeyi eklemek için bir neden de değil.
        </span>
      </p>
      {missing.length > 0 && (
        <div>
          <h3>CV’nde geçmeyenler</h3>
          {list(missing, false)}
        </div>
      )}
      {missing.length < keywords.length && (
        <div>
          <h3>Geçenler</h3>
          {list(
            keywords.filter(({ found }) => found),
            true,
          )}
        </div>
      )}
    </div>
  );
}

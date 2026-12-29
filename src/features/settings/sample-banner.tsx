/** Örnek kayıt şeridi. `app/layout.tsx` her sayfanın üstüne koyar. */
import { useLocation } from 'react-router';
import { useContentState } from '@/db/sample-state';
import { useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import { addSample, removeSample } from './sample-actions';
import styles from './banner.module.css';

/** İlk açılışta örnek teklif eder; örnekler duruyorken bunu söyler, gerçek kayıt sanılmasın. */
export function SampleBanner() {
  const state = useContentState();
  const today = useToday();
  const atHome = useLocation().pathname === '/';
  if (state === 'sample') {
    return (
      <aside aria-label="Örnek kayıtlar" className={styles.banner}>
        <p className="small">Gördüklerin örnek kayıtlar.</p>
        <div className={styles.actions}>
          <Button size="s" variant="quiet" onClick={removeSample}>
            Örnekleri sil, boş başla
          </Button>
        </div>
      </aside>
    );
  }
  if (state === 'empty' && atHome) {
    return (
      <aside aria-label="Başlangıç" className={styles.banner} data-start>
        <p>Ajandan boş. Aşağıdan ilk görevini ekle ya da önce dolu hâlini gör.</p>
        <Button variant="primary" onClick={() => addSample(today)}>
          Örnek kayıtlarla gez
        </Button>
      </aside>
    );
  }
  return null;
}

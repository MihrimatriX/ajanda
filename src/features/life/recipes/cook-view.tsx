/**
 * Pişirme ekranı: her seferinde tek adım, büyük yazı, altta hep aynı yerde duran iki düğme.
 *
 * Adım numarası adrestedir (`?adim=3`). Telefon sekmeyi kapatıp yeniden açsa da aynı adımda
 * kalınır, telefonun geri tuşu da uygulamadan değil pişirmeden çıkarır.
 */
import type { ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { Recipe } from '@/db/schema';
import { focusOnMount } from '@/lib/focus';
import { formatMinutes } from '@/lib/dates';
import { Button, ButtonLink } from '@/ui/button';
import type { Countdown } from '../shared/countdown';
import { stepMinutes } from './parse';
import { useWakeLock } from '../shared/wake-lock';
import styles from './cook-view.module.css';

export function CookView({
  recipe,
  step,
  countdown,
  panel,
  ingredients,
}: {
  recipe: Recipe;
  /** 1'den başlar. */
  step: number;
  countdown: Countdown;
  panel: ReactNode;
  ingredients: ReactNode;
}) {
  const navigate = useNavigate();
  const [, setParams] = useSearchParams();
  const awake = useWakeLock(true);
  const { steps } = recipe;
  const text = steps[step - 1]?.text ?? '';
  const durations = stepMinutes(text);
  // `flushSync`: sayfa geçişi canlandırması araya girip art arda basılan düğmeyi yutmasın.
  const goTo = (next: number) =>
    setParams({ adim: String(next) }, { replace: true, flushSync: true });
  const back = `/yasam/tarif/${recipe.id}`;

  return (
    <article aria-label={`${recipe.title}, pişirme`} className={styles.cook}>
      <header className={styles.head}>
        <h2 tabIndex={-1} ref={focusOnMount}>
          {recipe.title}
        </h2>
        <ButtonLink to={back} replace variant="quiet" icon="close">
          Çık
        </ButtonLink>
      </header>

      <div aria-live="polite" className={styles.step}>
        <p className={styles.position}>
          <span className="sr-only">Adım </span>
          <span className="numeral">{step}</span>
          <span className="muted"> / {steps.length}</span>
        </p>
        <p className={styles.text}>{text}</p>
      </div>
      {countdown.end === null && durations.length > 0 && (
        <div className="row">
          {durations.map((minutes) => (
            <Button
              key={minutes}
              icon="focus"
              className={styles.large}
              onClick={() => countdown.start(minutes * 60)}
            >
              {formatMinutes(minutes)} sayaç başlat
            </Button>
          ))}
        </div>
      )}

      <details className={styles.ingredients}>
        <summary>Malzemeler</summary>
        {ingredients}
      </details>
      {awake !== null && (
        <p className="muted small">
          {awake
            ? 'Bu ekran açıkken telefonun kilitlenmez.'
            : 'Tarayıcı ekranı açık tutamıyor; telefonun kendiliğinden kilitlenebilir.'}
        </p>
      )}

      <div className={styles.dock}>
        {panel}
        <div className={styles.buttons}>
          <Button icon="left" disabled={step === 1} onClick={() => goTo(step - 1)}>
            Önceki
          </Button>
          {step < steps.length ? (
            <Button variant="primary" onClick={() => goTo(step + 1)}>
              Sonraki
            </Button>
          ) : (
            // Bağlantı değil düğme: “Sonraki” ile aynı öğe kalır, klavyedeki odak düşmez.
            <Button
              variant="primary"
              icon="check"
              onClick={() => navigate(back, { replace: true })}
            >
              Bitti
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

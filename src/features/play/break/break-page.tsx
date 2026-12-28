/**
 * `/mola/ara`: kısa bir ara için üç küçük şey. Öneriler uygulamanın içindedir; kedi ve şaka dış
 * servisten gelir, ikisi ayrı ayrı açılır. İkisi de açılmadan sayfa çevrimdışıyken çalışır.
 */
import { useState } from 'react';
import { useRemote } from '@/db/services';
import { ServiceGate } from '@/features/outside/service-gate';
import { SourceLine } from '@/features/outside/source-line';
import { GamePage } from '@/features/play/game-page';
import { newId, pick } from '@/lib/random';
import { remoteMessages } from '@/lib/remote';
import { Button } from '@/ui/button';
import { Loading, Section } from '@/ui/page';
import { breaks } from './breaks';
import { JOKE_CATEGORY, loadJoke } from './joke';
import styles from './break-page.module.css';

function Suggestion() {
  const [text, setText] = useState(() => pick(breaks));
  return (
    <div className={styles.suggestion}>
      <p role="status">{text}</p>
      <Button
        variant="primary"
        icon="dice"
        onClick={() => setText(pick(breaks.filter((other) => other !== text)))}
      >
        Başka öneri
      </Button>
    </div>
  );
}

/**
 * Resim `<img>` ile doğrudan servisten gelir, saklanmaz. Adresteki rastgele parça, tarayıcının
 * önbellekten aynı kediyi vermesini önler.
 */
function Cat() {
  const [id, setId] = useState(newId);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const next = () => {
    setState('loading');
    setId(newId());
  };
  return (
    <>
      <div className={styles.cat} aria-busy={state === 'loading'}>
        {state === 'failed' ? (
          <p role="alert">{remoteMessages.offline}</p>
        ) : (
          <img
            key={id}
            src={`https://cataas.com/cat?width=640&t=${id}`}
            alt="Rastgele bir kedi fotoğrafı"
            referrerPolicy="no-referrer"
            data-ready={state === 'ready' || undefined}
            onLoad={() => setState('ready')}
            onError={() => setState('failed')}
          />
        )}
      </div>
      <div className="row">
        <Button icon="reset" onClick={next} disabled={state === 'loading'}>
          {state === 'loading' ? 'Geliyor…' : 'Başka kedi'}
        </Button>
        <a className="small" href="https://cataas.com/" target="_blank" rel="noreferrer">
          Cats as a Service
        </a>
      </div>
    </>
  );
}

function Joke() {
  // Süre sonsuz: şaka eskimez, yenisi yalnız düğmeyle istenir.
  const remote = useRemote('jokes', JOKE_CATEGORY, loadJoke, Number.POSITIVE_INFINITY);
  return (
    <>
      {remote.value ? (
        <blockquote lang="en" className={styles.joke}>
          {remote.value}
        </blockquote>
      ) : (
        remote.loading && <Loading label="Şaka geliyor" />
      )}
      <p className="small muted">
        İngilizcedir ve abartıdan ibarettir; adı geçen kişiyle bir ilgisi yoktur.
      </p>
      <SourceLine name="jokes" remote={remote} action="Başka şaka" />
    </>
  );
}

export function BreakPage() {
  return (
    <GamePage title="Kısa ara">
      <div className={styles.page}>
        <Suggestion />
        <Section title="Bir kedi">
          <ServiceGate name="cats" primary={false}>
            <Cat />
          </ServiceGate>
        </Section>
        <Section title="Bir şaka">
          <ServiceGate name="jokes" primary={false}>
            <Joke />
          </ServiceGate>
        </Section>
      </div>
    </GamePage>
  );
}

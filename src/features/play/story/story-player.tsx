/**
 * Hikâye oynatıcısı. Kullanıcının hikâyeleri, düzenleyicideki deneme ve hazır macera aynı
 * bileşendir; yerin nerede saklandığını (`storySaves` ya da bellek) onu çizen bilir.
 */
import { useState } from 'react';
import type { Story } from '@/db/schema';
import { focusOnMount } from '@/lib/focus';
import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { Empty } from '@/ui/page';
import { Paragraphs } from '../quiz/maker-parts';
import { back, choicesOf, choose, isEnding, sceneOf, startOf, type Position } from './engine';
import { savePosition, useSave } from './stories';
import styles from './story-player.module.css';

export function StoryPlayer({
  story,
  position: given,
  focusFirst = false,
  onMove,
}: {
  story: Story;
  position: Position;
  /** “Başla”ya basılınca açılan ilk sahne de odağı alsın mı? */
  focusFirst?: boolean;
  onMove: (position: Position) => void;
}) {
  // Kalınan sahne hikâyeden silinmişse baştan başlanır.
  const position = sceneOf(story, given.sceneId) ? given : startOf(story);
  const scene = sceneOf(story, position.sceneId);
  const place = `${position.path.length} ${position.sceneId}`;
  // Okurun ayrıldığı yer. Yeni sahne ondan farklıdır ve odak metnin başına gider; sayfa ilk
  // açıldığında ise `null`dur, odak kendiliğinden taşınmaz.
  const [left, setLeft] = useState<string | null>(focusFirst ? '' : null);
  const focus = left !== null && left !== place ? focusOnMount : undefined;

  if (!scene) return <Empty>Bu hikâyede henüz sahne yok.</Empty>;

  const move = (next: Position) => {
    setLeft(place);
    onMove(next);
  };
  const previous = back(story, position);
  const choices = choicesOf(scene, position.flags);
  const ending = isEnding(scene);
  const endings = story.scenes.filter(isEnding).length;

  return (
    <div className={styles.player}>
      <article key={place} className={styles.scene}>
        {scene.title && (
          <h2 tabIndex={-1} ref={focus}>
            {scene.title}
          </h2>
        )}
        <div className={styles.text} tabIndex={-1} ref={scene.title ? undefined : focus}>
          <Paragraphs text={scene.text} />
        </div>
        {ending && (
          <p className={styles.end}>
            <span className="numeral">Son</span>
            {endings > 1 && (
              <span className="muted">Bu hikâyenin {endings} sonu var, bu onlardan biri.</span>
            )}
          </p>
        )}
        {choices.length > 0 && (
          <ul className={styles.choices}>
            {choices.map((choice, i) => {
              const open = sceneOf(story, choice.to) !== undefined;
              return (
                <li key={choice.id}>
                  <button
                    type="button"
                    disabled={!open}
                    onClick={() => move(choose(story, position, choice.id))}
                  >
                    <Icon name="right" size={18} />
                    <span>
                      {choice.text.trim() || `${i + 1}. seçenek`}
                      {!open && ' (devamı yazılmadı)'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {!ending && choices.length === 0 && (
          <p className="muted">Burada açık seçenek kalmadı. Bir adım geri gidip başka yol dene.</p>
        )}
      </article>
      {position.path.length > 1 && (
        <div className="row">
          <Button
            variant={ending ? 'primary' : 'quiet'}
            icon="reset"
            onClick={() => move(startOf(story))}
          >
            Baştan başla
          </Button>
          {previous && (
            <Button variant="quiet" icon="undo" onClick={() => move(previous)}>
              Bir adım geri
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** Yeri saklanan hikâye: hiç başlanmadıysa giriş yazısı, başlandıysa doğrudan kalınan sahne. */
export function SavedStory({ story }: { story: Story }) {
  const save = useSave(story.id);
  const [started, setStarted] = useState(false);
  const move = (position: Position) => void savePosition(story.id, position);

  if (save) return <StoryPlayer story={story} position={save} focusFirst={started} onMove={move} />;
  return (
    <div className={styles.cover}>
      <Paragraphs text={story.intro} />
      <div className="row">
        <Button
          variant="primary"
          onClick={() => {
            setStarted(true);
            move(startOf(story));
          }}
        >
          Başla
        </Button>
      </div>
    </div>
  );
}

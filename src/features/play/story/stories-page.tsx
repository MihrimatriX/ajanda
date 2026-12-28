/** `/mola/hikaye`: kullanıcının seçimli hikâyeleri. Yazma, okuma ve dosyadan alma buradan başlar. */
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { GamePage } from '@/features/play/game-page';
import type { Story, StorySave } from '@/db/schema';
import { Button, ButtonLink, IconButton } from '@/ui/button';
import { Empty } from '@/ui/page';
import { Row, Rows, TitleDialog } from '../quiz/maker-parts';
import { isEnding, sceneOf } from './engine';
import { readStory } from './export';
import { addStory, deleteStory, importStory, useSaves, useStories } from './stories';
import styles from './stories-page.module.css';

/** Sona varmamış, ilk sahneyi geçmiş okuma. */
const isUnderway = (story: Story, save: StorySave | undefined): boolean => {
  const scene = save && sceneOf(story, save.sceneId);
  return scene !== undefined && save !== undefined && save.path.length > 1 && !isEnding(scene);
};

function ImportButton() {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const open = async (file: File | undefined) => {
    if (!file) return;
    const result = readStory(await file.text(), Date.now());
    setError(result.ok ? '' : result.message);
    if (result.ok) await importStory(result.story);
  };
  return (
    <>
      <Button icon="upload" onClick={() => input.current?.click()}>
        Dosyadan al
      </Button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        aria-label="Hikâye dosyası"
        hidden
        onChange={(event) => {
          void open(event.target.files?.[0]);
          // Aynı dosya yeniden seçilirse `change` olayı yine gelsin.
          event.target.value = '';
        }}
      />
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </>
  );
}

export function StoriesPage() {
  const navigate = useNavigate();
  const stories = useStories();
  const saves = new Map(useSaves().map((save) => [save.storyId, save]));
  const [adding, setAdding] = useState(false);

  return (
    <GamePage
      width="narrow"
      title="Hikâyeler"
      actions={
        <>
          {stories.length > 0 && (
            <Button variant="primary" icon="add" onClick={() => setAdding(true)}>
              Yeni hikâye
            </Button>
          )}
          <ImportButton />
        </>
      }
    >
      {stories.length === 0 ? (
        <Empty
          action={
            <Button variant="primary" onClick={() => setAdding(true)}>
              İlk hikâyeyi yaz
            </Button>
          }
        >
          Okurun yolunu kendi seçtiği bir hikâye yaz. Sahneleri seçeneklerle birbirine bağlarsın;
          bitince tek dosya olarak indirip istediğine gönderebilirsin.
        </Empty>
      ) : (
        <Rows>
          {stories.map((story) => {
            const title = story.title.trim() || 'Adsız hikâye';
            const read = isUnderway(story, saves.get(story.id)) ? 'Devam et' : 'Oku';
            return (
              <Row
                key={story.id}
                title={title}
                about={`${story.scenes.length} sahne, ${story.scenes.filter(isEnding).length} son`}
              >
                <ButtonLink to={`/mola/hikaye/${story.id}`} aria-label={`${read}: ${title}`}>
                  {read}
                </ButtonLink>
                <ButtonLink
                  to={`/mola/hikaye/${story.id}/duzenle`}
                  variant="quiet"
                  aria-label={`Düzenle: ${title}`}
                >
                  Düzenle
                </ButtonLink>
                <IconButton
                  icon="trash"
                  label={`Sil: ${title}`}
                  onClick={() => void deleteStory(story)}
                />
              </Row>
            );
          })}
        </Rows>
      )}
      {adding && (
        <TitleDialog
          title="Yeni hikâye"
          placeholder="Bodrumdaki kapı"
          onClose={() => setAdding(false)}
          onCreate={async (title) => navigate(`/mola/hikaye/${await addStory(title)}/duzenle`)}
        />
      )}
    </GamePage>
  );
}

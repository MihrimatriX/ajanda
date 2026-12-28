/**
 * `/mola/hikaye/:storyId`: hikâyeyi okuma. Adreste `?sahne=` varsa düzenleyicideki “Bu sahneden dene”
 * ile gelinmiştir: o sahneden başlanır ve okurun kayıtlı yerine dokunulmaz.
 */
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { NotFound } from '@/app/error-view';
import type { Story } from '@/db/schema';
import { ButtonLink } from '@/ui/button';
import { Page } from '@/ui/page';
import { explore, sceneOf, type Position } from './engine';
import { useStory } from './stories';
import { SavedStory, StoryPlayer } from './story-player';
import styles from './story-page.module.css';

/**
 * Sahneye baştan gelinen en kısa yolla başlar; toplanan işaretler de yanındadır. Hiçbir yoldan
 * ulaşılmayan sahne işaretsiz açılır.
 */
const trialStart = (story: Story, sceneId: string): Position =>
  explore(story).first.get(sceneId) ?? { sceneId, flags: [], path: [sceneId] };

function Trial({ story, sceneId }: { story: Story; sceneId: string }) {
  const [position, setPosition] = useState(() => trialStart(story, sceneId));
  return (
    <>
      <p className={styles.trial}>
        <span>Deneme: yerin kaydedilmez.</span>
        <ButtonLink size="s" to={`/mola/hikaye/${story.id}/duzenle?sahne=${position.sceneId}`}>
          Düzenlemeye dön
        </ButtonLink>
      </p>
      <StoryPlayer story={story} position={position} onMove={setPosition} />
    </>
  );
}

export function StoryPage() {
  const { storyId = '' } = useParams();
  const [params] = useSearchParams();
  const story = useStory(storyId);
  if (!story) return <NotFound />;
  const trial = sceneOf(story, params.get('sahne') ?? '');
  return (
    <Page
      title={story.title.trim() || 'Adsız hikâye'}
      actions={
        <>
          {!trial && (
            <ButtonLink to={`/mola/hikaye/${story.id}/duzenle`} variant="quiet">
              Düzenle
            </ButtonLink>
          )}
          <ButtonLink to="/mola/hikaye" icon="left" variant="quiet">
            Hikâyeler
          </ButtonLink>
        </>
      }
    >
      {trial ? (
        <Trial key={trial.id} story={story} sceneId={trial.id} />
      ) : (
        <SavedStory key={story.id} story={story} />
      )}
    </Page>
  );
}

/**
 * `/mola/hikaye/:storyId/duzenle`: solda sahneler, sağda açık sahne. Kaydet düğmesi yoktur, her
 * değişiklik hemen yazılır; metin alanları bu yüzden denetimsizdir (nedeni: docs/mimari.md).
 *
 * Harita görünümü yerine liste seçildi: telefonda da çalışır, sahneler arasındaki geçiş seçeneğin
 * yanındaki okla yapılır. Neyin nereye bağlı olmadığını haritaya bakıp aramak yerine “Denetim” söyler.
 */
import { useEffect, useId, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { NotFound } from '@/app/error-view';
import type { Choice, Scene, Story } from '@/db/schema';
import { downloadText, slug } from '@/lib/files';
import { Button, ButtonLink, IconButton } from '@/ui/button';
import { Disclosure } from '@/ui/disclosure';
import { SelectField, TextArea, TextField } from '@/ui/field';
import { Icon } from '@/ui/icon';
import { Page, Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import { focusPlace, insertAt, removeById } from '../quiz/maker';
import { CheckList } from '../quiz/maker-parts';
import { checkStory } from './check';
import {
  addChoice,
  addScene,
  branch,
  cleanFlag,
  editChoice,
  editScene,
  flagsOf,
  newScene,
  removeScene,
  restoreScene,
  sceneName,
} from './edit';
import { isEnding, sceneOf } from './engine';
import { exportHtml, exportJson } from './export';
import { editStory, useStory } from './stories';
import parts from '../quiz/maker-parts.module.css';
import styles from './story-editor-page.module.css';

type Edit = (change: (story: Story) => Story) => void;

/** Açık yaprak: bir sahne ya da `null` ile kapak. `place` verilirse açılınca o alan odaklanır. */
interface Open {
  sceneId: string | null;
  place?: string;
}

const openScene = (sceneId: string): Open => ({ sceneId, place: `scene:${sceneId}` });

/** Hedef seçicideki “Yeni sahne oluştur”; hiçbir sahnenin kimliği olamaz. */
const NEW_SCENE = '+';

/** Kapalı “Koşul”un özeti: açmadan da ne yaptığı okunsun. */
function conditionText({ gives, needs, lacks }: Choice): string {
  const rules = [
    needs && `“${needs}” varsa görünür`,
    lacks && `“${lacks}” varsa gizlenir`,
    gives && `“${gives}” verir`,
  ].filter(Boolean);
  return rules.length > 0 ? `Koşul: ${rules.join(', ')}` : 'Koşul';
}

function ChoiceFields({
  story,
  scene,
  choice,
  index,
  flagList,
  edit,
  onOpen,
}: {
  story: Story;
  scene: Scene;
  choice: Choice;
  index: number;
  /** İşaret önerilerini tutan `<datalist>`in kimliği. */
  flagList: string;
  edit: Edit;
  onOpen: (open: Open) => void;
}) {
  const { id, text, to, gives, needs, lacks } = choice;
  const target = sceneOf(story, to);
  const change = (next: Partial<Omit<Choice, 'id'>>) =>
    edit((story) => editChoice(story, scene.id, id, next));
  return (
    <li className={styles.choice} aria-label={`${index + 1}. seçenek`}>
      <TextField
        label="Seçenek"
        data-place={`choice:${id}`}
        placeholder="Kapıyı aç"
        defaultValue={text}
        onChange={(event) => change({ text: event.target.value })}
      />
      <IconButton
        icon="close"
        label={`Sil: ${index + 1}. seçenek`}
        onClick={() => {
          const setChoices = (update: (choices: Choice[]) => Choice[]) =>
            edit((story) =>
              editScene(story, scene.id, (scene) => ({
                ...scene,
                choices: update(scene.choices),
              })),
            );
          setChoices((choices) => removeById(choices, id));
          toast('Seçenek silindi.', () =>
            setChoices((choices) => insertAt(choices, index, choice)),
          );
        }}
      />
      <SelectField
        label="Gittiği sahne"
        data-place={`to:${id}`}
        value={target ? to : ''}
        onChange={(event) => {
          const { value } = event.target;
          if (value === NEW_SCENE) edit((story) => branch(story, scene.id, id));
          else change({ to: value });
        }}
      >
        <option value="">Seç…</option>
        <option value={NEW_SCENE}>Yeni sahne oluştur</option>
        {story.scenes.map((other) => (
          <option key={other.id} value={other.id}>
            {sceneName(story, other.id)}
          </option>
        ))}
      </SelectField>
      {target && (
        <IconButton
          icon="right"
          label={`Sahneyi aç: ${sceneName(story, to)}`}
          onClick={() => onOpen(openScene(to))}
        />
      )}
      <details className={styles.condition}>
        <summary>{conditionText(choice)}</summary>
        <div className={styles.flags}>
          <p className="muted small">
            İşaret, okurun yaptığı bir şeyi akılda tutar: bir seçenek “anahtar” verir, bir başkası
            yalnız “anahtar” varsa görünür.
          </p>
          <TextField
            label="Seçilince verdiği işaret"
            list={flagList}
            autoComplete="off"
            defaultValue={gives}
            onChange={(event) => change({ gives: cleanFlag(event.target.value) })}
          />
          <TextField
            label="Bu işaret varsa görünür"
            list={flagList}
            autoComplete="off"
            data-place={`condition:${id}`}
            defaultValue={needs}
            onChange={(event) => change({ needs: cleanFlag(event.target.value) })}
          />
          <TextField
            label="Bu işaret varsa gizlenir"
            list={flagList}
            autoComplete="off"
            defaultValue={lacks}
            onChange={(event) => change({ lacks: cleanFlag(event.target.value) })}
          />
        </div>
      </details>
    </li>
  );
}

function SceneSheet({
  story,
  scene,
  edit,
  onOpen,
}: {
  story: Story;
  scene: Scene;
  edit: Edit;
  onOpen: (open: Open) => void;
}) {
  const { id, title, text, choices } = scene;
  const flagList = useId();
  const isStart = story.startId === id;
  const change = (next: Partial<Omit<Scene, 'id'>>) =>
    edit((story) => editScene(story, id, (scene) => ({ ...scene, ...next })));
  return (
    <div className="stack">
      <h2 tabIndex={-1} data-place={`scene:${id}`} className={styles.heading}>
        {sceneName(story, id)}
      </h2>
      <TextField
        label="Başlık"
        hint="Okur da görür; boş bırakabilirsin."
        defaultValue={title}
        onChange={(event) => change({ title: event.target.value })}
      />
      <TextArea
        label="Metin"
        rows={8}
        hint="Paragrafları boş satırla ayır."
        data-place={`text:${id}`}
        defaultValue={text}
        onChange={(event) => change({ text: event.target.value })}
      />
      <Section title="Seçenekler">
        {choices.length === 0 ? (
          <p className="muted">Seçeneği olmayan sahne sondur.</p>
        ) : (
          <ol className={styles.choices}>
            {choices.map((choice, i) => (
              <ChoiceFields
                key={choice.id}
                story={story}
                scene={scene}
                choice={choice}
                index={i}
                flagList={flagList}
                edit={edit}
                onOpen={onOpen}
              />
            ))}
          </ol>
        )}
        <datalist id={flagList}>
          {flagsOf(story).map((flag) => (
            <option key={flag}>{flag}</option>
          ))}
        </datalist>
        <div className="row">
          <Button icon="add" onClick={() => edit((story) => addChoice(story, id))}>
            Seçenek ekle
          </Button>
        </div>
      </Section>
      <div className={`row ${styles.sceneActions}`}>
        <ButtonLink size="s" variant="quiet" to={`/mola/hikaye/${story.id}?sahne=${id}`}>
          Bu sahneden dene
        </ButtonLink>
        {!isStart && (
          <>
            <Button
              size="s"
              variant="quiet"
              onClick={() => edit((story) => ({ ...story, startId: id }))}
            >
              İlk sahne yap
            </Button>
            <Button
              size="s"
              variant="quiet"
              icon="trash"
              onClick={() => {
                onOpen(openScene(story.startId));
                edit((story) => removeScene(story, id));
                toast('Sahne silindi.', () => edit((now) => restoreScene(now, story, id)));
              }}
            >
              Sahneyi sil
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function Cover({ story, edit }: { story: Story; edit: Edit }) {
  return (
    <div className="stack">
      <h2 tabIndex={-1} data-place="cover" className={styles.heading}>
        Kapak
      </h2>
      <TextField
        label="Hikâyenin adı"
        data-place="title"
        defaultValue={story.title}
        onChange={(event) => edit((story) => ({ ...story, title: event.target.value }))}
      />
      <TextArea
        label="Giriş"
        hint="Okur “Başla”ya basmadan önce bunu görür."
        defaultValue={story.intro}
        onChange={(event) => edit((story) => ({ ...story, intro: event.target.value }))}
      />
    </div>
  );
}

function SceneList({
  story,
  open,
  edit,
  onOpen,
}: {
  story: Story;
  open: Open;
  edit: Edit;
  onOpen: (open: Open) => void;
}) {
  return (
    <Section title="Sahneler" className={parts.side}>
      <ol className={styles.scenes}>
        <li>
          <button
            type="button"
            aria-current={open.sceneId === null ? 'true' : undefined}
            onClick={() => onOpen({ sceneId: null, place: 'cover' })}
          >
            <span>Kapak</span>
          </button>
        </li>
        {story.scenes.map((scene) => (
          <li key={scene.id}>
            <button
              type="button"
              aria-current={open.sceneId === scene.id ? 'true' : undefined}
              onClick={() => onOpen(openScene(scene.id))}
            >
              <span>{sceneName(story, scene.id)}</span>
              <span className="muted small">
                {scene.id === story.startId ? 'ilk' : isEnding(scene) && 'son'}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="row">
        <Button
          icon="add"
          onClick={() => {
            const scene = newScene();
            edit((story) => addScene(story, scene));
            onOpen(openScene(scene.id));
          }}
        >
          Sahne ekle
        </Button>
      </div>
    </Section>
  );
}

function StoryEditor({ story }: { story: Story }) {
  const [params] = useSearchParams();
  const [open, setOpen] = useState<Open>(() => ({
    sceneId: sceneOf(story, params.get('sahne') ?? '')?.id ?? story.startId,
  }));
  const edit: Edit = (change) => void editStory(story.id, change);
  const scene = open.sceneId === null ? undefined : sceneOf(story, open.sceneId);

  // Yeni eklenen sahne listeye canlı sorguyla, bir adım sonra gelir; odak ancak o zaman verilebilir.
  const ready = open.sceneId === null || scene !== undefined;
  useEffect(() => {
    if (ready && open.place) focusPlace(open.place);
  }, [open, ready]);

  const file = slug(story.title);
  return (
    <Page
      title="Hikâyeyi düzenle"
      actions={
        <>
          <ButtonLink to={`/mola/hikaye/${story.id}`} variant="primary" icon="play">
            Oku
          </ButtonLink>
          <Disclosure label="İndir" icon="download" className={styles.download}>
            {(close) => (
              <>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    downloadText(exportHtml(story), `${file}.html`, 'text/html');
                  }}
                >
                  <Icon name="play" />
                  Okur için web sayfası
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    downloadText(exportJson(story), `${file}.json`, 'application/json');
                  }}
                >
                  <Icon name="file" />
                  Ajanda dosyası
                </button>
              </>
            )}
          </Disclosure>
          <ButtonLink to="/mola/hikaye" icon="left" variant="quiet">
            Hikâyeler
          </ButtonLink>
        </>
      }
    >
      <div className={parts.editor}>
        <div className={parts.columns}>
          <SceneList story={story} open={open} edit={edit} onOpen={setOpen} />
          <div className={parts.main}>
            {open.sceneId === null ? (
              <Cover story={story} edit={edit} />
            ) : scene ? (
              <SceneSheet key={scene.id} story={story} scene={scene} edit={edit} onOpen={setOpen} />
            ) : (
              <p className="muted">Listeden bir sahne seç.</p>
            )}
          </div>
          <div className={parts.checks}>
            <CheckList
              issues={checkStory(story)}
              done="Eksik yok, her sahneye ulaşılıyor."
              onOpen={setOpen}
            />
          </div>
        </div>
      </div>
    </Page>
  );
}

export function StoryEditorPage() {
  const { storyId = '' } = useParams();
  const story = useStory(storyId);
  return story ? <StoryEditor key={story.id} story={story} /> : <NotFound />;
}

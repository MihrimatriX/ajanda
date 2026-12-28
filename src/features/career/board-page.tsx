/**
 * `/kariyer`: başvuru panosu. Sütunlar aşamalardır; kart tutamağından sürüklenir ya da kendi
 * menüsünden taşınır. Menü, sürüklemenin eşdeğeridir: parmakla ya da ekran okuyucuyla
 * sürükleyemeyen de aşamayı değiştirebilir. Sürerken oluşan sıra `SortableLists`in içindedir,
 * buraya bırakınca gelir.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { stages, type Application, type Stage } from '@/db/schema';
import { relativeDay, type DayKey } from '@/lib/dates';
import { useFormAction } from '@/lib/form';
import { useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Disclosure } from '@/ui/disclosure';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Icon } from '@/ui/icon';
import { Empty } from '@/ui/page';
import { SortableColumn, SortableItem, SortableLists, type DragHandle } from '@/ui/sortable-lists';
import {
  addApplication,
  changeStage,
  groupByStage,
  saveBoard,
  stageNames,
  useApplications,
} from './applications';
import styles from './board-page.module.css';

/** Adres boş olabilir; doluysa yalnız http ya da https kabul edilir. */
const schema = z.object({
  company: z.string().trim().min(1, 'Şirketin adını yaz.').max(80),
  role: z.string().trim().min(1, 'Hangi iş?').max(80),
  url: z.union([
    z.literal(''),
    z.url({ protocol: /^https?$/, message: 'https:// ile başlayan bir adres yaz.' }),
  ]),
});

function NewApplication({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [state, action, pending] = useFormAction(schema, async (data) => {
    const id = await addApplication(data);
    onClose();
    await navigate(`/kariyer/basvuru/${id}`);
  });
  return (
    <Dialog title="Yeni başvuru" onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Şirket"
          name="company"
          autoComplete="off"
          defaultValue={state.values.company ?? ''}
          error={state.errors.company}
        />
        <TextField
          label="İş"
          name="role"
          autoComplete="off"
          placeholder="Full stack geliştirici"
          defaultValue={state.values.role ?? ''}
          error={state.errors.role}
        />
        <TextField
          label="İlanın adresi"
          name="url"
          type="url"
          hint="İstersen boş bırak."
          defaultValue={state.values.url ?? ''}
          error={state.errors.url}
        />
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            Ekle
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

/** Kartta tek tarih durur: yaklaşan görüşme varsa o, yoksa başvuru günü. */
function dateNote({ stage, interviewOn, appliedOn }: Application, today: DayKey): string | null {
  if (interviewOn && interviewOn >= today) return `Görüşme ${relativeDay(interviewOn, today)}`;
  if (stage !== 'wish' && appliedOn) return `Başvuru ${relativeDay(appliedOn, today)}`;
  return null;
}

function BoardCard({
  application,
  today,
  handle,
}: {
  application: Application;
  today: DayKey;
  handle: DragHandle;
}) {
  const { id, company, role, stage } = application;
  const note = dateNote(application, today);
  return (
    <>
      <button {...handle} type="button" className={styles.grip} aria-label={`Taşı: ${company}`}>
        <Icon name="grip" />
      </button>
      <span className={styles.text}>
        <Link to={`/kariyer/basvuru/${id}`}>{company}</Link>
        <span className="small">{role}</span>
        {note && <span className="muted small">{note}</span>}
      </span>
      <Disclosure label={`Aşamayı değiştir: ${company}`} icon="more" className={styles.more}>
        {(close) =>
          stages
            .filter((target) => target !== stage)
            .map((target) => (
              <button
                key={target}
                type="button"
                onClick={() => {
                  close();
                  void changeStage(application, target, today);
                }}
              >
                {stageNames[target]}
              </button>
            ))
        }
      </Disclosure>
    </>
  );
}

export function BoardPage() {
  const today = useToday();
  const applications = useApplications();
  const byId = new Map(applications.map((item) => [item.id, item]));
  const [adding, setAdding] = useState(false);

  return (
    <div className="stack">
      <div className="row">
        <Button
          icon="add"
          variant={applications.length === 0 ? 'primary' : 'plain'}
          onClick={() => setAdding(true)}
        >
          Başvuru ekle
        </Button>
      </div>
      {applications.length === 0 ? (
        <Empty>
          Bir ilanı ekle; ilanın metnini sakla, görüşme gününü yaz. CV’ndeki eksik kelimeleri ve o
          şirkete özel mülakat sorularını buradan açarsın.
        </Empty>
      ) : (
        <SortableLists<Stage>
          lists={groupByStage(applications)}
          listNames={stageNames}
          nameOf={(id) => byId.get(id)?.company ?? 'Başvuru'}
          onSave={(lists) => saveBoard(lists, today)}
        >
          {(lists) => (
            // Dar ekranda sütunlar yana kayar; klavyeyle de kaydırılabilsin diye odaklanabilir.
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            <div className={styles.board} role="region" aria-label="Başvuru panosu" tabIndex={0}>
              {stages.map((stage) => (
                <section key={stage} aria-labelledby={`asama-${stage}`}>
                  <h2 id={`asama-${stage}`}>
                    {stageNames[stage]} <span className="muted tabular">{lists[stage].length}</span>
                  </h2>
                  <SortableColumn
                    id={stage}
                    aria-labelledby={`asama-${stage}`}
                    className={styles.column}
                  >
                    {lists[stage].map((id, index) => {
                      const application = byId.get(id);
                      if (!application) return null;
                      return (
                        <SortableItem
                          key={id}
                          id={id}
                          index={index}
                          list={stage}
                          className={styles.card}
                        >
                          {(handle) => (
                            <BoardCard application={application} today={today} handle={handle} />
                          )}
                        </SortableItem>
                      );
                    })}
                  </SortableColumn>
                </section>
              ))}
            </div>
          )}
        </SortableLists>
      )}
      {adding && <NewApplication onClose={() => setAdding(false)} />}
    </div>
  );
}

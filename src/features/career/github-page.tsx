/**
 * `/kariyer/github`: bir GitHub hesabını bulma ve depolarını CV'ye alma. Aranan ad adres çubuğunda
 * durur (`?ad=`); sayfa yenilenince ve geri gelince aynı profil açılır.
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import { updateDocument, useStoredDocument } from '@/db/db';
import { useRemote } from '@/db/services';
import { ServiceGate } from '@/features/outside/service-gate';
import { SourceLine } from '@/features/outside/source-line';
import { formatDay } from '@/lib/dates';
import { useFormAction } from '@/lib/form';
import { formatNumber } from '@/lib/numbers';
import { Button, ButtonLink } from '@/ui/button';
import { Bars } from '@/ui/charts/bars';
import { Checkbox, TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Loading, Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import {
  addProjects,
  inCv,
  languages,
  loadProfile,
  projectsItem,
  REPO_LIMIT,
  userName,
  type Profile,
} from './github';
import styles from './github-page.module.css';

const searchSchema = z.object({ user: userName });

/** Bir saatten eski profil yenilenir; saatlik istek sınırı düşük olduğu için daha sık değil. */
const PROFILE_AGE = 60 * 60_000;

function Search({ user }: { user: string }) {
  const [, setParams] = useSearchParams();
  const [state, action, pending] = useFormAction(searchSchema, (data) =>
    setParams({ ad: data.user }),
  );
  return (
    <Form action={action} errors={state.errors} className={styles.search}>
      <TextField
        label="GitHub kullanıcı adı"
        name="user"
        type="search"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state.values.user ?? user}
        error={state.errors.user}
      />
      <Button type="submit" variant="primary" disabled={pending}>
        Bul
      </Button>
    </Form>
  );
}

function Header({ profile }: { profile: Profile }) {
  const { login, name, about, location, avatar, url, followers, since, total } = profile;
  return (
    <header className={styles.header}>
      <img src={avatar} alt="" width={88} height={88} referrerPolicy="no-referrer" />
      <div>
        <h2>{name}</h2>
        <p className="muted">
          <a href={url} target="_blank" rel="noreferrer">
            github.com/{login}
          </a>
          {location && `, ${location}`}
        </p>
        {about && <p>{about}</p>}
        <p className="small muted">
          {formatNumber(total)} açık depo, {formatNumber(followers)} takipçi,{' '}
          {formatDay(since, 'monthYear')} ayından beri
        </p>
      </div>
    </header>
  );
}

function Repos({ profile }: { profile: Profile }) {
  const cv = useStoredDocument('cv');
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set());
  const [withForks, setWithForks] = useState(false);
  const { login, repos, total } = profile;
  const shown = withForks ? repos : repos.filter(({ fork }) => !fork);
  const forks = repos.length - repos.filter(({ fork }) => !fork).length;
  // Gizlenen depo seçili kalmış olabilir; yalnız görünen seçimler yazılır.
  const picked = shown.filter((repo) => chosen.has(repo.id) && !inCv(cv, login, repo));

  const toggle = (id: number, on: boolean) => {
    const next = new Set(chosen);
    if (on) next.add(id);
    else next.delete(id);
    setChosen(next);
  };
  const add = async () => {
    const before = projectsItem(cv, login);
    await updateDocument('cv', (current) => addProjects(current, login, picked));
    setChosen(new Set());
    // Geri alma yalnız bu kaydı eski hâline getirir; bu arada CV'de yapılan başka değişiklik kalır.
    toast(`CV’ne eklendi: ${picked.length} depo`, () =>
      updateDocument('cv', (current) => ({
        ...current,
        experience: current.experience.flatMap((item) => {
          if (item.id !== projectsItem(current, login)?.id) return item;
          return before ?? [];
        }),
      })),
    );
  };

  return (
    <Section
      title="Depolar"
      actions={
        forks > 0 && (
          <Checkbox
            label={`Kopyalananlar da (${forks})`}
            checked={withForks}
            onChange={(event) => setWithForks(event.target.checked)}
          />
        )
      }
    >
      <p className="muted">
        Seçtiklerin CV’nin Deneyim bölümüne tek kayıt olarak yazılır; orada düzeltebilirsin.
        {total > REPO_LIMIT && ` Yalnız son güncellenen ${REPO_LIMIT} depo listelenir.`}
      </p>
      {shown.length === 0 && <p>Kendi açtığı bir depo yok, hepsi kopyalanmış.</p>}
      <ul className={styles.repos}>
        {shown.map((repo) => {
          const added = inCv(cv, login, repo);
          return (
            <li key={repo.id}>
              <Checkbox
                label={
                  <>
                    <strong>{repo.name}</strong>
                    {added && <span className="small muted"> CV’nde</span>}
                    {repo.about && <span className={styles.about}>{repo.about}</span>}
                  </>
                }
                checked={added || chosen.has(repo.id)}
                disabled={added}
                onChange={(event) => toggle(repo.id, event.target.checked)}
              />
              <p className="small muted">
                {[
                  repo.language,
                  repo.stars > 0 && `${formatNumber(repo.stars)} yıldız`,
                  repo.archived && 'arşivde',
                  formatDay(repo.to, 'monthYear'),
                ]
                  .filter(Boolean)
                  .join(', ')}{' '}
                <a
                  href={repo.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`GitHub’da aç: ${repo.name}`}
                >
                  Aç
                </a>
              </p>
            </li>
          );
        })}
      </ul>
      <div className={styles.add}>
        <Button icon="add" disabled={picked.length === 0} onClick={() => void add()}>
          {picked.length > 0 ? `${picked.length} depoyu CV’ne ekle` : 'CV’ne eklemek için depo seç'}
        </Button>
        <ButtonLink to="/kariyer/cv" variant="quiet">
          CV’ne git
        </ButtonLink>
      </div>
    </Section>
  );
}

function ProfileView({ user }: { user: string }) {
  const remote = useRemote('github', user, loadProfile, PROFILE_AGE);
  const { value, loading } = remote;
  const bars = languages(value?.repos.filter(({ fork }) => !fork) ?? []);
  return (
    <>
      {!value && loading && <Loading label="Profil alınıyor" />}
      {value && (
        <>
          <Header profile={value} />
          {value.repos.length === 0 ? (
            <p>Bu hesabın herkese açık deposu yok.</p>
          ) : (
            <div className={styles.columns}>
              <Repos profile={value} />
              {bars.length > 0 && (
                <Section title="Diller">
                  <Bars bars={bars} format={(count) => `${formatNumber(count)} depo`} />
                  <p className="small muted">
                    Her depo en çok kullandığı dille sayılır; kopyalananlar sayılmaz.
                  </p>
                </Section>
              )}
            </div>
          )}
        </>
      )}
      <SourceLine
        name="github"
        remote={remote}
        messages={{
          missing: `GitHub’da “${user}” adında bir hesap yok. Yazımını denetle.`,
          limit:
            'GitHub, hesapsız aramalara saatte 60 istek veriyor ve bu bağlantı sınırı doldurmuş. En geç bir saat sonra açılır.',
        }}
      />
    </>
  );
}

export function GithubPage() {
  const [params] = useSearchParams();
  const parsed = userName.safeParse(params.get('ad') ?? '');
  const user = parsed.success ? parsed.data : null;
  return (
    <ServiceGate name="github">
      <div className={styles.page}>
        <Search key={user} user={user ?? ''} />
        {user ? (
          <ProfileView key={user} user={user} />
        ) : (
          <Empty>
            Bir hesabın herkese açık profilini ve depolarını gösterir. Kendi depolarını seçip CV’ne
            alabilirsin; gizli depolar gelmez.
          </Empty>
        )}
      </div>
    </ServiceGate>
  );
}

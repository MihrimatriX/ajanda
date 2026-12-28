/**
 * GitHub'dan herkese açık profil ve depolar; seçilen depoların CV'ye yazılması. Oturum açılmaz,
 * anahtar yoktur: gizli depolar gelmez ve GitHub aynı adresten saatte 60 isteğe izin verir. Bir
 * arama iki istektir, yanıt bir saat saklanır.
 */
import { z } from 'zod';
import type { Cv, CvItem } from '@/db/schema';
import { fetchJson } from '@/lib/remote';
import { newId } from '@/lib/random';

/** Ad, “@ad” ya da profil adresi yazılabilir. */
export const userName = z
  .string()
  .trim()
  .transform((text) =>
    text
      .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, '')
      .replace(/^@/, '')
      .replace(/[/?#].*$/, '')
      .toLowerCase(),
  )
  .pipe(
    z
      .string()
      .min(1, 'Bir kullanıcı adı yaz.')
      .regex(
        /^[a-z\d](?:[a-z\d-]{0,38})$/,
        'GitHub adında yalnız harf, rakam ve kısa çizgi olur; en çok 39 karakter.',
      ),
  );

const profileSchema = z.object({
  login: z.string(),
  name: z.string().nullable(),
  bio: z.string().nullable(),
  location: z.string().nullable(),
  avatar_url: z.url({ protocol: /^https$/ }),
  html_url: z.url({ protocol: /^https$/ }),
  public_repos: z.number(),
  followers: z.number(),
  created_at: z.string(),
});

const reposSchema = z.array(
  z.object({
    id: z.number(),
    name: z.string(),
    description: z.string().nullable(),
    html_url: z.url({ protocol: /^https$/ }),
    language: z.string().nullable(),
    stargazers_count: z.number(),
    fork: z.boolean(),
    archived: z.boolean(),
    created_at: z.string(),
    pushed_at: z.string().nullable(),
  }),
);

export interface Repo {
  id: number;
  name: string;
  about: string;
  url: string;
  language: string;
  stars: number;
  /** Başkasının deposundan kopyalanmış. */
  fork: boolean;
  archived: boolean;
  /** Açıldığı ve son değiştiği gün. */
  from: string;
  to: string;
}

export interface Profile {
  login: string;
  name: string;
  about: string;
  location: string;
  avatar: string;
  url: string;
  followers: number;
  since: string;
  /** Hesaptaki açık depo sayısı; `repos` en yeni yüz tanesidir. */
  total: number;
  repos: Repo[];
}

/** Bir istekte en çok yüz depo gelir; son güncellenenler. */
export const REPO_LIMIT = 100;

export async function loadProfile(user: string): Promise<Profile> {
  const base = `https://api.github.com/users/${encodeURIComponent(user)}`;
  const [profile, repos] = await Promise.all([
    fetchJson(base, profileSchema),
    fetchJson(`${base}/repos?sort=pushed&per_page=${REPO_LIMIT}`, reposSchema),
  ]);
  return {
    login: profile.login,
    name: profile.name ?? profile.login,
    about: profile.bio ?? '',
    location: profile.location ?? '',
    avatar: profile.avatar_url,
    url: profile.html_url,
    followers: profile.followers,
    since: profile.created_at.slice(0, 10),
    total: profile.public_repos,
    repos: repos.map((repo) => ({
      id: repo.id,
      name: repo.name,
      about: repo.description ?? '',
      url: repo.html_url,
      language: repo.language ?? '',
      stars: repo.stargazers_count,
      fork: repo.fork,
      archived: repo.archived,
      from: repo.created_at.slice(0, 10),
      to: (repo.pushed_at ?? repo.created_at).slice(0, 10),
    })),
  };
}

/** Diller, en çok depodan en aza. Dili belli olmayan depo sayılmaz. */
export function languages(repos: readonly Repo[], limit = 6): { label: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const { language } of repos)
    if (language) counts.set(language, (counts.get(language) ?? 0) + 1);
  return [...counts]
    .map(([label, value]) => ({ label, value }))
    .toSorted((a, b) => b.value - a.value || a.label.localeCompare(b.label, 'tr'))
    .slice(0, limit);
}

const place = (login: string) => `github.com/${login}`;

const line = ({ name, about, language }: Repo): string =>
  `${name}${about ? `: ${about}` : ''}${language ? ` (${language})` : ''}`;

const isAbout = (text: string, { name }: Repo) =>
  text === name || text.startsWith(`${name}:`) || text.startsWith(`${name} (`);

/** CV'de bu hesabın kaydı; yeri `github.com/ad` olan iş. */
export const projectsItem = (cv: Cv, login: string): CvItem | undefined =>
  cv.experience.find((item) => item.place === place(login));

/** Bu depo CV'deki kayıtta zaten geçiyor mu? */
export const inCv = (cv: Cv, login: string, repo: Repo): boolean =>
  (projectsItem(cv, login)?.detail ?? '').split('\n').some((text) => isAbout(text, repo));

/**
 * Seçilen depoları CV'ye yazar. Hesap başına tek kayıt vardır; kayıt duruyorsa yalnız eksik depolar
 * sonuna eklenir, elle düzeltilmiş satırlara ve tarihe dokunulmaz.
 */
export function addProjects(cv: Cv, login: string, repos: readonly Repo[]): Cv {
  const lines = repos.filter((repo) => !inCv(cv, login, repo)).map(line);
  if (lines.length === 0) return cv;
  const existing = projectsItem(cv, login);
  if (existing) {
    const detail = [existing.detail.trimEnd(), ...lines].filter(Boolean).join('\n');
    return {
      ...cv,
      experience: cv.experience.map((item) =>
        item.id === existing.id ? { ...item, detail } : item,
      ),
    };
  }
  const years = repos.flatMap(({ from, to }) => [from.slice(0, 4), to.slice(0, 4)]).toSorted();
  const [first = '', last = ''] = [years[0], years.at(-1)];
  const item: CvItem = {
    id: newId(),
    title: 'Açık kaynak projeler',
    place: place(login),
    period: first === last ? first : `${first} – ${last}`,
    detail: lines.join('\n'),
  };
  return { ...cv, experience: [...cv.experience, item] };
}

import { describe, expect, it } from 'vitest';
import { emptyDocuments } from '@/db/db';
import { githubRepos, githubUser, mockServices } from '@/test/outside';
import { addProjects, inCv, languages, loadProfile, projectsItem, userName } from './github';

const load = () => {
  mockServices({ '/repos': githubRepos, '/users/ornek-hesap': githubUser });
  return loadProfile('ornek-hesap');
};

describe('GitHub', () => {
  it.each([
    ['Ornek-Hesap', 'ornek-hesap'],
    ['@ornek', 'ornek'],
    ['https://github.com/ornek/depo?tab=1', 'ornek'],
    ['github.com/ornek', 'ornek'],
  ])('“%s” yazılınca %s aranır', (text, expected) => {
    expect(userName.parse(text)).toBe(expected);
  });

  it.each(['', 'iki kelime', '-ornek', 'örnek', 'a'.repeat(40)])('“%s” geçmez', (text) => {
    expect(userName.safeParse(text).success).toBe(false);
  });

  it('dilleri sayar, dili belli olmayanı saymaz', async () => {
    expect(languages((await load()).repos)).toEqual([
      { label: 'C#', value: 1 },
      { label: 'JavaScript', value: 1 },
      { label: 'TypeScript', value: 1 },
    ]);
  });

  it('seçilen depoları CV’ye tek kayıt olarak yazar, sonra yalnız eksikleri ekler', async () => {
    const { login, repos } = await load();
    const [notebook, stock, dotfiles] = repos as [
      (typeof repos)[0],
      (typeof repos)[0],
      (typeof repos)[0],
    ];
    const first = addProjects(emptyDocuments.cv, login, [notebook, stock]);
    expect(first.experience).toMatchObject([
      {
        place: 'github.com/ornek-hesap',
        period: '2022 – 2026',
        detail:
          'defterim: Çevrimdışı çalışan not defteri (TypeScript)\nstok-api: Küçük dükkânlar için stok servisi (C#)',
      },
    ]);

    // Elle düzeltilen satır, depo adıyla başladığı sürece korunur ve yeniden eklenmez.
    const edited = {
      ...first,
      experience: first.experience.map((item) => ({ ...item, detail: 'defterim: benim cümlem' })),
    };
    expect(inCv(edited, login, notebook)).toBe(true);
    const second = addProjects(edited, login, [notebook, dotfiles]);
    expect(projectsItem(second, login)?.detail).toBe('defterim: benim cümlem\nnokta-dosyalari');
    expect(addProjects(second, login, [dotfiles])).toBe(second);
  });
});

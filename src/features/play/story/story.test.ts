/** Hikâyenin saf kısmı: oynatma, düzenleme, denetim, dışa aktarma, macera ve örnek hikâye. */
import { describe, expect, it } from 'vitest';
import { samplePlay } from '@/db/sample-play';
import type { Choice, Scene, Story } from '@/db/schema';
import { storySchema } from '@/db/schema';
import { adventure } from './adventure';
import { checkStory } from './check';
import { branch, cleanFlag, flagsOf, removeScene, restoreScene, sceneName } from './edit';
import { back, choicesOf, choose, explore, isEnding, replay, sceneOf, startOf } from './engine';
import { exportHtml, exportJson, readStory } from './export';

type Seed = [to: string, more?: Partial<Choice>];
const scene = (id: string, ...choices: Seed[]): Scene => ({
  id,
  title: `Sahne ${id}`,
  text: `${id} metni`,
  choices: choices.map(([to, more], i) => ({
    id: `${id}${i}`,
    text: `${id} ${i}`,
    to,
    gives: '',
    needs: '',
    lacks: '',
    ...more,
  })),
});
const storyOf = (...scenes: Scene[]): Story => ({
  id: 'h',
  title: 'Hikâye',
  intro: 'Giriş',
  startId: scenes[0]!.id,
  scenes,
  updatedAt: 0,
});

/** a → b anahtarla ya da anahtarsız; b'de kapı yalnız anahtarla açılır. */
const keyStory = storyOf(
  scene('a', ['b', { gives: 'anahtar' }], ['b']),
  scene('b', ['c', { needs: 'anahtar' }], ['a', { lacks: 'anahtar' }]),
  scene('c'),
);

describe('oynatma', () => {
  it('seçenek, işarete göre görünür ya da gizlenir', () => {
    const b = sceneOf(keyStory, 'b')!;
    expect(choicesOf(b, []).map(({ id }) => id)).toEqual(['b1']);
    expect(choicesOf(b, ['anahtar']).map(({ id }) => id)).toEqual(['b0']);
  });

  it('seçilen sahneye gidilir, işaret bir kez yazılır, yol uzar', () => {
    const atB = choose(keyStory, startOf(keyStory), 'a0');
    expect(atB).toEqual({ sceneId: 'b', flags: ['anahtar'], path: ['a', 'b'] });
    expect(choose(keyStory, { ...atB, sceneId: 'a' }, 'a0').flags).toEqual(['anahtar']);
  });

  it('gizli, hedefsiz ya da olmayan seçenek yeri değiştirmez', () => {
    const start = startOf(keyStory);
    expect(choose(keyStory, start, 'yok')).toBe(start);
    const atB = choose(keyStory, start, 'a1');
    expect(choose(keyStory, atB, 'b0')).toBe(atB);
    const open = storyOf(scene('a', ['']));
    expect(choose(open, startOf(open), 'a0').sceneId).toBe('a');
  });

  it('bir adım geri, o adımda alınan işareti de geri verir', () => {
    const withKey = choose(keyStory, startOf(keyStory), 'a0');
    expect(back(keyStory, choose(keyStory, withKey, 'b0'))).toEqual(withKey);
    expect(back(keyStory, withKey)).toEqual(startOf(keyStory));
    expect(back(keyStory, startOf(keyStory))).toBeNull();
  });

  it('aynı sahneye giden iki seçenekten hangisinin seçildiği işaretlerden bulunur', () => {
    const story = storyOf(
      scene('a', ['b'], ['b', { gives: 'x' }]),
      scene('b', ['a', { gives: 'y' }], ['c']),
      scene('c'),
    );
    const steps = [startOf(story)];
    for (const id of ['a0', 'b0', 'a1', 'b1']) steps.push(choose(story, steps.at(-1)!, id));
    expect(replay(story, steps.at(-1)!)).toEqual(steps);
  });

  it('değişmiş hikâyede tutmayan yol için geri yoktur', () => {
    const atB = choose(keyStory, startOf(keyStory), 'a0');
    expect(back(storyOf(scene('a', ['c']), scene('b', ['c']), scene('c')), atB)).toBeNull();
  });
});

describe('gezi ve denetim', () => {
  const messages = (story: Story) => checkStory(story).map(({ message }) => message);

  it('eksiksiz hikâyede uyarı yoktur; birbirini tamamlayan koşullar okuru takmaz', () => {
    expect(checkStory(keyStory)).toEqual([]);
    expect(explore(keyStory).first.get('c')).toEqual({
      sceneId: 'c',
      flags: ['anahtar'],
      path: ['a', 'b', 'c'],
    });
  });

  it('ulaşılmayan sahneyi, hedefsiz seçeneği ve sonsuz hikâyeyi bulur', () => {
    const story = storyOf(scene('a', ['a'], ['']), scene('b'));
    expect(checkStory(story).map(({ place }) => place)).toEqual(['scene:a', 'to:a1', 'scene:b']);
    expect(messages(story)[0]).toMatch(/Ulaşılan bir son yok/);
  });

  it('bütün seçenekleri gizlenebilen sahneyi bulur', () => {
    const story = storyOf(
      scene('a', ['b'], ['b', { gives: 'x' }]),
      scene('b', ['c', { needs: 'x' }]),
      scene('c'),
    );
    expect(messages(story)).toEqual([
      '“Sahne b” sahnesinde bütün seçenekler gizlenebilir, okur orada kalır.',
    ]);
  });

  it('hiç verilmeyen işareti bekleyen seçeneği bulur', () => {
    const story = storyOf(scene('a', ['b'], ['b', { needs: 'anahtr' }]), scene('b'));
    expect(checkStory(story)).toMatchObject([{ sceneId: 'a', place: 'condition:a1' }]);
  });

  it('durum sayısı sınırı aşınca gezi yarıda kesilir ve bunu söyler', () => {
    const flags = Array.from({ length: 14 }, (_, i) => `f${i}`);
    const story = storyOf(
      scene(
        'a',
        ...flags.map((gives): Seed => ['a', { gives }]),
        ...flags.map((needs): Seed => ['b', { needs }]),
        ['b'],
      ),
      scene('b'),
    );
    expect(explore(story).complete).toBe(false);
    expect(checkStory(story)).toEqual([]);
  });
});

describe('düzenleme', () => {
  it('yeni sahne seçeneğe bağlanır ve adını ondan alır', () => {
    const story = branch(keyStory, 'a', 'a0');
    const { to } = story.scenes[0]!.choices[0]!;
    expect(sceneName(story, to)).toBe('a 0');
    expect(story.scenes).toHaveLength(4);
  });

  it('silinen sahneye gidenler hedefsiz kalır; geri alınca yeniden bağlanır', () => {
    const without = removeScene(keyStory, 'b');
    expect(without.scenes[0]!.choices.map(({ to }) => to)).toEqual(['', '']);
    expect(restoreScene(without, keyStory, 'b')).toEqual(keyStory);
  });

  it('işaretler yalın yazılır ve bir kez listelenir', () => {
    expect(cleanFlag('  Işık ')).toBe('ışık');
    expect(flagsOf(keyStory)).toEqual(['anahtar']);
  });

  it('adsız sahne metninin başıyla, o da yoksa sırasıyla anılır', () => {
    const story = storyOf({ ...scene('a'), title: '' }, { ...scene('b'), title: '', text: '' });
    expect(['a', 'b'].map((id) => sceneName(story, id))).toEqual(['a metni', '2. sahne']);
  });
});

describe('JSON dosyası', () => {
  it('gidip gelen hikâye aynı kalır, kimlikleri yenilenir', () => {
    const result = readStory(exportJson(keyStory), 5);
    if (!result.ok) throw new Error(result.message);
    const { story } = result;
    expect(storySchema.safeParse(story).success).toBe(true);
    expect(story.updatedAt).toBe(5);
    const ids = (item: Story) => [
      item.id,
      ...item.scenes.flatMap(({ id, choices }) => [id, ...choices.map((choice) => choice.id)]),
    ];
    expect(ids(story).filter((id) => ids(keyStory).includes(id))).toEqual([]);
    expect(checkStory(story)).toEqual([]);
    expect(explore(story).first.size).toBe(3);
    expect(story.scenes.map(({ text }) => text)).toEqual(keyStory.scenes.map(({ text }) => text));
  });

  it('bozuk, yabancı ya da sahnesiz dosya nedeniyle geri çevrilir', () => {
    expect(readStory('{', 0)).toMatchObject({ ok: false, message: /okunamadı/ });
    expect(readStory('{"app":"ajanda"}', 0)).toMatchObject({ ok: false, message: /hikâye değil/ });
    expect(readStory(exportJson({ ...keyStory, scenes: [] }), 0)).toMatchObject({
      ok: false,
      message: /hiç sahne yok/,
    });
  });

  it('boşta kalan bağlantı hedefsiz, bilinmeyen başlangıç ilk sahne olur', () => {
    const result = readStory(exportJson({ ...storyOf(scene('a', ['yok'])), startId: 'yok' }), 0);
    if (!result.ok) throw new Error(result.message);
    expect(result.story.startId).toBe(result.story.scenes[0]!.id);
    expect(result.story.scenes[0]!.choices[0]!.to).toBe('');
  });
});

describe('tek dosyalık web sayfası', () => {
  /** Dosyayı açar: gövdesini jsdom sayfasına koyar, betiklerini tarayıcı gibi çalıştırır. */
  const openFile = (html: string) => {
    const page = new DOMParser().parseFromString(html, 'text/html');
    document.body.replaceChildren(...page.body.childNodes);
    for (const script of document.body.querySelectorAll('script:not([type])')) {
      const copy = document.createElement('script');
      copy.textContent = script.textContent;
      script.replaceWith(copy);
    }
  };
  const buttons = () =>
    [...document.querySelectorAll<HTMLButtonElement>('main button')].map((b) => b.textContent);
  const press = (text: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('main button')]
      .find((button) => button.textContent === text)!
      .click();

  it('uygulama olmadan oynanır: koşul, geri ve son çalışır', () => {
    openFile(exportHtml(keyStory));
    expect(document.querySelector('h1')).toHaveTextContent('Hikâye');
    press('Başla');
    expect(document.querySelector('h2')).toHaveFocus();
    press('a 1');
    expect(buttons()).toEqual(['b 1', 'Baştan başla', 'Bir adım geri']);
    press('Bir adım geri');
    press('a 0');
    expect(buttons()).toEqual(['b 0', 'Baştan başla', 'Bir adım geri']);
    press('b 0');
    expect(document.querySelector('.end')).toHaveTextContent('Son');
    press('Baştan başla');
    expect(document.querySelector('h2')).toHaveTextContent('Sahne a');
    expect(buttons()).toEqual(['a 0', 'a 1']);
  });

  it('metindeki HTML ve betik çalışmaz, olduğu gibi okunur', () => {
    const attack =
      '</script><script>window.hacked = 1</script><img src=x onerror="window.hacked = 2">';
    const text = `${attack} <!-- <script> $& $1 %%BASLIK%% & "tırnak"`;
    const hostile: Story = {
      ...storyOf({ ...scene('a', ['a']), title: text, text }),
      title: text,
      intro: text,
    };
    hostile.scenes[0]!.choices[0]!.text = text;
    const html = exportHtml(hostile);
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelectorAll('script')).toHaveLength(2);
    expect(page.title).toBe(text);
    openFile(html);
    expect(document.querySelector('h1')!.textContent).toBe(text);
    press('Başla');
    expect(document.querySelector('h2')!.textContent).toBe(text);
    expect(document.querySelector('main p')!.textContent).toBe(text);
    expect(buttons()).toEqual([text]);
    expect(document.querySelectorAll('img')).toHaveLength(0);
    expect(window).not.toHaveProperty('hacked');
  });

  it('dışarıya istek yapmaz: adres yoktur, kural her kaynağı kapatır', () => {
    const html = exportHtml(keyStory);
    expect(html).toContain("default-src 'none'");
    expect(html).not.toMatch(/https?:|src=|href=|@import|url\(/);
    expect(html).not.toContain('%%');
  });
});

describe('hazır macera', () => {
  const endings = adventure.scenes.filter(isEnding).map(({ id }) => id);

  it('16 ile 20 sahne arasındadır, üç sonu ve sabit kimliği vardır', () => {
    expect(adventure.id).toBe('macera');
    expect(adventure.scenes.length).toBeGreaterThanOrEqual(16);
    expect(adventure.scenes.length).toBeLessThanOrEqual(20);
    expect(endings).toHaveLength(3);
    expect(storySchema.safeParse(adventure).success).toBe(true);
    expect(new Set(adventure.scenes.map(({ id }) => id)).size).toBe(adventure.scenes.length);
  });

  it('her sahneye ve üç sona da ulaşılır, denetim bir şey bulmaz', () => {
    const { first, stuck, complete } = explore(adventure);
    expect(complete).toBe(true);
    expect([...first.keys()].toSorted()).toEqual(adventure.scenes.map(({ id }) => id).toSorted());
    expect(stuck.size).toBe(0);
    expect(checkStory(adventure)).toEqual([]);
  });

  it('hiçbir yerde kapana kısılınmaz: her sahneden bir sona varılır', () => {
    const trapped: string[] = [];
    // Her sahne için, oraya ilk varıldığındaki işaretlerle yeni bir gezi.
    for (const position of explore(adventure).first.values()) {
      let queue = [position];
      const seen = new Set<string>();
      let found = false;
      while (queue.length > 0 && !found) {
        found = queue.some(({ sceneId }) => endings.includes(sceneId));
        queue = queue
          .flatMap((at) =>
            choicesOf(sceneOf(adventure, at.sceneId)!, at.flags).map(({ id }) =>
              choose(adventure, at, id),
            ),
          )
          .filter(({ sceneId, flags }) => {
            const key = `${sceneId} ${flags.toSorted().join()}`;
            return !seen.has(key) && Boolean(seen.add(key));
          });
      }
      if (!found) trapped.push(position.sceneId);
    }
    expect(trapped).toEqual([]);
  });

  it('dönüldüğünde yalan olacak sahneye dönülmez', () => {
    const start = startOf(adventure);
    const withKey = choose(adventure, choose(adventure, start, 'guverte-2'), 'cay-ocagi-1');
    const targets = choicesOf(sceneOf(adventure, 'kaptan')!, withKey.flags).map(({ to }) => to);
    expect(targets).not.toContain('cay-ocagi');
  });
});

it('örnek hikâye kısa, işaretli ve eksiksizdir', () => {
  const [story] = samplePlay('2026-12-28').stories;
  expect(story!.id).toBe('ornek-hikaye-anahtar');
  expect(story!.scenes).toHaveLength(6);
  expect(flagsOf(story!)).toEqual(['anahtar']);
  expect(checkStory(story!)).toEqual([]);
});

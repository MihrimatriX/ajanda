/**
 * Ağ olmadan açılış. Service worker'ın kendisi okunup sahte önbellek ve sahte ağla çalıştırılır;
 * jsdom'da ikisi de yoktur. Tarayıcının onu gerçekten kurması burada sınanmaz.
 */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';
import { isOutdated } from './offline';

const source = readFileSync('src/app/service-worker.js', 'utf8');
const scope = 'https://ornek.example/ajanda/uygulama/';

interface Build {
  version: string;
  page: string;
  files: string[];
  onDemand: string[];
}

/** Tarayıcıda duran önbellekler; sürümden sürüme kalır. */
let stores: Map<string, Map<string, Response>>;
/** Sunucudaki dosyalar; `null` bağlantının koptuğunu söyler. */
let server: Record<string, string> | null;
let requests: string[];

beforeEach(() => {
  stores = new Map();
  server = {};
  requests = [];
});

async function network(input: Request | string): Promise<Response> {
  const path = (typeof input === 'string' ? input : input.url).slice(scope.length);
  requests.push(path);
  if (!server) throw new TypeError('Failed to fetch');
  const body = server[path];
  return body === undefined ? new Response('', { status: 404 }) : new Response(body);
}

const openStore = (name: string) => {
  const files = stores.get(name) ?? new Map<string, Response>();
  stores.set(name, files);
  return {
    put: async (href: string, response: Response) => void files.set(href, response),
    add: async (request: Request) => {
      const response = await network(request);
      if (!response.ok) throw new TypeError('Dosya yok');
      files.set(request.url, response);
    },
  };
};

const fakeCaches = {
  open: async (name: string) => openStore(name),
  keys: async () => [...stores.keys()],
  delete: async (name: string) => stores.delete(name),
  match: async (href: string) =>
    [...stores.values()]
      .map((files) => files.get(href))
      .find(Boolean)
      ?.clone(),
};

/** Bir sürümün service worker'ı. `fetch` cevap vermezse isteğe karışmamış demektir. */
function start(build: Build, load: (input: Request | string) => Promise<Response> = network) {
  const listeners = new Map<string, (event: object) => void>();
  const messages: { files: string[] }[] = [];
  runInNewContext(source, {
    self: {
      ajandaBuild: build,
      registration: { scope },
      skipWaiting: async () => {},
      clients: {
        claim: async () => {},
        matchAll: async () => [
          { postMessage: (message: { files: string[] }) => messages.push(message) },
        ],
      },
      addEventListener: (name: string, listener: (event: object) => void) =>
        listeners.set(name, listener),
    },
    caches: fakeCaches,
    fetch: load,
    Request,
    Response,
    URL,
    // Üç saniye beklenmez; hazır yanıt yine de önce gelir.
    setTimeout: (run: () => void) => setTimeout(run, 20),
  });
  const dispatch = async (name: string, request?: object): Promise<Response | undefined> => {
    const waits: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    listeners.get(name)?.({
      request,
      waitUntil: (work: Promise<unknown>) => waits.push(work),
      respondWith: (response: Promise<Response>) => {
        answer = response;
      },
    });
    const response = await answer;
    await Promise.all(waits);
    return response;
  };
  return {
    messages,
    install: async () => {
      await dispatch('install');
      await dispatch('activate');
    },
    get: (path: string, { method = 'GET', mode = 'cors' } = {}) =>
      dispatch('fetch', { method, mode, url: new URL(path, scope).href }),
  };
}

const first: Build = {
  version: 'bir',
  page: '<p>saklanan bir</p>',
  files: ['assets/index-1.js', 'assets/ortak.js', 'favicon.svg'],
  onDemand: ['assets/pdf-1.js'],
};
const firstFiles = {
  '': '<p>ağdan bir</p>',
  'assets/index-1.js': 'kod 1',
  'assets/ortak.js': 'ortak',
  'assets/pdf-1.js': 'pdf',
  'favicon.svg': '<svg/>',
};

describe('service worker', () => {
  it('sayfayı önce ağdan, bağlantı yoksa saklanandan açar', async () => {
    server = { ...firstFiles };
    const worker = start(first);
    await worker.install();
    const open = async (path: string) => (await worker.get(path, { mode: 'navigate' }))?.text();
    expect(await open('para')).toBe('<p>ağdan bir</p>');

    server = null;
    expect(await open('para')).toBe('<p>saklanan bir</p>');
    expect(await (await worker.get('assets/index-1.js'))?.text()).toBe('kod 1');
    expect(await (await worker.get('favicon.svg'))?.text()).toBe('<svg/>');
  });

  it('ağ yanıt vermiyorsa ya da başka yere yönlendiriyorsa beklemez', async () => {
    server = { ...firstFiles };
    await start(first).install();
    const silent = start(first, () => new Promise(() => {}));
    const page = await silent.get('', { mode: 'navigate' });
    expect(await page?.text()).toBe('<p>saklanan bir</p>');

    const portal = Object.defineProperty(new Response('Otel girişi'), 'redirected', {
      value: true,
    });
    const redirected = await start(first, async () => portal).get('', { mode: 'navigate' });
    expect(await redirected?.text()).toBe('<p>saklanan bir</p>');
  });

  it('büyük parça kurulumda inmez, ilk kullanımda saklanır', async () => {
    server = { ...firstFiles };
    const worker = start(first);
    await worker.install();
    expect(requests).not.toContain('assets/pdf-1.js');
    await worker.get('assets/pdf-1.js');
    server = null;
    expect(await (await worker.get('assets/pdf-1.js'))?.text()).toBe('pdf');
  });

  it('yeni sürüm yalnız değişeni indirir, bir önceki sürümü saklar, ondan eskisini siler', async () => {
    stores.set('baska-uygulama', new Map());
    server = { ...firstFiles };
    await start(first).install();

    const next = (n: number): Build => ({
      ...first,
      version: `surum-${n}`,
      files: [`assets/index-${n}.js`, 'assets/ortak.js', 'favicon.svg'],
    });
    server = { ...firstFiles, 'assets/index-2.js': 'kod 2' };
    delete server['assets/index-1.js'];
    requests = [];
    const second = start(next(2));
    await second.install();
    expect(requests.toSorted()).toEqual(['assets/index-2.js', 'favicon.svg']);
    // Eski sekme, sunucudan kalkmış dosyayı yine bulur.
    expect(await (await second.get('assets/index-1.js'))?.text()).toBe('kod 1');
    expect(second.messages[0]?.files).toContain(`${scope}assets/index-2.js`);

    server = { ...server, 'assets/index-3.js': 'kod 3' };
    await start(next(3)).install();
    expect([...stores.keys()]).toEqual([
      'baska-uygulama',
      'ajanda-dosyalar-surum-2',
      'ajanda-dosyalar-surum-3',
    ]);
  });

  it('başka adrese giden ve GET olmayan isteklere karışmaz', async () => {
    server = { ...firstFiles };
    const worker = start(first);
    await worker.install();
    expect(await worker.get('https://api.example/hava')).toBeUndefined();
    expect(await worker.get('../', { mode: 'navigate' })).toBeUndefined();
    expect(await worker.get('assets/index-1.js', { method: 'POST' })).toBeUndefined();
  });
});

describe('açık sekme eski mi', () => {
  const here = (path: string) => new URL(path, window.location.href).href;
  const pageWith = (...html: string[]) => {
    const root = document.createElement('div');
    root.innerHTML = html.join('');
    return root;
  };
  const files = [here('/assets/index-2.js'), here('/assets/index-2.css')];

  it('kendi dosyası yeni listede yoksa eskidir', () => {
    const old = pageWith('<script src="/assets/index-1.js"></script>');
    expect(isOutdated(files, old)).toBe(true);
  });

  it('listedeki dosyalarla açılmışsa eski değildir; eklentilerin betikleri sayılmaz', () => {
    const current = pageWith(
      '<script src="/assets/index-2.js"></script>',
      '<link rel="stylesheet" href="/assets/index-2.css">',
      '<script src="https://eklenti.example/assets/a.js"></script>',
    );
    expect(isOutdated(files, current)).toBe(false);
  });
});

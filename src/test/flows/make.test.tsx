/**
 * Mola'da bir şey yapılan sayfalar: davul, piyano, uyum hesabı, görsel şaka.
 *
 * jsdom'da ses ve tuval yoktur. Aşağıdaki iki taklit yalnız ne istendiğini yazar: hangi an bir ses
 * başladı, tuvale hangi yazı çizildi. Sesin kendisi ve görüntü burada sınanmaz.
 */
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, readDocument, writeDocument } from '@/db/db';
import { openApp } from '../app';
import { watchDownloads } from '../downloads';

/** Başlayan seslerin anları, ses saatine göre. */
let started: number[] = [];

const param = () => ({
  value: 0,
  setValueAtTime: () => {},
  setTargetAtTime: () => {},
  linearRampToValueAtTime: () => {},
  exponentialRampToValueAtTime: () => {},
});
const node = () => ({
  gain: param(),
  frequency: param(),
  threshold: param(),
  knee: param(),
  ratio: param(),
  attack: param(),
  release: param(),
  connect: (next: unknown) => next,
  disconnect: () => {},
  start: (at: number) => void started.push(at),
  stop: () => {},
  setPeriodicWave: () => {},
  addEventListener: () => {},
});
class FakeAudioContext {
  state = 'running';
  sampleRate = 100;
  destination = node();
  createGain = node;
  createOscillator = node;
  createBufferSource = node;
  createBiquadFilter = node;
  createDynamicsCompressor = node;
  createPeriodicWave = () => ({});
  createBuffer = () => ({ getChannelData: () => new Float32Array(10) });
  get currentTime() {
    return performance.now() / 1000;
  }
}

const hideTab = (hidden: boolean) =>
  act(() => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
    document.dispatchEvent(new Event('visibilitychange'));
  });

describe('ses veremeyen tarayıcıda', () => {
  // İlk sırada durmalı: `lib/audio.ts` bağlamı bir kez kurar, sonraki testlerdeki taklit kalıcıdır.
  it('davul ve piyano nedenini söyler, sayfa çalışmaya devam eder', async () => {
    const { user, router } = await openApp('/mola/davul');
    await user.click(await screen.findByRole('button', { name: 'Trampet' }));
    expect(await screen.findByText(/Bu tarayıcı ses üretemiyor/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Çal' }));
    expect(screen.getByRole('button', { name: 'Çal' })).toBeVisible();

    await act(() => router.navigate('/mola/piyano'));
    await user.click(await screen.findByRole('button', { name: 'Do 4' }));
    expect(await screen.findByText(/Bu tarayıcı ses üretemiyor/)).toBeVisible();
  });
});

describe('çalgılar', () => {
  beforeEach(() => {
    started = [];
    vi.stubGlobal('AudioContext', FakeAudioContext);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('davulda pede basınca ve rakam tuşuyla bir kez ses çıkar, basılı tutunca yinelenmez', async () => {
    const { user } = await openApp('/mola/davul');
    // Kapalı zil tek kaynaktan çalınır, sayması kolaydır.
    const hat = await screen.findByRole('button', { name: 'Kapalı zil' });
    await user.click(hat);
    expect(started).toHaveLength(1);
    await user.keyboard('3');
    expect(started).toHaveLength(2);
    fireEvent.keyDown(document.body, { key: '3', repeat: true });
    fireEvent.keyDown(document.body, { key: '3', ctrlKey: true });
    expect(started).toHaveLength(2);
    hat.focus();
    await user.keyboard('{Enter}');
    expect(started).toHaveLength(3);
  });

  it('ritim adım adım kurulur, ok tuşlarıyla gezilir, saklanır ve temizleme geri alınır', async () => {
    const { user } = await openApp('/mola/davul');
    const first = await screen.findByRole('button', { name: 'Bas davul, 1. adım' });
    await user.click(first);
    await waitFor(() => expect(first).toHaveAttribute('aria-pressed', 'true'));
    await user.keyboard('{ArrowDown}{ArrowRight}{ArrowRight} ');
    const snare = screen.getByRole('button', { name: 'Trampet, 3. adım' });
    expect(snare).toHaveFocus();
    await waitFor(() => expect(snare).toHaveAttribute('aria-pressed', 'true'));
    // Izgara Tab sırasında tek duraktır.
    const cells = screen.getAllByRole('button', { name: /adım$/ });
    expect(cells).toHaveLength(128);
    expect(cells.filter((cell) => cell.tabIndex === 0)).toEqual([snare]);

    fireEvent.change(screen.getByLabelText('Tempo'), { target: { value: '140' } });
    await waitFor(async () => expect((await readDocument('drums')).bpm).toBe(140));

    await user.click(screen.getByRole('button', { name: 'Temizle' }));
    await waitFor(() => expect(first).toHaveAttribute('aria-pressed', 'false'));
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    await waitFor(() => expect(first).toHaveAttribute('aria-pressed', 'true'));
    expect((await readDocument('drums')).steps.snare?.[2]).toBe(true);
  });

  it('hazır ritim seçilir; kendi ritminin yerine geçerse geri alınabilir', async () => {
    const { user } = await openApp('/mola/davul');
    const cell = await screen.findByRole('button', { name: 'Büyük zil, 16. adım' });
    const preset = screen.getByRole('button', { name: 'Düz ritim' });
    await user.click(preset);
    await waitFor(() => expect(preset).toHaveAttribute('aria-pressed', 'true'));
    // Boş ritmin yerine geçti, kaybolan bir şey yok.
    expect(screen.queryByRole('button', { name: 'Geri al' })).not.toBeInTheDocument();

    await user.click(cell);
    await waitFor(() => expect(preset).toHaveAttribute('aria-pressed', 'false'));
    await user.click(screen.getByRole('button', { name: 'Yavaş ve boşluklu' }));
    await waitFor(async () => expect((await readDocument('drums')).bpm).toBe(72));
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    await waitFor(() => expect(cell).toHaveAttribute('aria-pressed', 'true'));
  });

  it('ritim çalar, işaret ilerler, sekme gizlenince durur', async () => {
    const { user } = await openApp('/mola/davul');
    await user.click(await screen.findByRole('button', { name: 'Her vuruşta bas' }));
    await waitFor(async () => expect((await readDocument('drums')).bpm).toBe(122));
    await user.click(screen.getByRole('button', { name: 'Çal' }));
    await waitFor(() => expect(started.length).toBeGreaterThan(3));
    await waitFor(() =>
      expect(document.querySelector('[data-cell="0-3"]')).toHaveAttribute('data-now', 'true'),
    );
    // Sesler geçmişe değil ileriye planlanır.
    expect(started).toEqual(started.toSorted((a, b) => a - b));

    hideTab(true);
    expect(screen.getByRole('button', { name: 'Çal' })).toBeVisible();
    expect(document.querySelector('[data-now]')).toBeNull();
    const count = started.length;
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(started).toHaveLength(count);
    hideTab(false);
  });

  it('piyanoda fare, harf ve odaktaki tuş çalar; aynı anda birkaç nota basılı kalır', async () => {
    const { user } = await openApp('/mola/piyano');
    const key = (name: string) => screen.getByRole('button', { name });
    await screen.findByRole('button', { name: 'Do 4' });
    expect(
      within(screen.getByRole('group', { name: 'Piyano tuşları' })).getAllByRole('button'),
    ).toHaveLength(24);

    await user.pointer({ keys: '[MouseLeft>]', target: key('Fa diyez 4') });
    expect(key('Fa diyez 4')).toHaveAttribute('data-active');
    await user.keyboard('{z>}{c>}');
    expect(key('Do 4')).toHaveAttribute('data-active');
    expect(key('Mi 4')).toHaveAttribute('data-active');
    expect(started).toHaveLength(3);
    await user.keyboard('{/z}');
    expect(key('Do 4')).not.toHaveAttribute('data-active');
    expect(key('Mi 4')).toHaveAttribute('data-active');
    await user.pointer('[/MouseLeft]');
    expect(key('Fa diyez 4')).not.toHaveAttribute('data-active');

    // Pencere odağı gidince tuşun kalktığı haberi gelmez; nota yine de asılı kalmaz.
    act(() => void window.dispatchEvent(new Event('blur')));
    expect(document.querySelector('[data-active]')).toBeNull();

    act(() => key('Do 5').focus());
    await user.keyboard('{ArrowRight}');
    expect(key('Do diyez 5')).toHaveFocus();
    await user.keyboard('{Enter>}');
    expect(key('Do diyez 5')).toHaveAttribute('data-active');
    await user.keyboard('{/Enter}');
    expect(document.querySelector('[data-active]')).toBeNull();
  });

  it('basılı parmak kayınca altına gelen tuş çalar, klavyeden çıkınca susar', async () => {
    await openApp('/mola/piyano');
    const key = (name: string) => screen.getByRole('button', { name });
    const from = await screen.findByRole('button', { name: 'Do 4' });
    let under: Element | null = null;
    // jsdom yerleşim bilmez; işaretçinin altındakini test söyler.
    document.elementFromPoint = () => under;
    const move = (element: Element | null) => {
      under = element;
      fireEvent.pointerMove(from, { pointerId: 7 });
    };
    move(key('Mi 4'));
    expect(started).toHaveLength(0);
    fireEvent.pointerDown(from, { pointerId: 7, button: 0 });
    move(key('Do 4'));
    expect(started).toHaveLength(1);
    move(key('Re 4'));
    expect(key('Do 4')).not.toHaveAttribute('data-active');
    expect(key('Re 4')).toHaveAttribute('data-active');
    expect(started).toHaveLength(2);
    move(null);
    expect(document.querySelector('[data-active]')).toBeNull();
    fireEvent.pointerUp(from, { pointerId: 7 });
    move(key('Re 4'));
    expect(started).toHaveLength(2);
    delete (document as Partial<Document>).elementFromPoint;
  });

  it('F klavyede tuşların üstündeki harfler ilk basışta düzelir', async () => {
    await openApp('/mola/piyano');
    const key = await screen.findByRole('button', { name: 'Do 4' });
    expect(key).toHaveAttribute('data-letter', 'Z');
    fireEvent.keyDown(document.body, { code: 'KeyX', key: 'ö' });
    fireEvent.keyUp(document.body, { code: 'KeyX', key: 'ö' });
    expect(key).toHaveAttribute('data-letter', 'J');
    expect(started).toHaveLength(1);
  });

  it('piyano kaydedilir, dinlenir, silinir ve silme geri alınır', async () => {
    const { user } = await openApp('/mola/piyano');
    await user.click(await screen.findByRole('button', { name: 'Kayda başla' }));
    await user.keyboard('{z>}{/z}{x>}');
    // Basılı kalan nota, kayıt bitince o anda bırakılmış sayılır.
    await user.click(screen.getByRole('button', { name: 'Kaydı bitir' }));
    await user.keyboard('{/x}');
    expect(await screen.findByText('2 nota')).toBeVisible();
    expect((await readDocument('piano')).notes).toMatchObject([
      { note: 'C4', at: 0 },
      { note: 'D4' },
    ]);

    await writeDocument('piano', {
      notes: [
        { note: 'E5', at: 0, length: 0.4 },
        { note: 'yok', at: 0, length: 0.4 },
      ],
    });
    started = [];
    await user.click(await screen.findByRole('button', { name: 'Dinle' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Mi 5' })).toHaveAttribute('data-active'),
    );
    expect(started).toHaveLength(1);
    // Dar ekranda, çalan notanın oktavına geçilir.
    expect(screen.getByRole('radio', { name: 'Oktav 5' })).toBeChecked();
    await screen.findByRole('button', { name: 'Dinle' });
    expect(document.querySelector('[data-active]')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Sil' }));
    expect(await screen.findByRole('button', { name: 'Kayda başla' })).toBeVisible();
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    expect(await screen.findByRole('button', { name: 'Dinle' })).toBeVisible();
  });

  it('kayıt sürerken sekme gizlenirse çalınan saklanır', async () => {
    const { user } = await openApp('/mola/piyano');
    await user.click(await screen.findByRole('button', { name: 'Kayda başla' }));
    await user.keyboard('{z>}');
    hideTab(true);
    expect(await screen.findByText(/Sekme değişince kayıt durdu/)).toBeVisible();
    expect(await screen.findByText('1 nota')).toBeVisible();
    expect(document.querySelector('[data-active]')).toBeNull();
    hideTab(false);
  });

  it('boş kayıt eskisini silmez; sayfadan çıkınca süren kayıt saklanır', async () => {
    const old = { notes: [{ note: 'A4', at: 0, length: 1 }] };
    await writeDocument('piano', old);
    const { user, router } = await openApp('/mola/piyano');
    await user.click(await screen.findByRole('button', { name: 'Yeniden kaydet' }));
    await user.click(screen.getByRole('button', { name: 'Kaydı bitir' }));
    expect(await screen.findByText(/Hiç nota çalmadın/)).toBeVisible();
    expect(await readDocument('piano')).toEqual(old);

    await user.click(screen.getByRole('button', { name: 'Yeniden kaydet' }));
    await user.keyboard('{q>}');
    await act(() => router.navigate('/mola'));
    await waitFor(async () =>
      expect((await readDocument('piano')).notes).toMatchObject([{ note: 'C5' }]),
    );
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    await waitFor(async () => expect(await readDocument('piano')).toEqual(old));
  });
});

describe('uyum hesabı', () => {
  it('iki addan yüzde çıkar, sırası ve yazılışı değiştirmez, adlar saklanmaz', async () => {
    const { user } = await openApp('/mola/uyum');
    await user.click(await screen.findByRole('button', { name: 'Hesapla' }));
    const first = screen.getByLabelText('Bir ad');
    expect(first).toHaveFocus();
    expect(first).toHaveAccessibleDescription('Bir ad yaz.');

    const result = async (a: string, b: string) => {
      await user.clear(first);
      await user.type(first, a);
      await user.clear(screen.getByLabelText('Bir ad daha'));
      await user.type(screen.getByLabelText('Bir ad daha'), `${b}{Enter}`);
      await screen.findByText(`${a} ile ${b}`);
      return screen.getByText(/^%\d+$/).textContent;
    };
    const score = await result('Işık', 'Defne');
    expect(await result('DEFNE', 'IŞIK')).toBe(score);
    expect(screen.getByText(/hakkında hiçbir şey söylemez/)).toBeVisible();
    expect(first).toHaveValue('DEFNE');
    expect(await db.documents.count()).toBe(0);
    expect(await db.plays.count()).toBe(0);
  });
});

describe('görsel şaka', () => {
  /** Son çizimde tuvale yazılan satırlar. */
  let lines: string[] = [];

  beforeEach(() => {
    lines = [];
    const context = {
      drawImage: () => {
        lines = [];
      },
      // Tuvale boşluklar iki kat yazılır (picture.ts).
      fillText: (line: string) => void lines.push(line.replaceAll('  ', ' ')),
      strokeText: () => {},
      measureText: (text: string) => ({ width: text.length * 45 }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      (() => context) as never,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) =>
      done(new Blob(['resim'], { type: type ?? '' })),
    );
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(4000);
    vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(3000);
    HTMLImageElement.prototype.decode = () => Promise.resolve();
  });
  afterEach(() => {
    delete (HTMLImageElement.prototype as Partial<HTMLImageElement>).decode;
  });

  it('hazır çizimle başlanır, yazı değişir, ok tuşuyla taşınır, PNG iner', async () => {
    const download = watchDownloads();
    const { user } = await openApp('/mola/gorsel-saka');
    await user.click(await screen.findByRole('button', { name: 'Uzun kuyruk' }));
    const text = await screen.findByLabelText('1. yazı');
    await waitFor(() => expect(lines.join(' ')).toBe('Bir imza alıp çıkacaktım'));
    await user.clear(text);
    await user.type(text, 'Sıra bana{Enter}gelmedi');
    expect(lines).toEqual(['Sıra bana', 'gelmedi']);

    const handle = screen.getByRole('button', { name: '1. yazıyı taşı' });
    const before = parseFloat(handle.style.top);
    act(() => handle.focus());
    await user.keyboard('{ArrowDown}{Shift>}{ArrowDown}{/Shift}');
    expect(parseFloat(handle.style.top) - before).toBeCloseTo(6);
    expect(screen.getByText('Soldan %50, üstten %20')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'PNG indir' }));
    await waitFor(() => expect(download()?.name).toBe('gorsel-saka.png'));
    expect(download()?.blob.type).toBe('image/png');
  });

  it('yazı sürüklenir, tutulduğu yerden sıçramaz, görselin dışına çıkmaz', async () => {
    const { user } = await openApp('/mola/gorsel-saka');
    await user.click(await screen.findByRole('button', { name: 'Uzun kuyruk' }));
    const handle = await screen.findByRole('button', { name: '1. yazıyı taşı' });
    vi.spyOn(handle.parentElement!, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 400, 300),
    );
    const top = () => parseFloat(handle.style.top);
    const before = top();
    fireEvent.pointerDown(handle, { button: 0, isPrimary: true, clientX: 210, clientY: 40 });
    fireEvent.pointerMove(handle, { clientX: 210, clientY: 40 });
    expect(top()).toBeCloseTo(before);
    fireEvent.pointerMove(handle, { clientX: 210, clientY: 70 });
    expect(top()).toBeCloseTo(before + 10);
    fireEvent.pointerMove(handle, { clientX: 210, clientY: 900 });
    expect(top() + parseFloat(handle.style.height)).toBeCloseTo(100);
    fireEvent.pointerUp(handle, {});
    fireEvent.pointerMove(handle, { clientX: 210, clientY: 40 });
    expect(top() + parseFloat(handle.style.height)).toBeCloseTo(100);
  });

  it('yazı eklenir, silinir, silme geri alınır; görsel değişince yazılar kalır', async () => {
    const { user } = await openApp('/mola/gorsel-saka');
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    await user.upload(await screen.findByLabelText('Görsel dosyası'), file);
    expect(await screen.findByLabelText('1. yazı')).toHaveValue('Üst yazı');
    const canvas = screen.getByRole('img', { name: 'Önizleme. Yazılar: Üst yazı / Alt yazı' });
    // 4000 x 3000 fotoğraf, inecek boya küçülür.
    expect(canvas).toHaveAttribute('width', '1600');
    expect(canvas).toHaveAttribute('height', '1200');

    await user.click(screen.getByRole('button', { name: 'Yazı ekle' }));
    expect(screen.getByLabelText('3. yazı')).toHaveFocus();
    await user.keyboard('Orta');
    expect(lines).toEqual(['Üst yazı', 'Alt yazı', 'Orta']);
    await user.click(screen.getByRole('radio', { name: 'Siyah' }));

    await user.click(screen.getByRole('button', { name: '1. yazıyı sil' }));
    expect(lines).toEqual(['Alt yazı', 'Orta']);
    await user.click(await screen.findByRole('button', { name: 'Geri al' }));
    expect(lines).toEqual(['Üst yazı', 'Alt yazı', 'Orta']);

    await user.click(screen.getByRole('button', { name: 'Başka görsel' }));
    await user.click(screen.getByRole('button', { name: 'Taslağa dön' }));
    await user.click(screen.getByRole('button', { name: 'Başka görsel' }));
    await user.upload(screen.getByLabelText('Görsel dosyası'), file);
    expect(await screen.findByLabelText('3. yazı')).toHaveValue('Orta');
    expect(await db.documents.count()).toBe(0);
  });

  it('uygun olmayan dosyada ne yapılacağı yazar', async () => {
    const { user } = await openApp('/mola/gorsel-saka');
    const area = (await screen.findByText(/Bir görsel seç ya da buraya bırak/)).parentElement!;
    const drop = (file: File) => fireEvent.drop(area, { dataTransfer: { files: [file] } });
    drop(new File(['x'], 'foto.heic', { type: 'image/heic' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('önce JPEG olarak kaydet');

    const large = new File(['x'], 'foto.jpg', { type: 'image/jpeg' });
    Object.defineProperty(large, 'size', { value: 40 * 1024 * 1024 });
    drop(large);
    expect(await screen.findByText(/25 MB’tan büyük/)).toBeVisible();

    HTMLImageElement.prototype.decode = () => Promise.reject(new Error('bozuk'));
    const input = screen.getByLabelText('Görsel dosyası');
    await user.upload(input, new File(['x'], 'bozuk.png', { type: 'image/png' }));
    expect(await screen.findByText(/bozuk olabilir/)).toBeVisible();
  });
});

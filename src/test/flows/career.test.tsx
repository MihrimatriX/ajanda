import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { db, readDocument, updateDocument } from '@/db/db';
import type { Application } from '@/db/schema';
import * as photo from '@/features/career/photo';
import * as files from '@/lib/files';
import { openApp } from '../app';
import { watchDownloads } from '../downloads';

const application: Application = {
  id: 'b',
  company: 'Örnek',
  role: 'Geliştirici',
  stage: 'wish',
  order: 0,
  url: '',
  email: '',
  ad: '',
  notes: '',
  appliedOn: null,
  interviewOn: null,
};

describe('Kariyer', () => {
  it('başvuru eklenir, aşaması değişir, ona soru destesi açılır', async () => {
    const { user, router } = await openApp('/kariyer');
    await user.click((await screen.findAllByRole('button', { name: 'Başvuru ekle' }))[0]!);
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Şirket'), 'Örnek Yazılım');
    await user.type(within(dialog).getByLabelText('İş'), 'Geliştirici');
    await user.click(within(dialog).getByRole('button', { name: 'Ekle' }));
    await user.click(await screen.findByRole('link', { name: /Örnek Yazılım/ }));

    await user.selectOptions(await screen.findByLabelText('Aşama'), 'interview');
    await waitFor(async () =>
      expect(await db.applications.toArray()).toMatchObject([{ stage: 'interview' }]),
    );
    await user.click(await screen.findByRole('button', { name: /destesini aç/ }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/kartlar\/.+/));
    const application = (await db.applications.toArray())[0]!;
    expect(await db.decks.toArray()).toMatchObject([{ applicationId: application.id }]);
    expect(await db.cards.count()).toBeGreaterThan(0);
  });

  it('görüşme günü yazdıkça saklanır, yarım yıl yazılmaz, boşaltılınca silinir', async () => {
    await db.applications.add({ ...application, stage: 'interview', interviewOn: '2027-01-08' });
    const { user } = await openApp('/kariyer/basvuru/b');
    const day = await screen.findByLabelText('Görüşme günü');
    const stored = async () => (await db.applications.get('b'))?.interviewOn;
    fireEvent.change(day, { target: { value: '2027-01-11' } });
    await waitFor(async () => expect(await stored()).toBe('2027-01-11'));
    fireEvent.change(day, { target: { value: '0002-01-11' } });
    fireEvent.change(day, { target: { value: '2027-01-12' } });
    await waitFor(async () => expect(await stored()).toBe('2027-01-12'));
    await user.click(day);
    fireEvent.change(day, { target: { value: '' } });
    expect(await stored()).toBe('2027-01-12');
    await user.tab();
    await waitFor(async () => expect(await stored()).toBeNull());
  });

  it('şirkete yazılacak iletiyi hazırlar, e-posta programında açar, adresi saklar', async () => {
    await updateDocument('cv', (cv) => ({ ...cv, name: 'Deniz Örnek' }));
    await db.applications.add(application);
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const { user } = await openApp('/kariyer/basvuru/b');
    await user.click(await screen.findByRole('button', { name: 'İletiyi hazırla' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Şirkete yaz' }));
    const body = dialog.getByLabelText<HTMLTextAreaElement>('İleti');
    expect(body.value).toMatch(/Deniz Örnek$/);
    await user.type(body, '{Control>}{End}{/Control} Ek satır');

    // Adres yazılmadan da kopyalanır; yazılanlar yerinde kalır.
    await user.click(dialog.getByRole('button', { name: 'Kopyala' }));
    expect(await dialog.findByText('Konu ve ileti kopyalandı.')).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toContain('Ek satır');

    await user.click(dialog.getByRole('button', { name: 'E-posta programında aç' }));
    expect(await dialog.findByText('Geçerli bir e-posta adresi yaz.')).toBeInTheDocument();
    expect(open).not.toHaveBeenCalled();
    expect(dialog.getByLabelText<HTMLTextAreaElement>('İleti').value).toContain('Ek satır');

    await user.type(dialog.getByLabelText('Kime'), 'ik@ornek.example');
    await user.click(dialog.getByRole('button', { name: 'E-posta programında aç' }));
    await waitFor(() => expect(open).toHaveBeenCalledOnce());
    expect(open.mock.lastCall?.[0]).toMatch(/^mailto:ik@ornek\.example\?subject=.+Ek%20sat%C4%B1r/);
    await waitFor(async () =>
      expect(await db.applications.get('b')).toMatchObject({ email: 'ik@ornek.example' }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('ilandaki kelimeleri CV’de arar', async () => {
    await updateDocument('cv', (cv) => ({ ...cv, name: 'Deniz', skills: 'React, TypeScript' }));
    await db.applications.add(application);
    const { user } = await openApp('/kariyer/basvuru/b');
    await user.type(
      await screen.findByLabelText('İlanın metni'),
      'React ve Docker bilen; React, Docker ve TypeScript deneyimi olan geliştirici.',
    );
    const section = (await screen.findByRole('heading', { name: 'İlan ve CV’n' })).closest(
      'section',
    )!;
    await waitFor(() => expect(section).toHaveTextContent(/docker/i));
    expect(section).toHaveTextContent(/react/i);
  });

  it('CV yazılınca önizleme değişir, kayıt kendiliğinden saklanır, yazdırma açılır', async () => {
    const print = vi.fn<() => void>();
    vi.stubGlobal('print', print);
    const { user } = await openApp('/kariyer/cv');
    await user.type(await screen.findByLabelText('Ad soyad'), 'Deniz Yılmaz');
    await waitFor(async () => expect((await readDocument('cv')).name).toBe('Deniz Yılmaz'));
    expect((await screen.findAllByText('Deniz Yılmaz')).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'İş ekle' }));
    await waitFor(async () => expect((await readDocument('cv')).experience).toHaveLength(1));
    await user.click(screen.getByRole('button', { name: /Yazdır/ }));
    expect(print).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('fotoğraf kırpılır, ayarlanır ve CV’ye konur; açılamayan dosyada söyler', async () => {
    const image = Object.assign(document.createElement('canvas'), { width: 800, height: 1000 });
    const openPhoto = vi.spyOn(photo, 'openPhoto').mockRejectedValueOnce(new Error('bozuk'));
    const render = vi.spyOn(photo, 'render').mockImplementation(() => {});
    vi.spyOn(files, 'canvasToBlob').mockResolvedValue(new Blob(['x'], { type: 'image/jpeg' }));
    const { user } = await openApp('/kariyer/fotograf');
    const input = await screen.findByLabelText('Fotoğraf dosyası');
    const file = new File(['x'], 'ben.jpg', { type: 'image/jpeg' });
    await user.upload(input, file);
    expect(await screen.findByRole('alert')).toHaveTextContent(/açamadı/);

    openPhoto.mockResolvedValue(image);
    await user.upload(input, file);
    fireEvent.change(await screen.findByLabelText('Yakınlaştır'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Aydınlık'), { target: { value: '20' } });
    const [, , crop, adjustments] = render.mock.lastCall!;
    expect(crop.width).toBeLessThan(800);
    expect(adjustments.brightness).toBe(20);

    await user.click(screen.getByRole('button', { name: /CV’de kullan/ }));
    await waitFor(async () => expect(await readDocument('photo')).toMatch(/^data:image\/jpeg/));
  });

  it('kartvizitin karekodu rehber dosyasını taşır, dosya iner', async () => {
    await updateDocument('cv', (cv) => ({ ...cv, name: 'Deniz Yılmaz', email: 'deniz@ornek.com' }));
    const lastDownload = watchDownloads();
    const { user } = await openApp('/kariyer/kartvizit');
    await user.type(await screen.findByLabelText('Şirket ya da marka'), 'Örnek');
    await waitFor(async () => expect((await readDocument('businessCard')).company).toBe('Örnek'));
    await user.click(await screen.findByRole('button', { name: /Rehber dosyası/ }));
    await waitFor(() => expect(lastDownload()?.name).toMatch(/\.vcf$/));
    const text = await lastDownload()!.blob.text();
    expect(text).toContain('BEGIN:VCARD');
    expect(text).toContain('Deniz Yılmaz');
    expect(text).toContain('Örnek');
  });

  it('imza çizilir ve saklanır', async () => {
    vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 600, 200),
    );
    await openApp('/kariyer/imza');
    const pad = await screen.findByRole('img', { name: /^İmza, 0 çizgi/ });
    fireEvent.pointerDown(pad, { pointerId: 1, isPrimary: true, clientX: 20, clientY: 50 });
    fireEvent.pointerMove(pad, { pointerId: 1, isPrimary: true, clientX: 120, clientY: 90 });
    fireEvent.pointerUp(pad, { pointerId: 1, isPrimary: true, clientX: 120, clientY: 90 });
    await waitFor(async () => expect(await readDocument('signature')).toHaveLength(1));
  });
});

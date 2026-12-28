import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { db } from '@/db/db';
import { downloadText } from '@/lib/files';
import { Toaster } from '@/ui/toaster';
import { preparePreview } from './preview';

it('boş ajandayı örneklerle doldurur, ikinci açılışta dokunmaz', async () => {
  await preparePreview();
  const count = await db.tasks.count();
  expect(count).toBeGreaterThan(0);
  await db.tasks.clear();
  await preparePreview();
  expect(await db.tasks.count()).toBe(0);
});

it('dosyayı sayfanın aracıyla indirir, araç yoksa söyler', async () => {
  const save = vi.fn<(file: { filename: string; data: Blob }) => Promise<void>>();
  vi.stubGlobal('claude', { use: () => Promise.resolve({ save }) });
  await preparePreview();
  render(<Toaster />);
  downloadText('a', 'a.txt', 'text/plain');
  await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
  expect(save.mock.calls[0]?.[0].filename).toBe('a.txt');

  vi.stubGlobal('claude', { use: () => Promise.resolve(null) });
  downloadText('b', 'b.txt', 'text/plain');
  expect(await screen.findByText(/Bu bir önizleme/)).toBeVisible();
  vi.unstubAllGlobals();
});

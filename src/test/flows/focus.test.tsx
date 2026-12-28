import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { db, readDocument } from '@/db/db';
import { addTask } from '@/features/today/tasks';
import { toDayKey } from '@/lib/dates';
import { openApp } from '../app';

afterEach(() => vi.useRealTimers());

describe('Odak', () => {
  it('süre başlar, duraklar, sürer; erken bitirilince geçen süre göreve yazılır', async () => {
    // Yalnız saat sahte: veritabanının ve React'in beklemeleri gerçek zamanda sürsün.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 10, 0) });
    await addTask('Sunum', toDayKey(new Date()));
    const { user } = await openApp('/odak');
    await user.selectOptions(await screen.findByLabelText('Süre hangi göreve yazılsın'), 'Sunum');
    expect(screen.getByRole('timer')).toHaveTextContent('25:00');

    await user.click(screen.getByRole('button', { name: 'Başlat' }));
    vi.setSystemTime(new Date(2026, 11, 28, 10, 12));
    await waitFor(() => expect(screen.getByRole('timer')).toHaveTextContent('13:00'));
    await user.click(await screen.findByRole('button', { name: 'Duraklat' }));

    vi.setSystemTime(new Date(2026, 11, 28, 11, 0));
    expect(await screen.findByRole('button', { name: 'Sürdür' })).toBeVisible();
    expect(screen.getByRole('timer')).toHaveTextContent('13:00');

    await user.click(screen.getByRole('button', { name: 'Bitir, molaya geç' }));
    await waitFor(async () =>
      expect(await db.focusSessions.toArray()).toMatchObject([{ minutes: 12 }]),
    );
    expect((await readDocument('timer')).phase).toBe('short');
    expect(await screen.findByRole('heading', { name: /Bugün 12/ })).toBeVisible();
  });
});

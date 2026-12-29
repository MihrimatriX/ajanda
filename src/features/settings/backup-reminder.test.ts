import { describe, expect, it } from 'vitest';
import { db } from '@/db/db';
import { loadSample } from '@/db/sample';
import { addDays, toDayKey } from '@/lib/dates';
import { firstOwnDay, isBackupDue } from './backup-reminder';

const today = '2026-12-29';
const never = { last: null, snoozed: null };

describe('yedek hatırlatması', () => {
  it('ilk kayıttan iki hafta sonra başlar', () => {
    expect(isBackupDue({ ...never, first: null }, today)).toBe(false);
    expect(isBackupDue({ ...never, first: '2026-12-16' }, today)).toBe(false);
    expect(isBackupDue({ ...never, first: '2026-12-15' }, today)).toBe(true);
  });

  it('yedek alındıysa ondan sayar', () => {
    const first = '2026-01-01';
    expect(isBackupDue({ first, last: '2026-12-20', snoozed: null }, today)).toBe(false);
    expect(isBackupDue({ first, last: '2026-12-15', snoozed: null }, today)).toBe(true);
    // Kayıtlar silinmişse hatırlatacak bir şey yoktur.
    expect(isBackupDue({ first: null, last: '2026-01-01', snoozed: null }, today)).toBe(false);
  });

  it('ertelenince yedi gün susar', () => {
    const state = { first: '2026-01-01', last: null };
    expect(isBackupDue({ ...state, snoozed: '2026-12-23' }, today)).toBe(false);
    expect(isBackupDue({ ...state, snoozed: '2026-12-22' }, today)).toBe(true);
  });
});

describe('en eski kayıt', () => {
  const day = toDayKey(new Date());

  it('örnekler sayılmaz', async () => {
    expect(await firstOwnDay()).toBeNull();
    await loadSample(day);
    expect(await firstOwnDay()).toBeNull();
  });

  it('kullanıcının günü belli kayıtlarının en eskisidir', async () => {
    await loadSample(day);
    await db.focusSessions.add({
      id: 'odak-1',
      taskId: null,
      day: addDays(day, -3),
      startedAt: 0,
      minutes: 25,
    });
    expect(await firstOwnDay()).toBe(addDays(day, -3));
    await db.entries.add({
      id: 'kira',
      kind: 'expense',
      amount: 100,
      category: 'Ev',
      memo: '',
      day: addDays(day, -9),
    });
    expect(await firstOwnDay()).toBe(addDays(day, -9));
  });
});

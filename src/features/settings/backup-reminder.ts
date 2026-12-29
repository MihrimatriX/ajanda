/**
 * Yedeği indirme ve “yedek alma zamanı geldi mi” hesabı. Kayıtlar yalnız bu tarayıcıda durduğu için
 * yedeksiz geçen her hafta, kaybedilebilecek iştir; Bugün'deki şerit bunu hatırlatır.
 */
import { createBackup } from '@/db/backup';
import { db } from '@/db/db';
import { SAMPLE_PREFIX } from '@/db/sample-state';
import { diffDays, toDayKey, type DayKey } from '@/lib/dates';
import { downloadText } from '@/lib/files';
import { setPreferences } from '@/lib/preferences';

/** Yedeksiz geçen kaç günden sonra hatırlatılır. */
const REMIND_AFTER = 14;
/** “Sonra” denince kaç gün susar. */
const SNOOZE = 7;

const isOwn = ({ id }: { id: string }) => !id.startsWith(SAMPLE_PREFIX);

/** Günü yazılı kayıtların tabloları; hepsinde `day` dizini vardır, en eskisi tek satır okur. */
const dated = ['entries', 'goalLogs', 'habitLogs', 'reviews', 'focusSessions', 'workouts'];

/**
 * Kullanıcının en eski kaydının günü; örnekler sayılmaz. Hiç yedek alınmadıysa sayım buradan başlar.
 * Yalnız günü belli kayıtlara bakar: tarihsiz bir görev ya da tarif, ne zamandır durduğunu söylemez.
 */
export async function firstOwnDay(): Promise<DayKey | null> {
  const [days, task, note, applications] = await Promise.all([
    Promise.all(
      dated.map((name) =>
        db.table<{ id: string; day: DayKey }>(name).orderBy('day').filter(isOwn).first(),
      ),
    ),
    db.tasks.orderBy('doneDay').filter(isOwn).first(),
    db.notes.orderBy('updatedAt').filter(isOwn).first(),
    db.applications.filter(isOwn).toArray(),
  ]);
  const found = [
    ...days.map((row) => row?.day),
    task?.doneDay,
    note && toDayKey(new Date(note.updatedAt)),
    ...applications.map(({ appliedOn }) => appliedOn),
  ];
  return found.filter((day) => typeof day === 'string').toSorted()[0] ?? null;
}

interface BackupState {
  first: DayKey | null;
  last: DayKey | null;
  snoozed: DayKey | null;
}

/** Kaybedilecek kayıt varsa ve son yedeğin, yoksa ilk kaydın üstünden iki hafta geçtiyse. */
export function isBackupDue({ first, last, snoozed }: BackupState, today: DayKey): boolean {
  if (first === null || diffDays(last ?? first, today) < REMIND_AFTER) return false;
  return snoozed === null || diffDays(snoozed, today) >= SNOOZE;
}

/** Yedek dosyasını indirir ve gününü yazar. */
export async function downloadBackup(today: DayKey): Promise<void> {
  downloadText(JSON.stringify(await createBackup()), `ajanda-${today}.json`, 'application/json');
  setPreferences({ backup: { last: today, snoozed: null } });
}

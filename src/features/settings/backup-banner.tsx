/** Yedek hatırlatması. `app/layout.tsx` Bugün sayfasının üstüne koyar; ne zaman çıktığı backup-reminder.ts'te. */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { useLocation } from 'react-router';
import { relativeDay } from '@/lib/dates';
import { setPreferences, usePreferences } from '@/lib/preferences';
import { useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import { toast } from '@/ui/toast';
import { downloadBackup, firstOwnDay, isBackupDue } from './backup-reminder';
import styles from './banner.module.css';

function Reminder() {
  const today = useToday();
  const { backup } = usePreferences();
  const first = useSuspendingLiveQuery(firstOwnDay, ['first-own-day']);
  if (!isBackupDue({ first, ...backup }, today)) return null;
  return (
    <aside aria-label="Yedek hatırlatması" className={styles.banner}>
      <p className="small">
        Kayıtların yalnız bu tarayıcıda durur.{' '}
        {backup.last
          ? `Son yedek: ${relativeDay(backup.last, today)}.`
          : 'Henüz hiç yedek almadın.'}
      </p>
      <div className={styles.actions}>
        <Button
          size="s"
          variant="quiet"
          icon="download"
          onClick={async () => {
            await downloadBackup(today);
            toast('Yedek indirildi. Dosyayı bu cihazın dışında da sakla.');
          }}
        >
          Yedek indir
        </Button>
        <Button
          size="s"
          variant="quiet"
          onClick={() => setPreferences({ backup: { ...backup, snoozed: today } })}
        >
          Haftaya hatırlat
        </Button>
      </div>
    </aside>
  );
}

/** Yalnız Bugün'de: her sayfada duran bir uyarı bir süre sonra görülmez olur. */
export function BackupBanner() {
  return useLocation().pathname === '/' ? <Reminder /> : null;
}

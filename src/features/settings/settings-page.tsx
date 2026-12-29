/**
 * `/ayarlar`: görünüm, yedek, tarayıcıdaki yer, dış servisler, örnek kayıtlar ve silme. Tema ve renk
 * localStorage'da, kayıtlar IndexedDB'dedir; bu yüzden görünüm yedek dosyasına girmez, “Hepsini
 * sil” de ona dokunmaz.
 */
import { useEffect, useRef, useState } from 'react';
import { clearAll, createBackup, readBackup, restoreBackup, type Backup } from '@/db/backup';
import { useContentState } from '@/db/sample-state';
import { serviceInfo, serviceNames, setService, useServices } from '@/db/services';
import { formatDay, relativeDay, toDayKey } from '@/lib/dates';
import { formatNumber } from '@/lib/numbers';
import { colors, setPreferences, toColor, usePreferences } from '@/lib/preferences';
import { useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import { ConfirmDialog } from '@/ui/dialog';
import { ColorField, Segmented, Switch } from '@/ui/field';
import { Icon } from '@/ui/icon';
import { Page, Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import { downloadBackup } from './backup-reminder';
import { addSample, removeSample } from './sample-actions';
import { askToPersist, readStorage, type StorageState } from './storage';
import styles from './settings-page.module.css';

const themes = [
  { value: 'system', label: 'Cihazla aynı' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
] as const;

function Appearance() {
  const { theme, color } = usePreferences();
  return (
    <Section title="Görünüm" tone="violet">
      <Segmented
        label="Tema"
        hideLabel={false}
        options={themes}
        value={theme}
        onChange={(value) => setPreferences({ theme: value })}
      />
      <fieldset className={styles.colors}>
        <legend className={styles.legend}>Renk</legend>
        {[{ name: 'Renkli', vivid: null, deep: null }, ...colors].map(({ name, vivid, deep }) => {
          const chosen = (color?.vivid ?? null) === vivid;
          return (
            <label key={name}>
              <input
                type="radio"
                name="color"
                className="sr-only"
                checked={chosen}
                onChange={() => setPreferences({ color: vivid ? { vivid, deep } : null })}
              />
              <span data-many={!vivid || undefined} style={{ background: vivid ?? undefined }}>
                {chosen && <Icon name="check" />}
              </span>
              {name}
            </label>
          );
        })}
      </fieldset>
      <ColorField
        label="Kendi rengin"
        hint="“Renkli”de her bölüm kendi rengindedir. Tek renk seçersen hepsi o olur; yazılar okunsun diye tonunu ajanda ayarlar."
        value={color?.vivid ?? '#8257ff'}
        onChange={(event) => setPreferences({ color: toColor(event.target.value) })}
      />
    </Section>
  );
}

/**
 * Yedek alma ve yükleme. Dosya önce şemayla denetlenir, sonra tarihi ve kayıt sayısı gösterilip
 * onay istenir; kayıtlara ancak onaydan sonra dokunulur ve eski hâl “Geri al” için elde tutulur.
 */
function BackupSection() {
  const [found, setFound] = useState<{ backup: Backup; count: number } | null>(null);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const today = useToday();
  const { backup: record } = usePreferences();

  const open = async (file: File | undefined) => {
    if (!file) return;
    const result = readBackup(await file.text());
    setError(result.ok ? '' : result.message);
    setFound(result.ok ? result : null);
  };
  const restore = async (backup: Backup) => {
    const old = await createBackup();
    try {
      await restoreBackup(backup);
    } catch {
      // Tek işlemdir; yarıda kalan yükleme hiçbir şeyi değiştirmez.
      setError('Yedek yüklenemedi, dosya bozuk olabilir. Kayıtların olduğu gibi duruyor.');
      return;
    }
    // Yüklenen kayıtların kopyası zaten bu dosyadır; hatırlatma onun gününden sayar.
    setPreferences({
      backup: { last: toDayKey(new Date(backup.createdAt)), snoozed: null },
    });
    toast('Yedek yüklendi.', async () => {
      await restoreBackup(old);
      setPreferences({ backup: record });
    });
  };

  return (
    <Section title="Yedek" tone="green">
      <p>
        Kayıtların yalnız bu tarayıcıda durur, hiçbir yere gönderilmez. Tarayıcı verilerini
        temizlersen onlar da gider; arada bir yedek al. Başka cihaza taşımanın yolu da bu dosyadır.
      </p>
      <p className="muted">
        {record.last
          ? `Son yedek: ${relativeDay(record.last, today)}.`
          : 'Henüz hiç yedek almadın.'}{' '}
        İki haftayı geçerse Bugün sayfası hatırlatır.
      </p>
      <div className="row">
        <Button variant="primary" icon="download" onClick={() => downloadBackup(today)}>
          Yedek indir
        </Button>
        <Button icon="upload" onClick={() => input.current?.click()}>
          Yedekten yükle
        </Button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          aria-label="Yedek dosyası"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            void open(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </div>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {found && (
        <ConfirmDialog
          title="Yedek yüklensin mi?"
          confirm="Yedeği yükle"
          onConfirm={() => void restore(found.backup)}
          onClose={() => setFound(null)}
        >
          <p>
            {formatDay(toDayKey(new Date(found.backup.createdAt)), 'full')} tarihli yedekte{' '}
            {formatNumber(found.count)} kayıt var. Şu anki kayıtların yerine geçer.
          </p>
        </ConfirmDialog>
      )}
    </Section>
  );
}

/** Bu bilgi veritabanında olmadığı için canlı sorguyla gelmez; okunana kadar bölüm çizilmez. */
function Storage() {
  const [state, setState] = useState<StorageState | null>(null);
  useEffect(() => {
    const load = async () => setState(await readStorage());
    void load();
  }, []);
  if (!state) return null;
  return (
    <Section title="Tarayıcıdaki yer" tone="blue">
      <p>
        {formatNumber(state.bytes / 1_048_576, 1)} MB kullanılıyor.{' '}
        {state.persisted
          ? 'Tarayıcı, yer azalsa da kayıtlarını silmeyecek.'
          : 'Diskte yer azalırsa tarayıcı kayıtları silebilir.'}
      </p>
      {!state.persisted && (
        <div>
          <Button
            onClick={async () => {
              const persisted = await askToPersist();
              setState({ ...state, persisted });
              if (!persisted)
                toast('Tarayıcı şimdilik izin vermedi. Siteyi sık kullandıkça verir.');
            }}
          >
            Kalıcı yer iste
          </Button>
        </div>
      )}
    </Section>
  );
}

/**
 * Dış servislerin anahtarları. Hepsi kapalı gelir; açmadan önce neyin kime gideceği okunabilsin diye
 * açıklama anahtarın yanındadır, ayrı bir sayfada değil.
 */
function OutsideData() {
  const services = useServices();
  return (
    <Section title="Dış veri" tone="orange">
      <p className="muted">
        Bu dördü internetten bilgi alır ve kapalı gelir. Açtığın servis IP adresini görür;
        kayıtların hiçbirine gitmez. Kapatınca ondan gelen bilgi de silinir.
      </p>
      <div>
        {serviceNames.map((name) => {
          const { label, provider, url, purpose, sends } = serviceInfo[name];
          return (
            <div key={name} className={styles.record}>
              <p>
                <strong>{label}</strong>
                <br />
                <span className="muted">
                  {purpose} Giden: {sends} Kaynak:{' '}
                  <a href={url} target="_blank" rel="noreferrer">
                    {provider}
                  </a>
                </span>
              </p>
              <Switch
                label={<span className="sr-only">{label}</span>}
                checked={services[name]}
                onChange={(open) => void setService(name, open)}
              />
            </div>
          );
        })}
      </div>
    </Section>
  );
}

/** Örnek kayıtlar ve toplu silme. Silmeden önce yedek belleğe alınır; geri alma onu yükler. */
function Records() {
  const state = useContentState();
  const today = useToday();
  const [asking, setAsking] = useState(false);
  const clear = async () => {
    const old = await createBackup();
    await clearAll();
    toast('Bütün kayıtlar silindi.', () => restoreBackup(old));
  };
  return (
    <Section title="Kayıtlar">
      <div className={styles.record}>
        <p>
          <strong>Örnek kayıtlar</strong>
          <br />
          <span className="muted">
            Kendi kayıtlarının yanına eklenir, silince yalnız örnekler gider.
          </span>
        </p>
        {state === 'sample' ? (
          <Button onClick={removeSample}>Örnekleri sil</Button>
        ) : (
          <Button onClick={() => addSample(today)}>Örnekleri ekle</Button>
        )}
      </div>
      <div className={styles.record}>
        <p>
          <strong>Hepsini sil</strong>
          <br />
          <span className="muted">Görev, not, para, kart, başvuru, CV; ne varsa.</span>
        </p>
        <Button variant="danger" onClick={() => setAsking(true)}>
          Hepsini sil
        </Button>
      </div>
      {asking && (
        <ConfirmDialog
          title="Bütün kayıtlar silinsin mi?"
          confirm="Hepsini sil"
          onConfirm={() => void clear()}
          onClose={() => setAsking(false)}
        >
          <p>
            Birkaç saniye içinde geri alabilirsin, sonra geri dönüşü yok. Emin değilsen önce yedek
            indir.
          </p>
        </ConfirmDialog>
      )}
    </Section>
  );
}

export function SettingsPage() {
  return (
    <Page title="Ayarlar">
      <div className={styles.page}>
        <Appearance />
        <BackupSection />
        <Storage />
        <OutsideData />
        <Records />
      </div>
    </Page>
  );
}

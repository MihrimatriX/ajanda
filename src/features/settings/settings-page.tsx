/**
 * `/ayarlar`: görünüm, yedek, tarayıcıdaki yer, dış servisler, örnek kayıtlar ve silme. Tema ve kapak rengi
 * localStorage'da, kayıtlar IndexedDB'dedir; bu yüzden görünüm yedek dosyasına girmez, “Hepsini
 * sil” de ona dokunmaz.
 */
import { useEffect, useRef, useState } from 'react';
import { clearAll, createBackup, readBackup, restoreBackup, type Backup } from '@/db/backup';
import { useContentState } from '@/db/sample-state';
import { serviceInfo, serviceNames, setService, useServices } from '@/db/services';
import { readableOn } from '@/lib/color';
import { formatDay, toDayKey } from '@/lib/dates';
import { downloadText } from '@/lib/files';
import { formatNumber } from '@/lib/numbers';
import { COVER_CONTRAST, covers, setPreferences, usePreferences } from '@/lib/preferences';
import { useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import { ConfirmDialog } from '@/ui/dialog';
import { Checkbox, ColorField, Segmented } from '@/ui/field';
import { Icon } from '@/ui/icon';
import { Page, Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import { addSample, removeSample } from './sample-actions';
import { askToPersist, readStorage, type StorageState } from './storage';
import styles from './settings-page.module.css';

const themes = [
  { value: 'system', label: 'Cihazla aynı' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
] as const;

function Appearance() {
  const { theme, cover } = usePreferences();
  return (
    <Section title="Görünüm">
      <Segmented
        label="Tema"
        hideLabel={false}
        options={themes}
        value={theme}
        onChange={(value) => setPreferences({ theme: value })}
      />
      <fieldset className={styles.covers}>
        <legend className={styles.legend}>Kapak rengi</legend>
        {covers.map(({ name, value }) => (
          <label key={value}>
            <input
              type="radio"
              name="cover"
              className="sr-only"
              checked={cover === value}
              onChange={() => setPreferences({ cover: value })}
            />
            <span style={{ background: value }}>{cover === value && <Icon name="check" />}</span>
            {name}
          </label>
        ))}
      </fieldset>
      <ColorField
        label="Kendi rengin"
        hint="Açık bir renk seçersen, üstündeki yazı okunsun diye koyulaşır."
        value={cover}
        // Kapağın üstündeki yazı beyaz; renk 4,5:1 karşıtlığa ulaşana kadar koyulaştırılıp
        // saklanır.
        onChange={(event) =>
          setPreferences({ cover: readableOn(event.target.value, '#ffffff', COVER_CONTRAST) })
        }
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
    toast('Yedek yüklendi.', () => restoreBackup(old));
  };

  return (
    <Section title="Yedek">
      <p>
        Kayıtların yalnız bu tarayıcıda durur, hiçbir yere gönderilmez. Tarayıcı verilerini
        temizlersen onlar da gider; arada bir yedek al. Başka cihaza taşımanın yolu da bu dosyadır.
      </p>
      <div className="row">
        <Button
          variant="primary"
          icon="download"
          onClick={async () =>
            downloadText(
              JSON.stringify(await createBackup()),
              `ajanda-${today}.json`,
              'application/json',
            )
          }
        >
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
    <Section title="Tarayıcıdaki yer">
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
    <Section title="Dış veri">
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
              <Checkbox
                label={
                  <>
                    Açık<span className="sr-only">: {label}</span>
                  </>
                }
                checked={services[name]}
                onChange={(event) => void setService(name, event.target.checked)}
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

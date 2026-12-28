/**
 * `/kariyer/basvuru/:applicationId`: tek başvurunun alanları, ilan ile CV'nin karşılaştırması,
 * mülakat destesine geçiş ve şirkete yazma penceresi.
 *
 * Metin alanları `defaultValue` ile denetimsizdir. Yazılan değer IndexedDB'den dolanıp geri gelir;
 * `value` olsaydı React alanı her tuşta bir an eski hâline döndürür, imleç sona atlardı. Başka
 * başvuruya geçince alanları tazeleyen, `key={application.id}`dir. Aşama ve günler ise
 * denetimlidir, çünkü aşama değişince başvuru günü kendiliğinden dolabilir.
 */
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useStoredDocument } from '@/db/db';
import { stages, type Application } from '@/db/schema';
import { diffDays } from '@/lib/dates';
import { useToday } from '@/lib/time';
import { Button, ButtonLink } from '@/ui/button';
import { DayField } from '@/ui/day-field';
import { SelectField, TextArea, TextField } from '@/ui/field';
import { Empty, Section } from '@/ui/page';
import { openInterviewDeck } from '../cards/decks';
import {
  changeStage,
  deleteApplication,
  stageNames,
  updateApplication,
  useApplication,
} from './applications';
import { KeywordMatch } from './keyword-match';
import { MailDialog } from './mail-dialog';
import styles from './application-page.module.css';

/** Alana her şey yazılabilir; bağlantı yalnız http ya da https adreste gösterilir. */
const isWebAddress = (url: string) => /^https?:\/\//.test(url);

/** Kaydet düğmesi yok: her alan yazıldıkça kaydedilir. */
function ApplicationView({ application }: { application: Application }) {
  const navigate = useNavigate();
  const today = useToday();
  const cv = useStoredDocument('cv');
  const [writing, setWriting] = useState(false);
  const { id, company, role, stage, url, email, ad, notes, appliedOn, interviewOn } = application;
  const left = interviewOn ? diffDays(today, interviewOn) : null;
  const save = (change: Partial<Omit<Application, 'id'>>) => void updateApplication(id, change);

  return (
    <article className={styles.page} aria-label={company}>
      <header className={styles.head}>
        <ButtonLink to="/kariyer" variant="quiet" icon="left">
          Başvurular
        </ButtonLink>
        <Button
          variant="quiet"
          icon="trash"
          onClick={async () => {
            // Önce sayfadan çıkılır; kayıt burada silinseydi bir an “Böyle bir başvuru yok”
            // görünürdü.
            await navigate('/kariyer', { replace: true });
            await deleteApplication(application);
          }}
        >
          Sil
        </Button>
      </header>

      <div className={styles.columns}>
        <div className="stack">
          <TextField
            label="Şirket"
            defaultValue={company}
            onChange={(event) => save({ company: event.target.value })}
          />
          <TextField
            label="İş"
            defaultValue={role}
            onChange={(event) => save({ role: event.target.value })}
          />
          <SelectField
            label="Aşama"
            value={stage}
            onChange={(event) => {
              const next = stages.find((item) => item === event.target.value);
              if (next) void changeStage(application, next, today);
            }}
          >
            {stages.map((item) => (
              <option key={item} value={item}>
                {stageNames[item]}
              </option>
            ))}
          </SelectField>
          <div className={styles.days}>
            <DayField
              label="Başvuru günü"
              value={appliedOn}
              onSave={(day) => save({ appliedOn: day })}
            />
            <DayField
              label="Görüşme günü"
              value={interviewOn}
              onSave={(day) => save({ interviewOn: day })}
            />
          </div>
          {left !== null && left >= 0 && (
            <p>
              {left === 0 ? 'Görüşme bugün.' : `Görüşmeye ${left} gün var.`}{' '}
              <span className="muted">Bugün sayfasındaki geri sayımda da görünür.</span>
            </p>
          )}
          <Section title="Mülakata hazırlan">
            <p className="muted">
              Sekiz soruluk bir deste açılır. Soruları {company || 'şirket'} için uyarlayıp
              cevapları kendi sözlerinle yazarsın, sonra kart olarak çalışırsın.
            </p>
            <div className="row">
              <Button
                icon="cards"
                onClick={async () => {
                  await navigate(`/kartlar/${await openInterviewDeck(application, today)}`);
                }}
              >
                Mülakat destesini aç
              </Button>
            </div>
          </Section>
          <Section title="Şirkete yaz">
            <p className="muted">
              Aşamaya uyan bir metin hazır gelir, düzeltip e-posta programında açarsın.
              {email && ` Son yazdığın adres: ${email}`}
            </p>
            <div className="row">
              <Button icon="mail" onClick={() => setWriting(true)}>
                İletiyi hazırla
              </Button>
            </div>
          </Section>
          <TextField
            label="İlanın adresi"
            type="url"
            defaultValue={url}
            onChange={(event) => save({ url: event.target.value.trim() })}
            hint={
              isWebAddress(url) && (
                <a href={url} target="_blank" rel="noreferrer">
                  İlanı yeni sekmede aç
                </a>
              )
            }
          />
          <TextArea
            label="Notların"
            rows={5}
            placeholder="Kiminle konuştun, ne sordular, ne söz verdiler…"
            defaultValue={notes}
            onChange={(event) => save({ notes: event.target.value })}
          />
        </div>

        <div className="stack">
          <TextArea
            label="İlanın metni"
            rows={10}
            placeholder="İlan kaldırılınca elinde kalsın diye metni buraya yapıştır."
            defaultValue={ad}
            onChange={(event) => save({ ad: event.target.value })}
          />
          <Section
            title="İlan ve CV’n"
            actions={
              <ButtonLink to="/kariyer/cv" size="s">
                CV’yi aç
              </ButtonLink>
            }
          >
            <KeywordMatch ad={ad} cv={cv} />
          </Section>
        </div>
      </div>
      {writing && (
        <MailDialog application={application} cv={cv} onClose={() => setWriting(false)} />
      )}
    </article>
  );
}

export function ApplicationPage() {
  const { applicationId = '' } = useParams();
  const application = useApplication(applicationId);
  return application ? (
    <ApplicationView key={application.id} application={application} />
  ) : (
    // `NotFound` kendi sayfa başlığını getirir; burada başlık bir üstteki Kariyer sayfasınındır.
    <Empty action={<ButtonLink to="/kariyer">Başvurulara dön</ButtonLink>}>
      Böyle bir başvuru yok. Silinmiş olabilir.
    </Empty>
  );
}

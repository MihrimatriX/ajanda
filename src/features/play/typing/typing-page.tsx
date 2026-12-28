/**
 * `/mola/yazma-hizi`: bir metni yazdırıp hızı ve en çok karıştırılan harfleri gösterir.
 *
 * Yazılan, görünmez ama gerçek bir `<textarea>`ya gider. Tuşları tek tek dinlemek daha kısa olurdu;
 * telefon klavyesinde ve bileşik harflerde (â) tuş olayı hangi harfin yazıldığını söylemez.
 */
import { useEffect, useEffectEvent, useRef, useState, type ClipboardEvent } from 'react';
import { GamePage, Score } from '@/features/play/game-page';
import type { Play } from '@/db/schema';
import { formatDay } from '@/lib/dates';
import { focusOnMount } from '@/lib/focus';
import { formatNumber } from '@/lib/numbers';
import { Button } from '@/ui/button';
import { Columns } from '@/ui/charts/columns';
import { Segmented, SelectField } from '@/ui/field';
import { Section } from '@/ui/page';
import { addPlay, statsOf, usePlays } from '../plays';
import { useSound } from '../use-sound';
import { isComplete, marksOf, measure, newTyping, type, type Result } from './measure';
import { buildTarget, texts } from './texts';
import styles from './typing-page.module.css';

type Length = '30' | '60' | 'all';
const lengths = [
  { value: '30', label: '30 sn' },
  { value: '60', label: '60 sn' },
  { value: 'all', label: 'Bütün metin' },
] as const;
/** Süreli yazıda hazırlanan metin; saniyede 20 harfe, yani en hızlı yazana da yeter. */
const LETTERS_PER_SECOND = 20;
/** Bundan kısa deneme bir hız göstermez, kaydedilmez. */
const SHORTEST = 10;
/** Grafikte görünen son deneme sayısı. */
const SHOWN = 12;

const targetFor = (length: Length, textId: string) =>
  buildTarget(textId, length === 'all' ? 0 : Number(length) * LETTERS_PER_SECOND);

const seconds = (ms: number) => Math.round(ms / 1000);

/** Kutuda görünen satır; typing-page.module.css'teki `.text` yüksekliğiyle aynı olmalı. */
const VISIBLE_LINES = 5;
/** Sıradaki harfi ikinci satırda tutar: metin satır satır yukarı kayar, yazılan satır da görünür kalır. */
const keepInView = (letter: HTMLElement | null) => {
  const box = letter?.parentElement;
  const line = (box?.clientHeight ?? 0) / VISIBLE_LINES;
  if (letter && box && line > 0)
    box.scrollTop = Math.max(0, Math.floor(letter.offsetTop / line) - 1) * line;
};

/** Tek deneme. Süre ilk harfle başlar; yeni deneme `key` ile yeni bileşendir. */
function Run({
  target,
  limit,
  focusFirst,
  onDone,
  onRestart,
}: {
  target: string;
  /** Milisaniye; bütün metin yazılacaksa `null`. */
  limit: number | null;
  /** Bir düğmeyle başlatıldıysa alan hazır gelir; sayfa açılırken klavye kendiliğinden çıkmaz. */
  focusFirst: boolean;
  onDone: (result: Result, ms: number) => void;
  onRestart: () => void;
}) {
  const [typing, setTyping] = useState(() => newTyping(target));
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [focused, setFocused] = useState(false);
  const [refused, setRefused] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  // Süre dolması ile son harf aynı ana denk gelirse sonuç bir kez yazılsın.
  const done = useRef(false);
  // Bileşik harf oluşuyor mu: `^` basıldı, `a` bekleniyor.
  const composing = useRef(false);

  useEffect(() => {
    if (focusFirst) field.current?.focus();
  }, [focusFirst]);

  const finish = (last: typeof typing, ms: number) => {
    if (done.current) return;
    done.current = true;
    onDone(measure(last, ms), ms);
  };

  const onType = (value: string) => {
    const next = type(typing, value, composing.current);
    const now = performance.now();
    if (startedAt === null && next.typed) setStartedAt(now);
    setTyping(next);
    setRefused(false);
    if (isComplete(next)) finish(next, now - (startedAt ?? now));
  };

  const onTick = useEffectEvent((ms: number) => {
    if (limit !== null && ms >= limit) finish(typing, limit);
    else setElapsed(ms);
  });
  useEffect(() => {
    if (startedAt === null) return undefined;
    const id = setInterval(() => onTick(performance.now() - startedAt), 100);
    return () => clearInterval(id);
  }, [startedAt]);

  const refuse = (event: ClipboardEvent) => {
    event.preventDefault();
    setRefused(true);
  };

  const running = startedAt !== null;
  const status = refused
    ? 'Yapıştırma burada kapalı: hızını ölçmek için metni yazman gerekir.'
    : running
      ? focused
        ? 'Yazıyorsun.'
        : 'Süre işliyor. Sürdürmek için metne bas.'
      : focused
        ? 'Hazır. Süre ilk harfle başlar.'
        : 'Metne bas ya da düğmeyi kullan, sonra gördüğünü yaz.';

  return (
    <>
      <p className={styles.time} role="timer">
        <span className="numeral">
          {limit === null ? seconds(elapsed) : Math.ceil((limit - elapsed) / 1000)}
        </span>{' '}
        saniye{limit !== null && ' kaldı'}
      </p>
      <div className={styles.paper}>
        {/* İşaretli harfler ekran okuyucuda kelimeyi böler; ona metnin düz hâli okunur. */}
        <p className="sr-only">{target}</p>
        <p aria-hidden="true" className={styles.text}>
          {marksOf(typing).map(({ at, mark, text }) => (
            <span
              key={`${mark}-${at}`}
              data-mark={mark}
              ref={mark === 'current' ? keepInView : undefined}
            >
              {text}
            </span>
          ))}
        </p>
        <textarea
          ref={field}
          aria-label="Metni buraya yaz"
          // Telefon klavyesi düzeltirse ölçülen kullanıcının hızı olmaz.
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onChange={(event) => onType(event.target.value)}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={(event) => {
            composing.current = false;
            onType(event.currentTarget.value);
          }}
          onPaste={refuse}
          onDrop={(event) => {
            event.preventDefault();
            setRefused(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault();
          }}
          // İmleç görünmediği için hep sonda kalır; metnin ortasına basmak araya yazdırmasın.
          onSelect={({ currentTarget }) => {
            const end = currentTarget.value.length;
            if (!composing.current && currentTarget.selectionStart !== end)
              currentTarget.setSelectionRange(end, end);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </div>
      <p role="status">{status}</p>
      <div className={styles.actions}>
        {running ? (
          <Button icon="reset" onClick={onRestart}>
            Baştan başla
          </Button>
        ) : (
          !focused && (
            <Button variant="primary" icon="play" onClick={() => field.current?.focus()}>
              Yazmaya başla
            </Button>
          )
        )}
      </div>
    </>
  );
}

function Outcome({
  result: { wpm, accuracy, correct, strokes, confused },
  ms,
  record,
  onAgain,
}: {
  result: Result;
  ms: number;
  /** Önceki denemelerin hepsinden hızlı. */
  record: boolean;
  onAgain: () => void;
}) {
  return (
    <div className="stack">
      {/* Odak başlığa gelir, düğmeye değil: süre dolduğunda hâlâ yazan parmak onu bastırmasın. */}
      <h2 className={styles.result} tabIndex={-1} ref={focusOnMount}>
        <span className="numeral">{wpm}</span> <span>kelime/dakika</span>
      </h2>
      <p role="status">
        {strokes < SHORTEST
          ? 'Ölçmeye yetecek kadar yazılmadı, sonuç kaydedilmedi.'
          : `Doğruluk %${accuracy}. ${seconds(ms)} saniyede ${formatNumber(correct)} doğru harf.${record ? ' Yeni en iyi sonucun.' : ''}`}
      </p>
      {confused.length > 0 && (
        <Section title="En çok karıştırdıkların">
          <ul className={styles.confused}>
            {confused.map(({ letter, count }) => (
              <li key={letter}>
                <span className="numeral">{letter === ' ' ? 'boşluk' : letter}</span>
                <span className="small muted">{count} kez</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <div className="row">
        <Button variant="primary" onClick={onAgain}>
          Yeniden yaz
        </Button>
      </div>
    </div>
  );
}

/** Son denemeler. İki sütun bir gidişat göstermez; üçüncü denemeyle görünür. */
function Progress({ plays }: { plays: readonly Play[] }) {
  if (plays.length < 3) return null;
  const from = Math.max(0, plays.length - SHOWN);
  return (
    <Section title="Son denemeler">
      <Columns
        title="Son denemelerin hızı"
        series={[{ name: 'Kelime/dakika', color: 'var(--accent)' }]}
        format={(value) => `${formatNumber(value)} kelime/dk`}
        formatTick={formatNumber}
        data={plays.slice(from).map(({ day, score }, i) => ({
          tick: String(from + i + 1),
          label: `${from + i + 1}. deneme, ${formatDay(day, 'short')}`,
          values: [score ?? 0],
        }))}
      />
    </Section>
  );
}

export function TypingPage() {
  const plays = usePlays('typing');
  const sound = useSound();
  const [length, setLength] = useState<Length>('30');
  const [textId, setTextId] = useState('');
  // Metin denemenin başında bir kez seçilir. `id` her denemede artar, yazı alanını tazeler.
  const [run, setRun] = useState(() => ({ id: 0, target: targetFor('30', ''), focus: false }));
  const [outcome, setOutcome] = useState<{ result: Result; ms: number; record: boolean } | null>(
    null,
  );

  const start = (target: string, focus: boolean) => {
    setOutcome(null);
    setRun({ id: run.id + 1, target, focus });
  };

  return (
    <GamePage
      width="narrow"
      title="Yazma hızı"
      sound
      help={
        <>
          <p>
            Beş doğru karakter bir kelime sayılır. Yanlışı silip düzeltebilirsin: hızın düşmez, ama
            ilk basışın yanlış olduğu için doğruluk azalır.
          </p>
          <p>
            Yanlış yazdığın harf kırmızı ve altı dalgalı çizilir, sıradaki harf dolu kutudadır.
            Büyük ve küçük harf, I ile İ ayrı sayılır.
          </p>
        </>
      }
    >
      <div className={styles.page}>
        <div className={styles.settings}>
          <Segmented
            label="Süre"
            hideLabel={false}
            options={lengths}
            value={length}
            onChange={(value) => {
              setLength(value);
              start(targetFor(value, textId), false);
            }}
          />
          <SelectField
            label="Metin"
            value={textId}
            onChange={(event) => {
              setTextId(event.target.value);
              start(targetFor(length, event.target.value), false);
            }}
          >
            <option value="">Rastgele</option>
            {(
              [
                ['Konular', 'topics'],
                ['Harf çalışmaları', 'letters'],
              ] as const
            ).map(([label, group]) => (
              <optgroup key={group} label={label}>
                {texts
                  .filter((text) => text.group === group)
                  .map(({ id, title }) => (
                    <option key={id} value={id}>
                      {title}
                    </option>
                  ))}
              </optgroup>
            ))}
          </SelectField>
        </div>
        {outcome ? (
          <Outcome {...outcome} onAgain={() => start(targetFor(length, textId), true)} />
        ) : (
          <Run
            key={run.id}
            target={run.target}
            limit={length === 'all' ? null : Number(length) * 1000}
            focusFirst={run.focus}
            onRestart={() => start(run.target, true)}
            onDone={(result, ms) => {
              const enough = result.strokes >= SHORTEST;
              const { best } = statsOf(plays);
              const record = enough && best !== null && result.wpm > best;
              setOutcome({ result, ms, record });
              sound(record ? 'win' : 'move');
              if (enough)
                void addPlay('typing', {
                  score: result.wpm,
                  detail: `%${result.accuracy} doğruluk`,
                });
            }}
          />
        )}
        <Progress plays={plays} />
        <Score game="typing" kind="score" />
      </div>
    </GamePage>
  );
}

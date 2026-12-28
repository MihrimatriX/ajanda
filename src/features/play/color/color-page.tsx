/**
 * `/mola/renk`: on soruluk renk oyunu. Koddan rengi ya da renkten kodu buldurur; ikinci yön, renkleri
 * ayırmakta zorlananlar içindir. Sonuç, son soru cevaplanınca yazılır, “Sonucu gör”e basılınca değil.
 */
import { useState } from 'react';
import { GamePage, Keys, Score } from '@/features/play/game-page';
import { addPlay } from '@/features/play/plays';
import { useSound } from '@/features/play/use-sound';
import { focusOnMount } from '@/lib/focus';
import { Button } from '@/ui/button';
import { Segmented } from '@/ui/field';
import { Section } from '@/ui/page';
import {
  codeOf,
  cssOf,
  levels,
  makeGame,
  QUESTION_COUNT,
  type Format,
  type Level,
  type Question,
} from './engine';
import { QuestionView, type Mode } from './question-view';
import styles from './color.module.css';

interface Settings {
  level: Level;
  mode: Mode;
  format: Format;
}

interface Game {
  questions: readonly Question[];
  /** Her soruda seçilen seçeneğin sırası. */
  answers: readonly number[];
  /** Ekrandaki soru; hepsi bitince soru sayısına eşittir. */
  index: number;
}

const scoreOf = ({ questions, answers }: Game): number =>
  answers.filter((chosen, i) => questions[i]?.answer === chosen).length;

const codeHint: Readonly<Record<Format, string>> = {
  hex: 'Kodda ikişer haneli üç sayı var: kırmızı, yeşil, mavi. 00 o ışıktan hiç yok, FF sonuna kadar açık demek.',
  rgb: 'Üç sayı sırayla kırmızı, yeşil ve mavi ışığı söyler. 0 hiç yok, 255 sonuna kadar açık demek.',
};

const help = (
  <>
    <p>
      Her soruda birbirine benzeyen birkaç renk vardır, zor düzeyde daha da benzerler. On soruda kaç
      doğru yaptığın yazılır; yarıda bırakılan oyun sayılmaz.
    </p>
    <p>
      Üç ışık da yüksekse renk beyaza, üçü de düşükse siyaha yaklaşır. Üçü birbirine yakınsa renk
      gridir; biri öne çıktıkça canlanır.
    </p>
    <Keys
      items={[
        ['1 ile 6 arası', 'Seçenek seçer'],
        ['Enter', 'Sonraki soru'],
      ]}
    />
  </>
);

function SettingsForm({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (settings: Settings) => void;
}) {
  const { level, mode, format } = settings;
  return (
    <div className={styles.settings}>
      <div className={styles.setting}>
        <Segmented
          label="Düzey"
          hideLabel={false}
          value={level}
          onChange={(level) => onChange({ ...settings, level })}
          options={[
            { value: 'easy', label: levels.easy.label },
            { value: 'medium', label: levels.medium.label },
            { value: 'hard', label: levels.hard.label },
          ]}
        />
        <p className="small muted">{levels[level].about}</p>
      </div>
      <div className={styles.setting}>
        <Segmented
          label="Yön"
          hideLabel={false}
          value={mode}
          onChange={(mode) => onChange({ ...settings, mode })}
          options={[
            { value: 'toColor', label: 'Koddan renge' },
            { value: 'toCode', label: 'Renkten koda' },
          ]}
        />
        <p className="small muted">
          Renkleri ayırmakta zorlanıyorsan “Renkten koda”yı seç: tek renge bakar, yazılar arasından
          seçersin.
        </p>
      </div>
      <div className={styles.setting}>
        <Segmented
          label="Kod türü"
          hideLabel={false}
          value={format}
          onChange={(format) => onChange({ ...settings, format })}
          options={[
            { value: 'hex', label: 'HEX' },
            { value: 'rgb', label: 'RGB' },
          ]}
        />
        <p className="small muted">{codeHint[format]}</p>
      </div>
    </div>
  );
}

function Missed({ game, format }: { game: Game; format: Format }) {
  const missed = game.questions.flatMap(({ options, answer }, i) => {
    const [right, chosen] = [options[answer], options[game.answers[i] ?? answer]];
    return right && chosen && right !== chosen ? [{ right, chosen }] : [];
  });
  if (missed.length === 0) return null;
  return (
    <Section title="Kaçırdıkların">
      <ul className={styles.missed}>
        {missed.map(({ right, chosen }) => (
          <li key={codeOf(right, 'hex')}>
            {[
              { label: 'Doğrusu', rgb: right },
              { label: 'Seçtiğin', rgb: chosen },
            ].map(({ label, rgb }) => (
              <div key={label}>
                <span className={styles.chip} style={{ backgroundColor: cssOf(rgb) }} />
                <span>
                  <span className="small muted">{label}</span>
                  <span className="tabular">{codeOf(rgb, format)}</span>
                </span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function ColorPage() {
  const [settings, setSettings] = useState<Settings>({
    level: 'easy',
    mode: 'toColor',
    format: 'hex',
  });
  const [game, setGame] = useState<Game | null>(null);
  const sound = useSound();
  const { level, mode, format } = settings;

  const start = () => setGame({ questions: makeGame(level), answers: [], index: 0 });
  const question = game?.questions[game.index];

  const choose = (option: number) => {
    if (!game || !question) return;
    const next = { ...game, answers: [...game.answers, option] };
    setGame(next);
    if (next.answers.length < QUESTION_COUNT) {
      sound(option === question.answer ? 'move' : 'hit');
      return;
    }
    sound('win');
    void addPlay('color', { score: scoreOf(next), detail: levels[level].label });
  };

  return (
    <GamePage width="narrow" title="Renk bulma" sound help={help}>
      {game && question ? (
        <div className={styles.game}>
          <div className={styles.progress}>
            <p className="muted tabular">
              Soru {game.index + 1}, toplam {QUESTION_COUNT}. {scoreOf(game)} doğru.
            </p>
            <Button variant="quiet" onClick={() => setGame(null)}>
              Oyunu bırak
            </Button>
          </div>
          <QuestionView
            key={game.index}
            question={question}
            mode={mode}
            format={format}
            chosen={game.answers[game.index]}
            last={game.index === QUESTION_COUNT - 1}
            onChoose={choose}
            onNext={() => setGame({ ...game, index: game.index + 1 })}
          />
        </div>
      ) : (
        <div className={styles.game}>
          {game && (
            <>
              <h2 className={styles.result} tabIndex={-1} ref={focusOnMount}>
                <span className="numeral">{scoreOf(game)}</span>
                <span>
                  {QUESTION_COUNT} soruda {scoreOf(game)} doğru
                </span>
              </h2>
              <div className="row">
                <Button variant="primary" onClick={start}>
                  Yeni oyun
                </Button>
              </div>
              <Missed game={game} format={format} />
            </>
          )}
          {game ? (
            <Section title="Sonraki oyun">
              <SettingsForm settings={settings} onChange={setSettings} />
            </Section>
          ) : (
            <>
              <SettingsForm settings={settings} onChange={setSettings} />
              <div className="row">
                <Button variant="primary" onClick={start}>
                  Başla
                </Button>
                <span className="muted">On soru, süre yok.</span>
              </div>
            </>
          )}
          <Score game="color" kind="score" format={(score) => `${score}/${QUESTION_COUNT}`} />
        </div>
      )}
    </GamePage>
  );
}

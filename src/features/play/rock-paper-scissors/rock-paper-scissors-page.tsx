/**
 * `/mola/tas-kagit-makas`: üç ya da beş alanın kazandığı maçlar. Kayda el değil, biten maç yazılır.
 * Rakibin hamlesi düğmeye basınca, yalnız önceki hamlelerine bakılarak seçilir; Tahminci o anki
 * seçimini göremez.
 */
import { useEffect, useEffectEvent, useState } from 'react';
import { GamePage, Keys, Score } from '@/features/play/game-page';
import { addPlay } from '@/features/play/plays';
import { useSound } from '@/features/play/use-sound';
import { lower } from '@/lib/text';
import { Button } from '@/ui/button';
import { Segmented } from '@/ui/field';
import { Drawing } from './drawing';
import { moves, playRound, resultOf, rivalMove, scoreOf, type Match, type Move } from './engine';
import { moveKeys, moveLabels, rivalOf, rivals, runningScores, stateLine } from './labels';
import styles from './rock-paper-scissors.module.css';

const help = (
  <>
    <p>
      Taş makası kırar, makas kâğıdı keser, kâğıt taşı sarar. İkiniz aynı şeyi seçerseniz el
      sayılmaz. Seçtiğin sayıda eli önce alan maçı kazanır.
    </p>
    <p>
      Tahminci, bu sayfayı açtığından beri oynadığın hamlelerden öğrenir; sayfadan çıkınca unutur.
      Alışkanlığını bozarsan yanılır.
    </p>
    <Keys
      items={[
        ['T, K, M', 'Taş, kâğıt, makas'],
        ['1, 2, 3', 'Aynı sırayla'],
        ['Y', 'Maç bitince yeni maç'],
      ]}
    />
  </>
);

function Side({ name, score, move }: { name: string; score: number; move: Move | undefined }) {
  return (
    <div>
      <p className={styles.score}>
        <span>{name}</span>
        <span className="numeral">{score}</span>
      </p>
      <div className={styles.drawing}>
        {move ? (
          <>
            <Drawing move={move} />
            <span className="sr-only">{moveLabels[move]}</span>
          </>
        ) : (
          <span className="numeral" aria-hidden="true">
            ?
          </span>
        )}
      </div>
    </div>
  );
}

export function RockPaperScissorsPage() {
  const [match, setMatch] = useState<Match>({
    rival: 'chance',
    target: 3,
    rounds: [],
    memory: [],
  });
  const sound = useSound();
  const { rival, rounds, target } = match;
  const result = resultOf(match);
  const { mine, theirs } = scoreOf(match);
  const last = rounds.at(-1);
  const scores = runningScores(rounds);

  const restart = (change: Partial<Pick<Match, 'rival' | 'target'>> = {}) =>
    setMatch({ ...match, ...change, rounds: [] });

  const choose = (move: Move) => {
    if (result) return;
    const next = playRound(match, move, rivalMove(rival, match.memory));
    setMatch(next);
    const outcome = resultOf(next);
    sound(outcome ?? (next.rounds.at(-1)?.outcome === 'loss' ? 'hit' : 'move'));
    if (outcome) {
      const score = scoreOf(next);
      void addPlay('rockPaperScissors', {
        outcome,
        detail: `${rivalOf(rival).label}, ${score.mine}-${score.theirs}`,
      });
    }
  };

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    // Radyoda (rakip ve maç seçimi) harfin işi yok; yalnız yazı yazılan alanlar ayrı tutulur.
    const { target } = event;
    if (target instanceof Element && target.closest('input:not([type="radio"]), textarea, select'))
      return;
    const key = lower(event.key);
    const move = moveKeys[key];
    if (move) choose(move);
    if (key === 'y' && result) restart();
  });
  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <GamePage title="Taş, kâğıt, makas" sound help={help}>
      <div className={styles.table}>
        <div className={styles.match}>
          <p role="status" className={styles.state}>
            <span>
              {/* Aynı sonuç üst üste gelirse söz değişmez, okunmazdı; el numarası onu değiştirir. */}
              {rounds.length > 0 && <span className="sr-only">{rounds.length}. el. </span>}
              {stateLine(match)}
            </span>
          </p>
          {/* `key`: her elde çizimler yeniden konur, aynı hamle üst üste gelince de fark edilir. */}
          <div key={rounds.length} className={styles.arena}>
            <Side name="Sen" score={mine} move={last?.mine} />
            <Side name={rivalOf(rival).label} score={theirs} move={last?.theirs} />
          </div>
          <div role="group" aria-label="Hamlen" className={styles.moves}>
            {moves.map((move) => (
              <button
                key={move}
                type="button"
                // `disabled` olsaydı maçı bitiren basıştan sonra odak kaybolurdu.
                aria-disabled={result !== null}
                onClick={() => choose(move)}
              >
                <Drawing move={move} size={44} />
                <span>{moveLabels[move]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className={styles.controls}>
          <div className="row">
            <Button variant={result ? 'primary' : 'plain'} onClick={() => restart()}>
              Yeni maç
            </Button>
          </div>
          {rounds.length > 0 && (
            <section aria-label="Bu maçın elleri" className={styles.history}>
              <p className="small muted">Eller: üstte sen, altta rakip</p>
              <ol>
                {rounds.map((round, i) => (
                  // Eller yalnız sona eklenir; sıra numarası kalıcı bir anahtardır.
                  // oxlint-disable-next-line react/no-array-index-key
                  <li key={i}>
                    <span className="sr-only">
                      {moveLabels[round.mine]}, rakip {moveLabels[round.theirs]}. Skor
                    </span>
                    <Drawing move={round.mine} size={26} />
                    <Drawing move={round.theirs} size={26} />
                    <span className="small tabular">{scores[i]}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <div className={styles.settings}>
            <div className={styles.rival}>
              <Segmented
                label="Rakip"
                hideLabel={false}
                value={rival}
                onChange={(rival) => restart({ rival })}
                options={rivals}
              />
              <p className="small muted">{rivalOf(rival).about}</p>
            </div>
            <Segmented
              label="Maçı kazanmak için"
              hideLabel={false}
              value={String(target)}
              onChange={(value) => restart({ target: Number(value) })}
              options={[
                { value: '3', label: '3 el' },
                { value: '5', label: '5 el' },
              ]}
            />
            <p className="small muted">Seçimi değiştirince yeni maç başlar.</p>
          </div>
          <Score game="rockPaperScissors" kind="match" />
        </div>
      </div>
    </GamePage>
  );
}

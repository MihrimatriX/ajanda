/**
 * `/mola/xox`: bilgisayara karşı ya da aynı cihazda iki kişilik XOX. Bilgisayarın cevabı senin
 * hamlenle aynı anda hesaplanır, yalnız çizimi biraz gecikir; böylece “bilgisayar düşünüyor” diye
 * ayrı bir durum ve onun sırasında basılan kareler sorunu yoktur.
 */
import { useState } from 'react';
import { GamePage, Keys, Score } from '@/features/play/game-page';
import { addPlay } from '@/features/play/plays';
import { useSound } from '@/features/play/use-sound';
import { Button } from '@/ui/button';
import { Segmented } from '@/ui/field';
import { BoardView } from './board-view';
import {
  boardOf,
  canUndo,
  isOver,
  newGame,
  play,
  reply,
  undo,
  winOf,
  type GameState,
} from './engine';
import { lastMoveLine, levelOf, levels, stateLine } from './labels';
import styles from './tic-tac-toe.module.css';

const help = (
  <>
    <p>
      Sırayla birer kareyi doldurursunuz. Kendi işaretinden üçünü yatay, dikey ya da çapraz yan yana
      getiren kazanır.
    </p>
    <Keys
      items={[
        ['Ok tuşları', 'Karelerde gezinir'],
        ['Enter, boşluk', 'Kareye oynar'],
      ]}
    />
  </>
);

export function TicTacToePage() {
  const [state, setState] = useState<GameState>({
    mode: 'computer',
    level: 'medium',
    starter: 'X',
    moves: [],
  });
  const sound = useSound();
  const { mode, level, starter } = state;
  const board = boardOf(state);
  const last = state.moves.at(-1);
  const over = isOver(board);
  const againstComputer = mode === 'computer';

  const restart = (change: Partial<Pick<GameState, 'mode' | 'level' | 'starter'>> = {}) =>
    setState(newGame({ mode, level, starter, ...change }));

  const onPlay = (cell: number) => {
    const played = play(state, cell);
    if (played === state) return;
    const next = reply(played);
    setState(next);
    const nextBoard = boardOf(next);
    if (!isOver(nextBoard)) {
      sound('move');
      return;
    }
    const winner = winOf(nextBoard)?.mark;
    const outcome = !winner ? 'draw' : winner === 'X' || !againstComputer ? 'win' : 'loss';
    sound(outcome);
    if (againstComputer) void addPlay('ticTacToe', { outcome, detail: levelOf(level).label });
  };

  return (
    <GamePage title="XOX" sound help={help}>
      <div className={styles.table}>
        <p role="status" className={styles.state}>
          <span className="sr-only">{lastMoveLine(state)}</span>
          {stateLine(state)}
        </p>
        <BoardView
          board={board}
          reply={againstComputer && last !== undefined && board[last] === 'O' ? last : null}
          onPlay={onPlay}
        />
        <div className={styles.controls}>
          <div className="row">
            <Button variant={over ? 'primary' : 'plain'} onClick={() => restart()}>
              Yeni oyun
            </Button>
            <Button
              variant="quiet"
              icon="undo"
              disabled={!canUndo(state)}
              onClick={() => setState(undo(state))}
            >
              Hamleyi geri al
            </Button>
          </div>
          <div className={styles.settings}>
            <Segmented
              label="Rakip"
              hideLabel={false}
              value={mode}
              onChange={(mode) => restart({ mode })}
              options={[
                { value: 'computer', label: 'Bilgisayar' },
                { value: 'friend', label: 'İki kişi' },
              ]}
            />
            {againstComputer && (
              <div className={styles.level}>
                <Segmented
                  label="Düzey"
                  hideLabel={false}
                  value={level}
                  onChange={(level) => restart({ level })}
                  options={levels}
                />
                <p className="small muted">{levelOf(level).about}</p>
              </div>
            )}
            <Segmented
              label="Kim başlasın"
              hideLabel={false}
              value={starter}
              onChange={(starter) => restart({ starter })}
              options={
                againstComputer
                  ? [
                      { value: 'X', label: 'Ben' },
                      { value: 'O', label: 'Bilgisayar' },
                    ]
                  : [
                      { value: 'X', label: 'X' },
                      { value: 'O', label: 'O' },
                    ]
              }
            />
            <p className="small muted">
              {againstComputer
                ? 'Seçimi değiştirince yeni oyun başlar.'
                : 'Bu cihazda sırayla oynarsınız; sonuç tutulmaz. Seçimi değiştirince yeni oyun başlar.'}
            </p>
          </div>
          {againstComputer && <Score game="ticTacToe" kind="match" />}
        </div>
      </div>
    </GamePage>
  );
}

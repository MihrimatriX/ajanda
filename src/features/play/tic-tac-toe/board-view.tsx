/**
 * XOX tahtası. Ekran okuyucuda `grid`dir: Tab ile tek durak, içinde ok tuşlarıyla gezilir. Kareler
 * gerçek düğme; dolu kare `disabled` olmaz, yoksa odak orada kaybolur ve ne olduğu okunamazdı.
 */
import { useState, type KeyboardEvent } from 'react';
import { emptyCells, SIZE, winOf, type Board } from './engine';
import { cellName } from './labels';
import { rules, strokesOf, winStroke } from './strokes';
import styles from './tic-tac-toe.module.css';

const steps: Readonly<Record<string, readonly [row: number, column: number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

const rows = [0, 1, 2] as const;

export function BoardView({
  board,
  reply,
  onPlay,
}: {
  board: Board;
  /** Bilgisayarın az önce oynadığı kare; kendi hamlenin ardından, biraz sonra çizilir. */
  reply: number | null;
  onPlay: (cell: number) => void;
}) {
  // Tahtaya Tab ile girince ortadan başlanır; sonra son durulan kare hatırlanır.
  const [current, setCurrent] = useState(4);
  const win = winOf(board);
  const over = win !== null || emptyCells(board).length === 0;

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = steps[event.key];
    if (!step || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    const row = Math.floor(current / SIZE) + step[0];
    const column = (current % SIZE) + step[1];
    if (row < 0 || row >= SIZE || column < 0 || column >= SIZE) return;
    const buttons = event.currentTarget.closest('[role="grid"]')?.querySelectorAll('button');
    buttons?.[row * SIZE + column]?.focus();
  };

  return (
    <div className={styles.board} data-over={over}>
      <svg className={styles.rules} viewBox="0 0 300 300" aria-hidden="true">
        {rules.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
      <div role="grid" aria-label="Oyun tahtası" className={styles.cells}>
        {rows.map((row) => (
          <div key={row} role="row">
            {rows.map((column) => {
              const cell = row * SIZE + column;
              const mark = board[cell];
              return (
                <div key={cell} role="gridcell">
                  <button
                    type="button"
                    aria-label={cellName(board, cell)}
                    aria-disabled={over || mark !== null}
                    tabIndex={cell === current ? 0 : -1}
                    onFocus={() => setCurrent(cell)}
                    onKeyDown={onKeyDown}
                    onClick={() => onPlay(cell)}
                  >
                    {mark && (
                      <svg
                        viewBox="0 0 100 100"
                        aria-hidden="true"
                        data-mark={mark}
                        data-late={cell === reply}
                      >
                        {strokesOf(mark, cell).map((d) => (
                          <path key={d} d={d} pathLength={1} />
                        ))}
                      </svg>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {win && (
        <svg className={styles.win} viewBox="0 0 300 300" aria-hidden="true">
          <path d={winStroke(win)} pathLength={1} />
        </svg>
      )}
    </div>
  );
}

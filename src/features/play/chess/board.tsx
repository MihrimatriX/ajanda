/**
 * Satranç tahtası: 64 düğmelik ızgara. Tab ile tek durak, içinde ok tuşlarıyla gezilir; siyahla
 * oynarken tahta döner ve ok tuşları yine ekrandaki yöne gider.
 */
import { useState, type KeyboardEvent } from 'react';
import { squareLabel } from './describe';
import type { Color, Game, Square } from './game';
import { PieceShape } from './piece';
import styles from './board.module.css';

const files = [...'abcdefgh'];
const ranks = [...'87654321'];

const arrows: Partial<Record<string, readonly [columns: number, rows: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function Board({
  game,
  side,
  selected,
  onPick,
  onCancel,
}: {
  game: Game;
  /** Altta duran taraf. */
  side: Color;
  selected: Square | null;
  onPick: (square: Square) => void;
  onCancel: () => void;
}) {
  // Tab bu kareye gelir; ilk durak, çoğu oyunun açıldığı şah piyonudur.
  const [current, setCurrent] = useState<string | null>(null);
  const columns = side === 'w' ? files : files.toReversed();
  const rows = side === 'w' ? ranks : ranks.toReversed();
  const stop = current ?? (side === 'w' ? 'e2' : 'e7');
  const targets = (selected && game.targets.get(selected)) || [];

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') onCancel();
    const step = arrows[event.key];
    if (!step || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    const column = columns[columns.indexOf(stop[0] ?? '') + step[0]];
    const row = rows[rows.indexOf(stop[1] ?? '') + step[1]];
    if (column && row)
      event.currentTarget.querySelector<HTMLElement>(`[data-square="${column}${row}"]`)?.focus();
  };

  return (
    // Tuşlar odaktaki karelerden gelir; ızgaranın kendisi odak almaz.
    // oxlint-disable-next-line jsx-a11y/interactive-supports-focus
    <div role="grid" aria-label="Satranç tahtası" className={styles.board} onKeyDown={onKeyDown}>
      {rows.map((rank, y) => (
        <div key={rank} role="row">
          {columns.map((file, x) => {
            const square = `${file}${rank}` as Square;
            const piece = game.pieces.get(square);
            const target = targets.find(({ to }) => to === square);
            const checked = game.check === square;
            return (
              <div
                key={file}
                role="gridcell"
                aria-selected={selected === square || undefined}
                data-shade={(files.indexOf(file) + Number(rank)) % 2 === 1 ? 'dark' : 'light'}
              >
                <button
                  type="button"
                  data-square={square}
                  data-last={square === game.last?.from || square === game.last?.to || undefined}
                  data-target={target && (piece ? 'capture' : 'move')}
                  data-check={checked || undefined}
                  tabIndex={square === stop ? 0 : -1}
                  aria-label={squareLabel({
                    square,
                    piece,
                    target,
                    selected: selected === square,
                    check: checked,
                  })}
                  onFocus={() => setCurrent(square)}
                  onClick={() => onPick(square)}
                >
                  {piece && <PieceShape piece={piece} />}
                </button>
                {x === 0 && (
                  <small aria-hidden="true" className={styles.rank}>
                    {rank}
                  </small>
                )}
                {y === 7 && (
                  <small aria-hidden="true" className={styles.file}>
                    {file}
                  </small>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

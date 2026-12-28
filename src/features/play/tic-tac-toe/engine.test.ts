import { describe, expect, it } from 'vitest';
import {
  bestCells,
  boardOf,
  canUndo,
  chooseCell,
  emptyCells,
  isOver,
  newGame,
  play,
  reply,
  turnOf,
  undo,
  winOf,
  type Board,
  type GameState,
  type Mark,
} from './engine';

const board = (text: string): Board =>
  [...text.replaceAll(' ', '')].map((mark) => (mark === '.' ? null : (mark as Mark)));

const game = (change: Partial<GameState> = {}): GameState => ({
  mode: 'friend',
  level: 'hard',
  starter: 'X',
  moves: [],
  ...change,
});

/** İnsanın her hamlesini, bilgisayarın da eşit iyi hamlelerinin hepsini dener. */
function playEveryLine(starter: Mark) {
  const seen = new Set<string>();
  const results = { X: 0, O: 0, draw: 0 };
  const visit = (cells: Board, turn: Mark) => {
    const key = turn + cells.map((mark) => mark ?? '-').join('');
    if (seen.has(key)) return;
    seen.add(key);
    if (isOver(cells)) {
      results[winOf(cells)?.mark ?? 'draw'] += 1;
      return;
    }
    const options = turn === 'O' ? bestCells(cells, 'O') : emptyCells(cells);
    for (const cell of options)
      visit(
        cells.map((mark, i) => (i === cell ? turn : mark)),
        turn === 'X' ? 'O' : 'X',
      );
  };
  visit(board('... ... ...'), starter);
  return results;
}

describe('Zor', () => {
  it.each(['X', 'O'] as const)('%s başlarken bütün olası oyunlarda hiç kaybetmez', (starter) => {
    const results = playEveryLine(starter);
    expect(results.X).toBe(0);
    expect(results.O).toBeGreaterThan(0);
    expect(results.draw).toBeGreaterThan(0);
  });

  it('kazanabiliyorsa oyunu uzatmaz', () => {
    expect(bestCells(board('OO. XX. ...'), 'O')).toEqual([2]);
  });

  it('eşit iyi hamlelerden hangisini alacağını verilen sayı belirler', () => {
    const empty = board('... ... ...');
    const best = bestCells(empty, 'O');
    expect(best.length).toBeGreaterThan(1);
    expect(chooseCell(empty, 'O', 'hard', () => best.length - 1)).toBe(best.at(-1));
  });
});

describe('Kolay ve Orta', () => {
  const threat = board('XX. .O. ...');

  it('Orta, kazanan hamleyi kapatmaya yeğler; kazanamıyorsa kapatır', () => {
    expect(chooseCell(board('XX. OO. X..'), 'O', 'medium', () => 0)).toBe(5);
    expect(chooseCell(threat, 'O', 'medium', () => 0)).toBe(2);
  });

  it('Kolay çoğu kez rastgele oynar, tehdidi kaçırabilir', () => {
    // İlk sayı “rastgele mi”, ikincisi hangi boş kare.
    const from = (numbers: number[]) => () => numbers.shift()!;
    expect(chooseCell(threat, 'O', 'easy', from([0, 1]))).toBe(3);
    expect(chooseCell(threat, 'O', 'easy', from([3, 0]))).toBe(2);
  });
});

describe('oyun', () => {
  it('sıra başlayana göre döner, dolu kareye oynanmaz', () => {
    const one = play(game({ starter: 'O' }), 4);
    expect(boardOf(one)[4]).toBe('O');
    expect(turnOf(one)).toBe('X');
    expect(play(one, 4)).toBe(one);
  });

  it('üçlü tamamlanınca oyun biter ve hamle alınmaz', () => {
    const won = [0, 3, 1, 4, 2].reduce(play, game());
    expect(winOf(boardOf(won))).toEqual({ mark: 'X', line: [0, 1, 2] });
    expect(play(won, 8)).toBe(won);
  });

  it('kazananı olmayan dolu tahta berabere biter', () => {
    const cells = board('XOX XOO OXX');
    expect(isOver(cells)).toBe(true);
    expect(winOf(cells)).toBeNull();
  });

  it('bilgisayar başlayınca ilk hamle hazır gelir, X başlayınca beklenir', () => {
    expect(newGame({ mode: 'computer', level: 'hard', starter: 'O' }).moves).toHaveLength(1);
    expect(newGame({ mode: 'computer', level: 'hard', starter: 'X' }).moves).toHaveLength(0);
    expect(newGame({ mode: 'friend', level: 'hard', starter: 'O' }).moves).toHaveLength(0);
  });
});

describe('geri alma', () => {
  it('bilgisayara karşı onun cevabını da geri alır, onun açılışını almaz', () => {
    const opened = newGame({ mode: 'computer', level: 'hard', starter: 'O' }, () => 0);
    expect(canUndo(opened)).toBe(false);
    const cell = emptyCells(boardOf(opened))[0]!;
    const answered = reply(play(opened, cell), () => 0);
    expect(answered.moves).toHaveLength(3);
    expect(undo(answered)).toEqual(opened);
  });

  it('sonucu yazılmış oyun geri alınmaz, iki kişilik oyun alınır', () => {
    const moves = [0, 3, 1, 4, 2];
    const stored = game({ mode: 'computer', moves });
    expect(canUndo(stored)).toBe(false);
    expect(undo(stored)).toBe(stored);
    expect(undo(game({ moves })).moves).toEqual([0, 3, 1, 4]);
  });
});

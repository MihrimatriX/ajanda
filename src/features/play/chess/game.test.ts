import { describe, expect, it } from 'vitest';
import { describeEnding, describeReply, towards, turkishMove } from './describe';
import { outcomeOf, readGame, takeBack, toPgn, withMove } from './game';

const mate = ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'];

describe('Oyun', () => {
  it('hamle listesinden kurulur: sıra, son hamle, hedefler', () => {
    const game = readGame(['e4', 'd5']);
    expect(game.turn).toBe('w');
    expect(game.pieces.get('e4')).toEqual({ type: 'p', color: 'w' });
    expect(game.last).toMatchObject({ from: 'd7', to: 'd5' });
    expect(game.targets.get('e4')).toEqual([
      { to: 'e5', capture: false, promotion: false },
      { to: 'd5', capture: true, promotion: false },
    ]);
    expect(game.ending).toBeNull();
  });

  it('oynatılamayan liste oyunu baştan başlatır', () => {
    expect(readGame(['e4', 'Kh8', 'boş']).moves).toEqual([]);
    expect(readGame(['e4', 'Kh8', 'boş']).pieces.size).toBe(32);
  });

  it('kurala uymayan hamle eklenmez', () => {
    expect(withMove(['e4'], { from: 'e4', to: 'e5' })).toBeNull();
    expect(withMove(['e4'], { from: 'e7', to: 'e5' })).toEqual(['e4', 'e5']);
  });

  it('mat, pat, üç tekrar ve yetersiz taş tanınır', () => {
    const over = readGame(mate);
    expect(over.ending).toBe('mate');
    expect(over.check).toBe('e8');
    expect(over.targets.size).toBe(0);
    expect(outcomeOf('mate', over.turn, 'w')).toBe('win');
    expect(outcomeOf('mate', over.turn, 'b')).toBe('loss');
    expect(outcomeOf('stalemate', 'w', 'w')).toBe('draw');
    const dance = ['Nf3', 'Nf6', 'Ng1', 'Ng8'];
    expect(readGame([...dance, ...dance]).ending).toBe('repetition');
  });

  it('geri alma iki hamleyi birden alır, rakibin ilk hamlesine dokunmaz', () => {
    expect(takeBack(['e4', 'e5'], 'w')).toEqual([]);
    expect(takeBack(['e4'], 'w')).toEqual([]);
    expect(takeBack([], 'w')).toEqual([]);
    expect(takeBack(['e4'], 'b')).toEqual(['e4']);
    expect(takeBack(['e4', 'e5'], 'b')).toEqual(['e4']);
    expect(takeBack(['e4', 'e5', 'Nf3'], 'b')).toEqual(['e4']);
  });

  it('PGN başlıkları, hamleleri ve sonucu taşır', () => {
    const date = new Date(2026, 11, 28);
    const pgn = toPgn({ moves: mate, side: 'w' }, { opponent: 'Bilgisayar', date, outcome: 'win' });
    expect(pgn).toContain('[Date "2026.12.28"]');
    expect(pgn).toContain('[Black "Bilgisayar"]');
    expect(pgn).toMatch(/4\. Qxf7# 1-0\n$/);
    const lost = toPgn({ moves: mate, side: 'b' }, { opponent: 'X', date, outcome: 'loss' });
    expect(lost).toMatch(/1-0\n$/);
  });
});

describe('Satrancın Türkçesi', () => {
  it('ek, satırın okunuşuna uyar', () => {
    expect((['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'] as const).map(towards).join(' ')).toBe(
      'a1’e a2’ye a3’e a4’e a5’e a6’ya a7’ye a8’e',
    );
  });

  it('hamle harfleri Türkçeye çevrilir, rok olduğu gibi kalır', () => {
    expect(['Nf3', 'Kxe2', 'Rad1', 'exd8=Q+', 'O-O-O', 'bxc3'].map(turkishMove)).toEqual([
      'Af3',
      'Şxe2',
      'Kad1',
      'exd8=V+',
      'O-O-O',
      'bxc3',
    ]);
  });

  it('rakibin hamlesi ve oyunun sonu cümleyle söylenir', () => {
    expect(describeReply(readGame(['e4', 'd5', 'exd5']).last!)).toBe(
      'Rakip piyonunu d5’e oynadı, piyon aldı.',
    );
    expect(describeReply(readGame(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O']).last!)).toBe(
      'Rakip kısa rok yaptı.',
    );
    expect(describeEnding('mate', true)).toBe('Mat. Kazandın.');
    expect(describeEnding('stalemate', false)).toMatch(/Berabere\.$/);
  });
});

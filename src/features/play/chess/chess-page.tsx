/**
 * `/mola/satranc`: bilgisayara karşı satranç. Süren oyun `chess` belgesindedir; ekrandaki tahta her
 * seferinde o hamle listesinden kurulur, ayrıca tutulan bir tahta yoktur. Sayfada yalnız kaydı olmayan
 * şeyler durur: seçili kare, terfi sorusu ve az önce biten oyun.
 */
import { useEffect, useEffectEvent, useState } from 'react';
import { GamePage, Keys, Score } from '@/features/play/game-page';
import { updateDocument, useStoredDocument, writeDocument } from '@/db/db';
import { downloadText } from '@/lib/files';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Segmented } from '@/ui/field';
import { Section } from '@/ui/page';
import { useSound } from '../use-sound';
import { Board } from './board';
import { colorNames, describeEnding, describeTurn, levelNames, pieceNames } from './describe';
import { outcomeOf, readGame, takeBack, toPgn, withMove, type Ending, type Square } from './game';
import { MoveList } from './move-list';
import { PieceShape } from './piece';
import { discardGame, resignGame, saveMoves } from './saved-game';
import type { Choice, Level } from './search';
import { think } from './think';
import styles from './chess-page.module.css';

const levels = (['easy', 'medium', 'hard'] as const).map((value) => ({
  value,
  label: levelNames[value],
}));
const sides = [
  { value: 'w', label: 'Beyaz' },
  { value: 'b', label: 'Siyah' },
] as const;
const promotions = ['q', 'r', 'b', 'n'] as const;

/** Basılan düğme ekrandan kalkınca odak sayfanın başına düşmesin, tahtaya geçsin. */
const focusBoard = () =>
  document.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]')?.focus();

export function ChessPage() {
  const saved = useStoredDocument('chess');
  const { side, level } = saved;
  const play = useSound();
  // Biten oyunun hamleleri belgeden silinir; son tahta bu kopyadan görünür. Belge yeniden dolarsa
  // (bırakma geri alınınca) kopya geçersizdir.
  const [finished, setFinished] = useState<{ moves: readonly string[]; ending: Ending } | null>(
    null,
  );
  const over = saved.moves.length === 0 ? finished : null;
  const game = readGame(over?.moves ?? saved.moves);
  const ending = over?.ending ?? game.ending;
  // Siyahla oynarken ilk hamle rakibindir; düzey ve renk seçilirken kendiliğinden başlamasın.
  const [asked, setAsked] = useState(false);
  const [picked, setPicked] = useState<{ square: Square; fen: string } | null>(null);
  const [promoting, setPromoting] = useState<{ from: Square; to: Square } | null>(null);

  const running = game.moves.length > 0 || asked;
  const yours = ending === null && game.turn === side;
  const thinking = ending === null && game.turn !== side && running;
  // Seçim yalnız yapıldığı konumda geçerlidir; hamle geri alınınca ya da rakip oynayınca düşer.
  const selected = yours && picked?.fen === game.fen ? picked.square : null;

  const commit = async (choice: Choice) => {
    const moves = withMove(saved.moves, choice);
    if (!moves) return;
    const next = readGame(moves);
    setPicked(null);
    if (next.ending) {
      const outcome = outcomeOf(next.ending, next.turn, side);
      setFinished({ moves, ending: next.ending });
      play(outcome);
      // Başka sekme önce davranmışsa bu oyunun sonucu yoktur.
      if (!(await saveMoves(saved.moves, moves, outcome))) setFinished(null);
    } else {
      play(next.last?.captured ? 'hit' : 'move');
      await saveMoves(saved.moves, moves);
    }
  };

  const reply = useEffectEvent((choice: Choice | null) => {
    if (choice) void commit(choice);
  });
  const ask = useEffectEvent((fen: string, level: Level) =>
    think({ fen, level, seen: game.seen }, (choice) => reply(choice)),
  );
  // Konum ya da düzey değişince süren düşünme bırakılır; sayfadan çıkınca da.
  const { fen } = game;
  useEffect(() => (thinking ? ask(fen, level) : undefined), [thinking, fen, level]);

  const pick = (square: Square) => {
    if (!yours) return;
    const target = selected && game.targets.get(selected)?.find(({ to }) => to === square);
    if (selected && target?.promotion) setPromoting({ from: selected, to: square });
    else if (selected && target) void commit({ from: selected, to: square });
    else if (square !== selected && game.pieces.get(square)?.color === side)
      setPicked({ square, fen: game.fen });
    else setPicked(null);
  };

  const startOver = () => {
    focusBoard();
    setFinished(null);
    setAsked(false);
    if (saved.moves.length === 0) return;
    // Kayıtta bitmiş oyun ancak yedekten gelir; geri getirecek bir şey yoktur.
    if (ending) void writeDocument('chess', { ...saved, moves: [] });
    else void discardGame(saved);
  };
  const left = takeBack(game.moves, side);
  const won = ending !== null && outcomeOf(ending, game.turn, side) === 'win';

  return (
    <GamePage
      title="Satranç"
      sound
      help={
        <>
          <p>
            Taşına bas, gidebileceği kareler işaretlenir: nokta boş kareyi, halka alabileceğin taşı
            gösterir. Rok için şahı iki kare yana oyna.
          </p>
          <p>
            Hamle listesindeki harfler: Ş şah, V vezir, K kale, F fil, A at. PGN dosyası
            uluslararası harflerle yazılır, satranç programlarında açılır.
          </p>
          <Keys
            items={[
              ['Ok tuşları', 'Karelerde gezinir'],
              ['Enter ya da boşluk', 'Taşı seçer, sonra bırakır'],
              ['Esc', 'Seçimi bırakır'],
            ]}
          />
        </>
      }
    >
      <div className={styles.page}>
        <div className={styles.table}>
          <p role="status" className={styles.status} data-over={ending !== null || undefined}>
            {ending
              ? describeEnding(ending, won)
              : thinking
                ? 'Rakip düşünüyor…'
                : yours
                  ? describeTurn(game, selected)
                  : 'Rakip beyazla başlayacak.'}
          </p>
          <Board
            // Renk değişince Tab'ın durduğu kare de o tarafa geçsin.
            key={side}
            game={game}
            side={side}
            selected={selected}
            onPick={pick}
            onCancel={() => setPicked(null)}
          />
        </div>

        <div className={styles.side}>
          {!running && (
            <>
              <Segmented
                label="Düzey"
                hideLabel={false}
                options={levels}
                value={level}
                onChange={(value) =>
                  void updateDocument('chess', (now) => ({ ...now, level: value }))
                }
              />
              <Segmented
                label="Rengin"
                hideLabel={false}
                options={sides}
                value={side}
                onChange={(value) =>
                  void updateDocument('chess', (now) => ({ ...now, side: value }))
                }
              />
              {side === 'b' && (
                <div>
                  <Button
                    variant="primary"
                    icon="play"
                    onClick={() => {
                      focusBoard();
                      setAsked(true);
                    }}
                  >
                    Başla
                  </Button>
                </div>
              )}
            </>
          )}
          {running && (
            <>
              <p className="muted">
                {levelNames[level]} düzey, sen {colorNames[side]}.
              </p>
              <div className="row">
                {ending ? (
                  <Button variant="primary" onClick={startOver}>
                    Yeni oyun
                  </Button>
                ) : (
                  <>
                    <Button
                      icon="undo"
                      disabled={left.length === game.moves.length}
                      onClick={() => void saveMoves(saved.moves, left)}
                    >
                      Hamleyi geri al
                    </Button>
                    <Button
                      variant="quiet"
                      onClick={() => {
                        focusBoard();
                        setFinished({ moves: game.moves, ending: 'resigned' });
                        play('loss');
                        void resignGame(saved);
                      }}
                    >
                      Oyunu bırak
                    </Button>
                    <Button variant="quiet" onClick={startOver}>
                      Yeni oyun
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
          {game.moves.length > 0 && (
            <Section
              title="Hamleler"
              actions={
                <Button
                  size="s"
                  variant="quiet"
                  icon="download"
                  onClick={() => {
                    const outcome = ending && outcomeOf(ending, game.turn, side);
                    const opponent = `Bilgisayar (${levelNames[level]})`;
                    downloadText(
                      toPgn(
                        { moves: [...game.moves], side },
                        { opponent, date: new Date(), outcome },
                      ),
                      'satranc.pgn',
                      'application/x-chess-pgn',
                    );
                  }}
                >
                  PGN indir
                </Button>
              }
            >
              <MoveList moves={game.moves} />
            </Section>
          )}
          <Score game="chess" kind="match" />
        </div>
      </div>

      {promoting && (
        <Dialog title="Piyon ne olsun?" onClose={() => setPromoting(null)}>
          <div className={styles.promotions}>
            {promotions.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setPromoting(null);
                  void commit({ ...promoting, promotion: type });
                }}
              >
                <PieceShape piece={{ type, color: side }} />
                <span>{pieceNames[type]}</span>
              </button>
            ))}
          </div>
        </Dialog>
      )}
    </GamePage>
  );
}

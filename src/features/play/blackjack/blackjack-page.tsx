/**
 * `/mola/yirmi-bir`: kasaya karşı yirmi bir. Fiş yalnız puandır ve `blackjack` belgesinde durur.
 *
 * Belge yalnız el bitince değişir: yarıda bırakılan el hiç oynanmamış sayılır, bahis de geri gelir.
 * El sürerken ekrandaki fiş sayısı bu yüzden belgeden değil, masanın kendi durumundan okunur.
 */
import { useEffect, useEffectEvent, useState } from 'react';
import { emptyDocuments, updateDocument, useStoredDocument } from '@/db/db';
import { GamePage, Keys, Score } from '@/features/play/game-page';
import { addPlay } from '@/features/play/plays';
import { useSound } from '@/features/play/use-sound';
import { focusOnMount } from '@/lib/focus';
import { formatNumber } from '@/lib/numbers';
import { lower } from '@/lib/text';
import { Button } from '@/ui/button';
import { Segmented } from '@/ui/field';
import {
  emptyTable,
  legalMoves,
  needsShoe,
  newShoe,
  outcomeOf,
  reduce,
  stakeOf,
  totalOf,
  type Action,
  type Move,
  type Table,
} from './engine';
import { HandView } from './hand-view';
import { cardsLine, outcomeLabels, stateLine, visibleDealer } from './labels';
import styles from './blackjack.module.css';

const START = emptyDocuments.blackjack.chips;
const BETS = [5, 10, 25, 50, 100];
/** Kasanın kartları arasındaki süre; hepsi birden açılsa el nasıl bitti anlaşılmazdı. */
const DEALER_PACE = 700;

const moveLabels: Readonly<Record<Move, string>> = {
  hit: 'Kart çek',
  stand: 'Dur',
  double: 'İkiye katla',
  split: 'Böl',
};
const moveKeys: Readonly<Record<string, Move>> = { k: 'hit', d: 'stand', 2: 'double', b: 'split' };

const help = (
  <>
    <p>
      Amaç, yirmi biri geçmeden kasadan yüksek sayıya ulaşmak. Vale, kız ve papaz 10 sayılır; as,
      eline hangisi yararsa 1 ya da 11. Kasa on yediye kadar çeker, on yedide durur.
    </p>
    <p>
      Kazanan el bahsi kadar fiş getirir. İlk iki kartla yirmi bir bir buçuk katını getirir, buçuk
      fiş senden yana yuvarlanır. Berabere bitince bahis geri gelir.
    </p>
    <p>
      “İkiye katla” bahsi iki katına çıkarır ve tek kart verir. İlk iki kartın aynı değerdeyse “Böl”
      onları iki ele ayırır; bir kez yapılır, bölünen aslara birer kart gelir.
    </p>
    <p>Altı deste birlikte karılır. Elin ortasında sayfadan çıkarsan o el sayılmaz.</p>
    <Keys
      items={[
        ['K', 'Kart çek'],
        ['D', 'Dur'],
        ['2', 'İkiye katla'],
        ['B', 'Böl'],
        ['Y', 'Dağıt, yeni el'],
      ]}
    />
  </>
);

/** Eldeki fişe yeten bahisler; en küçüğüne bile yetmiyorsa kalanın hepsi. */
function betsFor(chips: number): number[] {
  const affordable = BETS.filter((bet) => bet <= chips);
  return affordable.length > 0 ? affordable : [chips];
}

export function BlackjackPage() {
  const { chips: stored } = useStoredDocument('blackjack');
  const [table, setTable] = useState<Table>(emptyTable);
  const [wanted, setWanted] = useState(10);
  const sound = useSound();

  const { phase, hands, active } = table;
  // İlk elden önce belgedeki sayı, sonra masanınki geçerlidir.
  const untouched = table === emptyTable;
  const chips = untouched ? stored : table.chips;
  const between = phase === 'bet' || phase === 'done';
  const broke = between && chips === 0;
  const bets = betsFor(chips);
  // Seçilen bahse fiş yetmiyorsa ona en yakın küçük bahis; fiş artınca seçim kendiliğinden döner.
  const bet = bets.findLast((amount) => amount <= wanted) ?? bets[0] ?? 0;
  const moves = legalMoves(table);

  const act = (action: Action) => {
    const next = reduce(table, action);
    if (next === table) return;
    setTable(next);
    if (next.phase !== 'done') {
      sound('move');
      return;
    }
    const outcome = next.net > 0 ? 'win' : next.net < 0 ? 'loss' : 'draw';
    sound(outcome);
    // Yeni sayıyı yazmak yerine fark eklenir: başka sekmede oynanan el silinmez.
    void updateDocument('blackjack', ({ chips }) => ({ chips: Math.max(0, chips + next.net) }));
    void addPlay('blackjack', { outcome, detail: `${next.net > 0 ? '+' : ''}${next.net} fiş` });
  };

  const deal = () => {
    if (!between || broke) return;
    act({ type: 'deal', chips, bet, ...(needsShoe(table) && { shoe: newShoe() }) });
  };

  const startOver = () => {
    setTable({ ...emptyTable, chips: START, shoe: table.shoe });
    void updateDocument('blackjack', () => ({ chips: START }));
  };

  const onDealerTurn = useEffectEvent(() => act({ type: 'dealer' }));
  useEffect(() => {
    if (phase !== 'dealer') return undefined;
    const timer = setInterval(() => onDealerTurn(), DEALER_PACE);
    return () => clearInterval(timer);
  }, [phase]);

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    // Bahis radyosunda harfin işi yok; yalnız yazı yazılan alanlar ayrı tutulur.
    const { target } = event;
    if (target instanceof Element && target.closest('input:not([type="radio"]), textarea, select'))
      return;
    const key = lower(event.key);
    const move = moveKeys[key];
    if (move) act({ type: move });
    if (key === 'y') deal();
  });
  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <GamePage title="Yirmi bir" sound help={help}>
      <div className={styles.page}>
        <div className={styles.game}>
          <p role="status" className={styles.state}>
            <span>
              <span className="sr-only">{cardsLine(table)}</span>
              {!(broke && phase === 'bet') && stateLine(table)}
              {broke && ' Fişin kalmadı.'}
            </span>
          </p>

          {phase !== 'bet' && (
            <>
              <HandView
                name="Kasa"
                total={totalOf(visibleDealer(table)).total}
                cards={visibleDealer(table)}
                hidden={phase === 'player'}
              />
              <div className={styles.mine} data-split={hands.length > 1}>
                {hands.map((hand, i) => (
                  <HandView
                    // İki elin ilk kartları farklıdır ve değişmez.
                    key={hand.cards[0]?.id}
                    name={hands.length > 1 ? `${i + 1}. elin` : 'Sen'}
                    total={totalOf(hand.cards).total}
                    cards={hand.cards}
                    active={hands.length > 1 && phase === 'player' && i === active}
                  >
                    {hands.length > 1 &&
                      (phase === 'done'
                        ? outcomeLabels[outcomeOf(hand, table)]
                        : `${hand.bet} fiş`)}
                  </HandView>
                ))}
              </div>
            </>
          )}

          <div className={styles.actions}>
            {phase === 'player' && (
              // `key`: bölünen ikinci ele geçince odak yeniden “Kart çek”e gelir.
              <div key={`${hands.length}-${active}`} className="row">
                {moves.map((move) => (
                  <Button
                    key={move}
                    variant={move === 'hit' ? 'primary' : 'plain'}
                    ref={move === 'hit' ? focusOnMount : undefined}
                    onClick={() => act({ type: move })}
                  >
                    {moveLabels[move]}
                  </Button>
                ))}
              </div>
            )}
            {broke && (
              <div className="row">
                <Button
                  variant="primary"
                  ref={untouched ? undefined : focusOnMount}
                  onClick={startOver}
                >
                  {START} fişle baştan başla
                </Button>
              </div>
            )}
            {between && !broke && (
              <>
                <Segmented
                  label="Bahis"
                  hideLabel={false}
                  value={String(bet)}
                  onChange={(value) => setWanted(Number(value))}
                  options={bets.map((amount) => ({
                    value: String(amount),
                    label: String(amount),
                  }))}
                />
                <div className="row">
                  <Button
                    variant="primary"
                    // Sayfa açılırken odak çalınmaz; el bitince, giden düğmelerin yerine buraya gelir.
                    ref={untouched ? undefined : focusOnMount}
                    onClick={deal}
                  >
                    {phase === 'done' ? 'Yeni el' : 'Dağıt'}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className={styles.side}>
          <dl className={styles.chips}>
            <div>
              <dt className="small muted">Fişin</dt>
              <dd className="numeral">{formatNumber(chips)}</dd>
            </div>
            {!between && (
              <div>
                <dt className="small muted">Masada</dt>
                <dd className="numeral">{formatNumber(stakeOf(table))}</dd>
              </div>
            )}
          </dl>
          <p className="small muted">
            Fişler yalnız puandır. Burada para yok, satın alınabilecek bir şey de yok.
          </p>
          <Score game="blackjack" kind="match" />
        </div>
      </div>
    </GamePage>
  );
}

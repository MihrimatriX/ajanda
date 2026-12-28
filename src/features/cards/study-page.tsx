/**
 * `/kartlar/:deckId/calis`: günü gelen kartları tek tek sorar. Kuyruk yalnız bellektedir, verilen
 * her cevap ise o anda veritabanına yazılır; yarıda çıkılırsa bir sonraki girişte kalanlar sorulur.
 *
 * Kuyrukta kartın kendisi değil kimliği durur, kart canlı sorgudan okunur. Aynı oturumda ikinci kez
 * sorulan kart böylece ilk cevabın değiştirdiği kolaylık ve aralıkla hesaplanır.
 */
import { useEffect, useEffectEvent, useState } from 'react';
import { useParams } from 'react-router';
import { NotFound } from '@/app/error-view';
import type { Card, Deck } from '@/db/schema';
import { diffDays, relativeDay } from '@/lib/dates';
import { focusOnMount } from '@/lib/focus';
import { useToday } from '@/lib/time';
import { Button, ButtonLink } from '@/ui/button';
import { Empty, Page } from '@/ui/page';
import { dueCards, gradeCard, isReady, useDeck, useDeckCards } from './decks';
import { intervalLabel, review, type Grade } from './srs';
import styles from './study.module.css';

const grades: readonly { value: Grade; label: string }[] = [
  { value: 'again', label: 'Bilemedim' },
  { value: 'hard', label: 'Zor' },
  { value: 'good', label: 'Bildim' },
  { value: 'easy', label: 'Kolay' },
];

/** Kuyruk oturum başında kurulur; bilinemeyen kart sona eklenir, bilinene kadar oturum bitmez. */
function Session({ initial, onFinish }: { initial: readonly Card[]; onFinish: () => void }) {
  const today = useToday();
  const cards = useDeckCards(initial[0]?.deckId ?? '');
  const [queue, setQueue] = useState(() => initial.map((card) => card.id));
  // Başka sekmede silinen kart kuyruktan düşer; yoksa oturum boş ekranda kalırdı.
  const remaining = queue.filter((id) => cards.some((item) => item.id === id));
  const [open, setOpen] = useState(false);
  const card = cards.find(({ id }) => id === remaining[0]);
  const known = new Set(initial.map(({ id }) => id)).size - new Set(remaining).size;

  const answer = async (grade: Grade) => {
    if (!card) return;
    await gradeCard(card, grade, today);
    const [first, ...rest] = remaining;
    const next = grade === 'again' && first ? [...rest, first] : rest;
    setOpen(false);
    setQueue(next);
    if (next.length === 0) onFinish();
  };

  // `useEffectEvent`: dinleyici bir kez bağlanır ama hep son kuyruğu ve kartı görür. Bunlar
  // bağımlılık olsaydı her cevapta sökülüp yeniden bağlanırdı.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (!open || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    // Hesap çubuğu açıkken yazılan rakam cevap sayılmasın.
    if (document.querySelector('dialog[open]')) return;
    const grade = grades[Number(event.key) - 1];
    if (grade) void answer(grade.value);
  });
  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!card)
    return (
      <Empty action={<Button onClick={onFinish}>Bitir</Button>}>
        Kalan kartlar başka bir sekmede silinmiş.
      </Empty>
    );
  return (
    <div className={styles.session}>
      <p className="muted tabular">
        {initial.length} kartın {known} tanesi tamam
      </p>
      <progress
        className={styles.progress}
        aria-label="İlerleme"
        max={initial.length}
        value={known}
      />
      <div className={styles.card} key={`${card.id}-${queue.length}`}>
        <p className={styles.front}>{card.front}</p>
        {/* Bölge baştan durur, cevap içine sonra gelir; ekran okuyucu değişikliği okur. */}
        <div aria-live="polite">{open && <p className={styles.back}>{card.back}</p>}</div>
      </div>
      {open ? (
        <div className={styles.grades} role="group" aria-label="Ne kadar bildin">
          {grades.map(({ value, label }, i) => (
            <Button
              key={value}
              // Basılan “Cevabı göster” kaldırılır; odak en sık verilen cevaba geçer, kaybolmaz.
              {...(value === 'good' && { ref: focusOnMount, variant: 'primary' })}
              onClick={() => answer(value)}
            >
              <span>
                {label}
                <small>{intervalLabel(diffDays(today, review(card, value, today).due))}</small>
              </span>
              <kbd>{i + 1}</kbd>
            </Button>
          ))}
        </div>
      ) : (
        <Button
          variant="primary"
          className={styles.reveal}
          key={card.id}
          ref={focusOnMount}
          onClick={() => setOpen(true)}
        >
          Cevabı göster
        </Button>
      )}
    </div>
  );
}

/** Kuyruk bitince ya da bugün sorulacak kart yokken. */
function Finished({
  deck,
  cards,
  onRestart,
}: {
  deck: Deck;
  cards: readonly Card[];
  onRestart: () => void;
}) {
  const today = useToday();
  const ready = cards.filter(isReady);
  const next = ready.map((card) => card.due).toSorted()[0];
  return (
    <div className={styles.finished}>
      <p className={styles.front}>
        {ready.length === 0 ? 'Cevabı yazılmış kart yok.' : 'Bugünlük bitti.'}
      </p>
      {next && <p className="muted">Sıradaki tekrar: {relativeDay(next, today)}.</p>}
      <div className="row">
        <ButtonLink to={`/kartlar/${deck.id}`} variant="primary">
          Desteye dön
        </ButtonLink>
        {ready.length > 0 && <Button onClick={onRestart}>Hepsini yine de çalış</Button>}
      </div>
    </div>
  );
}

function StudyView({ deck }: { deck: Deck }) {
  const today = useToday();
  const cards = useDeckCards(deck.id);
  // Bir kez alınır: canlı liste izlenseydi cevaplanan kart, günü ileri gittiği için aradan düşerdi.
  const [initial, setInitial] = useState<readonly Card[]>(() => dueCards(cards, today));
  return (
    <Page title={deck.title} actions={<ButtonLink to={`/kartlar/${deck.id}`}>Bitir</ButtonLink>}>
      {initial.length > 0 ? (
        <Session initial={initial} onFinish={() => setInitial([])} />
      ) : (
        <Finished deck={deck} cards={cards} onRestart={() => setInitial(cards.filter(isReady))} />
      )}
    </Page>
  );
}

export function StudyPage() {
  const { deckId = '' } = useParams();
  const deck = useDeck(deckId);
  return deck ? <StudyView deck={deck} /> : <NotFound />;
}

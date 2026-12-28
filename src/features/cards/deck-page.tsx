/**
 * `/kartlar/:deckId`: destenin kartları. Kart burada eklenir, aranır, düzenlenir; çalışmaya ve
 * sınava da buradan girilir. Ekleme formu pencere değil sayfanın parçasıdır, art arda kart girerken
 * açılıp kapanmaz; düzenleme ise seyrek olduğu için pencerededir.
 */
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { z } from 'zod';
import { NotFound } from '@/app/error-view';
import { db } from '@/db/db';
import type { Card, Deck } from '@/db/schema';
import { relativeDay } from '@/lib/dates';
import { useFormAction } from '@/lib/form';
import { matches } from '@/lib/text';
import { useToday } from '@/lib/time';
import { Button, ButtonLink, IconButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextArea, TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Page, Section } from '@/ui/page';
import {
  addCard,
  deleteCard,
  deleteDeck,
  dueCards,
  isReady,
  updateCard,
  useDeck,
  useDeckCards,
} from './decks';
import { distinctAnswers, OPTION_COUNT } from './quiz';
import styles from './deck-page.module.css';

/** Elle yazılan kartta cevap zorunlu; boş cevap yalnız hazır mülakat sorularında olur. */
const cardSchema = z.object({
  front: z.string().trim().min(1, 'Soruyu yaz.').max(500),
  back: z.string().trim().min(1, 'Cevabı yaz.').max(1000),
});

function NewCard({ deckId }: { deckId: string }) {
  const today = useToday();
  const [state, action, pending] = useFormAction(cardSchema, ({ front, back }) =>
    addCard(deckId, front, back, today),
  );
  return (
    <Section title="Kart ekle">
      <Form action={action} errors={state.errors} className="stack">
        <TextArea
          label="Soru"
          name="front"
          rows={2}
          defaultValue={state.values.front ?? ''}
          error={state.errors.front}
        />
        <TextArea
          label="Cevap"
          name="back"
          rows={2}
          defaultValue={state.values.back ?? ''}
          error={state.errors.back}
        />
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            Ekle
          </Button>
        </div>
      </Form>
    </Section>
  );
}

function CardDialog({ card, onClose }: { card: Card; onClose: () => void }) {
  const [state, action, pending] = useFormAction(cardSchema, async (data) => {
    await updateCard(card.id, data);
    onClose();
  });
  return (
    <Dialog title="Kartı düzenle" onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextArea
          label="Soru"
          name="front"
          defaultValue={state.values.front ?? card.front}
          error={state.errors.front}
        />
        <TextArea
          label="Cevap"
          name="back"
          defaultValue={state.values.back ?? card.back}
          error={state.errors.back}
        />
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            Kaydet
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onClose();
              void deleteCard(card);
            }}
          >
            Sil
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

const titleSchema = z.object({ title: z.string().trim().min(1, 'Desteye bir ad ver.').max(60) });

function DeckSettings({ deck, onClose }: { deck: Deck; onClose: () => void }) {
  const navigate = useNavigate();
  const [state, action, pending] = useFormAction(titleSchema, async (data) => {
    await db.decks.update(deck.id, data);
    onClose();
  });
  return (
    <Dialog title="Desteyi düzenle" onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Konu"
          name="title"
          defaultValue={state.values.title ?? deck.title}
          error={state.errors.title}
        />
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            Kaydet
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              onClose();
              // Önce sayfadan çıkılır; deste burada silinseydi “Böyle bir sayfa yok” görünürdü.
              await navigate('/kartlar', { replace: true });
              await deleteDeck(deck);
            }}
          >
            Desteyi sil
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

function DeckView({ deck }: { deck: Deck }) {
  const today = useToday();
  const cards = useDeckCards(deck.id);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Card | null>(null);
  const [settings, setSettings] = useState(false);

  const due = dueCards(cards, today).length;
  const ready = cards.filter(isReady);
  const missing = OPTION_COUNT - distinctAnswers(ready);
  const shown = query
    ? cards.filter((card) => matches(`${card.front} ${card.back}`, query))
    : cards;

  return (
    <Page
      title={deck.title}
      back={{ to: '/kartlar', label: 'Kartlar' }}
      actions={
        <>
          {ready.length > 0 && (
            <ButtonLink to="calis" variant={due > 0 ? 'primary' : 'plain'}>
              {due > 0 ? `Çalış, ${due} kart` : 'Bugünlük bitti'}
            </ButtonLink>
          )}
          {missing <= 0 && <ButtonLink to="sinav">Sınav yap</ButtonLink>}
          <IconButton icon="settings" label="Desteyi düzenle" onClick={() => setSettings(true)} />
        </>
      }
    >
      <div className={styles.page}>
        <NewCard deckId={deck.id} />
        <Section title={`${cards.length} kart`}>
          {missing > 0 && cards.length > 0 && (
            <p className="muted small">
              Çoktan seçmeli sınav için {missing} farklı cevap daha gerekiyor.
            </p>
          )}
          {cards.length > 8 && (
            <TextField
              label="Kartlarda ara"
              hideLabel
              type="search"
              placeholder="Kartlarda ara"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          )}
          {cards.length === 0 ? (
            <Empty>Bir soru ve cevabını yaz; ilk tekrar bugün.</Empty>
          ) : (
            <ul className={styles.cards}>
              {shown.map((card) => (
                <li key={card.id}>
                  <button type="button" onClick={() => setEditing(card)}>
                    <strong>{card.front}</strong>
                    <span>
                      {isReady(card) ? card.back : <em className={styles.missing}>Cevabını yaz</em>}
                    </span>
                    <span className="muted small">
                      {isReady(card) && relativeDay(card.due, today)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {query && shown.length === 0 && <p className="muted">“{query}” geçen kart yok.</p>}
        </Section>
      </div>
      {editing && <CardDialog card={editing} onClose={() => setEditing(null)} />}
      {settings && <DeckSettings deck={deck} onClose={() => setSettings(false)} />}
    </Page>
  );
}

/** Desteyi bulur; gövde ayrı bileşende durur ki oradaki hook'lar destenin varlığına güvensin. */
export function DeckPage() {
  const { deckId = '' } = useParams();
  const deck = useDeck(deckId);
  return deck ? <DeckView deck={deck} /> : <NotFound />;
}

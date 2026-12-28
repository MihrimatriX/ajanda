/**
 * `/kartlar`: desteler ve her birinde bugün sorulacak kart sayısı. Sayı saklanmaz; bütün kartlar
 * tek sorguyla okunur ve desteye göre bölünür. Deste başına ayrı bir sayım sorgusu yerine bu yol
 * seçildi: sorgu sayısı desteyle artmaz ve gün değişince sayı kendiliğinden doğru kalır.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { useFormAction } from '@/lib/form';
import { useToday } from '@/lib/time';
import { Button, ButtonLink } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Page } from '@/ui/page';
import { addDeck, dueCards, useCards, useDecks } from './decks';
import styles from './decks-page.module.css';

const schema = z.object({ title: z.string().trim().min(1, 'Desteye bir ad ver.').max(60) });

/** Kaydedince yeni desteye götürür. Formun ortak düzeni `lib/form.ts`te anlatılır. */
function DeckDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [state, action, pending] = useFormAction(schema, async ({ title }) => {
    const id = await addDeck(title);
    onClose();
    await navigate(`/kartlar/${id}`);
  });
  return (
    <Dialog title="Yeni deste" onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Konu"
          name="title"
          placeholder="İngilizce, anatomi, TypeScript…"
          autoComplete="off"
          defaultValue={state.values.title ?? ''}
          error={state.errors.title}
        />
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            Oluştur
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

export function DecksPage() {
  const today = useToday();
  const decks = useDecks();
  const byDeck = Map.groupBy(useCards(), (card) => card.deckId);
  const [adding, setAdding] = useState(false);

  return (
    <Page
      title="Kartlar"
      actions={
        <Button icon="add" onClick={() => setAdding(true)}>
          Yeni deste
        </Button>
      }
    >
      {decks.length === 0 ? (
        <Empty
          action={
            <Button variant="primary" onClick={() => setAdding(true)}>
              İlk desteyi oluştur
            </Button>
          }
        >
          Öğrenmek istediğini soru ve cevap olarak yaz. Her kart, tam unutmak üzereyken yeniden
          sorulur: bildikçe seyrekleşir, bilemeyince başa döner.
        </Empty>
      ) : (
        <ul className="tiles tones">
          {decks.map((deck) => {
            const cards = byDeck.get(deck.id) ?? [];
            const due = dueCards(cards, today).length;
            return (
              <li key={deck.id} className={`tile ${styles.deck}`}>
                <span className={styles.due} data-none={due === 0 || undefined}>
                  <span className="numeral">{due}</span>
                  <span className="small">bugün</span>
                </span>
                <span>
                  <Link to={`/kartlar/${deck.id}`}>{deck.title}</Link>
                  <span className="muted small">{cards.length} kart</span>
                </span>
                {due > 0 && (
                  <ButtonLink
                    to={`/kartlar/${deck.id}/calis`}
                    aria-label={`Çalış: ${deck.title}`}
                    className={styles.study}
                  >
                    Çalış
                  </ButtonLink>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {adding && <DeckDialog onClose={() => setAdding(false)} />}
    </Page>
  );
}

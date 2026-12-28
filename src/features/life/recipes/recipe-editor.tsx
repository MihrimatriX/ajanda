/**
 * Tarifin düzenleme ekranı. Pencere değil sayfanın kendisidir: uzun bir listeyi telefonda pencerenin
 * içinde kaydırmak zordur. “Kaydet” yoktur, her değişiklik hemen yazılır; “Bitti” yalnız okuma
 * ekranına döner.
 */
import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import type { Ingredient, Recipe } from '@/db/schema';
import { focusOnMount } from '@/lib/focus';
import { useFormAction } from '@/lib/form';
import { newId } from '@/lib/random';
import { Button, ButtonLink, IconButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextArea, TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import { parseAmount, parseIngredients, units, type ParsedIngredient } from './parse';
import { changeRecipe, deleteRecipe } from './recipes';
import { RowActions } from '../shared/row-actions';
import { moveRow, patchRow, readCount } from '../shared/rows';
import { SavedField } from '../shared/saved-field';
import { formatAmount } from './scale';
import styles from './recipe-page.module.css';

/** Boş alan “göz kararı” demektir. */
const readAmount = (text: string) => (text.trim() ? (parseAmount(text) ?? undefined) : null);
const readServings = readCount(1, 50);
const readMinutes = (text: string) => (text.trim() ? readCount(1, 24 * 60)(text) : null);

const pasteSchema = z.object({ text: z.string().trim().min(1, 'Listeyi buraya yapıştır.') });

function PasteDialog({
  onAdd,
  onClose,
}: {
  onAdd: (items: ParsedIngredient[]) => Promise<unknown>;
  onClose: () => void;
}) {
  const [state, action, pending] = useFormAction(pasteSchema, async ({ text }) => {
    await onAdd(parseIngredients(text));
    onClose();
  });
  return (
    <Dialog title="Listeyi yapıştır" onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextArea
          label="Malzemeler"
          name="text"
          rows={8}
          placeholder={'2 su bardağı un\n1/2 çay kaşığı tuz\n3 yumurta'}
          hint="Her satır bir malzeme olur. Miktarı anlaşılmayan satır, olduğu gibi ada yazılır."
          defaultValue={state.values.text ?? ''}
          error={state.errors.text}
        />
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            Ekle
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

function IngredientRow({
  item,
  index,
  isNew,
  unitList,
  onChange,
  onDelete,
}: {
  item: Ingredient;
  index: number;
  isNew: boolean;
  unitList: string;
  onChange: (part: Partial<Ingredient>) => void;
  onDelete: () => void;
}) {
  const name = item.name || `${index + 1}. malzeme`;
  return (
    <li>
      <fieldset className={`${styles.row} ${styles.ingredient}`}>
        <legend className="sr-only">{name}</legend>
        <SavedField
          label="Miktar"
          hideLabel
          placeholder="Miktar"
          initial={item.amount === null ? '' : formatAmount(item.amount)}
          read={readAmount}
          problem="Sayı ya da 1/2 gibi bir kesir yaz."
          onSave={(amount) => onChange({ amount })}
          ref={isNew ? focusOnMount : undefined}
        />
        <TextField
          label="Birim"
          hideLabel
          placeholder="Birim"
          autoComplete="off"
          list={unitList}
          maxLength={30}
          defaultValue={item.unit}
          onChange={(event) => onChange({ unit: event.target.value })}
        />
        <TextField
          label="Malzeme"
          hideLabel
          placeholder="Malzeme"
          autoComplete="off"
          maxLength={120}
          defaultValue={item.name}
          onChange={(event) => onChange({ name: event.target.value })}
        />
        <IconButton icon="trash" label={`Sil: ${name}`} onClick={onDelete} />
      </fieldset>
    </li>
  );
}

export function RecipeEditor({ recipe }: { recipe: Recipe }) {
  const navigate = useNavigate();
  const unitList = useId();
  const [pasting, setPasting] = useState(false);
  /** Yeni eklenen satır; imleç ona gider. */
  const [added, setAdded] = useState<string | null>(null);
  const { id, ingredients, steps } = recipe;
  const change = (next: (current: Recipe) => Partial<Recipe>) => changeRecipe(id, next);

  const addIngredients = (items: readonly ParsedIngredient[]) =>
    change((r) => ({
      ingredients: [...r.ingredients, ...items.map((item) => ({ id: newId(), ...item }))],
    }));

  /** Sil ve geri alınca eski yerine koy; iki liste de aynı yoldan. */
  const remove = (list: 'ingredients' | 'steps', index: number, name: string) => {
    const row = recipe[list][index];
    if (!row) return;
    void change((r) => ({ [list]: r[list].filter((item) => item.id !== row.id) }));
    toast(`Silindi: ${name}`, () =>
      change((r) => ({ [list]: (r[list] as object[]).toSpliced(index, 0, row) })),
    );
  };

  return (
    <article className={styles.page} aria-label={`${recipe.title}, düzenleme`}>
      <header className={`${styles.head} ${styles.editing}`}>
        <ButtonLink to="/yasam" variant="quiet" icon="left">
          Tarifler
        </ButtonLink>
        {/* “Düzenle” ile aynı yerde; sayfa kaydırılınca üstte kalır. */}
        <ButtonLink to={`/yasam/tarif/${id}`} replace variant="primary" icon="check">
          Bitti
        </ButtonLink>
      </header>
      <div className={styles.basics}>
        <TextField
          label="Yemeğin adı"
          autoComplete="off"
          maxLength={80}
          defaultValue={recipe.title}
          onChange={(event) => {
            const { value } = event.target;
            void change(() => ({ title: value }));
          }}
        />
        <SavedField
          label="Kaç kişilik"
          inputMode="numeric"
          initial={String(recipe.servings)}
          read={readServings}
          problem="1 ile 50 arası yaz."
          onSave={(servings) => change(() => ({ servings }))}
        />
        <SavedField
          label="Kaç dakika"
          inputMode="numeric"
          initial={recipe.minutes === null ? '' : String(recipe.minutes)}
          read={readMinutes}
          problem="Dakika yaz ya da boş bırak."
          onSave={(minutes) => change(() => ({ minutes }))}
        />
      </div>

      <div className={styles.columns}>
        <Section title="Malzemeler">
          {ingredients.length === 0 ? (
            <Empty>
              Kesirli miktarı 1/2 diye yazabilirsin. Miktarı boş kalan malzeme göz kararı sayılır.
            </Empty>
          ) : (
            <ul>
              {ingredients.map((item, index) => (
                <IngredientRow
                  key={item.id}
                  item={item}
                  index={index}
                  isNew={item.id === added}
                  unitList={unitList}
                  onChange={(part) =>
                    void change((r) => ({ ingredients: patchRow(r.ingredients, item.id, part) }))
                  }
                  onDelete={() =>
                    remove('ingredients', index, item.name || `${index + 1}. malzeme`)
                  }
                />
              ))}
            </ul>
          )}
          <datalist id={unitList}>
            {units.map((unit) => (
              <option key={unit}>{unit}</option>
            ))}
          </datalist>
          <div className="row">
            <Button
              icon="add"
              onClick={() => {
                const row = { id: newId(), amount: null, unit: '', name: '' };
                setAdded(row.id);
                void change((r) => ({ ingredients: [...r.ingredients, row] }));
              }}
            >
              Malzeme ekle
            </Button>
            <Button icon="copy" onClick={() => setPasting(true)}>
              Listeyi yapıştır
            </Button>
          </div>
        </Section>

        <Section title="Yapılışı">
          {steps.length === 0 ? (
            <Empty>Her adımı ayrı yaz; pişirirken tek tek gösterilir.</Empty>
          ) : (
            <ol>
              {steps.map((step, index) => {
                const name = `${index + 1}. adım`;
                return (
                  <li key={step.id} className={styles.row}>
                    <TextArea
                      label={name}
                      rows={2}
                      defaultValue={step.text}
                      ref={step.id === added ? focusOnMount : undefined}
                      onChange={(event) => {
                        const text = event.target.value;
                        void change((r) => ({ steps: patchRow(r.steps, step.id, { text }) }));
                      }}
                    />
                    <div className={styles.actions}>
                      <RowActions
                        name={name}
                        index={index}
                        count={steps.length}
                        onMove={(by) =>
                          void change((r) => ({ steps: moveRow(r.steps, step.id, by) }))
                        }
                        onDelete={() => remove('steps', index, name)}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <div className="row">
            <Button
              icon="add"
              onClick={() => {
                const row = { id: newId(), text: '' };
                setAdded(row.id);
                void change((r) => ({ steps: [...r.steps, row] }));
              }}
            >
              Adım ekle
            </Button>
          </div>
          <TextArea
            label="Not"
            placeholder="Kimden öğrendin, bir dahakine neyi değiştireceksin…"
            defaultValue={recipe.notes}
            onChange={(event) => {
              const { value } = event.target;
              void change(() => ({ notes: value }));
            }}
          />
        </Section>
      </div>

      <footer className={styles.bottom}>
        <Button
          variant="quiet"
          icon="trash"
          onClick={async () => {
            // Önce sayfadan çıkılır; yoksa bir an “Böyle bir tarif yok” görünürdü.
            await navigate('/yasam', { replace: true });
            await deleteRecipe(recipe);
          }}
        >
          Tarifi sil
        </Button>
      </footer>
      {pasting && <PasteDialog onAdd={addIngredients} onClose={() => setPasting(false)} />}
    </article>
  );
}

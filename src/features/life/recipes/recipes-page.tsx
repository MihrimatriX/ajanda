/**
 * `/yasam`: tarif listesi. Arama, adın yanında malzemelere de bakar: “evde ıspanak var, ne
 * pişer?” sorusunun cevabı budur. Aranan kelime adrestedir; tariften geri dönünce liste kaldığı gibi
 * durur.
 */
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import { useFormAction } from '@/lib/form';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Section } from '@/ui/page';
import { addRecipe, searchRecipes, useRecipes } from './recipes';
import styles from './recipes-page.module.css';

const schema = z.object({ title: z.string().trim().min(1, 'Tarife bir ad ver.').max(80) });

/** Yalnız adı sorar; malzemeler ve adımlar, açılan düzenleme ekranında yazılır. */
function RecipeDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [state, action, pending] = useFormAction(schema, async ({ title }) => {
    const id = await addRecipe(title);
    onClose();
    await navigate(`/yasam/tarif/${id}?duzenle=1`);
  });
  return (
    <Dialog title="Yeni tarif" onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Yemeğin adı"
          name="title"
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

export function RecipesPage() {
  const recipes = useRecipes();
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useState(false);
  const query = params.get('ara') ?? '';
  const shown = searchRecipes(recipes, query);

  if (recipes.length === 0)
    return (
      <>
        <Empty
          action={
            <Button variant="primary" onClick={() => setAdding(true)}>
              İlk tarifi yaz
            </Button>
          }
        >
          Tarifini bir kez yaz, miktarlar kaç kişiye pişireceğine göre değişsin. Pişirirken adımlar
          tek tek, büyük yazıyla görünür.
        </Empty>
        {adding && <RecipeDialog onClose={() => setAdding(false)} />}
      </>
    );

  return (
    <Section
      title={`${recipes.length} tarif`}
      actions={
        <Button variant="primary" icon="add" onClick={() => setAdding(true)}>
          Yeni tarif
        </Button>
      }
    >
      <TextField
        label="Tarif ya da malzeme ara"
        hideLabel
        type="search"
        placeholder="Tarif ya da malzeme ara"
        value={query}
        // Seçeneklerin nedeni notebook-page.tsx'tedir: imleç yerinde kalsın, geçmiş harf harf dolmasın.
        onChange={(event) =>
          setParams(event.target.value ? { ara: event.target.value } : {}, {
            replace: true,
            preventScrollReset: true,
            flushSync: true,
          })
        }
      />
      {shown.length === 0 ? (
        <p className="muted">“{query}” geçen tarif yok.</p>
      ) : (
        <ul className="tiles tones">
          {shown.map(({ recipe, found }) => (
            <li key={recipe.id} className="tile">
              <Link to={`/yasam/tarif/${recipe.id}`} className={styles.recipe}>
                <span className={styles.minutes}>
                  {recipe.minutes !== null && (
                    <>
                      <span className="numeral">{recipe.minutes}</span>
                      <span className="small">dakika</span>
                    </>
                  )}
                </span>
                <span>
                  <strong>{recipe.title || 'Adsız tarif'}</strong>
                  <span className="muted small">
                    {recipe.servings} kişilik
                    {found ? `, içinde ${found} var` : `, ${recipe.ingredients.length} malzeme`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {adding && <RecipeDialog onClose={() => setAdding(false)} />}
    </Section>
  );
}

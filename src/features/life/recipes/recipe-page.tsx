/**
 * `/yasam/tarif/:recipeId`: tarifin üç hâli tek adreste. Okuma, düzenleme (`?duzenle=1`) ve pişirme
 * (`?adim=2`). Kişi sayısı ve işaretler burada durur ki okumadan pişirmeye geçince kaybolmasınlar.
 *
 * Kişi sayısı kaydedilmez: “bu akşam altı kişiyiz” tarifi değiştirmez. Miktarlar her zaman tarifin
 * yazıldığı sayıdan hesaplanır; artırıp azaltmak yuvarlama hatası biriktirmez.
 */
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import type { Recipe } from '@/db/schema';
import { clamp } from '@/lib/numbers';
import { useToday } from '@/lib/time';
import { Button, ButtonLink, IconButton } from '@/ui/button';
import { Empty, Section } from '@/ui/page';
import { useCountdown } from '../workout/countdown';
import { CountdownPanel } from '../workout/countdown-panel';
import { CookView } from './cook-view';
import { IngredientList } from './ingredient-list';
import { RecipeEditor } from './recipe-editor';
import { addToShopping, useRecipe } from './recipes';
import { shoppingLine } from './scale';
import styles from './recipe-page.module.css';

const MAX_SERVINGS = 50;

/** Eklenip boş bırakılmış satırlar yalnız düzenlerken görünür. */
const withoutBlanks = (recipe: Recipe): Recipe => ({
  ...recipe,
  title: recipe.title || 'Adsız tarif',
  ingredients: recipe.ingredients.filter(({ name }) => name.trim()),
  steps: recipe.steps.filter(({ text }) => text.trim()),
});

function RecipeView({ recipe: saved }: { recipe: Recipe }) {
  const today = useToday();
  const [params] = useSearchParams();
  const [chosen, setChosen] = useState<number | null>(null);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const countdown = useCountdown(`tarif:${saved.id}`);

  if (params.has('duzenle')) return <RecipeEditor recipe={saved} />;

  const recipe = withoutBlanks(saved);
  const { title, minutes, ingredients, steps, notes } = recipe;
  const servings = chosen ?? recipe.servings;
  const missing = ingredients.filter(({ id }) => !ticked.has(id));

  const list = (
    <IngredientList
      recipe={recipe}
      servings={servings}
      ticked={ticked}
      onTick={(id) => {
        const next = new Set(ticked);
        if (!next.delete(id)) next.add(id);
        setTicked(next);
      }}
    />
  );
  const panel = countdown.end !== null && (
    <CountdownPanel
      countdown={countdown}
      end={countdown.end}
      label="Ocaktaki süre"
      done="Süre doldu."
      extra={60}
      stop="Durdur"
    />
  );

  if (params.has('adim') && steps.length > 0)
    return (
      <CookView
        recipe={recipe}
        step={clamp(Math.trunc(Number(params.get('adim'))) || 1, 1, steps.length)}
        countdown={countdown}
        panel={panel}
        ingredients={list}
      />
    );

  return (
    <article className={styles.page} aria-label={title}>
      <title>{`${title} · Ajanda`}</title>
      <header className={styles.head}>
        <ButtonLink to="/yasam" variant="quiet" icon="left">
          Tarifler
        </ButtonLink>
        <ButtonLink to="?duzenle=1" variant="quiet" icon="edit">
          Düzenle
        </ButtonLink>
      </header>
      <h2 className={styles.title}>{title}</h2>

      <div className={styles.facts}>
        {minutes !== null && (
          <p>
            <span className="numeral">{minutes}</span> dakika
          </p>
        )}
        <div role="group" aria-label="Kaç kişilik" className={styles.servings}>
          <IconButton
            icon="minus"
            variant="plain"
            label="Bir kişi azalt"
            disabled={servings <= 1}
            onClick={() => setChosen(servings - 1)}
          />
          <output>
            <span className="numeral">{servings}</span> kişilik
          </output>
          <IconButton
            icon="add"
            variant="plain"
            label="Bir kişi artır"
            disabled={servings >= MAX_SERVINGS}
            onClick={() => setChosen(servings + 1)}
          />
        </div>
      </div>

      {ingredients.length === 0 && steps.length === 0 ? (
        <Empty
          action={
            <ButtonLink to="?duzenle=1" variant="primary">
              Malzemeleri ve adımları yaz
            </ButtonLink>
          }
        >
          Tarifin henüz boş. Malzemeleri tek tek yazabilir ya da hazır bir listeyi
          yapıştırabilirsin.
        </Empty>
      ) : (
        <>
          {steps.length > 0 && (
            <ButtonLink to="?adim=1" variant="primary" icon="play" className={styles.start}>
              Pişirmeye başla
            </ButtonLink>
          )}
          {panel}
          <div className={styles.columns}>
            <Section title="Malzemeler">
              {servings !== recipe.servings && (
                <p className="muted small">
                  Tarif {recipe.servings} kişilik yazılmış. Miktarlar ölçülebilecek en yakın değere
                  yuvarlandı.
                </p>
              )}
              {ingredients.length === 0 ? (
                <p className="muted">Malzeme yazılmamış.</p>
              ) : (
                <>
                  {list}
                  <div className={styles.shopping}>
                    <Button
                      icon="add"
                      disabled={missing.length === 0}
                      onClick={() =>
                        addToShopping(
                          missing.map((item) => shoppingLine(item, recipe.servings, servings)),
                          today,
                        )
                      }
                    >
                      Alışverişe ekle, {missing.length} malzeme
                    </Button>
                    <p className="muted small">
                      Evde olanı işaretle; kalanların her biri Bugün’e görev olur.
                    </p>
                  </div>
                </>
              )}
            </Section>
            <Section title="Yapılışı">
              {steps.length === 0 && <p className="muted">Adım yazılmamış.</p>}
              <ol className={styles.steps}>
                {steps.map(({ id, text }, index) => (
                  <li key={id}>
                    <span className="numeral" aria-hidden="true">
                      {index + 1}
                    </span>
                    <p>{text}</p>
                  </li>
                ))}
              </ol>
              {notes.trim() && (
                <>
                  <h3>Not</h3>
                  <p className={styles.notes}>{notes}</p>
                </>
              )}
            </Section>
          </div>
        </>
      )}
    </article>
  );
}

export function RecipePage() {
  const { recipeId = '' } = useParams();
  const recipe = useRecipe(recipeId);
  return recipe ? (
    <RecipeView key={recipe.id} recipe={recipe} />
  ) : (
    <Empty action={<ButtonLink to="/yasam">Tariflere dön</ButtonLink>}>
      Böyle bir tarif yok. Silinmiş olabilir.
    </Empty>
  );
}

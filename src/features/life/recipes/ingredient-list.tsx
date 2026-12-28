/**
 * İşaretlenebilen malzeme listesi. İşaret tek anlam taşır: “bu tamam”. Alışverişte evde olanı,
 * pişirirken tencereye gireni gösterir. Kaydedilmez, sayfadan çıkınca silinir.
 */
import type { Recipe } from '@/db/schema';
import { amountText } from './scale';
import { CheckBox } from '@/ui/field';
import styles from './recipe-page.module.css';

export function IngredientList({
  recipe,
  servings,
  ticked,
  onTick,
}: {
  recipe: Recipe;
  servings: number;
  ticked: ReadonlySet<string>;
  onTick: (id: string) => void;
}) {
  return (
    <ul className={styles.ingredients}>
      {recipe.ingredients.map((ingredient) => {
        const amount = amountText(ingredient, recipe.servings, servings);
        return (
          <li key={ingredient.id}>
            <label>
              <CheckBox
                checked={ticked.has(ingredient.id)}
                onChange={() => onTick(ingredient.id)}
              />
              <span>
                {amount && <strong>{amount}</strong>} {ingredient.name}{' '}
                {!amount && <span className="muted">(göz kararı)</span>}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

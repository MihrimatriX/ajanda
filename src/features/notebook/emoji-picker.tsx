/**
 * Emoji seçme penceresi; not düzenleyicisi açar. Listesi `emoji.ts` içindedir. Düğmenin yanında
 * açılan bir kutu değil penceredir: telefonda da kenara sığar, arama alanı kendiliğinden odaklanır.
 */
import { useState, type KeyboardEvent } from 'react';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { Empty } from '@/ui/page';
import { searchEmoji } from './emoji';
import styles from './emoji-picker.module.css';

/**
 * Ok tuşu basılınca gidilecek düğme. Satır uzunluğu ekrana göre değiştiği için yukarı ve aşağı,
 * sayıyla değil ekrandaki yerle bulunur: bir sonraki satırda, sütuna en yakın olan.
 */
function neighbour(buttons: readonly HTMLElement[], from: HTMLElement, key: string) {
  const index = buttons.indexOf(from);
  if (key === 'ArrowRight') return buttons[index + 1];
  if (key === 'ArrowLeft') return buttons[index - 1];
  if (key === 'Home') return buttons[0];
  if (key === 'End') return buttons.at(-1);
  const place = from.getBoundingClientRect();
  const down = key === 'ArrowDown';
  const others = (down ? buttons.slice(index + 1) : buttons.slice(0, index).toReversed()).map(
    (button) => ({ button, rect: button.getBoundingClientRect() }),
  );
  const row = others.find(({ rect }) => (down ? rect.top > place.top : rect.top < place.top));
  return others
    .filter(({ rect }) => rect.top === row?.rect.top)
    .toSorted((a, b) => Math.abs(a.rect.left - place.left) - Math.abs(b.rect.left - place.left))[0]
    ?.button;
}

const moves = new Set(['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End']);

export function EmojiPicker({
  onPick,
  onClose,
}: {
  onPick: (char: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const groups = searchEmoji(query);
  const first = groups[0]?.items[0];

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!moves.has(event.key) || !(event.target instanceof HTMLElement)) return;
    event.preventDefault();
    const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>('button')];
    neighbour(buttons, event.target, event.key)?.focus();
  };

  return (
    <Dialog title="Emoji ekle" onClose={onClose}>
      <div className="stack">
        <TextField
          label="Ara"
          type="search"
          placeholder="kahve, onay, fikir…"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // Aranan genelde ilk çıkandır; Enter onu alır. Tuşun kendi işi durdurulmazsa pencere
            // kapanıp odak nota geçer ve aynı Enter nota bir de satır başı yazar.
            if (event.key !== 'Enter' || !query.trim() || !first) return;
            event.preventDefault();
            onPick(first.char);
          }}
        />
        {groups.length === 0 && <Empty>Bu adla emoji yok. Başka bir kelime dene.</Empty>}
        {/* Yüzden çok düğmenin yalnız ilki Tab sırasındadır, içinde ok tuşlarıyla gezilir. */}
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- odak düğmelerdedir, tuşlar burada toplanır */}
        <div className={styles.groups} onKeyDown={onKeyDown}>
          {groups.map(({ title, items }) => (
            <section key={title} aria-label={title}>
              <h3 className="small muted">{title}</h3>
              <div className={styles.grid}>
                {items.map(({ char, name }) => (
                  <button
                    key={char}
                    type="button"
                    aria-label={name}
                    title={name}
                    tabIndex={char === first?.char ? 0 : -1}
                    onClick={() => onPick(char)}
                  >
                    {char}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </Dialog>
  );
}

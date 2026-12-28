/**
 * Hesap ve gitme çubuğu. Ctrl K (Mac'te ⌘ K) ya da üst çubuktaki düğmeyle açılır; kodu ilk açılışta
 * ayrı parça olarak iner (bkz. app/layout.tsx). Satırı `evaluate.ts` yorumlar, burada yazı alanı,
 * sonuç listesi ve seçilen sonucun eylemi var.
 *
 * WAI-ARIA'nın combobox kalıbıdır: ok tuşlarıyla gezerken odak yazı alanında kalır, seçili satır
 * `aria-activedescendant` ile bildirilir. `<datalist>` yetmezdi; satıra açıklama ve eylem konamaz.
 */
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { copyText } from '@/lib/files';
import { useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Icon, type IconName } from '@/ui/icon';
import { toast } from '@/ui/toast';
import { useRates } from '../money/rates';
import { addTask } from '../today/tasks';
import { evaluate, examples, type Result } from './evaluate';
import styles from './command-bar.module.css';

const icons: Record<Result['kind'], IconName> = {
  value: 'copy',
  password: 'copy',
  person: 'copy',
  info: 'help',
  go: 'right',
  task: 'add',
};
const hints: Record<Result['kind'], string> = {
  value: 'Kopyala',
  password: 'Kopyala',
  person: 'Kopyala',
  info: '',
  go: 'Git',
  task: 'Ekle',
};

export function CommandBar({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const today = useToday();
  const rates = useRates();
  const listId = useId();
  const [query, setQuery] = useState('');
  // `query`den türediği hâlde state'te: çizimde hesaplansaydı rastgele üretilen her çizimde değişirdi.
  const [results, setResults] = useState<Result[]>([]);
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState('');

  const type = (text: string) => {
    setQuery(text);
    setResults(evaluate(text, { today, rates }));
    setActive(0);
    setMessage('');
  };

  // Örnek ya da “Başka üret” düğmesine basınca imleç yazı alanında kalır; Enter hemen çalışır.
  const input = useRef<HTMLInputElement>(null);
  const typeFromButton = (text: string) => {
    type(text);
    input.current?.focus();
  };

  const run = async (result: Result | undefined) => {
    if (!result) return;
    switch (result.kind) {
      case 'value':
      case 'password':
      case 'person':
        setMessage(
          (await copyText(result.copy))
            ? 'Kopyalandı.'
            : 'Tarayıcı kopyalamaya izin vermedi; sonucu seçip elle kopyala.',
        );
        break;
      case 'go':
        onClose();
        await navigate(result.to);
        break;
      case 'task':
        await addTask(result.text, today);
        onClose();
        toast('Görev Bugün listesinde.');
        break;
      case 'info':
        break;
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void run(results[active]);
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && results.length > 0) {
      event.preventDefault();
      const by = event.key === 'ArrowDown' ? 1 : -1;
      setActive((active + by + results.length) % results.length);
    }
  };

  const optionId = (index: number) => `${listId}-${index}`;
  const random = results.some(({ kind }) => kind === 'password' || kind === 'person');

  return (
    <Dialog title="Hesapla ya da git" onClose={onClose} wide>
      <div className={styles.bar}>
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label="İşlem, komut ya da sayfa adı"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={results.length > 0 ? optionId(active) : undefined}
          placeholder="1250 + %20"
          autoComplete="off"
          spellCheck={false}
          className={styles.input}
          value={query}
          onChange={(event) => type(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <div role="listbox" id={listId} aria-label="Sonuçlar" className={styles.results}>
          {results.map((result, index) => (
            // Klavye yazı alanından yönetilir (aria-activedescendant); tıklama fare içindir.
            // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
            <div
              key={`${result.kind}-${result.title}`}
              role="option"
              id={optionId(index)}
              tabIndex={-1}
              aria-selected={index === active}
              className={styles.result}
              data-kind={result.kind}
              onClick={() => void run(result)}
            >
              <span className={styles.title}>{result.title}</span>
              <span className="muted small">{result.detail}</span>
              {hints[result.kind] && (
                <span className={styles.hint}>
                  {hints[result.kind]} <Icon name={icons[result.kind]} size={16} />
                </span>
              )}
            </div>
          ))}
        </div>
        {random && (
          <Button size="s" icon="dice" onClick={() => typeFromButton(query)}>
            Başka üret
          </Button>
        )}
        {/* Hep durur: canlı bölge iletiyle birlikte eklenirse ekran okuyucu onu kaçırabilir. */}
        <p role="status" className="small">
          {message}
          {query.trim() !== '' &&
            results.length === 0 &&
            'Bunu okuyamadım. Aşağıdaki örneklere bak.'}
        </p>
        {results.length === 0 && (
          <ul aria-label="Örnekler" className={styles.examples}>
            {examples.map(({ text, about }) => (
              <li key={text}>
                <button type="button" onClick={() => typeFromButton(text)}>
                  <span className="tabular">{text}</span>
                  <span className="muted small">{about}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}

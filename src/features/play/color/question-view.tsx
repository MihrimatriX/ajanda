/**
 * Tek renk sorusu, iki yönde de. Rakam tuşları seçer, seçimden sonra odak “Sonraki soru”ya geçer.
 * Renklerin adı cevap verilene kadar yalnız sırasıdır (“1. renk”); kodu söylemek cevabı verirdi.
 */
import { useEffect, useEffectEvent } from 'react';
import type { Rgb } from '@/lib/color';
import { focusOnMount } from '@/lib/focus';
import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { codeOf, cssOf, type Format, type Question } from './engine';
import styles from './color.module.css';

export type Mode = 'toColor' | 'toCode';

const Swatch = ({ rgb, className }: { rgb: Rgb; className?: string | undefined }) => (
  <span className={className} style={{ backgroundColor: cssOf(rgb) }} />
);

export function QuestionView({
  question,
  mode,
  format,
  chosen,
  last,
  onChoose,
  onNext,
}: {
  question: Question;
  mode: Mode;
  format: Format;
  /** Seçilen seçeneğin sırası; henüz seçilmediyse `undefined`. */
  chosen: number | undefined;
  last: boolean;
  onChoose: (option: number) => void;
  onNext: () => void;
}) {
  const { options, answer } = question;
  const target = options[answer];
  const answered = chosen !== undefined;

  const choose = (option: number) => {
    if (!answered && option >= 0 && option < options.length) onChoose(option);
  };
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    if (/^[1-6]$/.test(event.key)) choose(Number(event.key) - 1);
  });
  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!target) return null;
  const chosenColor = answered ? options[chosen] : undefined;
  return (
    <div className={styles.question}>
      {/* Odak başlığa verilir: basılan düğme gitti, ekran okuyucu yeni soruyu okusun. */}
      <h2 tabIndex={-1} ref={focusOnMount}>
        {mode === 'toColor' ? 'Bu kod hangi renk?' : 'Bu rengin kodu hangisi?'}
        {mode === 'toColor' && (
          <span className={`${styles.code} numeral`}>{codeOf(target, format)}</span>
        )}
      </h2>
      {mode === 'toCode' && (
        <div
          role="img"
          aria-label="Sorulan renk"
          className={styles.asked}
          style={{ backgroundColor: cssOf(target) }}
        />
      )}
      <ol className={mode === 'toColor' ? styles.swatches : styles.codes}>
        {options.map((rgb, i) => {
          const code = codeOf(rgb, format);
          const note = !answered ? '' : i === answer ? 'Doğrusu' : i === chosen ? 'Seçtiğin' : '';
          const numbered = mode === 'toColor';
          return (
            <li key={code}>
              <button
                type="button"
                aria-label={numbered && !answered ? `${i + 1}. renk` : undefined}
                // `disabled` olsaydı seçenekler cevaptan sonra okuyucuyla gezilemezdi.
                aria-disabled={answered}
                data-state={i === answer && answered ? 'right' : undefined}
                onClick={() => choose(i)}
              >
                {(numbered || answered) && <Swatch rgb={rgb} className={styles.swatch} />}
                <span className={styles.label}>
                  {numbered && !answered ? (
                    i + 1
                  ) : (
                    <span>
                      {numbered && <span className="sr-only">{i + 1}. renk,</span>} {code}{' '}
                    </span>
                  )}
                  {note && (
                    <span className={styles.note}>
                      <Icon name={i === answer ? 'check' : 'close'} size={16} />
                      {note}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className={styles.verdict}>
        <p role="status">
          {chosenColor &&
            (chosen === answer
              ? 'Doğru.'
              : `Yanlış. Seçtiğin ${codeOf(chosenColor, format)}, doğrusu ${codeOf(target, format)}.`)}
        </p>
        {answered && (
          <Button variant="primary" ref={focusOnMount} onClick={onNext}>
            {last ? 'Sonucu gör' : 'Sonraki soru'}
          </Button>
        )}
      </div>
    </div>
  );
}

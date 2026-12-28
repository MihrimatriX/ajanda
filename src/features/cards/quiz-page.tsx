/**
 * `/kartlar/:deckId/sinav`: destenin kendi kartlarından çoktan seçmeli sınav. Başlangıç, soru ve
 * sonuç ekranları ayrı adres değildir; hangisinin görüneceği soru listesi ile verilen cevap
 * sayısından çıkar. Sınav kaydedilmez: her cevap `reviews`e, yanlışlar kartın takvimine işlenir.
 */
import { useEffect, useEffectEvent, useState } from 'react';
import { useParams } from 'react-router';
import { NotFound } from '@/app/error-view';
import type { Deck } from '@/db/schema';
import { focusOnMount } from '@/lib/focus';
import { percent } from '@/lib/numbers';
import { useToday } from '@/lib/time';
import { Button, ButtonLink } from '@/ui/button';
import { Segmented } from '@/ui/field';
import { Icon } from '@/ui/icon';
import { Empty, Page, Section } from '@/ui/page';
import { isReady, recordAnswer, useDeck, useDeckCards } from './decks';
import { distinctAnswers, makeQuiz, OPTION_COUNT, type Question } from './quiz';
import styles from './study.module.css';

/** Tek soru. Rakam tuşları şık seçer, seçimden sonra odak “Devam”a geçer. */
function QuestionView({
  question,
  position,
  onNext,
}: {
  question: Question;
  position: string;
  onNext: (correct: boolean) => void;
}) {
  const today = useToday();
  const [chosen, setChosen] = useState<string | null>(null);
  const { card, options } = question;
  const correct = chosen === card.back;

  const choose = (option: string | undefined) => {
    if (chosen !== null || option === undefined) return;
    setChosen(option);
    void recordAnswer(card, option === card.back, today);
  };
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    choose(options[Number(event.key) - 1]);
  });
  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className={styles.session}>
      <p className="muted tabular">{position}</p>
      {/* Odak başlığa verilir: önceki “Devam” düğmesi gitti, ekran okuyucu yeni soruyu okusun. */}
      <h2 className={styles.front} tabIndex={-1} ref={focusOnMount}>
        {card.front}
      </h2>
      <ol className={styles.options}>
        {options.map((option, i) => {
          const state =
            chosen === null
              ? undefined
              : option === card.back
                ? 'right'
                : option === chosen
                  ? 'wrong'
                  : 'rest';
          return (
            <li key={option}>
              <button
                type="button"
                data-state={state}
                // `disabled` olsaydı odak kaybolur, doğru şık ekran okuyucuyla gezilemezdi.
                aria-disabled={chosen !== null}
                onClick={() => choose(option)}
              >
                <kbd>{i + 1}</kbd>
                <span>{option}</span>
                {state === 'right' && <Icon name="check" />}
                {state === 'wrong' && <Icon name="close" />}
              </button>
            </li>
          );
        })}
      </ol>
      <div className={styles.verdict}>
        <p role="status">
          {chosen !== null &&
            (correct
              ? 'Doğru.'
              : `Yanlış. Doğrusu: ${card.back}. Bu kart bugünün tekrarına eklendi.`)}
        </p>
        {chosen !== null && (
          <Button variant="primary" ref={focusOnMount} onClick={() => onNext(correct)}>
            Devam
          </Button>
        )}
      </div>
    </div>
  );
}

function QuizView({ deck }: { deck: Deck }) {
  const cards = useDeckCards(deck.id).filter(isReady);
  const [length, setLength] = useState('10');
  const [questions, setQuestions] = useState<readonly Question[] | null>(null);
  const [answers, setAnswers] = useState<readonly boolean[]>([]);

  const start = () => {
    setAnswers([]);
    // Sorular bir kez üretilip saklanır; canlı sorgu tazelenince şıklar yeniden karışmaz.
    setQuestions(makeQuiz(cards, length === 'all' ? cards.length : Number(length)));
  };

  const current = questions?.[answers.length];
  const wrong = questions?.filter((_, i) => answers[i] === false) ?? [];
  const right = answers.length - wrong.length;

  return (
    <Page
      title={`${deck.title}: sınav`}
      actions={<ButtonLink to={`/kartlar/${deck.id}`}>Desteye dön</ButtonLink>}
    >
      {distinctAnswers(cards) < OPTION_COUNT ? (
        <Empty>Dört şık çıkarmak için destede en az dört farklı cevap olmalı.</Empty>
      ) : questions === null ? (
        <div className="stack">
          <p>
            Şıklar destendeki öbür kartların cevaplarından gelir. Yanlış yaptığın kart bugün yeniden
            sorulur.
          </p>
          {cards.length > 10 && (
            <Segmented
              label="Kaç soru"
              hideLabel={false}
              value={length}
              onChange={setLength}
              options={[
                { value: '10', label: '10' },
                ...(cards.length > 20 ? [{ value: '20', label: '20' }] : []),
                { value: 'all', label: `Hepsi, ${cards.length}` },
              ]}
            />
          )}
          <div className="row">
            <Button variant="primary" icon="play" onClick={start}>
              Başla
            </Button>
          </div>
        </div>
      ) : current ? (
        <QuestionView
          // Her soru yeni bir bileşendir; seçim elle sıfırlanmaz.
          key={current.card.id}
          question={current}
          position={`Soru ${answers.length + 1}, toplam ${questions.length}`}
          onNext={(correct) => setAnswers([...answers, correct])}
        />
      ) : (
        <div className={styles.finished}>
          <h2 className={styles.score} tabIndex={-1} ref={focusOnMount}>
            <span className="numeral">%{percent(right, questions.length)}</span>
            <span>
              {questions.length} soruda {right} doğru
            </span>
          </h2>
          {wrong.length > 0 && (
            <Section title="Yeniden bakılacaklar">
              <dl className={styles.wrong}>
                {wrong.map(({ card }) => (
                  <div key={card.id}>
                    <dt>{card.front}</dt>
                    <dd>{card.back}</dd>
                  </div>
                ))}
              </dl>
            </Section>
          )}
          <div className="row">
            <Button variant="primary" onClick={start}>
              Yeni sınav
            </Button>
          </div>
        </div>
      )}
    </Page>
  );
}

export function QuizPage() {
  const { deckId = '' } = useParams();
  const deck = useDeck(deckId);
  return deck ? <QuizView deck={deck} /> : <NotFound />;
}

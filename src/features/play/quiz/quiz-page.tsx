/**
 * `/mola/test/:quizId`: testi çözme. Kapak, sorular ve sonuç ayrı adres değildir; hangisinin
 * görüneceği tek bir sayıdan (`step`) çıkar. Cevaplar saklanmaz, sayfadan çıkınca gider.
 */
import { useState } from 'react';
import { useParams } from 'react-router';
import { NotFound } from '@/app/error-view';
import type { Quiz } from '@/db/schema';
import { focusOnMount } from '@/lib/focus';
import { formatNumber } from '@/lib/numbers';
import { Button, ButtonLink } from '@/ui/button';
import { Bars } from '@/ui/charts/bars';
import { Empty, Page, Section } from '@/ui/page';
import { Paragraphs } from './maker-parts';
import { useQuiz } from './quizzes';
import { outcomeOf, resultNames, type Answers, type Question } from './score';
import styles from './quiz-page.module.css';

function QuestionView({
  question,
  index,
  count,
  answer,
  onAnswer,
  onBack,
  onNext,
}: {
  question: Question;
  index: number;
  count: number;
  answer: string | undefined;
  onAnswer: (optionId: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [missing, setMissing] = useState(false);
  const answered = question.options.some(({ id }) => id === answer);
  return (
    <form
      className={styles.question}
      onSubmit={(event) => {
        event.preventDefault();
        if (answered) onNext();
        else setMissing(true);
      }}
    >
      <p className={styles.progress}>
        <span className="numeral">
          {index + 1} / {count}
        </span>
      </p>
      <fieldset>
        <legend>
          {/* Odak soruya verilir: önceki “Devam” düğmesi yerinde kalsa da soru değişti. */}
          <h2 tabIndex={-1} ref={focusOnMount}>
            {question.text.trim() || `${index + 1}. soru`}
          </h2>
        </legend>
        {question.options.map((option, i) => (
          <label key={option.id} className={styles.option}>
            <input
              type="radio"
              name={question.id}
              value={option.id}
              checked={option.id === answer}
              onChange={() => {
                setMissing(false);
                onAnswer(option.id);
              }}
            />
            <span>{option.text.trim() || `${i + 1}. şık`}</span>
          </label>
        ))}
      </fieldset>
      {missing && (
        <p role="alert" className={styles.missing}>
          Devam etmek için bir şık seç.
        </p>
      )}
      <div className="row">
        <Button type="submit" variant="primary">
          {index + 1 === count ? 'Sonucu gör' : 'Devam'}
        </Button>
        {index > 0 && (
          <Button variant="quiet" onClick={onBack}>
            Önceki soru
          </Button>
        )}
      </div>
    </form>
  );
}

function ResultView({
  quiz,
  answers,
  onRestart,
}: {
  quiz: Quiz;
  answers: Answers;
  onRestart: () => void;
}) {
  const outcome = outcomeOf(quiz, answers);
  if (!outcome) return null;
  const { winner, tied, totals } = outcome;
  const names = resultNames(quiz);
  const nameOf = (id: string) => names.get(id) ?? '';
  return (
    <div className={styles.result}>
      <h2 tabIndex={-1} ref={focusOnMount}>
        <span className="muted">Sonucun</span> {nameOf(winner.id)}
      </h2>
      <Paragraphs text={winner.text} />
      <Section title="Puan dağılımı">
        <Bars
          bars={totals.map(({ result, points }) => ({ label: nameOf(result.id), value: points }))}
          format={(points) => `${formatNumber(points)} puan`}
        />
        <p className="muted small">
          {tied.length > 0 &&
            `${tied.map(({ id }) => `“${nameOf(id)}”`).join(' ve ')} ile eşit puan aldı. `}
          Eşitlikte listede önce yazılan sonuç çıkar.
        </p>
      </Section>
      <div className="row">
        <Button variant="primary" onClick={onRestart}>
          Yeniden çöz
        </Button>
      </div>
    </div>
  );
}

function QuizView({ quiz }: { quiz: Quiz }) {
  // -1 kapak, soru sayısı kadar olunca sonuç.
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Answers>({});
  const { questions } = quiz;
  const question = questions[step];
  const start = () => {
    setAnswers({});
    setStep(0);
  };

  return (
    <Page
      title={quiz.title.trim() || 'Adsız test'}
      actions={
        <>
          <ButtonLink to={`/mola/test/${quiz.id}/duzenle`} variant="quiet">
            Düzenle
          </ButtonLink>
          <ButtonLink to="/mola/test" icon="left" variant="quiet">
            Testler
          </ButtonLink>
        </>
      }
    >
      {questions.length === 0 || quiz.results.length === 0 ? (
        <Empty action={<ButtonLink to={`/mola/test/${quiz.id}/duzenle`}>Testi düzenle</ButtonLink>}>
          Bu testte soru ya da sonuç yok.
        </Empty>
      ) : step < 0 ? (
        <div className={styles.cover}>
          <Paragraphs text={quiz.intro} />
          <p className="muted">
            {questions.length} soru. Eğlence içindir, psikolojik bir değerlendirme değildir.
          </p>
          <div className="row">
            <Button variant="primary" onClick={start}>
              Başla
            </Button>
          </div>
        </div>
      ) : question ? (
        <QuestionView
          key={question.id}
          question={question}
          index={step}
          count={questions.length}
          answer={answers[question.id]}
          onAnswer={(optionId) => setAnswers({ ...answers, [question.id]: optionId })}
          onBack={() => setStep(step - 1)}
          onNext={() => setStep(step + 1)}
        />
      ) : (
        <ResultView quiz={quiz} answers={answers} onRestart={start} />
      )}
    </Page>
  );
}

export function PersonalityQuizPage() {
  const { quizId = '' } = useParams();
  const quiz = useQuiz(quizId);
  return quiz ? <QuizView key={quiz.id} quiz={quiz} /> : <NotFound />;
}

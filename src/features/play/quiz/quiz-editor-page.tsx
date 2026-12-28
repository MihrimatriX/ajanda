/**
 * `/mola/test/:quizId/duzenle`: test düzenleyicisi. Kaydet düğmesi yoktur, her değişiklik hemen
 * yazılır; metin alanları bu yüzden denetimsizdir (nedeni: docs/mimari.md).
 *
 * Puanlama iki basamaklıdır. İlk hâlinde her şık bir sonuca bağlanır ve 1 puan verir. “Ayrıntılı
 * puan” açılınca her şıkkın yanında bütün sonuçlar görünür. Kayıtta ayrı bir “mod” alanı yok: puanlar
 * basit hâle sığmıyorsa ayrıntı kendiliğinden açık gelir.
 */
import { useState } from 'react';
import { useParams } from 'react-router';
import { NotFound } from '@/app/error-view';
import type { Quiz } from '@/db/schema';
import { Button, ButtonLink, IconButton } from '@/ui/button';
import { Checkbox, SelectField, TextArea, TextField } from '@/ui/field';
import { Page, Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import { checkQuiz } from './check';
import {
  addOption,
  addQuestion,
  addResult,
  editOption,
  editQuestion,
  editResult,
  isSimpleQuiz,
  MAX_OPTIONS,
  MAX_POINTS,
  MIN_OPTIONS,
  MIN_QUESTIONS,
  MIN_RESULTS,
  removeResult,
  restorePoints,
  restoreResult,
  setPoints,
  simplify,
} from './edit';
import { focusPlace, insertAt, moveById, removeById } from './maker';
import { CheckList, RowActions } from './maker-parts';
import { editQuiz, useQuiz } from './quizzes';
import { resultNames, type Option, type Question, type Result } from './score';
import parts from './maker-parts.module.css';
import styles from './quiz-editor-page.module.css';

type Edit = (change: (quiz: Quiz) => Quiz) => void;

function ResultFields({
  quiz,
  result,
  index,
  edit,
}: {
  quiz: Quiz;
  result: Result;
  index: number;
  edit: Edit;
}) {
  const { id, title, text } = result;
  const name = `Sonuç ${index + 1}`;
  return (
    <li className={styles.item}>
      <h3>
        <span className="sr-only">Sonuç </span>
        <span className="numeral">{index + 1}</span>
      </h3>
      <RowActions
        name={name}
        first={index === 0}
        last={index === quiz.results.length - 1}
        onMove={(by) => edit((quiz) => ({ ...quiz, results: moveById(quiz.results, id, by) }))}
        onDelete={
          quiz.results.length > MIN_RESULTS
            ? () => {
                edit((quiz) => removeResult(quiz, id));
                toast('Sonuç silindi.', () => edit((now) => restoreResult(now, quiz, id)));
              }
            : undefined
        }
      />
      <div role="group" aria-label={name} className={styles.fields}>
        <TextField
          label="Adı"
          data-place={`result:${id}`}
          defaultValue={title}
          onChange={(event) => edit((quiz) => editResult(quiz, id, { title: event.target.value }))}
        />
        <TextArea
          label="Çıkınca okunacak metin"
          data-place={`result-text:${id}`}
          defaultValue={text}
          onChange={(event) => edit((quiz) => editResult(quiz, id, { text: event.target.value }))}
        />
      </div>
    </li>
  );
}

function OptionFields({
  quiz,
  question,
  option,
  index,
  detailed,
  edit,
}: {
  quiz: Quiz;
  question: Question;
  option: Option;
  index: number;
  detailed: boolean;
  edit: Edit;
}) {
  const { id, text, points } = option;
  const names = resultNames(quiz);
  const change = (next: Partial<Omit<Option, 'id'>>) =>
    edit((quiz) => editOption(quiz, question.id, id, next));
  // Etiketler yalnız ilk şıkta görünür, tablo başlığı gibi; öbürlerinde ekran okuyucuya kalır.
  const hideLabel = index > 0;
  return (
    <li className={styles.option}>
      <TextField
        label={index === 0 ? 'Şıklar' : `${index + 1}. şık`}
        hideLabel={hideLabel}
        data-place={`option:${id}`}
        defaultValue={text}
        onChange={(event) => change({ text: event.target.value })}
      />
      {!detailed && (
        <SelectField
          label={index === 0 ? 'Puanı kime' : `${index + 1}. şıkkın puanı kime`}
          hideLabel={hideLabel}
          className={styles.target}
          data-place={`points:${id}`}
          value={quiz.results.find((result) => (points[result.id] ?? 0) > 0)?.id ?? ''}
          onChange={(event) =>
            change({ points: event.target.value ? { [event.target.value]: 1 } : {} })
          }
        >
          <option value="">Kimseye</option>
          {quiz.results.map((result) => (
            <option key={result.id} value={result.id}>
              {names.get(result.id)}
            </option>
          ))}
        </SelectField>
      )}
      {question.options.length > MIN_OPTIONS && (
        <IconButton
          icon="close"
          label={`Sil: ${index + 1}. şık`}
          className={styles.remove}
          onClick={() => {
            edit((quiz) =>
              editQuestion(quiz, question.id, (question) => ({
                ...question,
                options: removeById(question.options, id),
              })),
            );
            toast('Şık silindi.', () =>
              edit((quiz) =>
                editQuestion(quiz, question.id, (question) => ({
                  ...question,
                  options: insertAt(question.options, index, option),
                })),
              ),
            );
          }}
        />
      )}
      {detailed && (
        <fieldset className={styles.points}>
          <legend className="sr-only">{index + 1}. şıkkın puanları</legend>
          {quiz.results.map((result, i) => (
            <SelectField
              key={result.id}
              label={names.get(result.id) ?? ''}
              data-place={i === 0 ? `points:${id}` : undefined}
              value={points[result.id] ?? 0}
              onChange={(event) =>
                change({ points: setPoints(points, result.id, Number(event.target.value)) })
              }
            >
              {Array.from({ length: MAX_POINTS + 1 }, (_, value) => (
                <option key={value}>{value}</option>
              ))}
            </SelectField>
          ))}
        </fieldset>
      )}
    </li>
  );
}

function QuestionFields({
  quiz,
  question,
  index,
  detailed,
  edit,
}: {
  quiz: Quiz;
  question: Question;
  index: number;
  detailed: boolean;
  edit: Edit;
}) {
  const { id, text, options } = question;
  const name = `Soru ${index + 1}`;
  return (
    <li className={styles.item}>
      <h3>
        <span className="sr-only">Soru </span>
        <span className="numeral">{index + 1}</span>
      </h3>
      <RowActions
        name={name}
        first={index === 0}
        last={index === quiz.questions.length - 1}
        onMove={(by) => edit((quiz) => ({ ...quiz, questions: moveById(quiz.questions, id, by) }))}
        onDelete={
          quiz.questions.length > MIN_QUESTIONS
            ? () => {
                edit((quiz) => ({ ...quiz, questions: removeById(quiz.questions, id) }));
                toast('Soru silindi.', () =>
                  edit((quiz) => ({
                    ...quiz,
                    questions: insertAt(quiz.questions, index, question),
                  })),
                );
              }
            : undefined
        }
      />
      <div role="group" aria-label={name} className={styles.fields}>
        <TextField
          label="Soru"
          data-place={`question:${id}`}
          defaultValue={text}
          onChange={(event) =>
            edit((quiz) =>
              editQuestion(quiz, id, (question) => ({ ...question, text: event.target.value })),
            )
          }
        />
        <ul className={styles.options}>
          {options.map((option, i) => (
            <OptionFields
              key={option.id}
              quiz={quiz}
              question={question}
              option={option}
              index={i}
              detailed={detailed}
              edit={edit}
            />
          ))}
        </ul>
        {options.length < MAX_OPTIONS && (
          <div className="row">
            <Button
              size="s"
              variant="quiet"
              icon="add"
              onClick={() => edit((quiz) => addOption(quiz, id))}
            >
              Şık ekle
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

function QuizEditor({ quiz }: { quiz: Quiz }) {
  const [wantsDetail, setWantsDetail] = useState(false);
  const detailed = wantsDetail || !isSimpleQuiz(quiz);
  const edit: Edit = (change) => void editQuiz(quiz.id, change);

  return (
    <Page
      title="Testi düzenle"
      actions={
        <>
          <ButtonLink to={`/mola/test/${quiz.id}`} variant="primary" icon="play">
            Testi çöz
          </ButtonLink>
          <ButtonLink to="/mola/test" icon="left" variant="quiet">
            Testler
          </ButtonLink>
        </>
      }
    >
      <div className={parts.editor}>
        <div className={parts.columns}>
          <div className={`stack ${parts.side}`}>
            <TextField
              label="Testin adı"
              data-place="title"
              defaultValue={quiz.title}
              onChange={(event) => edit((quiz) => ({ ...quiz, title: event.target.value }))}
            />
            <TextArea
              label="Giriş"
              hint="Testten önce okunur, boş bırakabilirsin."
              defaultValue={quiz.intro}
              onChange={(event) => edit((quiz) => ({ ...quiz, intro: event.target.value }))}
            />
            <Section title="Sonuçlar">
              <p className="muted small">
                En çok puanı toplayan çıkar. Eşitlikte üstte olan kazanır.
              </p>
              <ol className={styles.items}>
                {quiz.results.map((result, i) => (
                  <ResultFields key={result.id} quiz={quiz} result={result} index={i} edit={edit} />
                ))}
              </ol>
              <div className="row">
                <Button icon="add" onClick={() => edit(addResult)}>
                  Sonuç ekle
                </Button>
              </div>
            </Section>
          </div>

          <div className={parts.main}>
            <Section
              title="Sorular"
              actions={
                <Checkbox
                  label="Ayrıntılı puan"
                  checked={detailed}
                  onChange={(event) => {
                    setWantsDetail(event.target.checked);
                    if (event.target.checked || isSimpleQuiz(quiz)) return;
                    edit(simplify);
                    toast('Her şık tek sonuca 1 puan veriyor.', () =>
                      edit((now) => restorePoints(now, quiz)),
                    );
                  }}
                />
              }
            >
              <p className="muted small">
                {detailed
                  ? `Bir şık birden çok sonuca, 0 ile ${MAX_POINTS} arası puan verebilir.`
                  : 'Her şık, seçtiğin sonuca 1 puan verir.'}
              </p>
              <ol className={styles.items}>
                {quiz.questions.map((question, i) => (
                  <QuestionFields
                    key={question.id}
                    quiz={quiz}
                    question={question}
                    index={i}
                    detailed={detailed}
                    edit={edit}
                  />
                ))}
              </ol>
              <div className="row">
                <Button icon="add" onClick={() => edit(addQuestion)}>
                  Soru ekle
                </Button>
              </div>
            </Section>
          </div>

          <div className={parts.checks}>
            <CheckList
              issues={checkQuiz(quiz)}
              done="Eksik yok, her sonuç çıkabiliyor."
              onOpen={({ place }) => focusPlace(place)}
            />
          </div>
        </div>
      </div>
    </Page>
  );
}

export function QuizEditorPage() {
  const { quizId = '' } = useParams();
  const quiz = useQuiz(quizId);
  return quiz ? <QuizEditor key={quiz.id} quiz={quiz} /> : <NotFound />;
}

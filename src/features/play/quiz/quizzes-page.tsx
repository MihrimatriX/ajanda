/** `/mola/test`: kullanıcının hazırladığı “hangisisin” testleri. Yenisi doğrudan düzenleyiciye gider. */
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { GamePage } from '@/features/play/game-page';
import { Button, ButtonLink, IconButton } from '@/ui/button';
import { Empty } from '@/ui/page';
import { Row, Rows, TitleDialog } from './maker-parts';
import { addQuiz, deleteQuiz, useQuizzes } from './quizzes';

export function QuizzesPage() {
  const navigate = useNavigate();
  const quizzes = useQuizzes();
  const [adding, setAdding] = useState(false);

  return (
    <GamePage
      width="narrow"
      title="Testler"
      actions={
        quizzes.length > 0 && (
          <Button variant="primary" icon="add" onClick={() => setAdding(true)}>
            Yeni test
          </Button>
        )
      }
    >
      {quizzes.length === 0 ? (
        <Empty
          action={
            <Button variant="primary" onClick={() => setAdding(true)}>
              İlk testi hazırla
            </Button>
          }
        >
          “Hangi mevsimsin?” gibi bir test hazırla: birkaç sonuç yaz, soruların her şıkkını bir
          sonuca bağla. En çok puanı toplayan sonuç çıkar.
        </Empty>
      ) : (
        <Rows>
          {quizzes.map((quiz) => {
            const title = quiz.title.trim() || 'Adsız test';
            return (
              <Row
                key={quiz.id}
                title={title}
                about={`${quiz.questions.length} soru, ${quiz.results.length} sonuç`}
              >
                <ButtonLink to={`/mola/test/${quiz.id}`} aria-label={`Çöz: ${title}`}>
                  Çöz
                </ButtonLink>
                <ButtonLink
                  to={`/mola/test/${quiz.id}/duzenle`}
                  variant="quiet"
                  aria-label={`Düzenle: ${title}`}
                >
                  Düzenle
                </ButtonLink>
                <IconButton
                  icon="trash"
                  label={`Sil: ${title}`}
                  onClick={() => void deleteQuiz(quiz)}
                />
              </Row>
            );
          })}
        </Rows>
      )}
      {adding && (
        <TitleDialog
          title="Yeni test"
          placeholder="Hangi mevsimsin?"
          onClose={() => setAdding(false)}
          onCreate={async (title) => navigate(`/mola/test/${await addQuiz(title)}/duzenle`)}
        />
      )}
    </GamePage>
  );
}

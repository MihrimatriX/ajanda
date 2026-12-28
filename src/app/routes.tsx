/**
 * Adres tablosu: hangi yol hangi sayfayı açar, hata olunca ne görünür.
 *
 * React Router'ın data router'ı yalnız `lazy`, hata sınırı ve gezinme durumu için kullanılır.
 * `loader` ve `action` yoktur: kayıtlar tarayıcıdadır ve canlı sorguyla okunur (db/db.ts), yazmadan
 * sonra yeniden yüklenecek bir şey kalmaz.
 */
import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { ErrorView, NotFound } from './error-view';
import { Layout } from './layout';

/** Kodu kendi parçasında inen sayfa. `path` verilmezse üst yolun kendi sayfasıdır. */
const page = (
  path: string | undefined,
  Component: () => Promise<ComponentType>,
  children?: RouteObject[],
): RouteObject => {
  const lazy = { Component };
  return path === undefined ? { index: true, lazy } : { path, lazy, ...(children && { children }) };
};

/**
 * Uygulamanın adresleri. React Router'ın `lazy`si, sayfa kodu gelmeden adresi değiştirmez;
 * o sırada eski sayfa ekranda kalır, boş ekran görünmez.
 *
 * Sabit dizi değil işlev: yönlendirici, inen parçaları `lazy` nesnesinden silerek işaretler.
 * Aynı dizi ikinci bir yönlendiriciye verilirse (testlerde olduğu gibi) sayfalar 404 döner.
 */
export const createRoutes = (): RouteObject[] => [
  {
    element: <Layout />,
    ErrorBoundary: ErrorView,
    // İlk açılışta, sayfanın kodu inene kadar kabuğun yerine çizilir. Bilerek boş; hiç
    // verilmezse React Router konsola uyarı yazar.
    HydrateFallback: () => null,
    children: [
      {
        // İkinci sınır: sayfa hata verirse yan sekmeler yerinde kalır, başka bölüme geçilebilir.
        ErrorBoundary: ErrorView,
        children: [
          page(undefined, async () => (await import('@/features/today/today-page')).TodayPage),
          page('odak', async () => (await import('@/features/focus/focus-page')).FocusPage),
          page(
            'defter/:noteId?',
            async () => (await import('@/features/notebook/notebook-page')).NotebookPage,
          ),
          page('para', async () => (await import('@/features/money/money-layout')).MoneyLayout, [
            page(undefined, async () => (await import('@/features/money/ledger-page')).LedgerPage),
            page(
              'birikim',
              async () => (await import('@/features/money/savings-page')).SavingsPage,
            ),
            page('bolusme', async () => (await import('@/features/money/split-page')).SplitPage),
            page('kur', async () => (await import('@/features/money/rates-page')).RatesPage),
          ]),
          page('kartlar', async () => (await import('@/features/cards/decks-page')).DecksPage),
          page(
            'kartlar/:deckId',
            async () => (await import('@/features/cards/deck-page')).DeckPage,
          ),
          page(
            'kartlar/:deckId/calis',
            async () => (await import('@/features/cards/study-page')).StudyPage,
          ),
          page(
            'kartlar/:deckId/sinav',
            async () => (await import('@/features/cards/quiz-page')).QuizPage,
          ),
          page(
            'kariyer',
            async () => (await import('@/features/career/career-layout')).CareerLayout,
            [
              page(undefined, async () => (await import('@/features/career/board-page')).BoardPage),
              page(
                'basvuru/:applicationId',
                async () => (await import('@/features/career/application-page')).ApplicationPage,
              ),
              page('cv', async () => (await import('@/features/career/cv-page')).CvPage),
              page(
                'fotograf',
                async () => (await import('@/features/career/photo-page')).PhotoPage,
              ),
              page(
                'kartvizit',
                async () => (await import('@/features/career/business-card-page')).BusinessCardPage,
              ),
              page(
                'imza',
                async () => (await import('@/features/career/signature-page')).SignaturePage,
              ),
              page(
                'github',
                async () => (await import('@/features/career/github-page')).GithubPage,
              ),
            ],
          ),
          page('yasam', async () => (await import('@/features/life/life-layout')).LifeLayout, [
            page(
              undefined,
              async () => (await import('@/features/life/recipes/recipes-page')).RecipesPage,
            ),
            page(
              'tarif/:recipeId',
              async () => (await import('@/features/life/recipes/recipe-page')).RecipePage,
            ),
            page(
              'antrenman',
              async () => (await import('@/features/life/workout/workouts-page')).WorkoutsPage,
            ),
            page(
              'antrenman/:workoutId',
              async () => (await import('@/features/life/workout/workout-page')).WorkoutPage,
            ),
            page(
              'hava',
              async () => (await import('@/features/life/weather/weather-page')).WeatherPage,
            ),
          ]),
          page('mola', async () => (await import('@/features/play/play-page')).PlayPage),
          page(
            'mola/xox',
            async () =>
              (await import('@/features/play/tic-tac-toe/tic-tac-toe-page')).TicTacToePage,
          ),
          page(
            'mola/tas-kagit-makas',
            async () =>
              (await import('@/features/play/rock-paper-scissors/rock-paper-scissors-page'))
                .RockPaperScissorsPage,
          ),
          page(
            'mola/renk',
            async () => (await import('@/features/play/color/color-page')).ColorPage,
          ),
          page(
            'mola/yirmi-bir',
            async () => (await import('@/features/play/blackjack/blackjack-page')).BlackjackPage,
          ),
          page(
            'mola/satranc',
            async () => (await import('@/features/play/chess/chess-page')).ChessPage,
          ),
          page('mola/kosu', async () => (await import('@/features/play/dino/dino-page')).DinoPage),
          page(
            'mola/yazma-hizi',
            async () => (await import('@/features/play/typing/typing-page')).TypingPage,
          ),
          page(
            'mola/davul',
            async () => (await import('@/features/play/drums/drums-page')).DrumsPage,
          ),
          page(
            'mola/piyano',
            async () => (await import('@/features/play/piano/piano-page')).PianoPage,
          ),
          page(
            'mola/uyum',
            async () => (await import('@/features/play/match/match-page')).MatchPage,
          ),
          page(
            'mola/gorsel-saka',
            async () => (await import('@/features/play/meme/meme-page')).MemePage,
          ),
          page(
            'mola/test',
            async () => (await import('@/features/play/quiz/quizzes-page')).QuizzesPage,
          ),
          page(
            'mola/test/:quizId',
            async () => (await import('@/features/play/quiz/quiz-page')).PersonalityQuizPage,
          ),
          page(
            'mola/test/:quizId/duzenle',
            async () => (await import('@/features/play/quiz/quiz-editor-page')).QuizEditorPage,
          ),
          page(
            'mola/hikaye',
            async () => (await import('@/features/play/story/stories-page')).StoriesPage,
          ),
          page(
            'mola/hikaye/:storyId',
            async () => (await import('@/features/play/story/story-page')).StoryPage,
          ),
          page(
            'mola/hikaye/:storyId/duzenle',
            async () => (await import('@/features/play/story/story-editor-page')).StoryEditorPage,
          ),
          page(
            'mola/macera',
            async () => (await import('@/features/play/story/adventure-page')).AdventurePage,
          ),
          page(
            'mola/ara',
            async () => (await import('@/features/play/break/break-page')).BreakPage,
          ),
          page('ozet', async () => (await import('@/features/summary/summary-page')).SummaryPage),
          page(
            'ayarlar',
            async () => (await import('@/features/settings/settings-page')).SettingsPage,
          ),
          page('yardim', async () => (await import('@/features/help/help-page')).HelpPage),
          { path: '*', Component: NotFound },
        ],
      },
    ],
  },
];

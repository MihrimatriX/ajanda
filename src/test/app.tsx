/** Akış testlerinin (src/test/flows) ve routes.test.tsx'in uygulamayı açtığı yer. */
import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { createRoutes } from '@/app/routes';

export interface App {
  user: UserEvent;
  router: ReturnType<typeof createMemoryRouter>;
}

/** Uygulamanın tamamını verilen adreste açar: gerçek yollar, gerçek veri katmanı. */
export async function openApp(path = '/'): Promise<App> {
  const router = createMemoryRouter(createRoutes(), { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  await screen.findByRole('heading', { level: 1 }, { timeout: 15_000 });
  return { user: userEvent.setup(), router };
}

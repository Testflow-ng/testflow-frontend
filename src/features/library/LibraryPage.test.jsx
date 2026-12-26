import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../components/ui/Toast.jsx';
import LibraryPage from './LibraryPage.jsx';

vi.mock('../advertising/AdSlot.jsx', () => ({ default: () => null }));
vi.mock('../subjects/useSubjects.js', () => ({
  useSubjects: () => ({ data: [{ code: 'MTH101', title: 'Elementary Mathematics I' }] }),
}));
vi.mock('./api.js', () => ({
  libraryApi: {
    listBooks: async () => ({ books: [], total: 0 }),
    reading: async () => [],
  },
}));

function renderLibrary(path) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>
          <LibraryPage />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('sharing a course library', () => {
  it('shares the full public course from the results heading, not the filtered view', async () => {
    renderLibrary('/library?subject=MTH101&q=limits&level=100&type=textbook&bookmarks=1');

    const course = screen.getByRole('region', { name: 'MTH 101 library' });
    expect(within(course).getByText('Results for “limits”')).toBeInTheDocument();
    fireEvent.click(within(course).getByRole('button', { name: 'Share MTH 101 library' }));

    const dialog = await screen.findByRole('dialog', { name: 'Share MTH 101 library' });
    expect(within(dialog).getByText('Anyone with this link can browse the full MTH 101 library. Your filters aren’t included.')).toBeInTheDocument();
    expect(within(dialog).getByText(`${window.location.origin}/library/mth-101?ref=library`)).toBeInTheDocument();
  });

  it('does not offer course sharing without a subject', async () => {
    renderLibrary('/library?type=textbook');
    expect(await screen.findByText('The library is empty')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /share.*library/i })).not.toBeInTheDocument();
  });
});

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { ToastProvider } from '../../components/ui/Toast.jsx';
import PublicCoursePage from './PublicCoursePage.jsx';
import { libraryApi } from './api.js';

vi.mock('./api.js', () => ({
  libraryApi: { getPublicCourse: vi.fn(), requestMaterial: vi.fn() },
}));
vi.mock('./flags.js', () => ({ useLibraryGated: () => false }));
vi.mock('../auth/useAuth.js', () => ({
  useAuth: () => ({ isAuthenticated: false, isLoading: false, user: null }),
}));

const payload = {
  course: {
    code: 'MTH101',
    displayCode: 'MTH 101',
    title: 'Elementary Mathematics I',
    level: 100,
    semester: 'first',
  },
  counts: { slides: 1, textbooks: 1, notes: 1, questions: 240, topics: 2 },
  materials: [
    {
      id: 'b1',
      title: 'Elementary Mathematics I',
      type: 'textbook',
      pages: 148,
      access: 'pass',
      topics: ['Algebra'],
    },
    {
      id: 's1',
      title: 'Limits slides',
      type: 'slides',
      pages: 42,
      access: 'free',
      shareUrl: 'https://www.testflow.com.ng/s/book/x',
    },
    {
      id: 'p1',
      title: 'Past questions workbook',
      type: 'textbook',
      access: 'paid',
    },
  ],
  notes: [{ id: 'n1', title: 'Week 3 notes', access: 'free' }],
  topics: [{ name: 'Limits', count: 40 }],
  relatedCourses: [{ code: 'MTH102', slug: 'mth-102', title: 'Elementary Mathematics II' }],
};

function renderPage(path = '/library/mth-101') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/library/:courseSlug" element={<PublicCoursePage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('PublicCoursePage', () => {
  it('shows counts, slides first, access labels and a practise CTA that preserves the course', async () => {
    libraryApi.getPublicCourse.mockResolvedValue(payload);
    renderPage('/library/mth-101?ref=whatsapp');

    expect(await screen.findByRole('heading', { level: 1, name: /MTH 101/ })).toBeInTheDocument();
    expect(libraryApi.getPublicCourse).toHaveBeenCalledWith('mth-101', 'whatsapp');
    expect(screen.getByText('240')).toBeInTheDocument();
    expect(screen.getByText('Limits')).toBeInTheDocument();
    // Hero meta chips and section headings survive the polish.
    expect(screen.getByText('100 level')).toBeInTheDocument();
    expect(screen.getByText('first')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Topics/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Slides and textbooks/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Related courses/ })).toBeInTheDocument();

    const titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titles.indexOf('Limits slides')).toBeLessThan(titles.indexOf('Elementary Mathematics I'));
    expect(screen.getAllByText('Free to read')).toHaveLength(3);
    expect(screen.getByText('In Library')).toBeInTheDocument();
    expect(screen.queryByText(/Student Pass/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Open in library' }).map((link) => link.getAttribute('href')))
      .toContain('/login?next=%2Flibrary%3Fsubject%3DMTH101%26type%3Dnotes');

    const practise = screen.getByRole('link', {
      name: /Practise MTH 101 questions/,
    });
    expect(practise).toHaveAttribute('href', '/register?next=%2Fcourses%3Fsubject%3DMTH101');

    const whatsapp = screen.getByRole('link', { name: /Share to WhatsApp/ });
    expect(decodeURIComponent(whatsapp.getAttribute('href'))).toContain('ref=whatsapp');
    expect(screen.getByRole('link', { name: /MTH 102/ })).toHaveAttribute('href', '/library/mth-102');
  });

  it('sends a missing-material request for an empty shelf', async () => {
    libraryApi.getPublicCourse.mockResolvedValue({
      course: {
        code: 'GST112',
        displayCode: 'GST 112',
        title: 'Nigerian Peoples and Culture',
      },
      counts: { slides: 0, textbooks: 0, notes: 0, questions: 0, topics: 0 },
      materials: [],
      notes: [],
      topics: [],
      relatedCourses: [],
    });
    libraryApi.requestMaterial.mockResolvedValue({ ok: true });
    renderPage('/library/gst-112');

    expect(await screen.findByText(/Nothing on the GST 112 shelf yet/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Details/), {
      target: { value: 'Week 2 slides please' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Request material/ }));

    await waitFor(() =>
      expect(libraryApi.requestMaterial).toHaveBeenCalledWith('gst-112', {
        materialType: 'slides',
        message: 'Week 2 slides please',
      }),
    );
    expect(await screen.findByText('Request sent')).toBeInTheDocument();
  });

  it('shows a helpful not-found state with request capture on a 404', async () => {
    libraryApi.getPublicCourse.mockRejectedValue({
      status: 404,
      message: 'Course not found',
    });
    renderPage('/library/zzz-999');
    expect(await screen.findByText(/We could not find ZZZ 999/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Request material/ })).toBeInTheDocument();
  });
});

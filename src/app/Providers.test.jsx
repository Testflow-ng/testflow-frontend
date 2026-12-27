import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../api/public.js', () => ({
  publicApi: {
    getStats: () => Promise.resolve(null),
    getCourses: () => Promise.resolve([]),
    getCourse: () => Promise.resolve(null),
    getQuestions: () => Promise.resolve([]),
  },
}));

import Providers from './Providers.jsx';

/**
 * The whole platform app has to reach a painted heading, not a blank root. This guards the
 * shell itself: providers, router, auth probe and the landing page in one pass.
 */
describe('Providers', () => {
  it('paints the landing page instead of an empty root', async () => {
    const { container } = render(<Providers />);
    const heading = await screen.findByRole('heading', { level: 1 }, { timeout: 4000 });
    expect(heading).toBeInTheDocument();
    expect(container.querySelector('#root')).toBeNull();
    expect(container.innerHTML.length).toBeGreaterThan(2000);
  });
});

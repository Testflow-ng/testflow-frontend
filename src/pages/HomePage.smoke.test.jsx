import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '../test/customRender.jsx';

vi.mock('../features/auth/useAuth.js', () => ({ useAuth: () => ({ isAuthenticated: false, isLoading: false }) }));
vi.mock('../features/workspace/useWorkspace.js', () => ({ useOrganizations: () => ({ data: [] }) }));
vi.mock('../api/public.js', () => ({ publicApi: { getStats: () => Promise.reject(new Error('offline')) } }));

import HomePage from './HomePage.jsx';

describe('HomePage', () => {
  it('renders the hero headline, the console stage and the interactive demo', () => {
    render(<HomePage />);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent(/before/i);
    expect(document.querySelector('.hm-stage')).not.toBeNull();
    expect(screen.getAllByRole('button').length).toBeGreaterThan(5);
  });
});

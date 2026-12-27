import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { render } from '../../../test/customRender.jsx';
import OrganizationsScreen from './OrganizationsScreen.jsx';

const auth = { user: { role: 'super_admin' } };
vi.mock('../../auth/useAuth.js', () => ({ useAuth: () => auth }));

vi.mock('../useAdmin.js', () => ({
  useAllAdminOrganizations: vi.fn(),
}));

import { useAllAdminOrganizations } from '../useAdmin.js';

const orgs = [
  { id: 'org1', name: 'Grace CBT', slug: 'grace', status: 'active', contactEmail: 'hello@grace.test', timezone: 'Africa/Lagos', createdAt: '2026-01-10T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z' },
  { id: 'org2', name: 'Grace CBT Annex', slug: 'grace-annex', status: 'active', contactEmail: 'hello@grace.test', timezone: 'Africa/Lagos', createdAt: '2026-02-10T00:00:00.000Z', updatedAt: '2026-12-02T00:00:00.000Z' },
  { id: 'org3', name: 'Bright Minds Academy', slug: 'bright-minds', status: 'suspended', contactEmail: 'admin@bright.test', timezone: 'Africa/Lagos', createdAt: '2026-03-10T00:00:00.000Z', updatedAt: '2026-12-03T00:00:00.000Z' },
];

describe('OrganizationsScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.user = { role: 'super_admin' };
    useAllAdminOrganizations.mockReturnValue({
      data: { items: orgs, total: orgs.length, loaded: orgs.length, complete: true },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
  });

  it('lists organisations and their lifecycle status', () => {
    render(<OrganizationsScreen />);
    expect(screen.getByRole('heading', { name: 'Organizations' })).toBeInTheDocument();
    expect(screen.getAllByText('Grace CBT').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Bright Minds Academy').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Suspended').length).toBeGreaterThan(0);
  });

  it('shows suspected relationships for human review without merge actions', () => {
    render(<OrganizationsScreen />);
    fireEvent.click(screen.getByRole('radio', { name: /relationship review \(1\)/i }));
    expect(screen.getByText(/Signals, not proof/i)).toBeInTheDocument();
    expect(screen.getByText(/Same contact email/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /merge/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
  });

  it('does not open organisation data to non-super admins', () => {
    auth.user = { role: 'admin' };
    render(<OrganizationsScreen />);
    expect(screen.getByText(/needs super-admin access/i)).toBeInTheDocument();
    expect(useAllAdminOrganizations).not.toHaveBeenCalled();
  });
});

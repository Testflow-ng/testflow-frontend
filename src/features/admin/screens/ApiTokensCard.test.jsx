import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { render } from '../../../test/customRender.jsx';
import ApiTokensCard from './ApiTokensCard.jsx';
import {
  ADMIN_API_TOKEN_SCOPES, ALL_API_TOKEN_SCOPES, DEFAULT_API_TOKEN_SCOPES,
  ELEVATED_API_TOKEN_SCOPES,
} from '../apiTokenScopes.js';

vi.mock('../api.js', () => ({
  adminApi: {
    listApiTokens: vi.fn(),
    createApiToken: vi.fn(),
    revokeApiToken: vi.fn(),
  },
}));

const auth = { user: { role: 'super_admin' } };
vi.mock('../../auth/useAuth.js', () => ({
  useAuth: () => auth,
}));

import { adminApi } from '../api.js';

const existingToken = {
  id: 'tok1',
  name: 'Muse manager',
  prefix: 'tf_mcp_ab12cd34',
  scopes: ['subjects:read', 'library:draft'],
  owner: 'a1',
  expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  revokedAt: null,
  lastUsedAt: null,
  createdAt: new Date().toISOString(),
};

describe('ApiTokensCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.user = { role: 'super_admin' };
    adminApi.listApiTokens.mockResolvedValue([existingToken]);
  });

  it('lets a normal admin create a read+draft token, hiding publish/write scopes', async () => {
    auth.user = { role: 'admin' };
    render(<ApiTokensCard />);

    expect(await screen.findByText('Muse manager')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create token/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/token name/i)).toBeInTheDocument();
    expect(screen.getByText(/read and draft scopes only/i)).toBeInTheDocument();
    for (const scope of ELEVATED_API_TOKEN_SCOPES) {
      expect(screen.queryByRole('checkbox', { name: new RegExp(scope) })).not.toBeInTheDocument();
    }
    for (const scope of ADMIN_API_TOKEN_SCOPES) {
      expect(screen.getByRole('checkbox', { name: new RegExp(scope) })).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: /select all scopes/i })).not.toBeInTheDocument();
    expect(adminApi.listApiTokens).toHaveBeenCalled();
  });

  it('lists existing tokens with status, prefix and scopes', async () => {
    render(<ApiTokensCard />);

    expect(await screen.findByText('Muse manager')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText(/tf_mcp_ab12cd34/)).toBeInTheDocument();
    // Once as the token's scope badge, once as a create-form checkbox label.
    expect(screen.getAllByText('library:draft').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('button', { name: /^revoke$/i })).toBeInTheDocument();
  });

  it('ticks only the read and draft scopes by default and warns about publish scopes', async () => {
    render(<ApiTokensCard />);
    await screen.findByText('Muse manager');

    for (const scope of DEFAULT_API_TOKEN_SCOPES) {
      expect(screen.getByRole('checkbox', { name: new RegExp(scope) })).toBeChecked();
    }
    for (const scope of ALL_API_TOKEN_SCOPES.filter((s) => !DEFAULT_API_TOKEN_SCOPES.includes(s))) {
      expect(screen.getByRole('checkbox', { name: new RegExp(scope) })).not.toBeChecked();
    }
    expect(ALL_API_TOKEN_SCOPES).toHaveLength(32);
    expect(screen.getByText(/change live content, delete data, move money/i)).toBeInTheDocument();
  });

  it('selects every scope for a full manager token and sends them in canonical order', async () => {
    adminApi.createApiToken.mockResolvedValue({
      token: 'tf_mcp_full123.plaintext-secret',
      apiToken: { ...existingToken, id: 'tok3', name: 'Muse manager', scopes: ALL_API_TOKEN_SCOPES },
    });
    render(<ApiTokensCard />);
    await screen.findByText('Muse manager');

    fireEvent.click(screen.getByRole('button', { name: /select all scopes/i }));
    for (const scope of ALL_API_TOKEN_SCOPES) {
      expect(screen.getByRole('checkbox', { name: new RegExp(scope) })).toBeChecked();
    }
    expect(screen.getByText(/full manager token/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/token name/i), { target: { value: 'Muse manager' } });
    fireEvent.click(screen.getByRole('button', { name: /create token/i }));

    await waitFor(() => expect(adminApi.createApiToken).toHaveBeenCalledTimes(1));
    expect(adminApi.createApiToken.mock.calls[0][0].scopes).toEqual(ALL_API_TOKEN_SCOPES);
  });

  it('creates a token with name, scopes and expiry days, then shows the plaintext once with copy', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    adminApi.createApiToken.mockResolvedValue({
      token: 'tf_mcp_new123.plaintext-secret',
      apiToken: { ...existingToken, id: 'tok2', name: 'Review bot' },
    });

    render(<ApiTokensCard />);
    await screen.findByText('Muse manager');

    fireEvent.change(screen.getByLabelText(/token name/i), { target: { value: 'Review bot' } });
    fireEvent.change(screen.getByLabelText(/expiry \(days\)/i), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /audit:read/ }));
    fireEvent.click(screen.getByRole('button', { name: /create token/i }));

    await waitFor(() => expect(adminApi.createApiToken).toHaveBeenCalledTimes(1));
    const payload = adminApi.createApiToken.mock.calls[0][0];
    expect(payload.name).toBe('Review bot');
    expect(payload.scopes).toEqual(DEFAULT_API_TOKEN_SCOPES.filter((s) => s !== 'audit:read'));
    const days = (new Date(payload.expiresAt).getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThan(30.1);

    expect(await screen.findByText('tf_mcp_new123.plaintext-secret')).toBeInTheDocument();
    expect(screen.getByText(/shown once only/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /copy new api token/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('tf_mcp_new123.plaintext-secret'));

    fireEvent.click(screen.getByRole('button', { name: /i have saved it/i }));
    expect(screen.queryByText('tf_mcp_new123.plaintext-secret')).not.toBeInTheDocument();
  });

  it('revokes a token after confirmation', async () => {
    adminApi.revokeApiToken.mockResolvedValue({ id: 'tok1', revokedAt: new Date().toISOString() });
    render(<ApiTokensCard />);
    await screen.findByText('Muse manager');

    fireEvent.click(screen.getByRole('button', { name: /^revoke$/i }));
    expect(await screen.findByText(/revoke muse manager\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /revoke token/i }));
    await waitFor(() => expect(adminApi.revokeApiToken).toHaveBeenCalledWith('tok1'));
  });
});

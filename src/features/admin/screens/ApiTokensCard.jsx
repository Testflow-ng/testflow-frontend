import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus } from 'lucide-react';
import {
  Alert, Badge, Button, Card, Checkbox, ConfirmDialog, CopyField, EmptyState, Field, Input, Skeleton, useToast,
} from '../../../components/ui/index.js';
import { ICON, ICON_LG } from '../../../components/ui/iconProps.js';
import { useAuth } from '../../auth/useAuth.js';
import { adminApi } from '../api.js';
import {
  ADMIN_API_TOKEN_SCOPES, ALL_API_TOKEN_SCOPES, API_TOKEN_SCOPE_HINTS,
  DANGEROUS_API_TOKEN_SCOPES, DEFAULT_API_TOKEN_SCOPES,
  ELEVATED_API_TOKEN_SCOPES, PUBLISH_API_TOKEN_SCOPES,
} from '../apiTokenScopes.js';
import { useApiTokens } from '../useAdmin.js';
import { LoadError } from './shared.jsx';
import { fmtDate } from './format.js';

/*
  API tokens for the admin MCP (POST /mcp on the backend).

  Any admin can create their own read + draft token. Publish/write scopes are
  super-admin only, enforced server-side, so they are hidden for normal admins. The plaintext
  token comes back once, in the create response; only its hash is stored, so it
  lives in local state here until dismissed and is never refetched or listed.
*/

const MAX_EXPIRY_DAYS = 3650;

function tokenStatus(token) {
  if (token.revokedAt) return { label: 'Revoked', variant: 'danger' };
  if (token.expiresAt && new Date(token.expiresAt).getTime() <= Date.now()) {
    return { label: 'Expired', variant: 'warning' };
  }
  return { label: 'Active', variant: 'success' };
}

function ApiTokensCard() {
  const { user } = useAuth();
  const isSuper = user?.role === 'super_admin';
  const toast = useToast();
  const qc = useQueryClient();

  const { data: tokens, isLoading, error } = useApiTokens(true);

  const [name, setName] = useState('');
  const [expiryDays, setExpiryDays] = useState('90');
  const [scopes, setScopes] = useState(() => new Set(DEFAULT_API_TOKEN_SCOPES));
  // { token, apiToken } from the create response. Plaintext, shown once.
  const [created, setCreated] = useState(null);
  const [revoking, setRevoking] = useState(null);

  // Targeted invalidation only: useAdminMutation would also refetch settings,
  // which can remount the settings form and drop unsaved edits on this page.
  const invalidateTokens = () => qc.invalidateQueries({ queryKey: ['admin', 'api-tokens'] });

  const create = useMutation({
    mutationFn: (payload) => adminApi.createApiToken(payload),
    onSuccess: (res) => {
      if (!res?.token) {
        toast.error('Token created, but the server did not return it', 'Revoke it below and create a new one.');
        invalidateTokens();
        return;
      }
      setCreated(res);
      setName('');
      invalidateTokens();
    },
    onError: (e) => toast.error('Could not create token', e.message),
  });

  const revoke = useMutation({
    mutationFn: (id) => adminApi.revokeApiToken(id),
    onSuccess: () => {
      toast.success('Token revoked');
      setRevoking(null);
      invalidateTokens();
    },
    onError: (e) => toast.error('Could not revoke token', e.message),
  });

  const header = (
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <KeyRound {...ICON_LG} />
      </span>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-heading text-base font-bold text-foreground-strong">API Tokens</h2>
          <Badge variant="lavender">{isSuper ? 'Super admin' : 'Read + draft'}</Badge>
        </div>
        <p className="mt-0.5 text-sm text-muted">
          Scoped tokens for the admin MCP, so an agent can read and draft content without your login.
        </p>
      </div>
    </div>
  );


  const toggleScope = (scope, checked) => {
    setScopes((prev) => {
      const next = new Set(prev);
      if (checked) next.add(scope);
      else next.delete(scope);
      return next;
    });
  };

  const days = expiryDays.trim() === '' ? null : Number(expiryDays);
  const expiryError =
    days !== null && (!Number.isInteger(days) || days < 1 || days > MAX_EXPIRY_DAYS)
      ? `Enter a whole number of days between 1 and ${MAX_EXPIRY_DAYS}, or leave blank for no expiry.`
      : null;
  const hasPublishScope = PUBLISH_API_TOKEN_SCOPES.some((scope) => scopes.has(scope));
  const hasDangerousScope = DANGEROUS_API_TOKEN_SCOPES.some((scope) => scopes.has(scope));
  const hasAllScopes = ALL_API_TOKEN_SCOPES.every((scope) => scopes.has(scope));
  const ready = name.trim().length > 0 && scopes.size > 0 && !expiryError;

  const handleCreate = (e) => {
    e.preventDefault();
    if (!ready) return;
    create.mutate({
      name: name.trim(),
      // Canonical order, whatever order the boxes were ticked in.
      scopes: ALL_API_TOKEN_SCOPES.filter((scope) => scopes.has(scope)),
      expiresAt: days === null ? null : new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
    });
  };

  const scopeCheckbox = (scope) => (
    <Checkbox
      key={scope}
      label={scope}
      hint={API_TOKEN_SCOPE_HINTS[scope]}
      checked={scopes.has(scope)}
      onChange={(e) => toggleScope(scope, e.target.checked)}
    />
  );

  return (
    <Card padding="lg" className="space-y-6">
      {header}

      {created && (
        <div className="space-y-3 rounded-[12px] border border-warning/40 bg-warning/10 p-4">
          <Alert variant="warning">
            Copy this token now and store it somewhere safe. It is shown once only: the server keeps
            just a hash, so it cannot be shown again. If you lose it, revoke it and create a new one.
          </Alert>
          <CopyField label={`New API token${created.apiToken?.name ? ` for ${created.apiToken.name}` : ''}`} value={created.token} />
          <Button size="sm" variant="outline" onClick={() => setCreated(null)}>
            I have saved it
          </Button>
        </div>
      )}

      <form onSubmit={handleCreate} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <Field label="Token name" hint="What will use it, e.g. Muse manager." required>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              autoComplete="off"
              placeholder="Muse manager"
            />
          </Field>
          <Field label="Expiry (days)" hint="Leave blank for no expiry." error={expiryError}>
            <Input
              type="number"
              min="1"
              max={MAX_EXPIRY_DAYS}
              step="1"
              value={expiryDays}
              onChange={(e) => setExpiryDays(e.target.value)}
            />
          </Field>
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-foreground-strong">Read and draft scopes</legend>
          <p className="text-xs text-muted">
            The original read and draft scopes are ticked by default. Tick the rest only if this
            token needs them. A token can only do what its scopes allow.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {ADMIN_API_TOKEN_SCOPES.map(scopeCheckbox)}
          </div>
        </fieldset>

        {isSuper && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-foreground-strong">
            Write, publish, delete and system scopes
          </legend>
          <Alert variant="warning">
            These scopes let a token change live content, delete data, move money, broadcast to
            students, or create other tokens without human review. Leave them unticked unless you
            mean it.
          </Alert>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setScopes(new Set(ALL_API_TOKEN_SCOPES))}
            >
              Select all scopes (full manager)
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setScopes(new Set(DEFAULT_API_TOKEN_SCOPES))}
            >
              Reset to read + draft defaults
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {ELEVATED_API_TOKEN_SCOPES.map(scopeCheckbox)}
          </div>
          {hasAllScopes && (
            <p className="text-sm font-semibold text-danger">
              Full manager token: every scope is ticked, including delete, billing and token
              creation. Only give this to an agent you fully trust.
            </p>
          )}
          {!hasAllScopes && hasDangerousScope && (
            <p className="text-sm font-semibold text-danger">
              This token will be able to delete data, move money, or create tokens. Double-check
              that is what you want before creating it.
            </p>
          )}
          {!hasDangerousScope && hasPublishScope && (
            <p className="text-sm font-semibold text-danger">
              This token will be able to publish. Double-check that is what you want before creating it.
            </p>
          )}
        </fieldset>
        )}
        {!isSuper && (
          <Alert variant="info">
            Your token gets read and draft scopes only. Publish and write scopes need a super admin.
          </Alert>
        )}

        {scopes.size === 0 && (
          <p className="text-sm text-danger">Tick at least one scope.</p>
        )}

        <Button type="submit" loading={create.isPending} disabled={!ready} leadingIcon={<Plus {...ICON} />}>
          Create token
        </Button>
      </form>

      <div className="space-y-3 border-t border-border pt-5">
        <h3 className="font-heading text-sm font-bold text-foreground-strong">Existing tokens</h3>
        {error ? (
          <LoadError error={error} what="API tokens" />
        ) : isLoading ? (
          <div className="space-y-2" role="status" aria-label="Loading API tokens">
            <Skeleton className="h-24 w-full rounded-[12px]" />
            <Skeleton className="h-24 w-full rounded-[12px]" />
          </div>
        ) : !tokens?.length ? (
          <EmptyState
            icon={KeyRound}
            title="No API tokens yet"
            description="Create one above when an agent or script needs scoped access."
          />
        ) : (
          <ul className="space-y-3">
            {tokens.map((token) => {
              const status = tokenStatus(token);
              return (
                <li key={token.id} className="space-y-3 rounded-[12px] border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground-strong">{token.name}</span>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-muted">{token.prefix}…</p>
                    </div>
                    {!token.revokedAt && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger"
                        onClick={() => setRevoking(token)}
                      >
                        Revoke
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(token.scopes ?? []).map((scope) => (
                      <Badge
                        key={scope}
                        variant={
                          DANGEROUS_API_TOKEN_SCOPES.includes(scope)
                            ? 'danger'
                            : ELEVATED_API_TOKEN_SCOPES.includes(scope)
                              ? 'warning'
                              : 'outline'
                        }
                      >
                        {scope}
                      </Badge>
                    ))}
                  </div>
                  <dl className="grid gap-2 text-xs text-muted sm:grid-cols-3">
                    <div>
                      <dt className="font-semibold text-foreground-strong">Created</dt>
                      <dd>{fmtDate(token.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-foreground-strong">Expires</dt>
                      <dd>{token.expiresAt ? fmtDate(token.expiresAt) : 'Never'}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-foreground-strong">Last used</dt>
                      <dd>{token.lastUsedAt ? fmtDate(token.lastUsedAt) : 'Never'}</dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(revoking)}
        onOpenChange={(open) => !open && setRevoking(null)}
        tone="danger"
        title={`Revoke ${revoking?.name ?? 'this token'}?`}
        description="Anything using this token stops working straight away. This cannot be undone; create a new token if you need access again."
        confirmLabel="Revoke token"
        onConfirm={() => revoke.mutateAsync(revoking.id)}
      />
    </Card>
  );
}

export default ApiTokensCard;

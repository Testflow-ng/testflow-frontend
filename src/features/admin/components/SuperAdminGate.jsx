import { ShieldAlert } from 'lucide-react';
import { Card } from '../../../components/ui/index.js';
import { useAuth } from '../../auth/useAuth.js';

/** Honest access state for organisation oversight screens the backend restricts to super admins. */
function SuperAdminGate({ children, feature = 'Organisation management' }) {
  const { user } = useAuth();
  if (user?.role === 'super_admin') return children;
  return (
    <Card padding="lg" className="flex items-start gap-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-score-mid">
        <ShieldAlert size={18} strokeWidth={1.6} aria-hidden="true" />
      </span>
      <div>
        <h2 className="font-heading text-base font-bold text-foreground-strong">{feature} needs super-admin access</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
          Your account is an admin, so you can manage users, questions and support queues. The current backend restricts
          organisation records and lifecycle actions to super admins. Ask a super admin to review this area, or extend the
          admin API to allow read-only access for admins.
        </p>
      </div>
    </Card>
  );
}

export default SuperAdminGate;

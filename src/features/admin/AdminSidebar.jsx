import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import SidebarShell from '../../components/SidebarShell.jsx';
import { useAuth } from '../auth/useAuth.js';
import { adminNavFor } from './adminNav.js';

/** Admin sidebar on the shared editorial ink shell. */
function AdminSidebar() {
  const { user } = useAuth();
  return (
    <SidebarShell
      homeTo="/admin"
      homeLabel="Admin overview"
      items={adminNavFor(user?.role)}
      topSlot={<p className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--brand-lime)]"><span className="size-1.5 rounded-full bg-[var(--brand-lime)]" /> Operations</p>}
      footer={
        <div className="flex h-11 shrink-0 items-center px-2">
          <Link to="/dashboard" className="flex h-9 items-center gap-2 rounded-[8px] px-2.5 text-[13px] font-medium text-[rgb(246_244_238/0.66)] hover:bg-white/10 hover:text-[var(--brand-cream)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-lime)]">
            <ArrowLeft size={15} aria-hidden="true" /> Back to Testflow
          </Link>
        </div>
      }
    />
  );
}

export default AdminSidebar;

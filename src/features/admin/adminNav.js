import {
  Activity,
  BarChart3,
  BookOpenCheck,
  Building2,
  CreditCard,
  FileQuestion,
  Flag,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  MessageSquare,
  Send,
  Settings2,
  ShieldCheck,
  Users,
} from 'lucide-react';

/**
 * The admin menu. `end` makes /admin match only the overview, not every admin page.
 * `superOnly` items stay hidden from normal admins because the backend restricts those
 * endpoints to super admins; screens still guard themselves if opened by URL.
 */
export const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', Icon: LayoutDashboard, end: true },
  { to: '/admin/organizations', label: 'Organizations', Icon: Building2, superOnly: true },
  { to: '/admin/users', label: 'Users', Icon: Users },
  { to: '/admin/examinations', label: 'Examinations', Icon: ListChecks },
  { to: '/admin/questions', label: 'Questions', Icon: FileQuestion },
  { to: '/admin/library', label: 'Library', Icon: BookOpenCheck },
  { to: '/admin/subjects', label: 'Subjects', Icon: BookOpenCheck },
  { to: '/admin/reports', label: 'Problems', Icon: Flag },
  { to: '/admin/feedback', label: 'Feedback', Icon: MessageSquare },
  { to: '/admin/verifications', label: 'Verifications', Icon: ShieldCheck },
  { to: '/admin/ads', label: 'Ads', Icon: Megaphone },
  { to: '/admin/billing', label: 'Subscriptions & billing', Icon: CreditCard },
  { to: '/admin/broadcast', label: 'Broadcast', Icon: Send },
  { to: '/admin/activity', label: 'Audit log', Icon: Activity },
  { to: '/admin/settings', label: 'Settings', Icon: Settings2 },
];

export const adminNavFor = (role) =>
  ADMIN_NAV.filter((item) => !item.superOnly || role === 'super_admin');

export const ADMIN_ICON = BarChart3;

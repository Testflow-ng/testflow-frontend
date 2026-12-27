import {
  Activity, BarChart3, BookOpen, BookOpenCheck, Building2, ClipboardList, CreditCard, FileQuestion, Flag,
  Globe, LayoutDashboard, Megaphone, MessageSquare, Send, Server, Settings2, ShieldCheck, Users, Wallet,
} from 'lucide-react';

/**
 * The admin menu, grouped the way an operator thinks: run the platform,
 * look after people and content, answer support, then platform plumbing.
 * `end` makes /admin match only the overview, not every admin page.
 */
export const ADMIN_NAV_SECTIONS = [
  {
    title: 'Command',
    items: [
      { to: '/admin', label: 'Overview', Icon: LayoutDashboard, end: true },
      { to: '/admin/organizations', label: 'Organisations', Icon: Building2 },
      { to: '/admin/finance', label: 'Finance', Icon: Wallet },
      { to: '/admin/subscriptions', label: 'Subscriptions', Icon: CreditCard },
      { to: '/admin/exams', label: 'Exams', Icon: ClipboardList },
      { to: '/admin/domains', label: 'Domains', Icon: Globe },
      { to: '/admin/everybody', label: 'Everybody', Icon: Users },
    ],
  },
  {
    title: 'People and content',
    items: [
      { to: '/admin/users', label: 'Users', Icon: Users },
      { to: '/admin/questions', label: 'Questions', Icon: FileQuestion },
      { to: '/admin/subjects', label: 'Subjects', Icon: BookOpenCheck },
      { to: '/admin/library', label: 'Library', Icon: BookOpen },
      { to: '/admin/broadcast', label: 'Broadcast', Icon: Send },
    ],
  },
  {
    title: 'Support',
    items: [
      { to: '/admin/reports', label: 'Problems', Icon: Flag },
      { to: '/admin/feedback', label: 'Feedback', Icon: MessageSquare },
      { to: '/admin/verifications', label: 'Verifications', Icon: ShieldCheck },
      { to: '/admin/ads', label: 'Ads', Icon: Megaphone },
    ],
  },
  {
    title: 'Platform',
    items: [
      { to: '/admin/activity', label: 'Audit log', Icon: Activity },
      { to: '/admin/system', label: 'System', Icon: Server },
      { to: '/admin/settings', label: 'Settings', Icon: Settings2 },
    ],
  },
];

/** Flat list, kept for anything that just needs every destination. */
export const ADMIN_NAV = ADMIN_NAV_SECTIONS.flatMap((section) => section.items);

export const ADMIN_ICON = BarChart3;

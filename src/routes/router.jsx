import { createBrowserRouter, Navigate } from 'react-router-dom';
import RootLayout from '../layouts/RootLayout.jsx';
import HomePage from '../pages/HomePage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';
import ErrorState from '../components/ErrorState.jsx';
import RequireAuth from '../features/auth/RequireAuth.jsx';
import ComingSoonPage from '../pages/ComingSoonPage.jsx';
import PublicOnly from '../features/auth/PublicOnly.jsx';
import { AUTH_ENABLED, WAITLIST_PATH } from '../features/auth/paths.js';
import PageLoader from '../components/PageLoader.jsx';
import { ORG_SLUG } from '../constants/products.js';
import MovedToStudio from '../pages/MovedToStudio.jsx';
import DashboardPage from '../features/dashboard/DashboardPage.jsx';
import ExamRuntimePage from '../features/exam/ExamRuntimePage.jsx';
import CoursesPage from '../features/subjects/CoursesPage.jsx';
import RequireAdmin from '../features/admin/RequireAdmin.jsx';
import LoginPage from '../features/auth/pages/LoginPage.jsx';
import RegisterPage from '../features/auth/pages/RegisterPage.jsx';
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage.jsx';
import VerifyEmailPage from '../features/auth/pages/VerifyEmailPage.jsx';
// import { LIBRARY_ENABLED, WEBSITE_EDITOR_ENABLED } from '../features/workspace/flags.js';

// Batch 2 code-split: only the student core (home, dashboard, courses, exam
// runtime) rides in the main chunk. Admin, workspace, tenant-adjacent,
// billing, live, library reader and every secondary screen load on demand,
// so a student on a slow connection never downloads the admin console.
const lazyRoute = (load, name = 'default') => ({
  lazy: async () => ({ Component: (await load())[name] }),
  HydrateFallback: PageLoader,
});
const page = (load, name) => lazyRoute(load, name);

const uiKit = async () => ({ Component: (await import('../features/ui-kit/UiKitPage.jsx')).default });

const commandRoute = page;

export const routes = [
  {
    // Replaces React Router's default error element, which renders a raw
    // stack trace on a blank white page.
    errorElement: <ErrorState />,
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'privacy', ...page(() => import('../pages/PrivacyPage.jsx')) },
      { path: 'terms', ...page(() => import('../pages/TermsPage.jsx')) },
      { path: 'help', ...page(() => import('../pages/HelpCenterPage.jsx')) },
      { path: 'question/:id', ...page(() => import('../features/public-questions/pages/PublicQuestionPage.jsx')) },
      // Public course shelf, outside RequireAuth: the page class WhatsApp groups link to.
      // Lazy so it stays light on phones. `/library/:id/read` below is more specific, so
      // React Router still sends reader URLs to the authenticated reader, never here.
      {
        path: 'library/:courseSlug',
        lazy: async () => ({ Component: (await import('../features/library/PublicCoursePage.jsx')).default }),
        HydrateFallback: PageLoader,
      },
      { path: 'coming-soon', element: <Navigate to="/register" replace /> },
      // The link in an organisation's invitation email. It handles signed-out visitors itself.
      // { path: 'invitations/accept', ...page(() => import('../features/workspace/onboarding/AcceptInvitePage.jsx')) },
      // "Log in with Testflow": an organisation's site sends its students here to authorize.
      // { path: 'oauth/authorize', ...page(() => import('../features/auth/pages/TestflowAuthorizePage.jsx')) },
      // Internal component kit: dev only, never shipped as a public route.
      ...(import.meta.env.DEV ? [{ path: 'ui-kit', lazy: uiKit }, { path: 'ui-kit/:id', lazy: uiKit }] : []),
      // Eddyrus Media: who is behind Testflow.
      { path: ORG_SLUG, lazy: async () => ({ Component: (await import('../pages/EddyrusLandingPage.jsx')).default }), HydrateFallback: PageLoader },
      // Testflow for Everyone (marketing only). Sign-in and register stay on the waitlist.
      // Testflow for Everyone is now Testflow Studio (2026-12-31). Commented out, not deleted.
      ...['everybody', 'everybody/*', 'workspace', 'workspace/*', 'invitations/accept', 'oauth/authorize'].map((path) => ({ path, element: <MovedToStudio /> })),
      // { path: PRODUCT_SLUG, lazy: async () => ({ Component: (await import('../pages/EverybodyLandingPage.jsx')).default }), HydrateFallback: PageLoader },
      // ...(AUTH_ENABLED
        // ? [
            // { path: `${PRODUCT_SLUG}/signin`, element: <LoginPage product="everybody" /> },
            // { path: `${PRODUCT_SLUG}/register`, element: <RegisterPage product="everybody" /> },
          // ]
        // : [
            // { path: `${PRODUCT_SLUG}/signin`, element: <ComingSoonPage title="Sign-in is" accent="coming soon." lead={`We’re getting ${PRODUCT_NAME_PUBLIC} ready. Join the waitlist to hear when it opens.`} backTo={PRODUCT_PATH} backLabel={`← Back to ${PRODUCT_NAME_PUBLIC}`} /> },
            // { path: `${PRODUCT_SLUG}/register`, element: <ComingSoonPage title="Your platform is" accent="coming soon." lead={`We’re getting ${PRODUCT_NAME_PUBLIC} ready. Join the waitlist to hear when it opens.`} backTo={PRODUCT_PATH} backLabel={`← Back to ${PRODUCT_NAME_PUBLIC}`} /> },
          // ]),
      // TestFlow Ads: lazy-loaded so the main bundle is unaffected.
      { path: 'ads', lazy: async () => ({ Component: (await import('../pages/AdsLandingPage.jsx')).default }), HydrateFallback: PageLoader },
      { path: 'ads/terms', lazy: async () => ({ Component: (await import('../pages/AdsTermsPage.jsx')).default }), HydrateFallback: PageLoader },
      { path: 'ads/rules', lazy: async () => ({ Component: (await import('../pages/AdsRulesPage.jsx')).default }), HydrateFallback: PageLoader },
      ...(AUTH_ENABLED
        ? [
            { path: 'ads/signin', element: <LoginPage product="ads" /> },
            { path: 'ads/register', element: <RegisterPage product="ads" /> },
            { path: 'ads/dashboard', ...page(() => import('../features/ads/AdsDashboardPlaceholder.jsx')) },
          ]
        : [
            {
              path: 'ads/signin',
              element: (
                <ComingSoonPage
                  title="Advertiser sign-in is"
                  accent="coming soon."
                  lead="We’re getting the advertiser dashboard ready. Join the waitlist to hear when it opens."
                  backTo="/ads"
                  backLabel="← Back to TestFlow Ads"
                />
              ),
            },
            {
              path: 'ads/register',
              element: (
                <ComingSoonPage
                  title="Advertiser sign-up is"
                  accent="coming soon."
                  lead="We’re getting the advertiser dashboard ready. Join the waitlist to hear when it opens."
                  backTo="/ads"
                  backLabel="← Back to TestFlow Ads"
                />
              ),
            },
          ]),
      // Authentication is paused: every entry point lands on the waitlist.
      ...(AUTH_ENABLED
        ? [
            {
              element: <PublicOnly />,
              children: [
                { path: 'login', element: <LoginPage /> },
                { path: 'register', element: <RegisterPage /> },
                { path: 'forgot-password', element: <ForgotPasswordPage /> },
                { path: 'reset-password', element: <ResetPasswordPage /> },
              ],
            },
            { path: 'verify-email', element: <VerifyEmailPage /> },
          ]
        : ['login', 'register', 'forgot-password', 'reset-password', 'verify-email'].map((path) => ({
            path,
            element: <Navigate to={WAITLIST_PATH} replace />,
          }))),
      {
        element: <RequireAuth />,
        children: [
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'setup', ...page(() => import('../features/onboarding/SetupPage.jsx')) },
          { path: 'progress', ...page(() => import('../features/analytics/ProgressPage.jsx')) },
          { path: 'hall-of-fame', ...page(() => import('../features/hall-of-fame/HallOfFamePage.jsx')) },
          { path: 'achievements', ...page(() => import('../features/analytics/AchievementsPage.jsx')) },
          { path: 'courses', element: <CoursesPage /> },
          { path: 'library', ...page(() => import('../features/library/LibraryRoute.jsx'), 'LibraryRoute') },
          { path: 'library/:id/read', ...page(() => import('../features/library/LibraryRoute.jsx'), 'ReaderRoute') },
          { path: 'history', element: <Navigate to="/progress" replace /> },
          { path: 'profile', ...page(() => import('../features/profile/ProfilePage.jsx')) },
          { path: 'profile/bookmarks', ...page(() => import('../features/bookmarks/BookmarksPage.jsx')) },
          { path: 'settings', ...page(() => import('../features/settings/SettingsPage.jsx')) },
          { path: 'settings/notifications', ...page(() => import('../features/settings/NotificationPreferencesPage.jsx')) },
          { path: 'settings/feedback', ...page(() => import('../features/feedback/FeedbackPage.jsx')) },
          { path: 'live', ...page(() => import('../features/live/LiveCBTPage.jsx')) },
          { path: 'live/:code', ...page(() => import('../features/live/LiveRoomPage.jsx')) },
          { path: 'live-cbt/:code', ...page(() => import('../features/live/LiveRedirect.jsx')) },
          { path: 'ai-study', ...page(() => import('../features/ai/AIStudyPage.jsx')) },
          { path: 'post-utme', ...page(() => import('../features/post-utme/pages/PostUtmeComingSoon.jsx')) },
          { path: 'exam/:id', element: <ExamRuntimePage /> },
          { path: 'exam/:id/result', ...page(() => import('../features/exam/ExamResultRoute.jsx')) },
          { path: 'billing', ...page(() => import('../features/billing/BillingPage.jsx')) },
          { path: 'billing/complete', ...page(() => import('../features/billing/BillingCompletePage.jsx')) },
          { path: 'billing/invoices', ...page(() => import('../features/billing/InvoicesPage.jsx')) },
          { path: 'profile/invoices', ...page(() => import('../features/billing/InvoicesPage.jsx')) },
          // { path: 'everybody/authorize', ...page(() => import('../features/workspace/onboarding/AuthorizePage.jsx')) },
          // { path: 'everybody/start', ...page(() => import('../features/workspace/onboarding/OnboardingPage.jsx')) },
          // {
            // ...page(() => import('../features/workspace/WorkspaceLayout.jsx')),
            // children: [
              // { path: 'workspace', ...page(() => import('../features/workspace/screens/OverviewScreen.jsx')) },
              // { path: 'workspace/website', ...(WEBSITE_EDITOR_ENABLED ? page(() => import('../features/workspace/screens/WebsiteScreen.jsx')) : page(() => import('../features/workspace/screens/WebsiteComingSoon.jsx'))) },
              // { path: 'workspace/exams', ...page(() => import('../features/workspace/screens/ExamsScreen.jsx')) },
              // { path: 'workspace/exams/:examId', ...page(() => import('../features/workspace/screens/ExamDetailScreen.jsx')) },
              // { path: 'workspace/announcements', ...page(() => import('../features/workspace/screens/AnnouncementsScreen.jsx')) },
              // { path: 'workspace/reports', ...page(() => import('../features/workspace/screens/ReportsScreen.jsx')) },
              // { path: 'workspace/banks', ...page(() => import('../features/workspace/screens/BanksScreen.jsx')) },
              // { path: 'workspace/banks/:bankId', ...page(() => import('../features/workspace/screens/BankDetailScreen.jsx')) },
              // { path: 'workspace/questions', element: <Navigate to="/workspace/banks" replace /> },
              // { path: 'workspace/team', ...page(() => import('../features/workspace/screens/TeamScreen.jsx')) },
              // { path: 'workspace/students', ...page(() => import('../features/workspace/screens/StudentsScreen.jsx')) },
              // { path: 'workspace/students/:studentId', ...page(() => import('../features/workspace/screens/StudentDetailScreen.jsx')) },
              // { path: 'workspace/library', ...(LIBRARY_ENABLED ? page(() => import('../features/workspace/screens/LibraryScreen.jsx')) : page(() => import('../features/workspace/screens/LibraryComingSoon.jsx'))) },
              // { path: 'workspace/payments', ...page(() => import('../features/workspace/screens/PaymentsScreen.jsx')) },
              // { path: 'workspace/domains', ...page(() => import('../features/workspace/screens/DomainsScreen.jsx')) },
              // { path: 'workspace/billing', ...page(() => import('../features/workspace/screens/BillingScreen.jsx')) },
              // { path: 'workspace/billing/complete', ...page(() => import('../features/workspace/screens/BillingCompleteScreen.jsx')) },
              // { path: 'workspace/billing/checkout', ...page(() => import('../features/workspace/screens/BillingCheckoutScreen.jsx')) },
            // ],
          // },
          { path: 'exam/:id/report', ...page(() => import('../features/exam/ExamReportPage.jsx')) },
          {
            element: <RequireAdmin />,
            children: [
              {
                ...page(() => import('../features/admin/AdminLayout.jsx')),
                children: [
                  { path: 'admin', ...commandRoute(() => import('../features/admin/screens/command/CommandOverviewScreen.jsx')) },
                  { path: 'admin/organizations', ...commandRoute(() => import('../features/admin/screens/command/OrganizationsScreen.jsx')) },
                  { path: 'admin/organizations/:id', ...commandRoute(() => import('../features/admin/screens/command/OrganizationsScreen.jsx'), 'OrganizationDetailScreen') },
                  { path: 'admin/finance', ...commandRoute(() => import('../features/admin/screens/command/FinanceScreen.jsx')) },
                  { path: 'admin/subscriptions', ...commandRoute(() => import('../features/admin/screens/command/SubscriptionsScreen.jsx')) },
                  { path: 'admin/exams', ...commandRoute(() => import('../features/admin/screens/command/ExamsScreen.jsx')) },
                  { path: 'admin/domains', ...commandRoute(() => import('../features/admin/screens/command/DomainsScreen.jsx')) },
                  { path: 'admin/everybody', ...commandRoute(() => import('../features/admin/screens/command/EverybodyScreen.jsx')) },
                  { path: 'admin/system', ...commandRoute(() => import('../features/admin/screens/command/SystemScreen.jsx')) },
                  { path: 'admin/broadcast', ...page(() => import('../features/admin/screens/BroadcastScreen.jsx')) },
                  { path: 'admin/users', ...page(() => import('../features/admin/screens/UsersScreen.jsx')) },
                  { path: 'admin/users/:id', ...commandRoute(() => import('../features/admin/screens/command/UserDetailScreen.jsx')) },
                  { path: 'admin/questions', ...page(() => import('../features/admin/screens/QuestionsScreen.jsx')) },
                  { path: 'admin/questions/new', ...page(() => import('../features/admin/screens/QuestionEditorScreen.jsx')) },
                  { path: 'admin/questions/:id/edit', ...page(() => import('../features/admin/screens/QuestionEditorScreen.jsx')) },
                  { path: 'admin/subjects', ...page(() => import('../features/admin/screens/SubjectsScreen.jsx')) },
                  { path: 'admin/reports', ...page(() => import('../features/admin/screens/ReportsScreen.jsx')) },
                  { path: 'admin/feedback', ...page(() => import('../features/admin/screens/FeedbackScreen.jsx')) },
                  { path: 'admin/library', ...page(() => import('../features/admin/screens/AdminLibraryScreen.jsx')) },
                  { path: 'admin/verifications', ...page(() => import('../features/admin/screens/VerificationsScreen.jsx')) },
                  { path: 'admin/ads', ...page(() => import('../features/admin/screens/AdsScreen.jsx')) },
                  { path: 'admin/activity', ...commandRoute(() => import('../features/admin/screens/command/ActivityCommandScreen.jsx')) },
                  { path: 'admin/settings', ...page(() => import('../features/admin/screens/SettingsScreen.jsx')) },
                  // Old addresses, kept so bookmarks still work.
                  { path: 'admin/students', element: <Navigate to="/admin/users" replace /> },
                  { path: 'admin/roster', element: <Navigate to="/admin/users" replace /> },
                  { path: 'admin/rankings', element: <Navigate to="/admin" replace /> },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);

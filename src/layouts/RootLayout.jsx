import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Header from '../components/Header.jsx';
import AppSidebar from '../components/AppSidebar.jsx';
import TourProvider from '../features/tour/TourProvider.jsx';
import UsernamePrompt from '../components/UsernamePrompt.jsx';
import { cn } from '../utils/cn.js';
import BottomNav from '../components/BottomNav.jsx';
import OfflineBanner from '../components/OfflineBanner.jsx';
// import NightOwlPopup from '../components/NightOwlPopup.jsx';
import { useAuth } from '../features/auth/useAuth.js';
import { ORG_PATH, PRODUCT_PATH } from '../constants/products.js';
import Seo from '../components/Seo.jsx';

const LANDING_PATHS = ['/', '/coming-soon', '/privacy', '/terms', '/help', '/login', '/register', '/forgot-password', '/reset-password', '/verify-email', '/invitations/accept', '/oauth/authorize'];
const isLandingPath = (p) => LANDING_PATHS.includes(p) || p === '/ads' || p.startsWith('/ads/') || p === ORG_PATH || p === PRODUCT_PATH || p.startsWith(`${PRODUCT_PATH}/`);
// The exam runtime and its printed report are full-screen takeovers; the result page
// that links the two stays inside the normal signed-in shell.
const EXAM_PATTERN = /^\/exam\/[^/]+(\/report)?$/;
// A live sitting is a takeover too: the room, the waiting states, the paper and the
// published results all fill the screen, with no sidebar or site header, like the CBT
// runtime. The live hub (`/live`) keeps the normal shell.
const LIVE_ROOM_PATTERN = /^\/(live|live-cbt)\/[^/]+$/;

const pageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
};

function RootLayout() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  const isLanding = isLandingPath(location.pathname);
  const isExamPage = EXAM_PATTERN.test(location.pathname);
  const isLiveRoom = LIVE_ROOM_PATTERN.test(location.pathname);
  const fullBleed = isExamPage || isLiveRoom;
  // Joining a shared live session is time-sensitive; do not cover it with
  // first-run onboarding. The prompt waits for the dashboard instead.
  const isLivePage = location.pathname === '/live' || location.pathname.startsWith('/live/');
  // The UI Kit brings its own sidebar (same design) and no site header.
  const isKit = location.pathname.startsWith('/ui-kit');
  // Signed-in desktop gets the sidebar; phones keep the header and bottom bar.
  const showSidebar = isAuthenticated && !isLoading && !fullBleed && !isLanding && !isKit;
  // The organisation workspace brings its own phone top bar (hamburger drawer), so the student header and bottom tabs stay out.
  const isWorkspace = location.pathname === '/workspace' || location.pathname.startsWith('/workspace/');

  return (
    <TourProvider>
    <div
      className={cn(
        'relative flex min-h-svh w-full min-w-0 max-w-full flex-col overflow-x-clip bg-background text-foreground selection:bg-primary/20 selection:text-primary',
        (showSidebar || isKit) && 'lg:pl-[var(--sidebar-w)]',
      )}
    >
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground">Skip to content</a>
      <Seo />
      {showSidebar && <AppSidebar />}
      {!fullBleed && !isLanding && !isKit && !isWorkspace && (
        <div className={showSidebar ? 'contents lg:hidden' : 'contents'}>
          <Header />
        </div>
      )}
      <OfflineBanner />
      {isAuthenticated && !fullBleed && !isKit && !isLivePage && <UsernamePrompt />}

      <main id="main-content" tabIndex={-1} className="flex w-full min-w-0 max-w-full flex-1 flex-col focus:outline-none">
        <motion.div
          /*
            The key drives the fade between screens, but it must not apply to
            the UI Kit: keying on the pathname remounted its sidebar on every
            entry click, which threw away the sidebar's scroll position and the
            search text. One stable key keeps that sidebar alive while the
            entry beside it changes.
          */
          key={isKit ? 'ui-kit' : location.pathname}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.15, ease: 'easeOut' }}
          className="flex w-full min-w-0 max-w-full flex-1 flex-col"
        >
          <Outlet />
        </motion.div>
      </main>

      {isAuthenticated && !isLoading && !fullBleed && !isLanding && !isKit && !isWorkspace && <BottomNav />}
      {/* {isAuthenticated && !isLoading && !isExamPage && <NightOwlPopup />} */}
    </div>
    </TourProvider>
  );
}

export default RootLayout;

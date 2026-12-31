import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { queryClient } from './queryClient.js';
import { router } from '../routes/router.jsx';
import AuthProvider from '../features/auth/AuthProvider.jsx';
import AppBoot from './AppBoot.jsx';
import { ToastProvider } from '../components/ui/Toast.jsx';
import { useEffect } from 'react';
import { trackPageView } from '../utils/analytics.js';
// import PageLoader from '../components/PageLoader.jsx';
import MovedToStudio from '../pages/MovedToStudio.jsx';
// Tenant site is a separate product: students on testflow.com.ng never download it.
// Testflow for Everyone is now Testflow Studio (2026-12-31). Commented out, not deleted.
// const TenantApp = lazy(() => import('../features/tenant/TenantApp.jsx'));
import { detectTenant } from '../features/tenant/detect.js';

// On an organisation's own address (grace.testflow.com.ng or their domain) the whole app is that organisation's site.
const tenant = detectTenant();

function Providers() {
  // Product analytics page views (no dashboard UI change): initial load plus
  // every router navigation. Tenant sites report from their own app shell.
  useEffect(() => {
    if (tenant) return undefined;
    trackPageView(router.state.location.pathname);
    return router.subscribe((state) => trackPageView(state.location.pathname));
  }, []);
  if (tenant) return <MovedToStudio />;
  /* Testflow for Everyone is now Testflow Studio (2026-12-31). Commented out, not deleted.
  if (tenant) {
    return (
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <Suspense fallback={<PageLoader />}><TenantApp hostname={tenant.hostname} /></Suspense>
        </ToastProvider>
      </QueryClientProvider>
    );
  }
  */
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppBoot>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </AppBoot>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default Providers;

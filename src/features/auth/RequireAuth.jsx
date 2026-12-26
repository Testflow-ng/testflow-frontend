import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LOGIN_PATH, authPathWithNext } from './paths.js';
import { useAuth } from './useAuth.js';
import PageLoader from '../../components/PageLoader.jsx';

/** Gate for authenticated-only routes. Redirects to /login, preserving intent. */
function RequireAuth() {
  const { isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <PageLoader />;
  }
  if (!isAuthenticated) {
    // `next` in the URL as well as router state: state is lost on reload or
    // when the visitor switches to registration, the URL is not.
    const next = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={authPathWithNext(LOGIN_PATH, next)} replace state={{ from: location }} />;
  }
  return <Outlet />;
}

export default RequireAuth;

import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '../context/AuthContext.jsx';

function FullPageSpinner() {
  return (
    <div className="page-center">
      <div className="spinner" role="status" aria-label="Loading" />
    </div>
  );
}

/*
 * Wrap pages that need a login. Optionally pass roles={['OWNER']} to also
 * require one of those roles.
 */
export function ProtectedRoute({ roles }) {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullPageSpinner />;

  if (status !== 'authenticated') {
    // Remember where they were going so login can send them back there
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

    // A temporary password must be replaced before anything else can be used
    if (user.mustChangePassword && location.pathname !== '/profile') {
      return <Navigate to="/profile" replace />;
    }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

/* Wrap pages like /login that make no sense once you're logged in. */
export function PublicOnlyRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullPageSpinner />;

  if (status === 'authenticated') {
    return <Navigate to={location.state?.from?.pathname || '/dashboard'} replace />;
  }

  return <Outlet />;
}
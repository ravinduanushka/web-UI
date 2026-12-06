import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { Role } from '@/types';
import { LoadingState } from '@/components/common/LoadingState';
import { useSession } from '@/auth/session';
import { homePathFor, paths } from './paths';

// UI only guard, the backend must also enforce access independently
export function RequireRole({ role }: { role: Role }) {
  const user = useSession((s) => s.user);
  const newAccount = useSession((s) => s.newAccount);
  const needsDetails = useSession((s) => s.needsDetails);
  const status = useSession((s) => s.status);
  const location = useLocation();

  if (status === 'loading') return <LoadingState message="Checking your account…" fullscreen />;
  if (newAccount) return <Navigate to={paths.onboarding} replace />;
  // search is kept so a shared link with a query survives the asgardeo redirect
  if (!user) return <Navigate to={paths.login} state={{ from: `${location.pathname}${location.search}` }} replace />;
  if (needsDetails) return <Navigate to={paths.onboarding} replace />;
  // someone in the wrong area most likely followed a link meant for the other role
  if (user.role !== role) return <Navigate to={homePathFor(user.role)} replace />;
  return <Outlet />;
}

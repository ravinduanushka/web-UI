import { lazy } from 'react';
import { CalendarDays, Flag, History, LayoutDashboard, MessagesSquare, ShieldCheck, Users, Wallet } from 'lucide-react';
import { paths } from '@/app/paths';
import { isFeatureOn } from '@/config/features';
import type { AreaRoute, RoleArea } from './types';

const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const MentorVerificationPage = lazy(() => import('@/pages/admin/MentorVerificationPage'));
const UsersPage = lazy(() => import('@/pages/admin/UsersPage'));
const UserDetailPage = lazy(() => import('@/pages/admin/UserDetailPage'));
const AdminSessionsPage = lazy(() => import('@/pages/admin/AdminSessionsPage'));
const AdminPaymentsPage = lazy(() => import('@/pages/admin/AdminPaymentsPage'));
const ActivityPage = lazy(() => import('@/pages/admin/ActivityPage'));
const ReportsPage = lazy(() => import('@/pages/admin/ReportsPage'));
const AdminMessagesPage = lazy(() => import('@/pages/admin/AdminMessagesPage'));

// waits for the admin insight api, see config/features.ts
const insights = isFeatureOn('adminConsole');
const userDetail: AreaRoute[] = insights ? [{ path: paths.admin.user(':id'), element: <UserDetailPage /> }] : [];
const sessions: AreaRoute[] = insights
  ? [{ path: paths.admin.sessions, element: <AdminSessionsPage />, nav: { label: 'Sessions', icon: CalendarDays } }]
  : [];
const activity: AreaRoute[] = insights
  ? [{ path: paths.admin.activity, element: <ActivityPage />, nav: { label: 'Activity', icon: History } }]
  : [];

// order here determines sidebar position
export const adminArea: RoleArea = {
  role: 'ADMIN',
  basePath: paths.admin.home,
  routes: [
    { element: <AdminDashboardPage />, nav: { label: 'Overview', icon: LayoutDashboard } },
    { path: paths.admin.users, element: <UsersPage />, nav: { label: 'Users', icon: Users } },
    ...userDetail,
    ...sessions,
    { path: paths.admin.payments, element: <AdminPaymentsPage />, nav: { label: 'Payments', icon: Wallet } },
    ...activity,
    { path: paths.admin.messages, element: <AdminMessagesPage />, nav: { label: 'Messages', icon: MessagesSquare } },
    { path: paths.admin.verification, element: <MentorVerificationPage />, nav: { label: 'Mentor verification', icon: ShieldCheck } },
    { path: paths.admin.reports, element: <ReportsPage />, nav: { label: 'Reports', icon: Flag } },
  ],
};

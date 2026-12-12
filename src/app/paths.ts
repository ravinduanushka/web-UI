import type { Role } from '@/types';

// every URL in the app, use these instead of string literals
export const paths = {
  home: '/',
  howItWorks: '/#how-it-works',
  mentors: '/mentors',
  mentor: (id: string) => `/mentors/${id}`,
  login: '/login',
  signup: '/signup',
  mentorRegistration: '/register/mentor',
  onboarding: '/onboarding',
  forbidden: '/403',

  student: {
    home: '/student',
    mentors: '/student/mentors',
    mentor: (id: string) => `/student/mentors/${id}`,
    sessions: '/student/sessions',
    session: (id: string) => `/student/sessions/${id}`,
    mentorships: '/student/mentorships',
    goals: '/student/goals',
    messages: '/student/messages',
    conversation: (id: string) => `/student/messages?c=${encodeURIComponent(id)}`,
    saved: '/student/saved',
    profile: '/student/profile',
    profilePreview: '/student/profile/preview',
  },

  mentorArea: {
    home: '/mentor',
    sessions: '/mentor/sessions',
    session: (id: string) => `/mentor/sessions/${id}`,
    mentorships: '/mentor/mentorships',
    availability: '/mentor/availability',
    students: '/mentor/students',
    payments: '/mentor/payments',
    messages: '/mentor/messages',
    conversation: (id: string) => `/mentor/messages?c=${encodeURIComponent(id)}`,
    profile: '/mentor/profile',
    meetingLink: '/mentor/profile#meeting-link',
    bankAccount: '/mentor/profile#bank-account',
  },

  admin: {
    home: '/admin',
    verification: '/admin/verification',
    users: '/admin/users',
    user: (id: string) => `/admin/users/${id}`,
    sessions: '/admin/sessions',
    payments: '/admin/payments',
    activity: '/admin/activity',
    reports: '/admin/reports',
    messages: '/admin/messages',
    userMessages: (userId: string) => `/admin/messages?userId=${encodeURIComponent(userId)}`,
  },
} as const;

// where each role lands after signing in
export const homePathFor = (role: Role) =>
  ({ STUDENT: paths.student.home, MENTOR: paths.mentorArea.home, ADMIN: paths.admin.home })[role];

// a new mentor first sets up the profile students will see
export const afterOnboardingPathFor = (role: Role) => (role === 'MENTOR' ? paths.mentorArea.profile : homePathFor(role));

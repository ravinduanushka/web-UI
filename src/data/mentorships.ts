import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Mentorship, MentorshipRequestInput, MentorshipStatus } from '@/types';
import { isFeatureOn } from '@/config/features';
import { api, listAll } from './http';
import { keys } from './keys';

// long term programs, see the backend docs/api/07-secondary-apis.md "mentorship-service"

interface ProgramResponse {
  id: string;
  studentId: string;
  studentName: string | null;
  mentorId: string;
  mentorName: string | null;
  title: string;
  description: string | null;
  durationMonths: number;
  startDate: string;
  endDate: string;
  status: MentorshipStatus;
  createdAt: string;
}

const toMentorship = (p: ProgramResponse): Mentorship => ({
  id: p.id,
  mentorId: p.mentorId,
  mentorName: p.mentorName ?? 'Mentor',
  studentId: p.studentId,
  studentName: p.studentName ?? 'Student',
  title: p.title,
  goals: p.description ?? '',
  durationMonths: p.durationMonths,
  startDate: p.startDate,
  endDate: p.endDate,
  status: p.status,
  createdAt: p.createdAt,
});

const setStatus = (id: string, status: 'COMPLETED' | 'CANCELLED') =>
  api<ProgramResponse>(`/api/programs/${id}/status`, { method: 'PUT', body: { status } });

export const mentorshipsApi = {
  // the caller's own, as student or mentor
  list: () => listAll<ProgramResponse>('/api/programs').then((list) => list.map(toMentorship)),

  request: ({ mentorId, title, goals, durationMonths, startDate }: MentorshipRequestInput) =>
    api<ProgramResponse>('/api/programs', {
      method: 'POST',
      body: { mentorId, title: title.trim(), description: goals.trim() || null, durationMonths, startDate },
    }).then(toMentorship),

  accept: (id: string) => api<ProgramResponse>(`/api/programs/${id}/accept`, { method: 'POST' }),
  decline: (id: string) => api<ProgramResponse>(`/api/programs/${id}/decline`, { method: 'POST' }),
  // the student while PENDING or ACTIVE, the mentor while ACTIVE
  cancel: (id: string) => setStatus(id, 'CANCELLED'),
  // the mentor only, while ACTIVE
  complete: (id: string) => setStatus(id, 'COMPLETED'),
};

export const useMentorships = () =>
  useQuery({ queryKey: keys.mentorships, queryFn: mentorshipsApi.list, enabled: isFeatureOn('mentorships') });

// notifications change with every program decision
function useMentorshipMutation<T, R>(mutationFn: (input: T) => Promise<R>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: keys.mentorships }),
        client.invalidateQueries({ queryKey: keys.notifications }),
      ]),
  });
}

export const useRequestMentorship = () => useMentorshipMutation(mentorshipsApi.request);
export const useAcceptMentorship = () => useMentorshipMutation(mentorshipsApi.accept);
export const useDeclineMentorship = () => useMentorshipMutation(mentorshipsApi.decline);
export const useCancelMentorship = () => useMentorshipMutation(mentorshipsApi.cancel);
export const useCompleteMentorship = () => useMentorshipMutation(mentorshipsApi.complete);

// PENDING until the mentor answers, the student may cancel it until then
export type MentorshipStatus = 'PENDING' | 'ACTIVE' | 'DECLINED' | 'COMPLETED' | 'CANCELLED';

// a long term program from /api/programs
export interface Mentorship {
  id: string;
  mentorId: string;
  mentorName: string;
  studentId: string;
  studentName: string;
  title: string;
  goals: string;
  durationMonths: number;
  // yyyy-mm-dd
  startDate: string;
  endDate: string;
  status: MentorshipStatus;
  createdAt: string;
}

export interface MentorshipRequestInput {
  mentorId: string;
  title: string;
  goals: string;
  durationMonths: number;
  startDate: string;
}

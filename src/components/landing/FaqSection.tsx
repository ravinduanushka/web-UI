import { ChevronDown } from 'lucide-react';
import { CANCELLATION_WINDOW_HOURS, MENTOR_RESPONSE_HOURS } from '@/config/constants';

const FAQS = [
  { q: 'Who is MentorConnect for?', a: 'Undergraduates and fresh graduates who want 1:1 guidance on their CV, interviews, projects and first job from people working in the industry.' },
  { q: 'How do I book a session?', a: `Find a mentor, pick a free time and send a request. The mentor has up to ${MENTOR_RESPONSE_HOURS} hours to accept, and the time is held for you until then.` },
  { q: 'Can I change the time of a booked session?', a: `Yes. Use "Change time slot" on your session to ask the mentor for another time. The mentor picks a new slot and you are notified. Times can change up to ${CANCELLATION_WINDOW_HOURS} hours before the start.` },
  { q: 'Do sessions cost anything?', a: 'Each mentor sets their own rate, and many offer free sessions. The price is shown on their profile before you book.' },
  { q: 'How do I become a mentor?', a: 'Choose "Become a mentor", create your profile and share your available times. Students can book you once your profile is approved.' },
];

/** Plain question and answer list, each answer opens on click */
export function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-16 bg-page px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-center font-hand text-2xl text-coral">( FAQ )</p>
        <h2 className="mt-1 text-center font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">Questions, answered</h2>
        <div className="mt-8 divide-y divide-line rounded-2xl bg-surface px-6">
          {FAQS.map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown className="size-5 shrink-0 text-ink-secondary transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="mt-2 text-sm text-ink-secondary sm:text-base">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

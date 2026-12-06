import { useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useInView } from '@/hooks/useInView';

const dots = {
  backgroundImage: 'radial-gradient(rgb(0 0 0 / 0.12) 1px, transparent 1px)',
  backgroundSize: '14px 14px',
} as const;

const TAGS = [
  { t: 'Python', x: '6%', y: '22%', r: -6 },
  { t: 'Docker', x: '38%', y: '12%', r: 2 },
  { t: 'Flutter', x: '50%', y: '40%', r: 5 },
  { t: 'React', x: '22%', y: '48%', r: -3 },
  { t: 'ML', x: '74%', y: '60%', r: 3 },
  { t: 'AWS', x: '8%', y: '72%', r: 4 },
  { t: 'Rust', x: '44%', y: '72%', r: -4 },
];

function LearnProblem() {
  return (
    <div className="relative h-full">
      {TAGS.map((tag, i) => (
        <span
          key={tag.t}
          className="absolute animate-float-a rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-ink-secondary shadow-md"
          style={{ left: tag.x, top: tag.y, rotate: `${tag.r}deg`, animationDelay: `${i * 400}ms` }}
        >
          {tag.t}
        </span>
      ))}
    </div>
  );
}

function LearnFix() {
  return (
    <div className="flex h-full items-center gap-1 px-1">
      {['Python', 'React', 'AWS'].map((t, i) => (
        <div key={t} className="flex min-w-0 items-center last:shrink-0 [&:not(:last-child)]:flex-1">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-coral py-1.5 pr-3 pl-1.5 text-xs font-semibold text-white shadow-lg shadow-coral/30 sm:text-sm">
            <span className="flex size-5 items-center justify-center rounded-full bg-white text-[11px] font-bold text-coral">{i + 1}</span>
            {t}
          </span>
          {i < 2 && <span className="mx-1 h-0 min-w-2 flex-1 border-t-2 border-dotted border-coral" aria-hidden />}
        </div>
      ))}
    </div>
  );
}

function Row({ label, status, good }: { label: string; status: string; good?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-sm shadow-sm">
      <span className={cn('size-2 rounded-full', good ? 'bg-coral' : 'bg-neutral-300')} />
      <span className="font-medium text-ink">{label}</span>
      <span className={cn('ml-auto text-xs', good ? 'font-semibold text-coral' : 'text-ink-muted')}>{status}</span>
    </div>
  );
}

function CvProblem() {
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-2 pt-8">
        <Row label="Software Intern" status="No reply" />
        <Row label="Graduate Engineer" status="No reply" />
      </div>
      <p className="text-xs text-ink-secondary">
        Sent <b className="mr-3 text-ink">37</b> Replies <b className="text-red-600">0</b>
      </p>
    </div>
  );
}

function CvFix() {
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-2 pt-8">
        <Row label="Software Intern" status="Interview invite" good />
        <Row label="Graduate Engineer" status="Replied" good />
      </div>
      <p className="text-xs text-ink-secondary">
        Sent <b className="mr-3 text-ink">37</b> Replies <b className="text-coral">9</b>
      </p>
    </div>
  );
}

/** Fanned stack of question cards, a single question mark on top */
function InterviewProblem() {
  return (
    <div className="relative flex h-full items-center justify-center">
      <div className="absolute h-32 w-24 -rotate-12 rounded-2xl bg-white shadow-md" />
      <div className="absolute h-32 w-24 rotate-6 rounded-2xl bg-white/80 shadow-md" />
      <div className="relative flex h-32 w-24 animate-float-a items-center justify-center rounded-2xl bg-white shadow-xl">
        <span className="font-display text-5xl font-bold text-coral">?</span>
      </div>
    </div>
  );
}

function InterviewFix() {
  const qs = [
    { q: 'Tell me about yourself', ok: true },
    { q: 'Why should we hire you?', ok: true },
    { q: 'Describe a failure', ok: true },
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-2 pt-6">
      {qs.map((x) => (
        <div key={x.q} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs shadow-sm sm:text-sm">
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-coral text-white">
            <Check className="size-3" />
          </span>
          <span className="truncate font-medium text-ink">{x.q}</span>
          <span className="ml-auto shrink-0 text-xs font-semibold text-coral">Practised</span>
        </div>
      ))}
    </div>
  );
}

function ChatProblem() {
  return (
    <div className="relative flex h-full flex-col justify-between pt-10">
      <div className="ml-auto max-w-[90%]">
        <p className="rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-sm text-white shadow-md">
          What does a junior developer actually do all day?
        </p>
        <p className="mt-1 text-right text-xs text-ink-muted">Seen &middot; no reply</p>
      </div>
      <div className="flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-3 shadow-sm" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2 animate-pulse rounded-full bg-neutral-400" style={{ animationDelay: `${i * 250}ms` }} />
        ))}
      </div>
    </div>
  );
}

function ChatFix() {
  return (
    <div className="relative flex h-full flex-col justify-between pt-10">
      <div className="ml-auto max-w-[90%]">
        <p className="rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-sm text-white shadow-md">
          What does a junior developer actually do all day?
        </p>
      </div>
      <div className="flex w-fit max-w-[90%] items-center gap-2 rounded-full bg-white py-1.5 pr-4 pl-1.5 text-sm shadow-md">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-600 text-[11px] font-bold text-white">NP</span>
        <span className="truncate text-ink">Great question! Here&rsquo;s what my first year looked like...</span>
      </div>
    </div>
  );
}

interface Problem {
  title: string;
  problem: string;
  fix: string;
  front: ReactNode;
  back: ReactNode;
  /** Spans two columns on wide screens */
  wide?: boolean;
}

const CARDS: Problem[] = [
  {
    title: 'Not sure what to learn next',
    problem: 'Too many courses, frameworks and opinions, and no idea what employers actually want.',
    fix: 'A mentor turns the noise into a short, ordered learning path.',
    front: <LearnProblem />,
    back: <LearnFix />,
    wide: true,
  },
  {
    title: 'CVs that never get replies',
    problem: 'Dozens of applications, silence back, and no one to tell you why.',
    fix: 'A mentor who hires reviews your CV and tells you exactly what to change.',
    front: <CvProblem />,
    back: <CvFix />,
  },
  {
    title: 'Interviews feel like guesswork',
    problem: 'Technical rounds, HR rounds, case questions, and no way to practise them for real.',
    fix: 'Mock interviews with honest feedback until the answers come naturally.',
    front: <InterviewProblem />,
    back: <InterviewFix />,
  },
  {
    title: 'No one in the industry to ask',
    problem: 'The questions you can’t ask in a lecture hall: salaries, roles, what a day really looks like.',
    fix: 'Ask anything, and get straight answers from someone a few years ahead.',
    front: <ChatProblem />,
    back: <ChatFix />,
    wide: true,
  },
];

function FlipCard({ card, index, shown }: { card: Problem; index: number; shown: boolean }) {
  const [fixed, setFixed] = useState(false);

  return (
    <button
      type="button"
      onMouseEnter={() => setFixed(true)}
      onMouseLeave={() => setFixed(false)}
      onFocus={() => setFixed(true)}
      onBlur={() => setFixed(false)}
      onClick={() => setFixed((v) => !v)}
      aria-pressed={fixed}
      aria-label={`${card.title}. ${fixed ? card.fix : card.problem}`}
      className={cn(
        card.wide && 'md:col-span-2',
        'group relative grid w-full min-w-0 grid-cols-[minmax(0,1fr)] cursor-pointer rounded-[1.75rem] border p-3 text-left transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
        fixed ? 'border-coral/30 bg-white shadow-xl shadow-coral/15' : 'border-line bg-[#f5f5f3]',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0',
      )}
      style={{ transitionDelay: `${index * 150}ms` }}
    >
      {/* both faces share one grid cell and cross-fade, so the card never changes height */}
      {[false, true].map((isFix) => (
        <div
          key={String(isFix)}
          aria-hidden
          className={cn(
            'col-start-1 row-start-1 flex min-w-0 flex-col transition-opacity duration-500',
            fixed === isFix ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        >
          <div
            className={cn(
              'relative h-52 overflow-hidden rounded-2xl border p-4',
              isFix ? 'border-coral/20 bg-coral/[0.06]' : 'border-line/70 bg-[#f1f1ef]',
            )}
            style={dots}
          >
            {isFix ? card.back : card.front}
            {isFix ? (
              <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-coral px-3 py-1 text-xs font-semibold text-white">
                <Check className="size-3" /> Solved
              </span>
            ) : (
              <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-neutral-800 px-3 py-1 text-xs font-semibold text-white">
                <span className="size-1.5 animate-pulse rounded-full bg-coral" aria-hidden />
                <span className="hidden [@media(hover:hover)]:inline">Hover to see the fix</span>
                <span className="[@media(hover:hover)]:hidden">Tap to see the fix</span>
              </span>
            )}
          </div>
          <div className="px-3 pt-5 pb-4">
            <p className={cn('text-xs font-bold tracking-[0.18em] uppercase', isFix ? 'text-coral' : 'text-ink-muted')}>
              {isFix ? 'With a mentor' : 'The problem'}
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-ink">{card.title}</h3>
            <p className={cn('mt-2 text-base', isFix ? 'font-medium text-ink' : 'text-ink-secondary')}>
              {isFix ? card.fix : card.problem}
            </p>
            <p className="mt-3 text-xs text-ink-muted">{isFix ? 'Tap again to go back' : ' '}</p>
          </div>
        </div>
      ))}
    </button>
  );
}

/** Problem-to-fix cards: hover or tap a card to flip it from the problem to what a mentor changes */
export function WhyMentorSection() {
  const { ref, isInView } = useInView({ threshold: 0.1 });
  return (
    <section id="why-mentor" ref={ref} className="scroll-mt-16 bg-page px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="font-hand text-2xl text-coral">( Why a mentor )</p>
          <h2 className="mx-auto mt-2 max-w-4xl font-display text-4xl leading-[1.05] font-semibold tracking-tighter text-ink sm:text-6xl">
            A degree gets you in the door. Guidance gets you hired.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base text-ink-secondary sm:text-lg">
            Most students hit the same walls, alone. A mentor has already climbed them. Hover or tap a card to see how.
          </p>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-[repeat(3,minmax(0,1fr))]">
          {CARDS.map((card, i) => (
            <FlipCard key={card.title} card={card} index={i} shown={isInView} />
          ))}
        </div>
      </div>
    </section>
  );
}

import type { ReactNode } from 'react';
import { ArrowUpRight, Clock } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useInView } from '@/hooks/useInView';

const dots = {
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.1) 1px, transparent 1px)',
  backgroundSize: '14px 14px',
} as const;

const chip = 'rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/70';

/** Dashed path from skills, through projects, to a first job; the dashes march on hover */
function RoadmapVisual() {
  return (
    <div className="relative h-full">
      <svg viewBox="0 0 320 140" className="absolute inset-0 size-full" fill="none" aria-hidden>
        <path
          d="M24 98 C 80 98, 90 30, 148 30 S 230 92, 296 70"
          stroke="rgb(255 255 255 / 0.35)"
          strokeWidth="2"
          strokeDasharray="5 6"
          className="group-hover:animate-dash"
        />
        <circle cx="24" cy="98" r="8" fill="white" />
        <circle cx="148" cy="30" r="8" fill="white" />
        <circle cx="296" cy="70" r="9" fill="#ff5a3c" />
        <circle cx="296" cy="70" r="16" fill="#ff5a3c" opacity="0.25" className="animate-pulse" />
      </svg>
      <span className={cn(chip, 'absolute top-[28%] left-[4%]')}>Skills</span>
      <span className={cn(chip, 'absolute bottom-[14%] left-[40%]')}>Projects</span>
      <span className="absolute top-[6%] right-[6%] rounded-full bg-coral/30 px-2.5 py-1 text-[11px] text-white">First job</span>
    </div>
  );
}

/** A CV with one highlighted line and a floating review comment */
function CvVisual() {
  return (
    <div className="relative flex h-full justify-center overflow-hidden">
      <div className="mt-5 w-44 rounded-t-lg bg-neutral-100 p-3 shadow-xl">
        <div className="h-2.5 w-16 rounded bg-ink" />
        <div className="mt-3 space-y-2">
          <div className="h-1.5 w-full rounded bg-neutral-300" />
          <div className="h-1.5 w-4/5 rounded bg-coral transition-all duration-500 group-hover:w-full" />
          <div className="h-1.5 w-full rounded bg-neutral-300" />
          <div className="h-1.5 w-3/5 rounded bg-neutral-300" />
        </div>
      </div>
      <span className="absolute top-[40%] right-[12%] rounded-md bg-coral px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-lg transition-transform duration-500 group-hover:-translate-y-1.5 group-hover:-rotate-2">
        Add numbers here &#10003;
      </span>
    </div>
  );
}

/** A mock interview exchange with a live recording timer */
function InterviewVisual() {
  return (
    <div className="relative flex h-full flex-col justify-center gap-3 px-3">
      <span className="absolute top-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-2 py-0.5 text-[11px] text-white/80">
        <span className="size-1.5 animate-pulse rounded-full bg-red-500" aria-hidden /> 12:04
      </span>
      <p className="mt-4 w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-white/10 px-3 py-2 text-xs text-white/90">
        Tell me about a project you&rsquo;re proud of.
      </p>
      <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-coral px-3 py-2 text-xs font-medium text-white transition-transform duration-500 group-hover:-translate-y-1">
        I built a booking app with React and...
      </p>
    </div>
  );
}

interface Offer {
  tag: string;
  minutes: number;
  title: string;
  text: string;
  initials: string;
  who: string;
  avatar: string;
  visual: ReactNode;
}

const OFFERS: Offer[] = [
  {
    tag: 'Career',
    minutes: 45,
    title: 'Career roadmap',
    text: 'Turn “I want to work in tech” into a clear plan: skills, projects, internships and your first job.',
    initials: 'EL',
    who: 'Engineering lead',
    avatar: 'from-orange-500 to-amber-600',
    visual: <RoadmapVisual />,
  },
  {
    tag: 'CV & LinkedIn',
    minutes: 30,
    title: 'CV & LinkedIn review',
    text: 'Line-by-line feedback from someone who reads CVs for a living.',
    initials: 'HM',
    who: 'Hiring manager',
    avatar: 'from-blue-500 to-indigo-600',
    visual: <CvVisual />,
  },
  {
    tag: 'Interviews',
    minutes: 60,
    title: 'Mock interviews',
    text: 'Practise real technical and HR rounds, then get honest feedback.',
    initials: 'SE',
    who: 'Senior engineer',
    avatar: 'from-emerald-400 to-teal-600',
    visual: <InterviewVisual />,
  },
];

function OfferCard({ offer, index, shown }: { offer: Offer; index: number; shown: boolean }) {
  return (
    <article
      className={cn(
        'group relative flex flex-col rounded-[1.75rem] bg-[#0b0b0c] p-3 shadow-xl transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-coral/20',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0',
      )}
      style={{ transitionDelay: `${index * 150}ms` }}
    >
      <div className="relative h-44 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.03] to-coral/[0.12]" style={dots}>
        {offer.visual}
      </div>
      <div className="flex flex-1 flex-col px-3 pt-5">
        <p className="flex items-center gap-2 text-xs text-white/50">
          <span className="font-semibold text-coral">{offer.tag}</span>
          <span aria-hidden>&middot;</span>
          <Clock className="size-3.5" aria-hidden /> {offer.minutes} min
        </p>
        <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">{offer.title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-white/55">{offer.text}</p>
        <div className="mt-5 flex items-center gap-3 border-t border-white/10 py-4">
          <span className={cn('flex size-8 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-bold text-white', offer.avatar)}>
            {offer.initials}
          </span>
          <div className="leading-tight">
            <p className="text-[11px] text-white/45">With a</p>
            <p className="text-sm font-semibold text-white">{offer.who}</p>
          </div>
          <span className="ml-auto flex size-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors group-hover:bg-coral">
            <ArrowUpRight className="size-4" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
}

/** Three session types as dark cards; hover a card to see the session come alive */
export function WhatYouGetSection() {
  const { ref, isInView } = useInView({ threshold: 0.1 });
  return (
    <section id="what-you-get" ref={ref} className="scroll-mt-16 bg-page px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="font-hand text-2xl text-coral">( What you get )</p>
          <h2 className="mx-auto mt-2 max-w-4xl font-display text-4xl leading-[1.05] font-semibold tracking-tighter text-ink sm:text-6xl">
            Like a senior friend in tech, on call
          </h2>
          <p className="mx-auto mt-5 max-w-md text-base text-ink-secondary sm:text-lg">
            Three ways a mentor helps. Hover a card to see what a session looks like.
          </p>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-[repeat(3,minmax(0,1fr))]">
          {OFFERS.map((offer, i) => (
            <OfferCard key={offer.title} offer={offer} index={i} shown={isInView} />
          ))}
        </div>
      </div>
    </section>
  );
}

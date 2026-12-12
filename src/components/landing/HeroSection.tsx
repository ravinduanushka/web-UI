import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useInView } from '@/hooks/useInView';

const glass = 'border border-white/10 bg-white/[0.06] backdrop-blur-md';

function MentorCard() {
  return (
    <div className={cn('w-72 -rotate-3 rounded-2xl p-4 text-left shadow-2xl', glass, 'bg-neutral-900/80')}>
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-600 text-sm font-bold text-white">NP</span>
        <div>
          <p className="font-display font-bold text-white">Nadee Perera</p>
          <p className="text-xs text-white/50">Senior Engineer &middot; 8 yrs</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {['CV review', 'Mock interviews', 'React'].map((t) => (
          <span key={t} className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-white/80">{t}</span>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
        <span className="text-white/50">Mentor profile</span>
        <span className="font-semibold text-coral">45 min &middot; video</span>
      </div>
    </div>
  );
}

function SlotCard() {
  const days = [
    { day: 'Tue 21 Oct', slots: ['17:45', '18:30', '19:15'] },
    { day: 'Thu 23 Oct', slots: ['18:30', '19:15'] },
  ];
  return (
    <div className={cn('w-72 rotate-2 rounded-2xl p-4 text-left shadow-2xl', glass, 'bg-neutral-900/80')}>
      <p className="text-xs text-white/50">Pick a time &middot; your timezone</p>
      {days.map((d) => (
        <div key={d.day} className="mt-3">
          <p className="text-sm font-semibold text-white">{d.day}</p>
          <div className="mt-1.5 flex gap-2">
            {d.slots.map((t) => (
              <span
                key={t}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs',
                  d.day === 'Tue 21 Oct' && t === '18:30'
                    ? 'border-coral bg-coral font-semibold text-white shadow-lg shadow-coral/40'
                    : 'border-white/15 text-white/70',
                )}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ConfirmedCard() {
  return (
    <div className={cn('flex items-center gap-4 rounded-2xl p-3 pr-4 text-left', glass)}>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-500/25 text-emerald-300">
        <Check className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="font-display font-bold text-white">Session confirmed</p>
        <p className="text-xs text-white/50">Tue 21 Oct &middot; 18:30&ndash;19:15 &middot; Interview prep</p>
      </div>
      <span className="shrink-0 rounded-full bg-white px-4 py-2 text-xs font-semibold text-ink">Join meeting</span>
    </div>
  );
}

function Chips() {
  const chips = ['Your first mock interview', 'CV feedback ready', '30-day plan shared'];
  return (
    <div className="flex flex-col items-end gap-2.5">
      {chips.map((c, i) => (
        <span
          key={c}
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm',
            i === 0 ? 'bg-white font-medium text-ink' : cn(glass, 'text-white/90'),
          )}
        >
          {i === 0 && <span className="size-2.5 rounded-full bg-coral ring-4 ring-coral/25" aria-hidden />}
          {c}
        </span>
      ))}
    </div>
  );
}

/** Dark showcase panel with floating product cards over a warm glow, shows what a booking looks like */
function ShowcasePanel() {
  const { ref, isInView } = useInView({ threshold: 0.2 });
  const reveal = cn(
    'transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]',
    isInView ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0',
  );

  return (
    <div
      ref={ref}
      className="relative mx-auto flex w-full max-w-6xl flex-col items-center gap-6 overflow-hidden rounded-[2rem] bg-[#050505] p-6 shadow-2xl sm:p-10 lg:block lg:h-[520px] lg:p-0"
    >
      {/* warm glow rising from the bottom, like a horizon */}
      <div aria-hidden className="pointer-events-none absolute inset-x-[-20%] bottom-[-55%] h-[90%] rounded-[50%] bg-gradient-to-b from-[#9a3a22] to-[#3a140c] opacity-90 blur-[2px]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-[-10%] bottom-[-62%] h-[85%] rounded-[50%] bg-gradient-to-b from-[#c4502e]/50 to-transparent" />

      <div className={cn('relative lg:absolute lg:top-12 lg:left-12', reveal)} style={{ transitionDelay: '0ms' }}>
        <div className="animate-float-a">
          <MentorCard />
        </div>
      </div>
      <div className={cn('relative lg:absolute lg:top-12 lg:right-12', reveal)} style={{ transitionDelay: '200ms' }}>
        <div className="animate-float-b">
          <SlotCard />
        </div>
      </div>
      <div className={cn('relative w-full max-w-md lg:absolute lg:bottom-12 lg:left-1/2 lg:-translate-x-1/2', reveal)} style={{ transitionDelay: '400ms' }}>
        <ConfirmedCard />
      </div>
      <div className={cn('relative lg:absolute lg:right-12 lg:bottom-12', reveal)} style={{ transitionDelay: '600ms' }}>
        <div className="animate-float-b">
          <Chips />
        </div>
      </div>
    </div>
  );
}

interface HeroSectionProps {
  onLogIn: () => void;
  onGetStarted: () => void;
}

/** Centered hero: pill badge, oversized three-tone headline, black and white pill buttons, dark bridge panel */
export function HeroSection({ onLogIn, onGetStarted }: HeroSectionProps) {
  return (
    <section className="bg-page px-6 pt-10 pb-16 sm:px-10 lg:px-14 lg:pt-14">
      <div className="mx-auto flex max-w-6xl flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white shadow-lg">
          <span className="size-2 rounded-full bg-emerald-400" aria-hidden /> For undergraduates &amp; fresh graduates
        </span>

        <div className="mt-8 flex items-center gap-3 text-ink-secondary">
          <span className="flex -space-x-2" aria-hidden>
            {[
              ['AS', 'bg-orange-600'],
              ['KR', 'bg-blue-600'],
              ['DP', 'bg-emerald-500'],
            ].map(([initials, color]) => (
              <span key={initials} className={cn('flex size-9 items-center justify-center rounded-full text-xs font-bold text-white ring-2 ring-page', color)}>
                {initials}
              </span>
            ))}
          </span>
          <p className="text-base sm:text-lg">Mentors from engineering, design and product teams.</p>
        </div>

        <h1 className="mt-6 font-display text-5xl leading-[1.02] font-semibold tracking-tighter text-ink sm:text-7xl lg:text-[110px]">
          <span>Start </span>
          <span className="mx-1 inline-block -translate-y-1 rounded-full bg-gradient-to-br from-coral to-coral-deep px-7 py-1 align-middle font-mono text-3xl font-bold text-white shadow-xl shadow-coral/30 sm:px-9 sm:text-5xl lg:text-6xl">
            1:1
          </span>
          <span className="text-coral"> your Career</span>
          <br />
          <span className="text-ink-soft">with a mentor</span>
          <br />
          <span className="text-ink-soft">who&apos;s </span>
          <span>Been There</span>
        </h1>

        <p className="mt-8 max-w-xl text-base text-ink-secondary sm:text-lg">
          University teaches the theory. A mentor shows you the path. Get 1:1 guidance on your CV, interviews, projects
          and first job from people working in the industry.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onGetStarted}
            className="inline-flex min-w-[150px] items-center justify-center rounded-full bg-ink px-8 py-3.5 text-base font-semibold text-white shadow-lg transition hover:bg-brand-hover"
          >
            Get started
          </button>
          <button
            type="button"
            onClick={onLogIn}
            className="inline-flex min-w-[150px] items-center justify-center rounded-full bg-white px-8 py-3.5 text-base font-semibold text-ink transition hover:bg-neutral-100"
          >
            Login
          </button>
        </div>

        <div className="mt-14 w-full">
          <ShowcasePanel />
        </div>
      </div>
    </section>
  );
}

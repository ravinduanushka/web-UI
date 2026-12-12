import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { HeroSection } from '@/components/landing/HeroSection';
import { LandingSection } from '@/components/landing/LandingSection';
import { MentorSearchSection } from '@/components/landing/MentorSearchSection';
import { CrossedMarquee } from '@/components/landing/CrossedMarquee';
import { Marquee } from '@/components/landing/Marquee';
import { WordMarquee } from '@/components/landing/WordMarquee';
import { WhyMentorSection } from '@/components/landing/WhyMentorSection';
import { WhatYouGetSection } from '@/components/landing/WhatYouGetSection';
import { FaqSection } from '@/components/landing/FaqSection';
import { ServicesSection } from '@/components/landing/ServicesSection';
import { useInView } from '@/hooks/useInView';
import { cn } from '@/lib/cn';
import { useAuthRedirect } from '@/auth/useAuthRedirect';

const STEPS = [
  { title: 'Find your mentor', text: 'Search by skill or industry and compare mentor profiles.' },
  { title: 'Book a session', text: 'Pick an available time, share your goals and confirm.' },
  { title: 'Learn and grow', text: 'Meet online and leave with clear, practical next steps.' },
];

const MENTOR_BENEFITS = ['Flexible schedule', 'Set your own rate', 'Make a real impact', 'Grow your network'];

/** Public home page matching the modern design specifications. */
export default function LandingPage() {
  const { hash } = useLocation();
  const { logIn, signUp } = useAuthRedirect();
  const { ref: stepsRef, isInView: stepsInView } = useInView({ threshold: 0.15 });

  // Scroll to "#how-it-works" when arriving from a nav link
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
  }, [hash]);

  return (
    <>
      <HeroSection onLogIn={logIn} onGetStarted={() => signUp()} />

      <CrossedMarquee />

      <WhyMentorSection />

      <WhatYouGetSection />

      <ServicesSection />

      <WordMarquee />

      <MentorSearchSection />

      <LandingSection id="how-it-works" eyebrow="How it works" title="How it works" subtitle="Three steps to your next mentoring session" muted>
        <div ref={stepsRef}>
          <ol className="relative grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {/* dotted line that draws itself across from step 1 to step 3 */}
            <div
              aria-hidden
              className={cn(
                'absolute top-7 left-[16.6%] hidden h-0 w-[66.8%] origin-left border-t-2 border-dashed border-coral/60 transition-transform duration-[1600ms] ease-out md:block',
                stepsInView ? 'scale-x-100' : 'scale-x-0'
              )}
              style={{ transitionDelay: '300ms' }}
            />
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className={cn(
                  'relative text-center transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
                  stepsInView ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
                )}
                style={{ transitionDelay: `${i * 300}ms` }}
              >
                <span
                  className={cn(
                    'relative mx-auto flex size-14 items-center justify-center rounded-full bg-ink font-display text-2xl font-bold text-white shadow-lg transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110',
                    stepsInView ? 'scale-100' : 'scale-0'
                  )}
                  style={{ transitionDelay: `${i * 300 + 150}ms` }}
                >
                  {i + 1}
                  <span aria-hidden className="absolute inset-0 -z-10 animate-ping rounded-full bg-coral/30 [animation-duration:2.5s]" />
                </span>
                <p className="mt-4 font-hand text-xl text-coral">Step {i + 1}</p>
                <h3 className="mt-1 text-lg font-bold text-ink">{step.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm text-ink-secondary">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </LandingSection>

      <FaqSection />

      {/* White gap separating the two gray sections */}
      <div className="h-14 sm:h-20 lg:h-24 bg-white" aria-hidden="true" />

      <Marquee />

      <section id="mentor" className="bg-[#ecebe9] pt-10 pb-12 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24 scroll-mt-16">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="mb-2 font-hand text-2xl text-coral">( For mentors )</p>
          <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-[40px]">
            Share your expertise, shape careers
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base text-ink-secondary sm:text-lg">
            Help the next generation while growing your own network.
          </p>

          <ul className="mt-8 flex flex-wrap justify-center gap-x-8 sm:gap-x-12 gap-y-4">
            {MENTOR_BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-center gap-2.5 sm:gap-3 text-base font-medium text-ink">
                <CheckCircle2 className="size-5 shrink-0 text-coral" aria-hidden /> {benefit}
              </li>
            ))}
          </ul>

          <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
            <h3 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              Ready to inspire the next generation?
            </h3>
            <button
              type="button"
              onClick={() => signUp('MENTOR')}
              className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-brand-hover"
            >
              Become a mentor <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

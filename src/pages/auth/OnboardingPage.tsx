import { useState, type FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import type { OnboardingRole } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LoadingState } from '@/components/common/LoadingState';
import { MentorDetailsFields, NameFields, StudentDetailsFields } from '@/components/auth/DetailsFields';
import { RoleChoice } from '@/components/auth/RoleChoice';
import { readSignupRole, useSession } from '@/auth/session';
import { isFeatureOn } from '@/config/features';
import { afterOnboardingPathFor, homePathFor, paths } from '@/app/paths';
import { firstName } from '@/lib/format';
import { hasErrors } from '@/lib/profile';
import { readOnboardingForm, validateOnboarding, type OnboardingErrors } from '@/lib/onboarding';

// reached after sign up, creates the account with the chosen role and the first profile details;
// an account whose details were never saved comes back here for the details step only
export default function OnboardingPage() {
  const user = useSession((s) => s.user);
  const newAccount = useSession((s) => s.newAccount);
  const needsDetails = useSession((s) => s.needsDetails);
  const status = useSession((s) => s.status);
  const completeOnboarding = useSession((s) => s.completeOnboarding);
  const [searchParams] = useSearchParams();
  const isMentorParam = searchParams.get('role') === 'mentor' || readSignupRole() === 'MENTOR';
  const [role, setRole] = useState<OnboardingRole>(isMentorParam ? 'MENTOR' : 'STUDENT');
  const [step, setStep] = useState<'role' | 'details'>(isMentorParam ? 'details' : 'role');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<OnboardingErrors>({});
  const [finishedRole, setFinishedRole] = useState<OnboardingRole | null>(null);

  if (finishedRole) return <Navigate to={afterOnboardingPathFor(finishedRole)} replace />;
  if (status === 'loading') return <LoadingState message="Checking your account…" />;
  // while saving the store already holds the new user, the redirect waits for the save to finish
  if (user && !needsDetails && !saving) return <Navigate to={homePathFor(user.role)} replace />;
  if (!user && !newAccount) return <Navigate to={paths.login} replace />;

  const resuming = !!user && needsDetails && user.role !== 'ADMIN';
  const activeRole: OnboardingRole = resuming ? (user.role as OnboardingRole) : role;
  const showDetails = resuming || saving || step === 'details';
  const name = newAccount?.name ?? user?.name ?? '';
  const [first = '', ...rest] = name.split(' ');
  const account = newAccount ?? { firstName: first, lastName: rest.join(' ') };
  const needsName = !resuming && (!account.firstName || !account.lastName);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const details = readOnboardingForm(activeRole, new FormData(form), account);
    const found = validateOnboarding(details, needsName);
    setErrors(found);
    if (hasErrors(found)) {
      // wait for the error state to render before moving focus to it
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setRole(activeRole);
    setSaving(true);
    setError(null);
    try {
      await completeOnboarding(details);
      setFinishedRole(activeRole);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your account could not be created. Please try again.');
      setSaving(false);
    }
  }

  return (
    <Card className="p-8">
      {!showDetails ? (
        <>
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold text-ink">Welcome{name ? `, ${firstName(name)}` : ''}</h1>
            <p className="mt-1 text-sm text-ink-secondary">Tell us who you are so we can set up the right experience.</p>
          </div>
          <RoleChoice value={role} onChange={setRole} />
          <Button size="lg" className="mt-6 w-full" onClick={() => setStep('details')}>
            Continue <ArrowRight />
          </Button>
        </>
      ) : (
        <>
          {!resuming && (
            <Button variant="ghost" size="sm" onClick={() => setStep('role')} className="-ml-3" disabled={saving}>
              <ArrowLeft /> Back
            </Button>
          )}
          <h1 className="mt-2 text-xl font-semibold text-ink">
            {activeRole === 'STUDENT' ? 'A little about your studies' : 'A little about your work'}
          </h1>
          {resuming && <p className="mt-1 text-sm text-ink-secondary">Your account is ready. Add these details to finish setting it up.</p>}
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <fieldset disabled={saving} className="space-y-4">
              {needsName && <NameFields errors={errors} />}
              {activeRole === 'STUDENT' ? <StudentDetailsFields errors={errors} /> : <MentorDetailsFields errors={errors} askMeetingLink={isFeatureOn('mentorMeetingLink')} />}
            </fieldset>
            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-xl bg-accent-soft p-3 text-sm text-accent">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full" loading={saving}>
              {activeRole === 'STUDENT' ? 'Start finding mentors' : 'Set up my mentor profile'}
            </Button>
          </form>
        </>
      )}
    </Card>
  );
}

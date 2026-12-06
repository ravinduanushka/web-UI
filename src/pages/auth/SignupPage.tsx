import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { AuthSetupNotice } from '@/components/auth/AuthSetupNotice';
import { useSession } from '@/auth/session';
import { missingAsgardeoSettings } from '@/config/env';
import { paths } from '@/app/paths';

// sign up hands off to asgardeo where people choose create account
export default function SignupPage() {
  const signUp = useSession((s) => s.signUp);
  const [searchParams] = useSearchParams();
  const isMentor = searchParams.get('role') === 'mentor';
  const [leaving, setLeaving] = useState(false);
  const missingSettings = missingAsgardeoSettings();

  function handleSignUp() {
    setLeaving(true);
    signUp(isMentor ? 'MENTOR' : undefined);
  }

  return (
    <Card className="p-8 shadow-sm">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold text-ink">
          {isMentor ? 'Mentor Registration' : 'Join MentorConnect'}
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          {isMentor
            ? 'Create your mentor account to start sharing your expertise and shaping student careers.'
            : "Create your account in a minute. You'll tell us if you're a student or a mentor next."}
        </p>
      </div>

      <AuthSetupNotice missing={missingSettings} />

      <Button
        size="lg"
        loading={leaving}
        disabled={missingSettings.length > 0}
        className="w-full font-semibold transition-all duration-300 ease-out hover:scale-[1.01]"
        onClick={handleSignUp}
      >
        {isMentor ? 'Register as a mentor' : 'Sign up'}
      </Button>
      <p className="mt-3 text-center text-xs text-ink-muted">Secure sign-up with Asgardeo</p>

      <p className="mt-8 text-center text-sm text-ink-secondary">
        Already have an account?{' '}
        <Link to={paths.login} className="font-semibold text-ink hover:underline">
          Log in
        </Link>
      </p>
    </Card>
  );
}

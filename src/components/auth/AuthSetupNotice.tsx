import { AlertCircle } from 'lucide-react';

interface AuthSetupNoticeProps {
  // names of the empty sign in settings
  missing: readonly string[];
}

// shown instead of sending people to a broken asgardeo page
export function AuthSetupNotice({ missing }: AuthSetupNoticeProps) {
  if (missing.length === 0) return null;
  return (
    <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-accent-soft p-3 text-xs text-accent">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        Sign in is not set up on this site yet. Set {missing.join(' and ')} in the environment settings and rebuild the app.
      </span>
    </div>
  );
}

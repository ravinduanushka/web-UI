import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import type { MentorBankAccountDetails } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { FormField } from '@/components/common/FormField';
import { ErrorState } from '@/components/common/ErrorState';
import { isApiError } from '@/data/http';
import { useMyBankAccount, useUpdateMyBankAccount, type BankAccountInput } from '@/data/mentorPayments';
import { formatDate } from '@/lib/format';
import { ProfileSection } from './ProfileSection';

export const BANK_ACCOUNT_SECTION_ID = 'bank-account';

type Field = keyof BankAccountInput;

const FIELDS: { key: Field; label: string; placeholder: string; inputMode?: 'numeric' }[] = [
  { key: 'bankName', label: 'Bank', placeholder: 'Bank of Ceylon' },
  { key: 'branch', label: 'Branch', placeholder: 'Galle' },
  { key: 'accountName', label: 'Account holder name', placeholder: 'As shown in your bank book' },
  { key: 'accountNumber', label: 'Account number', placeholder: '1234567890', inputMode: 'numeric' },
];

const EMPTY: BankAccountInput = { bankName: '', branch: '', accountName: '', accountNumber: '' };

// same rules as the api, so most mistakes show before saving
function validate(v: BankAccountInput): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  for (const { key, label } of FIELDS) if (!v[key].trim()) errors[key] = `${label} is required`;
  const digits = v.accountNumber.replace(/[\s-]/g, '');
  if (!errors.accountNumber && !/^\d{6,20}$/.test(digits)) errors.accountNumber = 'Account number must be 6 to 20 digits';
  return errors;
}

function BankAccountForm({ account }: { account: MentorBankAccountDetails | null }) {
  const update = useUpdateMyBankAccount();
  const initial: BankAccountInput = account
    ? { bankName: account.bankName, branch: account.branch, accountName: account.accountName, accountNumber: account.accountNumber }
    : EMPTY;
  const [values, setValues] = useState<BankAccountInput>(initial);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [saved, setSaved] = useState(false);
  const dirty = FIELDS.some(({ key }) => values[key].trim() !== initial[key]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const problems = validate(values);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;
    setSaved(false);
    update.mutate(
      {
        bankName: values.bankName.trim(),
        branch: values.branch.trim(),
        accountName: values.accountName.trim(),
        accountNumber: values.accountNumber.replace(/[\s-]/g, ''),
      },
      {
        onSuccess: (next) => {
          setValues({ bankName: next.bankName, branch: next.branch, accountName: next.accountName, accountNumber: next.accountNumber });
          setSaved(true);
        },
      },
    );
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FIELDS.map(({ key, label, placeholder, inputMode }) => (
          <FormField key={key} htmlFor={`bank-${key}`} label={label} required error={errors[key]}>
            <Input
              id={`bank-${key}`}
              value={values[key]}
              inputMode={inputMode}
              maxLength={key === 'accountNumber' ? 30 : 100}
              placeholder={placeholder}
              disabled={update.isPending}
              aria-invalid={errors[key] ? true : undefined}
              aria-describedby={errors[key] ? `bank-${key}-error` : undefined}
              onChange={(e) => {
                setValues((v) => ({ ...v, [key]: e.target.value }));
                setSaved(false);
              }}
            />
          </FormField>
        ))}
      </div>

      {!account && !dirty && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-accent-soft p-3 text-sm font-medium text-accent">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Add your bank details. Without them, MentorConnect cannot send you your earnings.
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p role="status" className="text-sm">
          {saved && (
            <span className="flex items-center gap-1.5 text-success">
              <CheckCircle2 className="size-4" aria-hidden /> Bank details saved
            </span>
          )}
          {update.error && (
            <span className="flex items-center gap-1.5 text-accent">
              <AlertCircle className="size-4 shrink-0" aria-hidden /> {update.error.message}
            </span>
          )}
          {!saved && !update.error && account && (
            <span className="text-ink-muted">Last updated {formatDate(account.updatedAt)}</span>
          )}
        </p>
        <Button type="submit" loading={update.isPending} disabled={!dirty}>Save bank details</Button>
      </div>
    </form>
  );
}

// private: only the mentor and admins see it, never students or the public profile
export function BankAccountSection() {
  const account = useMyBankAccount();
  const { hash } = useLocation();
  const loaded = !account.isPending;

  // the payments page links straight to this card
  useEffect(() => {
    if (hash === `#${BANK_ACCOUNT_SECTION_ID}` && loaded) {
      document.getElementById(BANK_ACCOUNT_SECTION_ID)?.scrollIntoView({ block: 'start' });
    }
  }, [hash, loaded]);

  let body: ReactNode;
  if (account.isPending) body = <Skeleton className="h-40" />;
  else if (isApiError(account.error, 404)) {
    body = <p className="text-sm text-ink-secondary">Save your profile below first, then add your bank details here.</p>;
  } else if (account.error) body = <ErrorState message={account.error.message} onRetry={() => account.refetch()} />;
  else body = <BankAccountForm account={account.data ?? null} />;

  return (
    <ProfileSection
      id={BANK_ACCOUNT_SECTION_ID}
      title="Bank details for payouts"
      description="MentorConnect keeps LKR 500 of each paid session and sends the rest of it to this account by bank transfer."
      action={<span className="flex items-center gap-1 text-xs text-ink-muted"><Lock className="size-3.5" aria-hidden /> Private</span>}
    >
      {body}
    </ProfileSection>
  );
}

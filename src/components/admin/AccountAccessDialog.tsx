import type { AccountStatus } from '@/types';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

interface AccountAccessDialogProps {
  // the account being changed, null keeps the dialog closed
  account: { name: string; status: AccountStatus } | null;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

// confirms suspending an active account or reactivating a suspended one
export function AccountAccessDialog({ account, loading, onClose, onConfirm }: AccountAccessDialogProps) {
  const suspending = account?.status === 'ACTIVE';
  return (
    <ConfirmDialog
      open={!!account}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      title={suspending ? `Suspend ${account?.name ?? 'this user'}?` : `Reactivate ${account?.name ?? 'this user'}?`}
      description={
        suspending
          ? 'They will be signed out and cannot sign in, book or take sessions until reactivated.'
          : 'They will be able to sign in and use MentorConnect again.'
      }
      confirmLabel={suspending ? 'Suspend account' : 'Reactivate account'}
      cancelLabel="Cancel"
      danger={suspending}
    />
  );
}

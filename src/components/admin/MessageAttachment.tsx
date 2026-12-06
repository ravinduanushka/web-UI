import { ImageOff } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';

interface MessageAttachmentProps {
  url: string | null;
  isPending: boolean;
  error: Error | null;
}

// an image sent in a chat, opens full size in a new tab
export function MessageAttachment({ url, isPending, error }: MessageAttachmentProps) {
  if (error) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
        <ImageOff className="size-4" /> Attachment could not be loaded
      </span>
    );
  }
  if (isPending || !url) return <Skeleton className="h-32 w-48" />;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="block">
      <img src={url} alt="Attachment" className="max-h-60 max-w-full rounded-lg border border-line object-contain" />
    </a>
  );
}

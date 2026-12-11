import { NotebookPen } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';

interface SessionNotesCardProps {
  notes: string;
  title: string;
}

export function SessionNotesCard({ notes, title }: SessionNotesCardProps) {
  return (
    <Card>
      <CardHeader title={<><NotebookPen className="size-4 text-ink-secondary" aria-hidden /> {title}</>} />
      <CardBody>
        <p className="whitespace-pre-line text-sm text-ink">{notes}</p>
      </CardBody>
    </Card>
  );
}

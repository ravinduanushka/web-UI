import { Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface DownloadCsvButtonProps {
  // without the extension, e.g. "sessions-2026-12-06"
  fileName: string;
  // built on click so large lists are not turned into text on every render
  buildCsv: () => string;
  disabled?: boolean;
}

export function DownloadCsvButton({ fileName, buildCsv, disabled }: DownloadCsvButtonProps) {
  function download() {
    // the byte order mark makes Excel read Sinhala and Tamil names correctly
    const blob = new Blob(['﻿', buildCsv()], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}.csv`;
    link.click();
    // revoking in the same tick can cancel the download in some browsers
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <Button variant="secondary" size="sm" onClick={download} disabled={disabled}>
      <Download /> Download CSV
    </Button>
  );
}

import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: ReactNode;
  /** Small handwritten label above the title */
  eyebrow?: string;
  description?: ReactNode;
  /** Primary action(s) on the right */
  actions?: ReactNode;
}

/** Title block at the top of every app page */
export function PageHeader({ title, eyebrow, description, actions }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        {eyebrow && <p className="font-hand text-xl text-coral sm:text-2xl">( {eyebrow} )</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-secondary">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

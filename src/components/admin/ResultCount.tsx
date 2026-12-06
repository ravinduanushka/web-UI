interface ResultCountProps {
  shown: number;
  total: number;
  noun: string;
  // how many of the loaded rows pass the search box, when one is in use
  matching?: number;
}

// lists are capped per request, so the admin is told when a range holds more
export function ResultCount({ shown, total, noun, matching }: ResultCountProps) {
  const loaded =
    shown < total ? `Showing the latest ${shown} of ${total} ${noun}. Choose a shorter date range to see the rest.` : `${total} ${noun}`;
  return (
    <p className="mb-3 text-sm text-ink-secondary" aria-live="polite">
      {loaded}
      {matching !== undefined && ` · ${matching} match your search`}
    </p>
  );
}

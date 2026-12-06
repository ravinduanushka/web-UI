import { useEffect, useState } from 'react';
import { NOW_TICK_MS } from '@/config/constants';

// the current time, refreshed on an interval so time based states change without a reload
export function useNow(intervalMs = NOW_TICK_MS): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

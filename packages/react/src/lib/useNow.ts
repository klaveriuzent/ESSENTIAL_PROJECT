import { useEffect, useState } from 'react';

/** The current time (ms), refreshed every `interval` ms while `enabled`; for relative times and countdowns. */
export function useNow(interval = 60000, enabled = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled || !interval) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval, enabled]);
  return now;
}

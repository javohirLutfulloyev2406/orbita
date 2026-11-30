import { useEffect, useState } from 'react';
import { today } from '@/utils/date';

/** Current date that rolls over at midnight while the app stays open. */
export function useToday() {
  const [d, setD] = useState(today);
  useEffect(() => {
    const id = window.setInterval(() => setD((prev) => (prev === today() ? prev : today())), 60_000);
    const onFocus = () => setD(today());
    window.addEventListener('focus', onFocus);
    return () => { window.clearInterval(id); window.removeEventListener('focus', onFocus); };
  }, []);
  return d;
}

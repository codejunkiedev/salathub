import { useEffect, useState } from 'react';
import { countUnseenSupportReplies } from '@/lib/supabase';
import { useSupportRefresh } from './useSupportRefresh';

/** How many of our team's replies the masjid's admin hasn't opened yet, kept live. */
export function useUnseenSupportReplies(enabled: boolean): number {
  const refreshKey = useSupportRefresh({ enabled });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    countUnseenSupportReplies()
      .then(loaded => {
        if (!cancelled) setCount(loaded);
      })
      .catch(error => console.error('Error counting unseen support replies:', error));
    return () => {
      cancelled = true;
    };
  }, [enabled, refreshKey]);

  return enabled ? count : 0;
}

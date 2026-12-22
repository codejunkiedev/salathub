import { useEffect, useState } from 'react';
import { SupabaseTables } from '@/types';
import { useRealtimeRefresh } from './useRealtimeRefresh';

/**
 * A counter that goes up whenever a support request the user can see changes,
 * or only the given one. Also goes up when the user returns to the tab, since
 * phones drop the live connection in the background.
 */
export function useSupportRefresh(requestId?: string): number {
  const [returns, setReturns] = useState(0);
  const changes = useRealtimeRefresh(`support-${requestId ?? 'all'}`, [
    {
      table: SupabaseTables.SupportRequests,
      filter: requestId ? `id=eq.${requestId}` : undefined,
    },
  ]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') setReturns(count => count + 1);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  return changes + returns;
}

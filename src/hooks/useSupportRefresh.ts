import { useEffect, useId, useState } from 'react';
import { SupabaseTables } from '@/types';
import { useRealtimeRefresh } from './useRealtimeRefresh';

/**
 * A counter that goes up whenever a support request the user can see changes,
 * or only the given one. Also goes up when the user returns to the tab, since
 * phones drop the live connection in the background.
 */
export function useSupportRefresh({
  requestId,
  enabled = true,
}: { requestId?: string; enabled?: boolean } = {}): number {
  // The sidebar and the page can both listen at once, so each needs its own channel.
  const channelId = useId();
  const [returns, setReturns] = useState(0);
  const changes = useRealtimeRefresh(enabled ? `support-${channelId}` : null, [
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

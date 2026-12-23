import { useState } from 'react';
import { toast } from 'sonner';
import { reviewMasjid, type ReviewAction, type ReviewDetails } from '@/lib/supabase';

/** Changes a masjid's verification or suspension and says how it went. */
export function useMasjidReview(masjidId: string, onDone: () => void) {
  const [isSaving, setIsSaving] = useState(false);

  const review = async (action: ReviewAction, details: ReviewDetails) => {
    try {
      setIsSaving(true);
      const { emailed } = await reviewMasjid(action, masjidId, details);
      const done = {
        verify: 'Masjid verified',
        reject: 'Verification rejected',
        remove: 'Verification removed',
        grace: 'Grace period set',
        suspend: 'Masjid suspended from the app',
        restore: 'Suspension lifted',
      }[action];
      if (action === 'verify' || action === 'reject' || action === 'suspend') {
        if (emailed) toast.success(`${done}. The masjid's admins were emailed.`);
        else toast.warning(`${done}, but the email to the masjid's admins couldn't be sent.`);
      } else {
        toast.success(done);
      }
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setIsSaving(false);
    }
  };

  return { review, isSaving };
}

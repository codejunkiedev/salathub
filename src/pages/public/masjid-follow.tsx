import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { StoreBadges } from '@/components/common/store-badges';
import { buttonVariants, SkeletonMask } from '@/components/ui';
import { PLACEHOLDER_PROFILE } from '@/constants';
import { getPublicMasjid, type PublicMasjid } from '@/lib/supabase';
import { ALKHAIRIA_APP_STORE_URL, devicePlatform, masjidAppUrl } from '@/helpers';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Status = 'loading' | 'ready' | 'unavailable';

/**
 * Where a follow QR lands when the Alkhairia app did not take the link itself:
 * the app is missing, or is a build from before it claimed these links.
 */
export default function MasjidFollow() {
  const { id = '' } = useParams<{ id: string }>();
  const validId = UUID_PATTERN.test(id);
  const [masjid, setMasjid] = useState<PublicMasjid | null>(null);
  const [status, setStatus] = useState<Status>(validId ? 'loading' : 'unavailable');

  const shown = status === 'loading' ? PLACEHOLDER_PROFILE : masjid;

  const platform = devicePlatform();
  const iosAppLive = !!ALKHAIRIA_APP_STORE_URL;
  // The custom scheme only works where the app can be installed; on iOS that
  // waits for the App Store release.
  const canOpenApp = platform === 'android' || (platform === 'ios' && iosAppLive);

  useEffect(() => {
    if (!validId) return;
    let cancelled = false;

    getPublicMasjid(id)
      .then(result => {
        if (cancelled) return;
        setMasjid(result);
        setStatus(result ? 'ready' : 'unavailable');
      })
      .catch(error => {
        if (cancelled) return;
        console.error('Error loading masjid:', error);
        setStatus('unavailable');
      });

    return () => {
      cancelled = true;
    };
  }, [id, validId]);

  return (
    <div className='flex min-h-screen items-center justify-center bg-background px-4 py-10'>
      <div className='w-full max-w-sm space-y-6 rounded-xl border bg-card p-6 text-center'>
        {status === 'unavailable' && (
          <div className='space-y-2'>
            <h1 className='text-xl font-semibold'>This masjid is not available</h1>
            <p className='text-sm text-muted-foreground'>
              It may have stopped sharing its prayer times in the Alkhairia app.
            </p>
          </div>
        )}

        {status !== 'unavailable' && shown && (
          <SkeletonMask loading={status === 'loading'} className='space-y-6'>
            <div className='space-y-3'>
              {shown.logo_url && (
                <img
                  data-loads
                  src={shown.logo_url}
                  alt=''
                  className='mx-auto h-20 w-20 rounded-full object-cover'
                />
              )}
              <h1 className='text-xl font-semibold'>
                <span data-loads>{shown.name}</span>
              </h1>
              {shown.area && (
                <p className='text-sm text-muted-foreground'>
                  <span data-loads>{shown.area}</span>
                </p>
              )}
            </div>

            <p className='text-sm text-muted-foreground'>
              Follow this masjid in the Alkhairia app to see its prayer times and hear when they
              change.
            </p>

            <div className='space-y-3'>
              {canOpenApp && (
                <a
                  href={masjidAppUrl(shown.id)}
                  className={buttonVariants({ className: 'w-full' })}
                >
                  Open in Alkhairia
                </a>
              )}
              <StoreBadges platform={platform} className='justify-center' />

              {platform === 'ios' && !iosAppLive && (
                <p className='text-sm text-muted-foreground'>
                  Alkhairia is coming soon to the App Store.
                </p>
              )}
            </div>
          </SkeletonMask>
        )}
      </div>
    </div>
  );
}

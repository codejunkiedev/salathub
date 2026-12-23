import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Switch,
  SkeletonMask,
} from '@/components/ui';
import { canBeListed, isCleared, type AppStatusFix } from '@/lib/app-status';
import { getMasjidAppStatus, getMasjidProfile, setMasjidListed } from '@/lib/supabase';
import { MasjidAppStatusCard, PageHeader } from '@/components/common';
import { ContentNotificationsCard, FollowQrPreview } from '@/components/settings';
import { AppRoutes, PLACEHOLDER_APP_STATUS, PLACEHOLDER_PROFILE } from '@/constants';
import { useTrigger } from '@/hooks';
import { useAuthStore } from '@/store';
import type { MasjidAppStatus, MasjidProfile } from '@/types';

const FIX_LINKS: Record<AppStatusFix, { to: string; label: string }> = {
  verification: { to: AppRoutes.SettingsVerification, label: 'Open verification' },
  suspension: { to: AppRoutes.SettingsVerification, label: 'See details' },
  listing: { to: '#listed', label: 'Go to the switch' },
  location: { to: AppRoutes.SettingsProfile, label: 'Set the location' },
};
const linkClass = 'text-foreground underline underline-offset-2';

export default function AlkhairiaApp() {
  const [profile, setProfile] = useState<MasjidProfile | null>(null);
  const [status, setStatus] = useState<MasjidAppStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [trigger, reload] = useTrigger();
  const isAdmin = useAuthStore(s => s.role) === 'admin';

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMasjidProfile(), getMasjidAppStatus()])
      .then(([masjid, appStatus]) => {
        if (cancelled) return;
        setProfile(masjid);
        setStatus(appStatus);
      })
      .catch(error => {
        console.error('Error loading app status:', error);
        toast.error('Failed to load the app status');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [trigger]);

  const shownProfile = profile ?? (isLoading ? PLACEHOLDER_PROFILE : null);
  const shownStatus = status ?? (isLoading ? PLACEHOLDER_APP_STATUS : null);
  const listed = shownStatus?.listed ?? false;
  const inApp = shownStatus?.in_app ?? false;
  const blocked = !!shownStatus && !listed && !canBeListed(shownStatus);

  const renderFix = (fix: AppStatusFix) => {
    if (!isAdmin) return <span className='text-muted-foreground'>Ask a masjid admin.</span>;
    const { to, label } = FIX_LINKS[fix];
    return to.startsWith('#') ? (
      <a href={to} className={linkClass}>
        {label}
      </a>
    ) : (
      <Link to={to} className={linkClass}>
        {label}
      </Link>
    );
  };

  const toggleListed = async (checked: boolean) => {
    try {
      setIsSaving(true);
      setProfile(await setMasjidListed(checked));
      reload();
      toast.success(
        checked ? 'Masjid listed in the Alkhairia app' : 'Masjid removed from the Alkhairia app'
      );
    } catch (error) {
      console.error('Error updating listing:', error);
      toast.error('Failed to update listing');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className='container mx-auto pb-2 md:pb-8 space-y-6'>
      {isAdmin && (
        <div className='flex items-center gap-4'>
          <Link to={AppRoutes.Settings}>
            <Button variant='ghost' size='sm'>
              <ArrowLeft className='h-4 w-4 mr-2' />
              Back to Settings
            </Button>
          </Link>
        </div>
      )}
      <PageHeader
        title='Alkhairia App'
        description={
          isAdmin
            ? 'Let people find and follow the masjid in the Alkhairia mobile app'
            : 'See what shows in the Alkhairia mobile app and choose what notifies followers'
        }
      />

      <SkeletonMask loading={isLoading} className='space-y-6'>
        {shownStatus && <MasjidAppStatusCard status={shownStatus} renderFix={renderFix} linkPro />}

        <Card>
          <CardHeader>
            {/* Positioned so the hidden input Radix pairs with the Switch is
                  contained here; unanchored it resolves against the initial
                  containing block, escapes main's overflow and scrolls the page. */}
            <div className='relative flex items-start justify-between gap-4'>
              <div className='space-y-1.5'>
                <CardTitle>
                  <label htmlFor='listed'>List this masjid in the Alkhairia app</label>
                </CardTitle>
                <CardDescription>
                  People nearby can find the masjid and follow it for prayer times. Doing so
                  publishes the masjid's name, area, logo, location and prayer timings, along with
                  any contact number, email and website in the masjid profile. Turn it off at any
                  time and the masjid stops appearing.
                </CardDescription>
              </div>
              <Switch
                data-loads
                id='listed'
                checked={listed}
                onCheckedChange={toggleListed}
                disabled={!isAdmin || !status || isSaving || blocked}
              />
            </div>
          </CardHeader>
          {(!isAdmin || blocked) && (
            <CardContent>
              <p className='text-sm text-muted-foreground' data-loads>
                {!isAdmin && 'Only a masjid admin can change this. '}
                {blocked &&
                  (isCleared(shownStatus)
                    ? 'It can be switched on once the masjid has a location, because the app finds masjids by distance.'
                    : shownStatus.suspended
                      ? "It can't be switched on while the masjid is suspended."
                      : 'It can be switched on once the masjid is verified.')}
              </p>
            </CardContent>
          )}
        </Card>

        <Card>
          <CardHeader>
            <div className='flex items-start justify-between gap-4'>
              <div className='space-y-1.5'>
                <CardTitle>Follow QR</CardTitle>
                <CardDescription>
                  People scan the code with their phone to follow the masjid. Print the poster for
                  the entrance, or show the code on a display from the screen's settings.
                </CardDescription>
              </div>
              {shownProfile && inApp && (
                <div data-loads='all'>
                  <FollowQrPreview masjidId={shownProfile.id} masjidName={shownProfile.name} />
                </div>
              )}
            </div>
          </CardHeader>
          {!inApp && (
            <CardContent>
              <p className='text-sm text-muted-foreground'>
                Available once the masjid is verified and listed.
              </p>
            </CardContent>
          )}
        </Card>

        <ContentNotificationsCard />
      </SkeletonMask>
    </div>
  );
}

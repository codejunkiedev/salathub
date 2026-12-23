import { Building2, ChevronDown } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui';
import { useIsPlatformAdmin } from '@/hooks';
import type { MasjidBilling, MasjidProfile, MasjidVerification } from '@/types';
import { BillingStatusBadge } from '../billing-status-badge';
import { VerificationStatusBadge } from '../verification-status-badge';
import { allowedActions, type MasjidActionHandlers } from './actions';
import { ContactList } from './contact-list';

interface MasjidHeaderProps extends MasjidActionHandlers {
  profile: MasjidProfile;
  verification: MasjidVerification;
  billing: MasjidBilling | null;
}

/** Who the masjid is, where it stands and what can be done, above every tab. */
export function MasjidHeader({
  profile,
  verification,
  billing,
  onReview,
  onGrant,
}: MasjidHeaderProps) {
  const isAdmin = useIsPlatformAdmin();
  const allowed = allowedActions(verification, billing);

  return (
    <Card>
      <CardContent className='space-y-4'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-start'>
          <div className='flex min-w-0 flex-1 items-start gap-4'>
            {profile.logo_url ? (
              <img
                src={profile.logo_url}
                alt=''
                data-loads='all'
                className='h-12 w-12 shrink-0 rounded-md object-cover'
              />
            ) : (
              <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-muted'>
                <Building2 className='h-6 w-6 text-muted-foreground' />
              </div>
            )}
            <div className='min-w-0 space-y-2'>
              <h2 className='text-xl font-semibold leading-tight wrap-anywhere'>
                <span data-loads>{profile.name}</span>
              </h2>
              <div className='flex flex-wrap gap-2'>
                <VerificationStatusBadge verification={verification} />
                <BillingStatusBadge billing={billing} />
                <Badge data-loads variant='outline'>
                  {profile.in_app ? 'In the app' : 'Not in the app'}
                </Badge>
              </div>
            </div>
          </div>
          {isAdmin && (
            <div className='flex shrink-0 gap-2'>
              {verification.status === 'pending' && !allowed.isSuspended && (
                <Button data-loads onClick={() => onReview('verify')}>
                  Verify
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant='outline'>
                    Actions
                    <ChevronDown className='h-4 w-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  {allowed.canVerify && (
                    <DropdownMenuItem onSelect={() => onReview('verify')}>Verify</DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={() => onReview('reject')}>
                    Reject verification
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onReview('grace')}>
                    {verification.grace_until ? 'Change grace period' : 'Give grace period'}
                  </DropdownMenuItem>
                  {allowed.canRemove && (
                    <DropdownMenuItem onSelect={() => onReview('remove')}>
                      Remove verification
                    </DropdownMenuItem>
                  )}
                  {(allowed.canGrantPro || allowed.canExtendTrial) && <DropdownMenuSeparator />}
                  {allowed.canGrantPro && (
                    <DropdownMenuItem onSelect={() => onGrant('pro')}>
                      Give free Pro
                    </DropdownMenuItem>
                  )}
                  {allowed.canExtendTrial && (
                    <DropdownMenuItem onSelect={() => onGrant('trial_extension')}>
                      Extend trial
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  {allowed.isSuspended ? (
                    <DropdownMenuItem onSelect={() => onReview('restore')}>
                      Restore to the app
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem variant='destructive' onSelect={() => onReview('suspend')}>
                      Suspend from the app
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
        <ContactList profile={profile} />
      </CardContent>
    </Card>
  );
}

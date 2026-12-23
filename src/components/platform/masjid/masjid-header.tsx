import type { ReactNode } from 'react';
import { Building2, ChevronDown, Globe, Mail, MapPin, Phone, type LucideIcon } from 'lucide-react';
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
import type { MasjidBilling, MasjidProfile, MasjidVerification } from '@/types';
import { BillingStatusBadge } from '../billing-status-badge';
import { VerificationStatusBadge } from '../verification-status-badge';
import { allowedActions, type MasjidActionHandlers } from './actions';

const withProtocol = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);
const withoutProtocol = (url: string) => url.replace(/^https?:\/\//i, '').replace(/\/$/, '');

function ContactLink({
  icon: Icon,
  href,
  external,
  children,
}: {
  icon: LucideIcon;
  href?: string;
  external?: boolean;
  children: ReactNode;
}) {
  return (
    <li className='flex min-w-0 items-center gap-2'>
      <Icon className='h-4 w-4 shrink-0 text-muted-foreground' />
      {href ? (
        <a
          href={href}
          {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
          className='truncate underline-offset-2 hover:underline'
        >
          <span data-loads>{children}</span>
        </a>
      ) : (
        <span className='truncate' data-loads>
          {children}
        </span>
      )}
    </li>
  );
}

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
  const allowed = allowedActions(verification, billing);
  const mapUrl =
    profile.latitude && profile.longitude
      ? `https://www.google.com/maps?q=${profile.latitude},${profile.longitude}`
      : undefined;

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
                  <DropdownMenuItem onSelect={() => onGrant('pro')}>Give free Pro</DropdownMenuItem>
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
        </div>
        <ul className='flex flex-wrap gap-x-6 gap-y-2 text-sm'>
          <ContactLink icon={MapPin} href={mapUrl} external>
            {profile.area || (mapUrl ? 'Open map' : 'No location')}
          </ContactLink>
          {profile.contact_number && (
            <ContactLink icon={Phone} href={`tel:${profile.contact_number}`}>
              {profile.contact_number}
            </ContactLink>
          )}
          {profile.contact_email && (
            <ContactLink icon={Mail} href={`mailto:${profile.contact_email}`}>
              {profile.contact_email}
            </ContactLink>
          )}
          {profile.website && (
            <ContactLink icon={Globe} href={withProtocol(profile.website)} external>
              {withoutProtocol(profile.website)}
            </ContactLink>
          )}
        </ul>
      </CardContent>
    </Card>
  );
}

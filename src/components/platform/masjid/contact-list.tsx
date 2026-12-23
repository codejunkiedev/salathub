import type { ReactNode } from 'react';
import { Globe, Mail, MapPin, Phone, type LucideIcon } from 'lucide-react';
import type { MasjidProfile } from '@/types';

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

/** Where the masjid is and how to reach it. */
export function ContactList({ profile }: { profile: MasjidProfile }) {
  const mapUrl =
    profile.latitude && profile.longitude
      ? `https://www.google.com/maps?q=${profile.latitude},${profile.longitude}`
      : undefined;

  return (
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
  );
}

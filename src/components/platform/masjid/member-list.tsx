import { Badge, Skeleton } from '@/components/ui';
import type { MasjidMemberContact } from '@/lib/supabase';

interface MemberListProps {
  /** Null while loading. */
  members: MasjidMemberContact[] | null;
  failed: boolean;
}

/** The masjid's admins and moderators with their emails. */
export function MemberList({ members, failed }: MemberListProps) {
  return failed && !members ? (
    <p className='text-sm text-destructive'>Couldn't load the team.</p>
  ) : !members ? (
    <Skeleton className='rounded h-10' />
  ) : members.length === 0 ? (
    <p className='text-sm text-muted-foreground'>No members found.</p>
  ) : (
    <ul className='skeleton-content-in space-y-3 text-sm'>
      {members.map(member => (
        <li key={member.user_id} className='flex items-start gap-2 min-w-0'>
          <div className='min-w-0 flex-1'>
            <p className='font-medium truncate'>{member.name || 'No name'}</p>
            {member.email && (
              <a
                href={`mailto:${member.email}`}
                title={member.email}
                className='block truncate text-muted-foreground underline-offset-2 hover:underline'
              >
                {member.email}
              </a>
            )}
          </div>
          <Badge variant={member.role === 'admin' ? 'secondary' : 'outline'}>
            {member.role === 'admin' ? 'Admin' : 'Moderator'}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

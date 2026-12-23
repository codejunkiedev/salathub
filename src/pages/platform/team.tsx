import { useState } from 'react';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { toast } from 'sonner';
import { Trash2, UserPlus } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from '@/components/ui';
import { ErrorAlert, PageHeader } from '@/components/common';
import { DeleteConfirmationModal } from '@/components/modals';
import { InviteDialog, PLATFORM_ROLE_LABELS } from '@/components/platform';
import {
  cancelPlatformInvite,
  getPlatformInvites,
  getPlatformTeam,
  getSessionUser,
  removePlatformMember,
  setPlatformMemberRole,
} from '@/lib/supabase';
import { useLoaded, useTrigger } from '@/hooks';
import type { PlatformRole, PlatformTeamMember } from '@/types';

const day = (iso: string) => format(new Date(iso), 'd MMM yyyy');

export default function PlatformTeam() {
  const [trigger, reload] = useTrigger();
  const team = useLoaded(getPlatformTeam, trigger);
  const invites = useLoaded(getPlatformInvites, trigger);
  const user = useLoaded(getSessionUser, 0);
  const [isInviting, setIsInviting] = useState(false);
  const [removing, setRemoving] = useState<PlatformTeamMember | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const run = async (action: () => Promise<void>, done: string) => {
    try {
      setIsSaving(true);
      await action();
      toast.success(done);
      setRemoving(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setIsSaving(false);
      reload();
    }
  };

  return (
    <div className='space-y-6'>
      <PageHeader
        title='Team'
        description='Who can open the platform area, and what they can do there'
        showAddButton={false}
        actions={
          <Button onClick={() => setIsInviting(true)}>
            <UserPlus className='h-4 w-4' />
            Invite
          </Button>
        }
      />
      <ErrorAlert
        message={team.failed || invites.failed ? "Couldn't load the whole team." : null}
      />

      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
          <CardDescription>
            People with support access answer requests, write notes and see every masjid, but make
            no decisions. You can't change your own access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!team.data ? (
            !team.failed && <Skeleton className='h-14' />
          ) : (
            <ul className='divide-y text-sm'>
              {team.data.map(member => {
                const isSelf = member.user_id === user.data?.id;
                return (
                  <li
                    key={member.user_id}
                    className='flex flex-col gap-3 py-3 sm:flex-row sm:items-center'
                  >
                    <div className='min-w-0 flex-1'>
                      <p className='font-medium wrap-anywhere'>
                        {member.email}
                        {isSelf && <span className='text-muted-foreground'> (you)</span>}
                      </p>
                      <p className='text-muted-foreground'>
                        Joined {day(member.added_at)} ·{' '}
                        {member.last_sign_in_at
                          ? `Last signed in ${formatDistanceToNowStrict(new Date(member.last_sign_in_at))} ago`
                          : 'Never signed in'}
                      </p>
                    </div>
                    {isSelf || !user.data ? (
                      <span>{PLATFORM_ROLE_LABELS[member.role]}</span>
                    ) : (
                      <div className='flex items-center gap-2'>
                        <Select
                          value={member.role}
                          disabled={isSaving}
                          onValueChange={value =>
                            run(
                              () => setPlatformMemberRole(member.user_id, value as PlatformRole),
                              `${member.email} now has ${PLATFORM_ROLE_LABELS[value as PlatformRole].toLowerCase()}`
                            )
                          }
                        >
                          <SelectTrigger aria-label={`Access for ${member.email}`} className='w-40'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value='support'>{PLATFORM_ROLE_LABELS.support}</SelectItem>
                            <SelectItem value='admin'>{PLATFORM_ROLE_LABELS.admin}</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          variant='ghost'
                          size='icon'
                          aria-label={`Remove ${member.email}`}
                          disabled={isSaving}
                          onClick={() => setRemoving(member)}
                        >
                          <Trash2 className='h-4 w-4' />
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {!!invites.data?.length && (
        <Card>
          <CardHeader>
            <CardTitle>Waiting to join</CardTitle>
            <CardDescription>
              Lost the link? Invite the same email again. The old link stops working.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className='divide-y text-sm'>
              {invites.data.map(invite => (
                <li key={invite.id} className='flex items-center gap-3 py-3'>
                  <div className='min-w-0 flex-1'>
                    <p className='font-medium wrap-anywhere'>{invite.email}</p>
                    <p className='text-muted-foreground'>
                      {PLATFORM_ROLE_LABELS[invite.role]} · Link works until{' '}
                      {day(invite.expires_at)}
                    </p>
                  </div>
                  <Button
                    size='sm'
                    variant='outline'
                    disabled={isSaving}
                    onClick={() => run(() => cancelPlatformInvite(invite.id), 'Invite cancelled')}
                  >
                    Cancel invite
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {isInviting && <InviteDialog onInvited={reload} onClose={() => setIsInviting(false)} />}
      <DeleteConfirmationModal
        isOpen={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (removing) {
            await run(
              () => removePlatformMember(removing.user_id),
              `${removing.email} was removed from the team`
            );
          }
        }}
        isDeleting={isSaving}
        title='Remove from the team'
        description='They lose access to the platform area straight away. Their SalatHub account and any masjid they run are not affected.'
        itemTitle={removing?.email}
        confirmLabel='Remove'
      />
    </div>
  );
}

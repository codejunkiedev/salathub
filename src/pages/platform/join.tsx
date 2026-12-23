import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { ErrorAlert } from '@/components/common';
import { acceptPlatformInvite, getSessionUser, signOut } from '@/lib/supabase';
import { useLoaded } from '@/hooks';
import { PlatformRoutes } from '@/constants';
import { useAuthStore } from '@/store';

/** Where an invite link opens, once signed in. Joining is a click, so a link preview can't do it. */
export default function PlatformJoin() {
  const navigate = useNavigate();
  const token = useLocation().hash.slice(1);
  const setPlatformRole = useAuthStore(s => s.setPlatformRole);
  const user = useLoaded(getSessionUser, 0);
  const [error, setError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const handleJoin = async () => {
    try {
      setIsJoining(true);
      setPlatformRole(await acceptPlatformInvite(token));
      toast.success('You joined the team');
      navigate(PlatformRoutes.Overview, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't use the invite");
      setIsJoining(false);
    }
  };

  return (
    <main className='flex min-h-dvh items-center justify-center bg-background p-4'>
      <Card className='w-full max-w-md'>
        <CardHeader>
          <CardTitle>Join the SalatHub team</CardTitle>
          <CardDescription className='wrap-anywhere'>
            {user.data?.email && `You're signed in as ${user.data.email}. `}
            Joining signs you out on your other devices. To use another account, sign out and open
            the link again.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          <ErrorAlert
            message={token ? error : 'This link is incomplete. Copy the whole link and try again.'}
          />
          <div className='flex flex-wrap gap-2'>
            <Button onClick={handleJoin} loading={isJoining} disabled={isJoining || !token}>
              Join the team
            </Button>
            <Button variant='outline' onClick={() => signOut()} disabled={isJoining}>
              Sign out
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { useIsPlatformAdmin } from '@/hooks';
import type { DocumentWithUrl, ReviewAction } from '@/lib/supabase';
import type { MasjidProfile, MasjidVerification } from '@/types';
import { allowedActions } from './actions';
import { Detail } from './detail';
import { DocumentList } from './document-list';
import { formatDateTime } from './format-date';

interface VerificationTabProps {
  profile: MasjidProfile;
  verification: MasjidVerification;
  documents: DocumentWithUrl[];
  onReview: (action: ReviewAction) => void;
}

export function VerificationTab({
  profile,
  verification,
  documents,
  onReview,
}: VerificationTabProps) {
  const isAdmin = useIsPlatformAdmin();
  const { canVerify, canRemove, isSuspended } = allowedActions(verification, null);

  return (
    <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]'>
      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          {isAdmin && (
            <CardDescription>
              Check the documents name this masjid and one of the admins on the Overview tab.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {isAdmin ? (
            <DocumentList documents={documents} />
          ) : (
            <p className='text-sm text-muted-foreground'>
              Only people with full access see the documents.
            </p>
          )}
        </CardContent>
      </Card>

      <div className='space-y-6'>
        <Card>
          <CardHeader>
            <CardTitle>Verification</CardTitle>
            <CardDescription>
              Can be changed at any time, with or without documents.
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <dl className='space-y-2'>
              <Detail label='Submitted'>{formatDateTime(verification.submitted_at)}</Detail>
              <Detail label='Decided'>{formatDateTime(verification.decided_at)}</Detail>
              {verification.rejection_reason && (
                <Detail label='Reason'>{verification.rejection_reason}</Detail>
              )}
              {verification.grace_until && (
                <Detail label='Grace ends'>{formatDateTime(verification.grace_until)}</Detail>
              )}
            </dl>
            {isAdmin && (
              <div className='flex flex-wrap gap-2'>
                {canVerify && <Button onClick={() => onReview('verify')}>Verify</Button>}
                <Button variant='outline' onClick={() => onReview('reject')}>
                  Reject
                </Button>
                <Button variant='outline' data-loads onClick={() => onReview('grace')}>
                  {verification.grace_until ? 'Change grace period' : 'Give grace period'}
                </Button>
                {canRemove && (
                  <Button variant='outline' data-loads onClick={() => onReview('remove')}>
                    Remove verification
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>App presence</CardTitle>
            <CardDescription>
              Suspending removes the masjid from the directory, feed and notifications. Its screens
              keep working and nothing is deleted.
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <dl className='space-y-2'>
              <Detail label='Listed'>{profile.listed ? 'Yes' : 'No'}</Detail>
              <Detail label='In the app'>{profile.in_app ? 'Yes' : 'No'}</Detail>
              {isSuspended && (
                <>
                  <Detail label='Suspended'>{formatDateTime(verification.suspended_at)}</Detail>
                  <Detail label='Reason'>{verification.suspension_reason}</Detail>
                </>
              )}
            </dl>
            {isAdmin &&
              (isSuspended ? (
                <Button variant='outline' onClick={() => onReview('restore')}>
                  Restore
                </Button>
              ) : (
                <Button variant='destructive' data-loads onClick={() => onReview('suspend')}>
                  Suspend
                </Button>
              ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

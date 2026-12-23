import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import {
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';
import {
  getMasjidDocumentsWithUrls,
  getMasjidMembers,
  getPlatformMasjid,
  type PlatformReview,
} from '@/lib/supabase';
import { useLoaded } from '@/hooks';
import { MasjidCell, MasjidCellSkeleton } from './masjid-cell';
import { masjidPath } from './masjid-path';
import { ContactList, DocumentList, MemberList, useMasjidReview } from './masjid';
import { TaxExemptionReview } from './tax-exemption-review';
import { VerificationActionDialog } from './verification-action-dialog';

interface ReviewPaneProps {
  review: PlatformReview;
  /** Called once it is decided. */
  onDecided: () => void;
}

/** Everything needed to decide one review. Give it a key, so nothing carries over to the next. */
export function ReviewPane({ review, onDecided }: ReviewPaneProps) {
  return review.kind === 'verification' ? (
    <VerificationReview review={review} onDecided={onDecided} />
  ) : (
    <Card className='lg:h-full'>
      <PaneHeader review={review} />
      <CardContent className='space-y-4 lg:overflow-y-auto'>
        <div className='space-y-1.5'>
          <CardTitle>Tax-exemption certificate</CardTitle>
          <CardDescription>
            Open the file, check it names this masjid and the state is right, then decide.
          </CardDescription>
        </div>
        <TaxExemptionReview certificates={[review.certificate]} onChange={onDecided} />
      </CardContent>
    </Card>
  );
}

/** The pane's frame while the list loads, before we know what is being reviewed. */
export function ReviewPaneSkeleton() {
  return (
    <Card className='lg:h-full' aria-hidden>
      <CardHeader className='border-b'>
        <div className='min-h-9 max-w-64 text-base'>
          <MasjidCellSkeleton />
        </div>
      </CardHeader>
      <CardContent className='min-h-0 flex-1 space-y-6 overflow-hidden'>
        <Skeleton className='h-5 w-2/3' />
        <Skeleton className='h-10' />
        <Skeleton className='h-72' />
      </CardContent>
    </Card>
  );
}

function PaneHeader({ review }: { review: PlatformReview }) {
  return (
    <CardHeader className='border-b'>
      <div className='flex items-center justify-between gap-4'>
        <div className='min-w-0'>
          {review.masjid ? <MasjidCell masjid={review.masjid} /> : 'Unknown masjid'}
        </div>
        <Link
          to={masjidPath(
            review.masjidId,
            review.kind === 'verification' ? 'verification' : 'billing'
          )}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          Open masjid
        </Link>
      </div>
    </CardHeader>
  );
}

function VerificationReview({ review, onDecided }: ReviewPaneProps) {
  const { masjidId, masjid } = review;
  const [dialog, setDialog] = useState<'verify' | 'reject' | null>(null);
  const { review: decide, isSaving } = useMasjidReview(masjidId, () => {
    setDialog(null);
    onDecided();
  });

  const details = useLoaded(
    useCallback(() => getPlatformMasjid(masjidId), [masjidId]),
    0
  );
  const documents = useLoaded(
    useCallback(() => getMasjidDocumentsWithUrls(masjidId), [masjidId]),
    0
  );
  const members = useLoaded(
    useCallback(() => getMasjidMembers(masjidId), [masjidId]),
    0
  );

  return (
    <Card className='lg:h-full'>
      <PaneHeader review={review} />
      <CardContent className='min-h-0 flex-1 space-y-6 lg:overflow-y-auto'>
        {details.data ? (
          <ContactList profile={details.data.profile} />
        ) : details.failed ? (
          <p className='text-sm text-destructive'>Couldn't load the contact details.</p>
        ) : (
          <Skeleton className='h-5 w-2/3' />
        )}
        <section className='space-y-3'>
          <h3 className='text-sm font-semibold'>Team</h3>
          <MemberList members={members.data} failed={members.failed} />
        </section>
        <section className='space-y-3'>
          <div>
            <h3 className='text-sm font-semibold'>Documents</h3>
            <p className='text-sm text-muted-foreground'>
              Check they name this masjid and one of its admins.
            </p>
          </div>
          {documents.data ? (
            <DocumentList documents={documents.data} large />
          ) : documents.failed ? (
            <p className='text-sm text-destructive'>Couldn't load the documents.</p>
          ) : (
            <Skeleton className='h-72' />
          )}
        </section>
      </CardContent>
      <CardContent className='flex gap-2 border-t pt-6'>
        <Button onClick={() => setDialog('verify')}>Verify</Button>
        <Button variant='outline' onClick={() => setDialog('reject')}>
          Reject
        </Button>
      </CardContent>
      {dialog && (
        <VerificationActionDialog
          action={dialog}
          title={`${dialog === 'verify' ? 'Verify' : 'Reject'} ${masjid?.name ?? 'masjid'}`}
          isSaving={isSaving}
          onConfirm={reviewDetails => decide(dialog, reviewDetails)}
          onClose={() => setDialog(null)}
        />
      )}
    </Card>
  );
}

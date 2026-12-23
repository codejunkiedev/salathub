import { ExternalLink, FileText } from 'lucide-react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import type { ReviewAction } from '@/lib/supabase';
import type {
  MasjidProfile,
  MasjidVerification,
  VerificationDocument,
  VerificationDocumentKind,
} from '@/types';
import { DOCUMENT_KIND_LABELS } from '../labels';
import { allowedActions } from './actions';
import { Detail } from './detail';
import { formatDateTime } from './format-date';

export type DocumentWithUrl = VerificationDocument & { url: string | null };

const KINDS = Object.keys(DOCUMENT_KIND_LABELS) as VerificationDocumentKind[];

function DocumentTile({ document }: { document: DocumentWithUrl }) {
  const isImage = document.content_type.startsWith('image/');

  return (
    <a
      href={document.url ?? undefined}
      target='_blank'
      rel='noopener noreferrer'
      className='block rounded-md border overflow-hidden hover:border-foreground/40 transition-colors'
    >
      {isImage && document.url ? (
        <img src={document.url} alt={document.file_name} className='h-40 w-full object-cover' />
      ) : (
        <div className='h-40 flex items-center justify-center bg-muted'>
          <FileText className='h-10 w-10 text-muted-foreground' />
        </div>
      )}
      <div className='flex items-center gap-2 px-3 py-2 text-xs'>
        <span className='truncate flex-1'>{document.file_name}</span>
        <ExternalLink className='h-3 w-3 shrink-0 text-muted-foreground' />
      </div>
    </a>
  );
}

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
  const { canVerify, canRemove, isSuspended } = allowedActions(verification, null);

  return (
    <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]'>
      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>
            Check the documents name this masjid and one of the admins on the Overview tab.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-6'>
          {KINDS.map(kind => {
            const ofKind = documents.filter(d => d.kind === kind);
            return (
              <div key={kind} className='space-y-2'>
                <h3 className='text-sm font-medium'>{DOCUMENT_KIND_LABELS[kind]}</h3>
                {ofKind.length === 0 ? (
                  <p className='text-sm text-muted-foreground' data-loads>
                    None uploaded.
                  </p>
                ) : (
                  <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
                    {ofKind.map(doc => (
                      <DocumentTile key={doc.id} document={doc} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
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
            {isSuspended ? (
              <Button variant='outline' onClick={() => onReview('restore')}>
                Restore
              </Button>
            ) : (
              <Button variant='destructive' data-loads onClick={() => onReview('suspend')}>
                Suspend
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { Inbox } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { EmptyState, ErrorAlert } from '@/components/common';
import {
  MasjidCell,
  MasjidCellSkeleton,
  ReviewPane,
  ReviewPaneSkeleton,
  SPLIT_QUERY,
  SplitView,
} from '@/components/platform';
import { getPlatformReviews, type PlatformReview } from '@/lib/supabase';
import { useLoaded, useMediaQuery, usePlatformRefresh } from '@/hooks';
import { usStateName } from '@/constants';
import { cn } from '@/utils';

const PARAM = 'review';

/** A masjid can submit again after a rejection, which is a new review. */
const submissionId = (review: PlatformReview) => `${review.key}@${review.since}`;

const reviewLabel = (review: PlatformReview) =>
  review.kind === 'verification'
    ? 'Verification'
    : `Tax exemption, ${usStateName(review.certificate.state)}`;

export default function PlatformQueue() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedKey = searchParams.get(PARAM);
  const { refreshKey, refresh } = usePlatformRefresh();
  const { data, failed } = useLoaded(getPlatformReviews, refreshKey);
  // Decided here, and maybe still in the list until it loads again.
  const [decided, setDecided] = useState<ReadonlySet<string>>(new Set());
  const isSplit = useMediaQuery(SPLIT_QUERY);

  const reviews = data?.filter(review => !decided.has(submissionId(review))) ?? null;
  const selected = reviews?.find(review => review.key === selectedKey);
  const firstKey = reviews?.[0]?.key;
  // Until the list is here and its first review is picked, so the pane never starts out empty.
  const isOpening = reviews ? !selectedKey && !!firstKey : !failed;

  const select = (key: string | undefined, replace = false) =>
    setSearchParams(key ? { [PARAM]: key } : {}, { replace });

  // Kept in the URL, so a refresh of the list never swaps the masjid being reviewed.
  useEffect(() => {
    if (isSplit && !selectedKey && firstKey) {
      setSearchParams({ [PARAM]: firstKey }, { replace: true });
    }
  }, [isSplit, selectedKey, firstKey, setSearchParams]);

  const handleDecided = (review: PlatformReview) => {
    const index = reviews?.findIndex(r => r.key === review.key) ?? -1;
    const next = reviews?.[index + 1] ?? reviews?.[index - 1];
    setDecided(current => new Set(current).add(submissionId(review)));
    select(next?.key, true);
    refresh();
  };

  const list = (
    <Card className='gap-4 lg:h-full'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          Reviews
          {!!reviews?.length && <Badge variant='secondary'>{reviews.length}</Badge>}
        </CardTitle>
        <CardDescription>
          Verifications and tax-exemption certificates, longest waiting first.
        </CardDescription>
      </CardHeader>
      <CardContent className='min-h-0 flex-1 space-y-3 px-3 lg:overflow-y-auto'>
        <ErrorAlert message={failed ? "Couldn't load the latest reviews." : null} />
        {reviews === null ? (
          !failed &&
          [0, 1, 2, 3].map(i => (
            <div key={i} className='px-3 py-2 text-sm'>
              <MasjidCellSkeleton />
            </div>
          ))
        ) : reviews.length === 0 ? (
          <EmptyState
            icon={<Inbox className='h-6 w-6 text-muted-foreground' />}
            title='Nothing to review'
            description='New submissions appear here.'
          />
        ) : (
          <ul className='space-y-1'>
            {reviews.map(review => (
              <li key={review.key}>
                <button
                  type='button'
                  aria-current={review.key === selectedKey || undefined}
                  onClick={() => select(review.key)}
                  className={cn(
                    'w-full space-y-1.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                    review.key === selectedKey ? 'bg-accent' : 'hover:bg-muted/50'
                  )}
                >
                  {review.masjid ? <MasjidCell masjid={review.masjid} /> : 'Unknown masjid'}
                  <span className='flex justify-between gap-2 text-xs text-muted-foreground'>
                    <span className='truncate'>{reviewLabel(review)}</span>
                    <span className='shrink-0' title={format(new Date(review.since), 'PPpp')}>
                      {formatDistanceToNowStrict(new Date(review.since))}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );

  const detail = selected ? (
    <ReviewPane key={selected.key} review={selected} onDecided={() => handleDecided(selected)} />
  ) : isOpening ? (
    <ReviewPaneSkeleton />
  ) : (
    reviews && (
      <Card className='justify-center lg:h-full'>
        <CardContent className='space-y-4 text-center'>
          {selectedKey ? (
            <>
              <p className='text-muted-foreground'>This is no longer waiting for a decision.</p>
              {firstKey && (
                <Button variant='outline' onClick={() => select(firstKey, true)}>
                  Next review
                </Button>
              )}
            </>
          ) : (
            <p className='text-muted-foreground'>Nothing waiting. New submissions appear here.</p>
          )}
        </CardContent>
      </Card>
    )
  );

  return (
    <SplitView
      list={list}
      detail={detail}
      isOpen={!!selectedKey}
      backLabel='All reviews'
      onBack={() => select(undefined)}
    />
  );
}

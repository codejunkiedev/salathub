import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { CircleCheck, type LucideIcon } from 'lucide-react';
import {
  Badge,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SkeletonSwap,
  SkeletonText,
} from '@/components/ui';
import type { PlatformMasjid } from '@/types';
import { MasjidCell, MasjidCellSkeleton } from './masjid-cell';

const PREVIEW_ROWS = 5;

export interface AttentionItem {
  key: string;
  to: string;
  masjid: Pick<PlatformMasjid, 'name' | 'area' | 'logo_url'> | null;
  /** What is waiting. */
  detail: ReactNode;
  /** How long it has waited, or when it ends. */
  when: string;
  /** The exact time, on hover. */
  whenTitle: string;
  urgent?: boolean;
}

interface AttentionCardProps {
  title: string;
  icon: LucideIcon;
  /** Null while loading. */
  items: AttentionItem[] | null;
  failed: boolean;
  emptyText: string;
  /** The page with the full list. Without one, the rest opens in the card. */
  viewAllTo?: string;
}

/** One kind of work waiting for our team, with the first few items. */
export function AttentionCard({
  title,
  icon: Icon,
  items,
  failed,
  emptyText,
  viewAllTo,
}: AttentionCardProps) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items?.slice(0, PREVIEW_ROWS);
  const hasMore = !!items && items.length > PREVIEW_ROWS;

  return (
    <Card className='gap-3'>
      <CardHeader>
        <div className='flex min-h-9 items-center gap-2'>
          <Icon className='h-4 w-4 shrink-0 text-muted-foreground' />
          <CardTitle>{title}</CardTitle>
          {!!items?.length && <Badge variant='secondary'>{items.length}</Badge>}
          {viewAllTo && (
            <Link
              to={viewAllTo}
              aria-label={`View all: ${title}`}
              className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'ml-auto' })}
            >
              View all
            </Link>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {failed && !items ? (
          <p className='py-3 text-sm text-destructive'>Couldn't load this. Refresh to try again.</p>
        ) : (
          <SkeletonSwap loading={!items} skeleton={<AttentionSkeleton />}>
            {() =>
              shown?.length ? (
                <>
                  <ul className='divide-y'>
                    {shown.map(item => (
                      <li key={item.key}>
                        <Link
                          to={item.to}
                          className='-mx-2 flex items-center gap-4 rounded-md px-2 py-3 text-sm transition-colors hover:bg-muted/50'
                        >
                          <div className='min-w-0 flex-1'>
                            {item.masjid ? (
                              <MasjidCell masjid={item.masjid} />
                            ) : (
                              <p className='text-muted-foreground'>Unknown masjid</p>
                            )}
                          </div>
                          <div className='min-w-0 max-w-[50%] text-right'>
                            <p className='truncate'>{item.detail}</p>
                            <p
                              title={item.whenTitle}
                              className={
                                item.urgent
                                  ? 'text-xs text-destructive'
                                  : 'text-xs text-muted-foreground'
                              }
                            >
                              {item.when}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {hasMore && !viewAllTo && (
                    <Button
                      variant='ghost'
                      size='sm'
                      className='mt-2'
                      onClick={() => setExpanded(value => !value)}
                    >
                      {expanded ? 'Show fewer' : `Show all ${items.length}`}
                    </Button>
                  )}
                </>
              ) : (
                <p className='flex items-center gap-2 py-3 text-sm text-muted-foreground'>
                  <CircleCheck className='h-4 w-4 shrink-0' />
                  {emptyText}
                </p>
              )
            }
          </SkeletonSwap>
        )}
      </CardContent>
    </Card>
  );
}

function AttentionSkeleton() {
  return (
    <div className='divide-y text-sm'>
      {[0, 1, 2].map(i => (
        <div key={i} className='flex items-center gap-4 py-3'>
          <div className='min-w-0 flex-1'>
            <MasjidCellSkeleton />
          </div>
          <div className='w-24'>
            <SkeletonText className='w-full' />
          </div>
        </div>
      ))}
    </div>
  );
}

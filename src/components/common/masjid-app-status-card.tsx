import type { ReactNode } from 'react';
import { CircleCheck, CircleX } from 'lucide-react';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { ProBadge } from './pro-badge';
import { appFeatures, appStatusReasons, graceNote, type AppStatusFix } from '@/lib/app-status';
import type { MasjidAppStatus } from '@/types';
import { cn } from '@/utils';

interface MasjidAppStatusCardProps {
  status: MasjidAppStatus;
  /** The link, or a word on who can fix it, shown after each reason. */
  renderFix: (fix: AppStatusFix) => ReactNode;
  /** Pro badges link to the masjid's own Billing page, so only in its console. */
  linkPro?: boolean;
}

/** Whether the masjid is in the Alkhairia app, every reason it isn't, and what each feature needs. */
export function MasjidAppStatusCard({
  status,
  renderFix,
  linkPro = false,
}: MasjidAppStatusCardProps) {
  const reasons = appStatusReasons(status);
  const grace = graceNote(status);
  const Icon = status.in_app ? CircleCheck : CircleX;

  return (
    <Card>
      <CardHeader>
        <div className='flex items-start gap-3' data-loads='all'>
          <Icon
            className={cn(
              'h-6 w-6 shrink-0',
              status.in_app ? 'text-primary' : 'text-muted-foreground'
            )}
          />
          <div className='space-y-1.5'>
            <CardTitle>
              {status.in_app ? 'In the Alkhairia app' : 'Not in the Alkhairia app'}
            </CardTitle>
            <CardDescription data-loads>
              {status.in_app
                ? 'People can find and follow the masjid.'
                : 'Screens keep working. These keep the masjid out of the app:'}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className='space-y-5'>
        {reasons.length > 0 && (
          <ul className='list-disc space-y-1 pl-5 text-sm' data-loads='all'>
            {reasons.map(reason => (
              <li key={reason.text}>
                {reason.text} {renderFix(reason.fix)}
              </li>
            ))}
          </ul>
        )}
        {grace && (
          <p className='text-sm'>
            {grace} {renderFix('verification')}
          </p>
        )}
        <ul className='divide-y rounded-md border'>
          {appFeatures(status).map(feature => (
            <li key={feature.key} className='flex items-start justify-between gap-4 px-3 py-2.5'>
              <div className='min-w-0 space-y-0.5'>
                <p className='flex flex-wrap items-center gap-2 text-sm font-medium'>
                  {feature.label}
                  {feature.pro && <ProBadge link={linkPro} />}
                </p>
                <p className='text-xs text-muted-foreground'>
                  {/* The only one of these with the masjid's own numbers in it. */}
                  <span data-loads={feature.key === 'screens'}>{feature.needs}</span>
                </p>
              </div>
              <Badge
                data-loads
                variant='outline'
                className={cn(
                  'shrink-0 border-transparent',
                  feature.on
                    ? 'bg-secondary text-secondary-foreground'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                {feature.on ? 'On' : 'Off'}
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

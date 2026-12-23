import { Link } from 'react-router';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { SupportStatusBadge } from '@/components/common';
import { PlatformRoutes, SUPPORT_TOPIC_LABELS } from '@/constants';
import { useIsPlatformAdmin } from '@/hooks';
import type { MasjidReport, SupportRequest } from '@/types';
import { REPORT_REASON_LABELS, REPORT_RESOLUTION_LABELS, REPORT_TARGET_LABELS } from '../labels';
import { formatDateTime } from './format-date';

interface SupportTabProps {
  requests: SupportRequest[];
  reports: MasjidReport[];
  onDismiss: (report: MasjidReport) => void;
}

export function SupportTab({ requests, reports, onDismiss }: SupportTabProps) {
  const isAdmin = useIsPlatformAdmin();

  return (
    <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-2'>
      <Card>
        <CardHeader>
          <CardTitle>Support requests</CardTitle>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <p className='text-sm text-muted-foreground' data-loads>
              No support requests.
            </p>
          ) : (
            <ul className='divide-y'>
              {requests.map(request => (
                <li key={request.id}>
                  <Link
                    to={PlatformRoutes.SupportRequest.replace(':id', request.id)}
                    className='group flex items-center gap-3 py-3 text-sm'
                  >
                    <div className='min-w-0 flex-1 space-y-0.5'>
                      <p className='truncate font-medium group-hover:underline underline-offset-2'>
                        {request.message}
                      </p>
                      <p className='text-muted-foreground'>
                        {SUPPORT_TOPIC_LABELS[request.topic]} ·{' '}
                        {formatDateTime(request.last_message_at)}
                      </p>
                    </div>
                    <SupportStatusBadge status={request.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Reports</CardTitle>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <p className='text-sm text-muted-foreground' data-loads>
              No reports.
            </p>
          ) : (
            <ul className='divide-y'>
              {reports.map(report => (
                <li key={report.id} className='flex items-start gap-3 py-3 text-sm'>
                  <div className='min-w-0 flex-1 space-y-0.5'>
                    <p>
                      <span className='font-medium'>{REPORT_REASON_LABELS[report.reason]}</span>{' '}
                      <span className='text-muted-foreground'>
                        · {REPORT_TARGET_LABELS[report.target_kind]} ·{' '}
                        {formatDateTime(report.created_at)}
                      </span>
                    </p>
                    {report.details && (
                      <p className='text-muted-foreground wrap-anywhere'>{report.details}</p>
                    )}
                  </div>
                  {report.resolved_at ? (
                    <span className='text-xs text-muted-foreground'>
                      {report.resolution ? REPORT_RESOLUTION_LABELS[report.resolution] : 'Resolved'}
                    </span>
                  ) : (
                    isAdmin && (
                      <Button size='sm' variant='outline' onClick={() => onDismiss(report)}>
                        Dismiss
                      </Button>
                    )
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

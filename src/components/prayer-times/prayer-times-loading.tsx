import {
  Card,
  CardContent,
  CardHeader,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';

const COLUMNS = ['Fajr', 'Sunrise', 'Ishraq', 'Chasht', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

/** Mirrors PrayerTimesTable while the month's times are being fetched. */
export function PrayerTimesLoading() {
  return (
    <Card className='gap-0 overflow-hidden py-0' role='status' aria-label='Loading prayer times'>
      <CardHeader className='bg-primary/5 py-3'>
        <div className='flex h-11 items-center'>
          <Skeleton className='h-5 w-48' />
        </div>
      </CardHeader>
      <CardContent className='p-0 overflow-auto'>
        <Table className='table-fixed' style={{ minWidth: '49.5rem' }}>
          <TableHeader>
            <TableRow className='bg-muted/50'>
              <TableHead className='py-3 text-center'>Date</TableHead>
              {COLUMNS.map(name => (
                <TableHead key={name} className='text-center font-semibold'>
                  {name}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 10 }, (_, row) => (
              <TableRow key={row}>
                <TableCell>
                  <Skeleton className='mx-auto h-4 w-6' />
                </TableCell>
                {COLUMNS.map(name => (
                  <TableCell key={name}>
                    <Skeleton className='mx-auto h-4 w-16' />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

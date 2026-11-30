import { Button, SuccessBox } from '@/components/ui';
import { useAutoRedirect } from '@/hooks';

interface AutoRedirectNoticeProps {
  to: string;
  delaySeconds?: number;
  message?: string;
  buttonLabel?: string;
}

/**
 * Auto-redirect notice component showing countdown and immediate redirect option
 * Displays success message with automatic redirect functionality
 * @param props Component props containing redirect destination, timing, and display text
 */
export function AutoRedirectNotice({
  to,
  delaySeconds = 5,
  message = 'Operation successful.',
  buttonLabel = 'Go to Home',
}: AutoRedirectNoticeProps) {
  const { secondsLeft, redirectNow } = useAutoRedirect({ to, delaySeconds });

  return (
    <>
      <SuccessBox className='mb-2'>
        {message} <br />
        <div className='text-center'>
          Redirecting in <span className='font-semibold'>{secondsLeft}</span> second
          {secondsLeft !== 1 ? 's' : ''}...
        </div>
      </SuccessBox>
      <Button className='mt-2' onClick={redirectNow}>
        {buttonLabel}
      </Button>
    </>
  );
}

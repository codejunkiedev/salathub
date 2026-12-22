import { MailCheck } from 'lucide-react';

interface EmailSentNoticeProps {
  /** Leads into the address, which is shown on its own line below. */
  intro: string;
  email: string;
  help: string;
}

/** Tells the user which inbox to check after an auth email goes out. */
export function EmailSentNotice({ intro, email, help }: EmailSentNoticeProps) {
  return (
    <div role='status' className='flex flex-col items-center gap-4 text-center'>
      <div className='flex size-14 items-center justify-center rounded-full bg-secondary text-primary'>
        <MailCheck className='size-7' aria-hidden='true' />
      </div>
      <div className='w-full space-y-1'>
        <p className='text-sm text-muted-foreground'>{intro}</p>
        {/* Wraps only when the address is wider than the card. */}
        <p className='font-medium wrap-anywhere'>{email}</p>
      </div>
      <p className='text-sm text-balance text-muted-foreground'>{help}</p>
    </div>
  );
}

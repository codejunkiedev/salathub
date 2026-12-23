import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/utils';

/** From this width the list and the opened item show side by side. */
export const SPLIT_QUERY = '(min-width: 1024px)';

interface SplitViewProps {
  list: ReactNode;
  detail: ReactNode;
  /** On smaller screens, whether the item covers the list. */
  isOpen: boolean;
  backLabel: string;
  onBack: () => void;
}

/**
 * A list beside the item picked from it, each scrolling on its own. On smaller
 * screens only one of them shows.
 */
export function SplitView({ list, detail, isOpen, backLabel, onBack }: SplitViewProps) {
  // The full height less the console's header and the page's padding.
  const pane = 'min-w-0 lg:h-[calc(100dvh-8rem)] lg:min-h-96';

  return (
    <div className='lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-6'>
      <div className={cn(pane, isOpen && 'hidden lg:block')}>{list}</div>
      <div className={cn(pane, !isOpen && 'hidden lg:block')}>
        <Button variant='ghost' size='sm' className='mb-4 lg:hidden' onClick={onBack}>
          <ArrowLeft className='h-4 w-4' />
          {backLabel}
        </Button>
        {detail}
      </div>
    </div>
  );
}

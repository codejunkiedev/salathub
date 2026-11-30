import { useState, type ComponentProps, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/utils';

interface AuthFieldProps extends ComponentProps<'input'> {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Shown opposite the label, e.g. a "Forgot password?" link. */
  labelAction?: ReactNode;
}

/** Labelled input with linked hint and error text. Password fields get a show/hide toggle. */
export function AuthField({
  id,
  label,
  error,
  hint,
  labelAction,
  type = 'text',
  className,
  ...props
}: AuthFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');

  // The label action comes after the input in the DOM so Tab goes straight to the input.
  return (
    <div className='grid grid-cols-[1fr_auto] items-center gap-2'>
      <Label htmlFor={id} className={cn(!labelAction && 'col-span-2')}>
        {label}
      </Label>
      <div className='relative col-span-2 row-start-2'>
        <Input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={describedBy || undefined}
          className={cn('h-11', isPassword && 'pr-11', className)}
          {...props}
        />
        {isPassword && (
          <button
            type='button'
            aria-label={`${revealed ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            onClick={() => setRevealed(prev => !prev)}
            className='absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50'
          >
            {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {labelAction && <div className='col-start-2 row-start-1 text-sm'>{labelAction}</div>}
      {hint && (
        <div id={`${id}-hint`} className='col-span-2 text-xs text-muted-foreground'>
          {hint}
        </div>
      )}
      {error && (
        <p id={`${id}-error`} role='alert' className='col-span-2 text-xs text-destructive'>
          {error}
        </p>
      )}
    </div>
  );
}

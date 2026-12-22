import React from 'react';
import { cn } from '@/utils';

interface ErrorBoxProps {
  message: React.ReactNode;
  className?: string;
}

/**
 * A styled error message display component with red alert styling
 */
export const ErrorBox: React.FC<ErrorBoxProps> = ({ message, className }) => {
  if (!message) return null;
  return (
    <div
      role='alert'
      className={cn(
        'bg-destructive/10 border border-destructive/30 text-destructive px-3 py-2 sm:px-4 sm:py-3 rounded-md text-sm',
        className
      )}
    >
      {message}
    </div>
  );
};

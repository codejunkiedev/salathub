import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Image } from 'lucide-react';
import { cn } from '@/utils';
import { Label } from './label';
import { VALID_IMAGE_TYPES } from '@/lib/zod';
import type { PostOrientation } from '@/types';

export interface ImageUploadProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  onChange: (file: File | null) => void;
  value?: File | string;
  label?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
  orientation?: PostOrientation;
}

/**
 * A drag-and-drop image upload component with preview and validation
 */
export function ImageUpload({
  onChange,
  value,
  label,
  error,
  disabled = false,
  className,
  orientation = 'landscape',
  ...props
}: ImageUploadProps) {
  const [preview, setPreview] = useState<string | null>(typeof value === 'string' ? value : null);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];
      onChange(file);

      const objectUrl = URL.createObjectURL(file);
      setPreview(objectUrl);

      return () => URL.revokeObjectURL(objectUrl);
    },
    [onChange]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    accept: {
      'image/*': VALID_IMAGE_TYPES,
    },
    // No maxSize: oversized images are downscaled on upload rather than rejected.
    disabled,
    maxFiles: 1,
  });

  const fileRejectionError = fileRejections.length > 0 ? fileRejections[0].errors[0].message : null;

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null);
    setPreview(null);
  };

  return (
    <div className={cn('flex flex-col', className)}>
      {label && <Label className='mb-2 block'>{label}</Label>}

      <div
        {...getRootProps()}
        className={cn(
          'flex flex-1 flex-col items-center justify-center min-h-[160px] border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors',
          isDragActive
            ? 'border-primary bg-primary/5'
            : error || fileRejectionError
              ? 'border-destructive'
              : 'border-input hover:border-primary',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        {...props}
      >
        <input {...getInputProps()} />

        {preview ? (
          <div className={cn('relative mx-auto', orientation === 'portrait' ? 'w-fit' : 'w-full')}>
            <img
              src={preview}
              alt='Upload preview'
              className={cn(
                'mx-auto rounded-md',
                orientation === 'portrait'
                  ? 'max-h-72 max-w-[162px]'
                  : 'max-h-48 w-full object-cover'
              )}
            />
            {!disabled && (
              <button
                type='button'
                onClick={handleRemove}
                className='absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90'
                aria-label='Remove image'
              >
                <X size={16} />
              </button>
            )}
          </div>
        ) : (
          <div className='py-4'>
            <div className='flex justify-center mb-2'>
              <Image size={24} className='text-muted-foreground' />
            </div>
            <p className='text-sm text-muted-foreground mb-1'>
              {isDragActive ? 'Drop the image here' : 'Drag & drop an image here'}
            </p>
            <p className='text-xs text-muted-foreground'>or click to select</p>
            <p className='text-xs text-muted-foreground mt-1'>
              {orientation === 'portrait' ? '9:16 portrait' : '16:9 landscape'} · full-screen
              display
            </p>
          </div>
        )}
      </div>

      {(error || fileRejectionError) && (
        <p className='text-destructive text-sm mt-1'>{error || fileRejectionError}</p>
      )}
    </div>
  );
}

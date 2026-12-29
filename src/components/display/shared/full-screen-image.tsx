import { useEffect, useRef, useState } from 'react';
import { watchSize } from './watch-size';

/** Crops up to this much to fill the screen; past it the whole image is shown instead. */
const MAX_CROP = 0.06;

/**
 * An uploaded slide image. Uploads are 16:9 or 9:16, so on a TV it fills the screen.
 * On a phone or tablet, where filling would cut its edges off, the whole image is
 * shown over a blurred copy of itself.
 */
export function FullScreenImage({ src, alt }: { src: string; alt: string }) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [cropped, setCropped] = useState(false);

  const check = () => {
    const image = imageRef.current;
    if (!image?.naturalWidth || !image.clientHeight) return;
    const ratio =
      image.naturalWidth / image.naturalHeight / (image.clientWidth / image.clientHeight);
    setCropped(1 - Math.min(ratio, 1 / ratio) > MAX_CROP);
  };

  useEffect(() => {
    if (imageRef.current) return watchSize(imageRef.current, check);
  }, []);

  return (
    <div className='relative h-screen w-full overflow-hidden bg-black'>
      <div className='stagger-item animate-fade-in-up absolute inset-0'>
        {cropped && (
          <img
            src={src}
            alt=''
            className='absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl'
          />
        )}
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          onLoad={check}
          className={`absolute inset-0 h-full w-full ${cropped ? 'object-contain' : 'object-cover'}`}
        />
      </div>
    </div>
  );
}

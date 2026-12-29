import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { watchSize } from './watch-size';

/** Kept clear on every side when the content has to be shrunk. */
const MARGIN = 0.03;

/**
 * Centres its content and leaves it alone while it fits. When it is too tall, its
 * card takes the full width and everything shrinks to the largest size that fits,
 * so nothing is cut off on a short screen such as a phone held sideways.
 */
export function FitToScreen({ children }: { children: ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const fit = () => {
      inner.classList.remove('display-fit');
      inner.style.width = '100%';
      inner.style.transform = 'none';
      const height = outer.clientHeight * (1 - MARGIN * 2);
      if (!height || inner.offsetHeight <= height) return;

      const width = outer.clientWidth * (1 - MARGIN * 2);
      const layOut = (scale: number) => {
        inner.style.width = `${width / scale}px`;
        inner.style.transform = `scale(${scale})`;
      };

      inner.classList.add('display-fit');
      let low = 0.1;
      let high = 1;
      for (let i = 0; i < 8; i++) {
        const scale = (low + high) / 2;
        layOut(scale);
        if (inner.offsetHeight * scale <= height) low = scale;
        else high = scale;
      }
      layOut(low);
    };

    fit();
    const stopWatching = watchSize(outer, fit);
    // Text is measured again once its font has replaced the fallback.
    document.fonts?.addEventListener?.('loadingdone', fit);
    return () => {
      stopWatching();
      document.fonts?.removeEventListener?.('loadingdone', fit);
    };
  }, [children]);

  return (
    <div
      ref={outerRef}
      className='relative z-10 flex h-full w-full items-center justify-center overflow-hidden'
    >
      <div ref={innerRef} className='flex w-full shrink-0 flex-col items-center'>
        {children}
      </div>
    </div>
  );
}

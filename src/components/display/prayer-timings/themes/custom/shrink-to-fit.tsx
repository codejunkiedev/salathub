import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { watchSize } from '@/components/display/shared/watch-size';

const STEP = 0.05;
const SMALLEST = 0.4;
/** Rounding and tall scripts can overflow a box by this much without anything being cut. */
const TOLERANCE = 2;

/** True when a clipping box is too short, or any box too narrow, for what is in it. */
function overflows(root: HTMLElement): boolean {
  if (root.scrollHeight > root.clientHeight + TOLERANCE) return true;
  return Array.from(root.querySelectorAll<HTMLElement>('*')).some(element => {
    if (element.closest('[data-banner]')) return false;
    if (element.scrollWidth > element.clientWidth + TOLERANCE && element.clientWidth) return true;
    if (element.scrollHeight <= element.clientHeight + TOLERANCE) return false;
    return getComputedStyle(element).overflowY === 'hidden';
  });
}

/**
 * Lowers `--text-fit`, which every custom theme text size is multiplied by, until
 * large text no longer overlaps or runs off the screen. Text that fits keeps its size.
 * `content` names whatever changes the amount of text.
 */
export function ShrinkToFit({ content, children }: { content: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;

    const fit = () => {
      let scale = 1;
      root.style.setProperty('--text-fit', '1');
      while (scale > SMALLEST && overflows(root)) {
        scale -= STEP;
        root.style.setProperty('--text-fit', scale.toFixed(2));
      }
    };

    fit();
    const stopWatching = watchSize(root, fit);
    // Text is measured again once its font has replaced the fallback.
    document.fonts?.addEventListener?.('loadingdone', fit);
    return () => {
      stopWatching();
      document.fonts?.removeEventListener?.('loadingdone', fit);
    };
  }, [content]);

  return (
    <div ref={ref} className='relative z-10 w-full h-full flex flex-col'>
      {children}
    </div>
  );
}

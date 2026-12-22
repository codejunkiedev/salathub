import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button-variants';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/general';

const SLIDE_MS = 5000;
const SWIPE_PX = 40;

type Slide = { image: string; caption: string; alt: string; portrait?: boolean };

const SLIDES: Slide[] = [
  {
    image: 'prayer',
    caption: 'Prayer times and the next jamaat',
    alt: 'Prayer times screen for Masjid Al-Noor listing the start, athan and iqamah of all five prayers. Dhuhr is highlighted, with its iqamah in 25 minutes.',
  },
  {
    image: 'announcement',
    caption: 'Announcements everyone sees',
    alt: 'Announcement screen titled New Maghrib time: From Friday, Maghrib jamaat is 5 minutes after the adhan.',
  },
  {
    image: 'event',
    caption: 'Events with the date, time and place',
    alt: 'Event screen for a community dinner in the main hall on June 20 at 7:30 PM.',
  },
  {
    image: 'ayat',
    caption: 'Ayat & Hadith you design yourself',
    alt: 'Ayat screen with verse 6 of Surah Ash-Sharh in Arabic and English: Indeed, with hardship will be ease.',
  },
  {
    image: 'post',
    caption: 'Posts from your own posters and images',
    alt: 'Poster for a weekend Quran class for children aged 6 to 14, every Saturday from 10:00 am to 12:00 pm.',
  },
  {
    image: 'portrait',
    caption: 'Portrait screens too',
    alt: 'Upright screen counting down 25 minutes to the Dhuhr iqamah, above the full list of prayer times.',
    portrait: true,
  },
];

export function HeroSlider() {
  const touchStart = useRef({ x: 0, y: 0 });
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [touched, setTouched] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pageLoaded, setPageLoaded] = useState(false);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const paused = hovered || touched || focused || reducedMotion;

  const goTo = (next: number) => setIndex((next + SLIDES.length) % SLIDES.length);

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => setIndex((index + 1) % SLIDES.length), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, paused]);

  // The other slides are fetched only once the page itself has finished loading.
  useEffect(() => {
    const onLoad = () => setPageLoaded(true);
    if (document.readyState === 'complete') {
      const timer = setTimeout(onLoad);
      return () => clearTimeout(timer);
    }
    window.addEventListener('load', onLoad);
    return () => window.removeEventListener('load', onLoad);
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    goTo(index + (e.key === 'ArrowRight' ? 1 : -1));
  };

  const onTouchStart = (e: TouchEvent) => {
    const { clientX, clientY } = e.touches[0];
    touchStart.current = { x: clientX, y: clientY };
    setTouched(true);
  };

  const onTouchEnd = (e: TouchEvent) => {
    const { clientX, clientY } = e.changedTouches[0];
    const dx = clientX - touchStart.current.x;
    const dy = clientY - touchStart.current.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) goTo(index + (dx < 0 ? 1 : -1));
    setTouched(false);
  };

  const arrow = buttonVariants({ variant: 'outline', size: 'icon' });

  return (
    <section
      aria-roledescription='carousel'
      aria-label='What SalatHub shows on your screens'
      className='mx-auto w-full min-w-0 max-w-xl touch-pan-y'
      onPointerEnter={e => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchCancel={() => setTouched(false)}
      onFocus={e => setFocused(e.target.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
      onKeyDown={onKeyDown}
    >
      <div className='flex aspect-video justify-center'>
        <ul
          aria-live={paused ? 'polite' : 'off'}
          className={cn(
            'relative h-full overflow-hidden rounded-2xl border-[6px] border-on-gold bg-on-gold transition-[width] duration-500 motion-reduce:transition-none sm:border-[10px]',
            SLIDES[index].portrait ? 'w-[31.64%]' : 'w-full'
          )}
        >
          {SLIDES.map(({ image, alt, portrait }, i) => (
            <li
              key={image}
              aria-roledescription='slide'
              aria-label={`${i + 1} of ${SLIDES.length}`}
              aria-hidden={i !== index}
              className={cn(
                'absolute inset-0 flex justify-center transition-opacity duration-500 motion-reduce:transition-none',
                i !== index && 'opacity-0'
              )}
            >
              {(i === index || pageLoaded) && (
                <img
                  sizes={portrait ? undefined : '(min-width: 640px) 576px, 100vw'}
                  srcSet={
                    portrait ? undefined : `/hero/${image}-720.webp 720w, /hero/${image}.webp 1280w`
                  }
                  src={`/hero/${image}.webp`}
                  width={portrait ? 540 : 1280}
                  height={portrait ? 960 : 720}
                  alt={alt}
                  fetchPriority={i === 0 ? 'high' : 'low'}
                  draggable={false}
                  className={cn(
                    'h-full max-w-none object-cover',
                    portrait ? 'aspect-[9/16] w-auto' : 'w-full'
                  )}
                />
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className='mx-auto h-3 w-24 rounded-b-lg bg-on-gold sm:h-4' />

      <div className='mt-4 grid px-2 text-center font-semibold'>
        {SLIDES.map(({ image, caption }, i) => (
          <p key={image} className={cn('col-start-1 row-start-1', i !== index && 'invisible')}>
            {caption}
          </p>
        ))}
      </div>

      <div className='mt-3 flex items-center justify-center gap-2'>
        <button
          type='button'
          className={arrow}
          aria-label='Previous slide'
          onClick={() => goTo(index - 1)}
        >
          <ChevronLeft />
        </button>
        <div className='flex'>
          {SLIDES.map(({ image, caption }, i) => (
            <button
              key={image}
              type='button'
              aria-label={`Slide ${i + 1}: ${caption}`}
              aria-current={i === index}
              className='group flex size-7 items-center justify-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
              onClick={() => goTo(i)}
            >
              <span
                className={cn(
                  'h-2 rounded-full transition-[width,background-color]',
                  i === index
                    ? 'w-5 bg-primary'
                    : 'w-2 bg-muted-foreground/60 group-hover:bg-muted-foreground'
                )}
              />
            </button>
          ))}
        </div>
        <button
          type='button'
          className={arrow}
          aria-label='Next slide'
          onClick={() => goTo(index + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}

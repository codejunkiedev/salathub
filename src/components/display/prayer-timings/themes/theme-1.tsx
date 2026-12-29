import { cn, formatTimeNumber, getPrayerCardImage, getTimeBeforeNextPrayer } from '@/utils';
import { getFilteredJummaPrayerNames } from '@/utils';
import type { ThemeProps } from './types';
import theme1Background from '@/assets/themes/theme-1/background.jpg';
import {
  Theme,
  type DisplayLanguage,
  type PrayerAdjustments,
  type ProcessedPrayerTiming,
} from '@/types';
import { useTextTransition } from '@/hooks';
import { CurrentTime } from '@/components/display/shared';
import { getDir, getFontClass } from '@/i18n';
import { useTranslation } from 'react-i18next';
import { useMemo } from 'react';

/**
 * Prayer timing display component with Theme 1 layout - displays timings in cards with digital clock styling
 */
export function Theme1({
  gregorianDate,
  hijriDate,
  sunrise,
  sunset,
  currentTime,
  timeZone,
  processedPrayerTimings,
  prayerTimeSettings,
  orientation,
}: ThemeProps) {
  const isPortrait = orientation === 'portrait';

  const { t, i18n } = useTranslation();
  const lang = i18n.language as DisplayLanguage;
  const dir = getDir(lang);
  const fontClass = getFontClass(lang);

  const nextPrayer = useMemo(() => {
    return getTimeBeforeNextPrayer(processedPrayerTimings, timeZone);
  }, [processedPrayerTimings, timeZone]);

  if (isPortrait) {
    return (
      <div
        className='w-full h-screen bg-cover bg-center bg-no-repeat flex items-center justify-center overflow-hidden'
        style={{ backgroundImage: `url(${theme1Background})` }}
      >
        <div className='w-[90vw] h-full flex flex-col px-[5vw]'>
          {/* Header Section - Stacked vertically */}
          <div className='flex-shrink-0 flex flex-col items-center gap-[0.5vh] pt-[1vh]'>
            <div className='flex flex-col items-center text-white' dir={dir}>
              <span className={`text-[3vw] barlow-regular ${fontClass}`}>{gregorianDate}</span>
              <span className={`text-[3vw] barlow-regular ${fontClass}`}>{hijriDate}</span>
            </div>

            <CurrentTime
              currentTime={currentTime}
              variant={Theme.Theme1}
              orientation={orientation}
            />

            <div className='flex flex-col items-center text-white'>
              <div className='flex items-center gap-[2vw]'>
                <div dir={dir}>
                  <span className={`text-[2.5vw] barlow-regular ${fontClass}`}>
                    {t('prayer.sunrise')}:{' '}
                  </span>
                  <span
                    dir='ltr'
                    className='text-[2.5vw] barlow-medium'
                    style={{ color: '#E0B05C' }}
                  >
                    {sunrise}
                  </span>
                </div>
                <div dir={dir}>
                  <span className={`text-[2.5vw] barlow-regular ${fontClass}`}>
                    {t('prayer.sunset')}:{' '}
                  </span>
                  <span
                    dir='ltr'
                    className='text-[2.5vw] barlow-medium'
                    style={{ color: '#E0B05C' }}
                  >
                    {sunset}
                  </span>
                </div>
              </div>
              {nextPrayer && (
                <div dir={dir}>
                  <span className={`text-[2.5vw] barlow-regular ${fontClass}`}>
                    {t('prayer.startsIn', { prayer: t(`prayer.names.${nextPrayer.name}`) })}:{' '}
                  </span>
                  <span
                    dir='ltr'
                    className='text-[2.5vw] barlow-medium'
                    style={{ color: '#E0B05C' }}
                  >
                    {nextPrayer?.timeBefore}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Prayer Timings - Single Column */}
          <div className='flex-1 flex items-center justify-center min-h-0'>
            <div className='flex flex-col items-center justify-evenly h-full w-full'>
              <PrayerTimingCard
                prayerNames={['fajr']}
                processedPrayerTimings={processedPrayerTimings}
                position='right'
                isPortrait
              />
              <PrayerTimingCard
                prayerNames={['dhuhr']}
                processedPrayerTimings={processedPrayerTimings}
                position='left'
                isPortrait
              />
              <PrayerTimingCard
                prayerNames={['asr']}
                processedPrayerTimings={processedPrayerTimings}
                position='right'
                isPortrait
              />
              <PrayerTimingCard
                prayerNames={['maghrib']}
                processedPrayerTimings={processedPrayerTimings}
                position='left'
                isPortrait
              />
              <PrayerTimingCard
                prayerNames={['isha']}
                processedPrayerTimings={processedPrayerTimings}
                position='right'
                isPortrait
              />
              <PrayerTimingCard
                prayerNames={getFilteredJummaPrayerNames(prayerTimeSettings)}
                processedPrayerTimings={processedPrayerTimings}
                position='left'
                isPortrait
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className='w-full h-screen bg-cover bg-center bg-no-repeat flex items-center justify-end overflow-hidden'
      style={{ backgroundImage: `url(${theme1Background})` }}
    >
      <div className='w-[90vw] h-full flex flex-col px-[5vw]'>
        {/* Header Section */}
        <div className='flex-shrink-0 flex flex-row items-center justify-between'>
          <div className='flex flex-col items-start text-white gap-[0.5vh]' dir={dir}>
            <span className={`text-[2vw] barlow-regular ${fontClass}`}>{gregorianDate}</span>
            <span className={`text-[2vw] barlow-regular ${fontClass}`}>{hijriDate}</span>
          </div>

          <CurrentTime currentTime={currentTime} variant={Theme.Theme1} />

          <div className='flex flex-col items-end text-white gap-[0.5vh]'>
            <div className='text-right' dir={dir}>
              <span className={`text-[1.6vw] barlow-regular ${fontClass}`}>
                {t('prayer.sunrise')}:{' '}
              </span>
              <span dir='ltr' className='text-[1.6vw] barlow-medium' style={{ color: '#E0B05C' }}>
                {sunrise}
              </span>
            </div>
            <div className='text-right' dir={dir}>
              <span className={`text-[1.6vw] barlow-regular ${fontClass}`}>
                {t('prayer.sunset')}:{' '}
              </span>
              <span dir='ltr' className='text-[1.6vw] barlow-medium' style={{ color: '#E0B05C' }}>
                {sunset}
              </span>
            </div>
            {nextPrayer && (
              <div className='text-right' dir={dir}>
                <span className={`text-[1.6vw] barlow-regular ${fontClass}`}>
                  {t('prayer.startsIn', { prayer: t(`prayer.names.${nextPrayer.name}`) })}:{' '}
                </span>
                <span dir='ltr' className='text-[1.6vw] barlow-medium' style={{ color: '#E0B05C' }}>
                  {nextPrayer?.timeBefore}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Prayer Timings Grid */}
        <div className='flex-1 flex items-center justify-between min-h-0'>
          <div className='grid grid-cols-2 mx-auto w-full h-full gap-x-[1vw]'>
            {/* Left Column */}
            <div className='flex flex-col items-end justify-evenly h-full'>
              <PrayerTimingCard
                prayerNames={['dhuhr']}
                processedPrayerTimings={processedPrayerTimings}
                position='left'
              />
              <PrayerTimingCard
                prayerNames={['maghrib']}
                processedPrayerTimings={processedPrayerTimings}
                position='left'
              />
              <PrayerTimingCard
                prayerNames={getFilteredJummaPrayerNames(prayerTimeSettings)}
                processedPrayerTimings={processedPrayerTimings}
                position='left'
              />
            </div>

            {/* Right Column */}
            <div className='flex flex-col items-start justify-evenly h-full'>
              <PrayerTimingCard
                prayerNames={['fajr']}
                processedPrayerTimings={processedPrayerTimings}
                position='right'
              />
              <PrayerTimingCard
                prayerNames={['asr']}
                processedPrayerTimings={processedPrayerTimings}
                position='right'
              />
              <PrayerTimingCard
                prayerNames={['isha']}
                processedPrayerTimings={processedPrayerTimings}
                position='right'
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PrayerTimingCardProps {
  prayerNames: (keyof PrayerAdjustments)[];
  processedPrayerTimings: ProcessedPrayerTiming[];
  position: 'left' | 'right';
  className?: string;
  highlight?: boolean;
  isPortrait?: boolean;
}

/**
 * Individual prayer timing card component for Theme 1 with image background and digital time display
 */
export function PrayerTimingCard({
  prayerNames,
  processedPrayerTimings,
  position,
  className = '',
  highlight = false,
  isPortrait = false,
}: PrayerTimingCardProps) {
  const cardImage = getPrayerCardImage(prayerNames[0], Theme.Theme1);
  const isLeftColumn = position === 'left';

  const { currentTime, isAnimating, prayerTimes } = useTextTransition({
    prayerNames,
    processedPrayerTimings,
  });

  if (!prayerTimes.length) return null;

  const { timeNumber, amPm } = formatTimeNumber(currentTime);

  const cardStyle = isPortrait
    ? { width: 'calc(80 * var(--pu))', height: 'calc(21.33 * var(--pu))' }
    : { width: '35vw', height: '25vh' };

  const positionClass = isLeftColumn
    ? `justify-end ${isPortrait ? 'pr-[calc(18*var(--pu))]' : 'pr-[4vw]'}`
    : `justify-start ${isPortrait ? 'pl-[calc(18*var(--pu))]' : 'pl-[4vw]'}`;

  return (
    <div
      className={`portrait-unit relative flex items-center justify-center ${className}`}
      style={cardStyle}
    >
      <img
        src={cardImage}
        alt={prayerNames.join(', ')}
        className='absolute inset-0 object-contain'
        style={{ width: '100%', height: '100%' }}
      />
      <div className={`absolute inset-0 flex items-center ${positionClass}`}>
        <div
          className={cn(
            `flex items-baseline gap-[0.3vw] transition-all duration-300 py-1`,
            isPortrait ? 'px-[calc(2.22*var(--pu))]' : 'px-[1.25vw]',
            highlight ? 'bg-amber-600 rounded-full' : '',
            isAnimating ? 'opacity-0 transform scale-95' : 'opacity-100 transform scale-100'
          )}
        >
          <span
            className={`${isPortrait ? 'text-[calc(7*var(--pu))]' : 'text-[4vw]'} font-bold text-white drop-shadow-2xl ds-digi-font`}
          >
            {timeNumber}
          </span>
          <span
            className={`${isPortrait ? 'text-[calc(4*var(--pu))]' : 'text-[2.5vw]'} text-white drop-shadow-2xl barlow-medium relative top-[1vh]`}
          >
            {amPm}
          </span>
        </div>
      </div>
    </div>
  );
}

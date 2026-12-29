import type { AyatAndHadith } from '@/types';
import { FullScreenImage } from '../shared';

interface AyatHadithDisplayProps {
  slide: AyatAndHadith;
}

export function AyatHadithDisplay({ slide }: AyatHadithDisplayProps) {
  if (!slide || !slide.image_url) return null;

  return (
    <FullScreenImage
      src={slide.image_url}
      alt={slide.type === 'ayat' ? 'Ayat slide' : 'Hadith slide'}
    />
  );
}

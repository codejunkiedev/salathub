import { useEffect, useState } from 'react';

/** Matches --skeleton-reveal in index.css. */
const REVEAL_MS = 300;

/**
 * True for a moment after loading ends, while the skeleton fades into the
 * content. Stays false when there was nothing to load.
 */
export function useSkeletonReveal(loading: boolean): boolean {
  const [wasLoading, setWasLoading] = useState(loading);
  const [revealing, setRevealing] = useState(false);

  // During render, not in an effect, so the content never shows for a frame unanimated.
  if (loading !== wasLoading) {
    setWasLoading(loading);
    setRevealing(!loading);
  }

  useEffect(() => {
    if (!revealing) return;
    const timer = setTimeout(() => setRevealing(false), REVEAL_MS);
    return () => clearTimeout(timer);
  }, [revealing]);

  return revealing;
}

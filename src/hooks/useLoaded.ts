import { useEffect, useState } from 'react';

/**
 * Loads data and loads it again when refreshKey changes, keeping what is on
 * screen until the new data is in. Pass a stable `load`.
 */
export function useLoaded<T>(load: () => Promise<T>, refreshKey: number) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    load()
      .then(loaded => {
        if (cancelled) return;
        setData(loaded);
        setFailed(false);
      })
      .catch(err => {
        console.error('Error loading data:', err);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [load, refreshKey]);

  return { data, failed };
}

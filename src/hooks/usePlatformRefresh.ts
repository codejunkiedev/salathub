import { useOutletContext } from 'react-router';

export interface PlatformRefresh {
  /** Goes up whenever the platform area's counts should be loaded again. */
  refreshKey: number;
  /** Call after an action that changes what is waiting for our team. */
  refresh: () => void;
}

/** For pages inside PlatformLayout, which provides it. */
export const usePlatformRefresh = () => useOutletContext<PlatformRefresh>();

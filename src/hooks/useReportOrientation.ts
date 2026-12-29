import { useEffect } from 'react';
import type { ScreenOrientation } from '@/types';

declare global {
  interface Window {
    /** Set when the display runs inside our own app. */
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}

/** Tells our app which way this screen is set up, so a phone or tablet locks to it. */
export function useReportOrientation(orientation?: ScreenOrientation) {
  useEffect(() => {
    if (!orientation) return;
    window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'orientation', orientation }));
  }, [orientation]);
}

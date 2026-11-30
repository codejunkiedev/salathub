import { lazy, type ComponentProps, type ComponentType } from 'react';

const RELOADED_AT_KEY = 'chunk_reload_at';
// A failure this soon after a reload isn't a stale build, so reloading again won't help.
const RELOAD_COOLDOWN_MS = 60 * 1000;

let reloading = false;

function reloadForNewBuild(): boolean {
  if (reloading) return true;
  // Reloading offline would swap the app for the browser's offline page.
  if (!navigator.onLine) return false;

  try {
    const age = Date.now() - Number(sessionStorage.getItem(RELOADED_AT_KEY));
    if (age >= 0 && age < RELOAD_COOLDOWN_MS) return false;
    sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));
  } catch {
    // Without storage there is nothing to stop a reload loop.
    return false;
  }

  reloading = true;
  window.location.reload();
  return true;
}

/**
 * React.lazy for code that may outlive its deploy. A new deploy deletes the old
 * build's hashed files, so a tab opened before it can't load pages it hasn't
 * visited yet. Reload once to pick up the new build; the router has already
 * changed the URL, so the reload lands on the page being opened.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- same bound as React.lazy
export function lazyWithReload<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy<ComponentType<ComponentProps<T>>>(() =>
    load().catch((error: unknown) => {
      if (!reloadForNewBuild()) throw error;
      // Stay pending so the error screen doesn't flash before the reload.
      return new Promise<never>(() => {});
    })
  );
}

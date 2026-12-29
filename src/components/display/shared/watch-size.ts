/**
 * Runs `onChange` whenever the element's own size changes. The slider sizes its
 * slides a moment after the window resizes, so the window's event comes too early.
 * Returns a function that stops watching.
 */
export function watchSize(element: Element, onChange: () => void): () => void {
  // Some older TV browsers don't have ResizeObserver.
  if (typeof ResizeObserver === 'undefined') {
    window.addEventListener('resize', onChange);
    return () => window.removeEventListener('resize', onChange);
  }
  const observer = new ResizeObserver(onChange);
  observer.observe(element);
  return () => observer.disconnect();
}

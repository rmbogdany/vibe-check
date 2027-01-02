/**
 * Moves focus to the page's heading once it has rendered. Without this, a change
 * of page is silent to screen readers, and a pressed button that disappears
 * takes keyboard focus with it.
 */
export function focusHeading() {
  requestAnimationFrame(() => document.querySelector('h1')?.focus())
}

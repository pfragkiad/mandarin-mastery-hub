/** The layout width a classic scrollbar takes inside a scroll container.
 *
 *  A vertical scrollbar is placed between a panel's border and its padding, so a
 *  panel that reserves one (scrollbar-gutter: stable) ends up with a wider gap on
 *  its inline-end side than on its inline-start side. Owner rule 2026-12-26: the
 *  detail card's right gap must equal its left gap, and the bottom gap the same.
 *
 *  The value is measured once in the browser and published as --scrollbar-gutter so
 *  any scroll container can subtract it from its inline-end padding. Overlay
 *  scrollbars (macOS, touch) measure 0, which makes the subtraction a no-op. */

export const SCROLLBAR_GUTTER_PROPERTY = '--scrollbar-gutter';

/** Measure the scrollbar's layout width without affecting the page layout. */
export function measureScrollbarGutter(): number {
  if (typeof document === 'undefined') return 0;
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText =
    'position:absolute;top:-9999px;left:-9999px;width:100px;height:100px;overflow:scroll;scrollbar-gutter:stable';
  document.body.appendChild(probe);
  const width = probe.offsetWidth - probe.clientWidth;
  probe.remove();
  return Number.isFinite(width) && width > 0 ? width : 0;
}

/** Publish the measured width on the root element for CSS to subtract. */
export function publishScrollbarGutter(): void {
  document.documentElement.style.setProperty(SCROLLBAR_GUTTER_PROPERTY, `${measureScrollbarGutter()}px`);
}

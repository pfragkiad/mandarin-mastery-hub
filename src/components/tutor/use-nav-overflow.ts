import { useLayoutEffect, useRef, useState } from 'react';
import type { NavMode } from '@/lib/nav-layout';

/** Fold inactive menu groups when the full list exceeds its available space.
 * Observe the content too: fonts/text can grow without resizing the scroll container.
 * Remember natural content height, not scrollHeight's viewport-sized minimum, so
 * folding cannot cause oscillation and extra space restores the full menu promptly.
 */
export function useNavOverflow(mode: NavMode, drawerOpen: boolean) {
  const navRef = useRef<HTMLElement>(null);
  const fullHeight = useRef(0);
  const [folded, setFolded] = useState(false);
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav || mode === 'rail') { setFolded(false); return; }
    const measure = () => {
      if (!nav.clientHeight) return;
      if (!folded) {
        const style = getComputedStyle(nav);
        const sections = Array.from(nav.children);
        fullHeight.current = sections.reduce((height, section) => height + section.getBoundingClientRect().height, 0)
          + (parseFloat(style.rowGap) || 0) * Math.max(0, sections.length - 1)
          + (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      }
      setFolded(Math.max(fullHeight.current, nav.scrollHeight) > nav.clientHeight + 1);
    };
    measure();
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(nav);
    // The scroll box can stay fixed while descendants grow after font loading,
    // browser text sizing or a change of selected menu item.
    for (const child of nav.querySelectorAll('.nav-section, .nav-group, .nav-subs')) observer?.observe(child);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [folded, mode, drawerOpen]);
  return { navRef, folded };
}
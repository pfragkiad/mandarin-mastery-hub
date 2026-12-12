import { afterEach, expect, it, vi } from 'vitest';
import { alignDetailSection } from './detail-section-scroll';

afterEach(() => { document.body.innerHTML = ''; });

it('aligns the selected section with the window content top without scrolling the library', () => {
  document.body.innerHTML = '<div class="detail-sheet-body" style="padding-top: 14px"><section></section></div>';
  const body = document.querySelector<HTMLElement>('.detail-sheet-body');
  const section = document.querySelector<HTMLElement>('section');
  if (!body || !section) throw new Error('Missing section fixture');
  body.scrollTop = 40;
  body.getBoundingClientRect = () => ({ top: 100 }) as DOMRect;
  section.getBoundingClientRect = () => ({ top: 350 }) as DOMRect;
  section.getClientRects = () => ({ length: 1 }) as DOMRectList;
  const scroll = vi.fn();
  body.scrollTo = scroll;
  const pageScroll = vi.spyOn(window, 'scrollTo');
  alignDetailSection(section);
  expect(scroll).toHaveBeenCalledWith({ top: 276, behavior: 'auto' });
  expect(pageScroll).not.toHaveBeenCalled();
  pageScroll.mockRestore();
});
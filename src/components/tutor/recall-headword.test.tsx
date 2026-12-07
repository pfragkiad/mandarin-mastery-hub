import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { RecallHeadword } from './practice-header';

// Rule: in Recall, finishing a character reveals every occurrence of it in the hidden text.
describe('RecallHeadword', () => {
  it('reveals both 爸 once 爸 is finished and keeps the rest blurred', () => {
    const { container } = render(<RecallHeadword text="爸爸爱看中文电影。" revealed="爸"/>);
    const shown = Array.from(container.querySelectorAll('.recall-revealed-glyph')).map(node => node.textContent);
    expect(shown).toEqual(['爸', '爸']);
    expect(container.querySelectorAll('.practice-title-glyph .is-blurred')).toHaveLength(7);
  });
  it('stays fully blurred while nothing is finished', () => {
    const { container } = render(<RecallHeadword text="爸爸爱" revealed=""/>);
    expect(container.querySelectorAll('.recall-revealed-glyph')).toHaveLength(0);
    expect(container.querySelector('.practice-title-glyph.is-blurred')?.textContent).toBe('爸爸爱');
  });
});

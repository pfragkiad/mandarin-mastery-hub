import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { StrokePractice } from './stroke-practice';
import { strokeSpeech } from '@/lib/stroke-names';
import { hydrateCatalog } from '@/lib/catalog-store';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => {},
}));
vi.mock('./workspace', () => ({
  useOptionalWorkspace: () => null,
  useWorkspace: () => ({
    items: [], saved: [], toggleSaved: () => {},
    preferences: { includeTraditional: false, pinyin: true, slow: false },
    catalogVersion: 1, theme: 'light',
  }),
}));
vi.mock('@/lib/stroke-examples', () => ({ strokeExamples: {} }));

// One catalogue row as the source records it: the stroke's Chinese name comes first in the note.
hydrateCatalog({
  version: 1, source: 'test', characters: [], radicals: [], components: [],
  trees: {}, readingAudio: { 横: { héng: 'heng-rec' } },
  audio: { 'heng-rec': { url: 'https://example.test/heng.mp3', source: 'Test corpus', license: 'CC BY 4.0' } },
}, undefined, undefined, { strokes: [['㇐', 'héng', 'Horizontal, from left to right.', '横 · basic · Unicode 18.0 Appendix F']] });

describe('stroke practice pronunciation', () => {
  it('speaks the stroke’s Chinese name, never the stroke glyph or an English note', () => {
    expect(strokeSpeech({ note: '横 · basic · Unicode 18.0 Appendix F', pinyin: 'héng' })).toEqual({ name: '横', reading: 'héng' });
    expect(strokeSpeech({ note: '点 · basic · Unicode 18.0 Appendix F', pinyin: 'diǎn' })).toEqual({ name: '点', reading: 'diǎn' });
    expect(strokeSpeech({ note: 'Basic stroke form', pinyin: '' })).toEqual({ name: null, reading: null });
    expect(strokeSpeech(undefined)).toEqual({ name: null, reading: null });
  });

  it('puts the audio control beside the pinyin, like every other practice panel', () => {
    render(<StrokePractice glyph="㇐" />);
    const button = screen.getByRole('button', { name: 'Listen to 横' });
    expect(button).toHaveClass('practice-listen');
    // The shared record heading owns the reading line (RecordDetailTitle `pinyinContent`),
    // so the speaker sits inside the heading's reading group beside the pinyin.
    expect(button.closest('.catalog-detail-reading')).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Listen to ㇐' })).toBeNull();
  });
});

describe('stroke practice heading', () => {
  const visibleGlyphs = (heading: HTMLElement) =>
    Array.from(heading.querySelectorAll('span'))
      .filter(node => !node.classList.contains('sr-only'))
      .map(node => node.textContent);

  it('shows the heading with the stroke form while watching or tracing', () => {
    const { unmount } = render(<StrokePractice glyph="㇐" mode="watch" />);
    const watching = screen.getByRole('heading', { name: 'Write ㇐' });
    expect(visibleGlyphs(watching)).toEqual(['㇐']);
    unmount();
    render(<StrokePractice glyph="㇐" mode="trace" />);
    expect(visibleGlyphs(screen.getByRole('heading', { name: 'Write ㇐' }))).toEqual(['㇐']);
  });

  it('hides the stroke glyph in recall, but keeps the reading and meaning', () => {
    render(<StrokePractice glyph="㇐" mode="recall" />);
    expect(visibleGlyphs(screen.getByRole('heading', { name: 'Write ㇐' }))).toEqual([]);
    expect(screen.getByText('héng')).toBeInTheDocument();
  });

  it('keeps the stroke form on the page but blurred past reading in recall', () => {
    render(<StrokePractice glyph="㇐" mode="recall" />);
    // Recall no longer blanks the hero: the real glyph stays and carries the blur class
    // (styles.css .practice-title-glyph.is-blurred), so no outline can be implied from it.
    expect(document.querySelector('.catalog-detail-glyph-row .practice-title-glyph.is-blurred')?.textContent).toBe('㇐');
    expect(document.querySelector('.catalog-detail-glyph-row .practice-title-glyph:not(.is-blurred)')).toBeNull();
  });
});

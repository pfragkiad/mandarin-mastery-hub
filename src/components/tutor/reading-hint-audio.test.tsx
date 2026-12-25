import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CharacterMeaningsBadge, MoreReadingsBadge } from './reading-speakers';

const prefs = vi.hoisted(() => ({ soundChartLinks: true }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ preferences: prefs }) }));
vi.mock('./use-pronunciation-availability', () => ({ usePronunciationAvailability: () => true }));
vi.mock('./sound-chart-link', () => ({ SoundChartLink: ({ reading, from }: { reading: string; from: string }) => <a aria-label={`Sound ${from} ${reading}`}/> }));
vi.mock('./readings-popup', () => ({ ReadingsPopup: ({ speaker }: { speaker: (reading: string) => React.ReactNode }) => <>{speaker('zhān')}{speaker('zhàn')}</> }));
vi.mock('@/lib/catalog-store', () => ({
  characterRecording: () => null, playCharacter: vi.fn(), primaryReading: () => 'zhān',
  primaryReadings: () => ({ pinyin: 'zhān', added: 1 }),
  readingPopupData: () => ({ items: [{ reading: 'zhān', meaning: 'divine' }, { reading: 'zhàn', meaning: 'occupy' }], sourceItems: [] }),
}));
vi.mock('@/lib/vocabulary-meaning', () => ({ glyphLead: () => ({ more: 1, full: 'divine; observe' }), glyphMeaningsPopup: () => ({ items: [{ reading: 'zhān', meaning: 'divine; observe' }] }) }));
afterEach(() => { cleanup(); prefs.soundChartLinks = true; });

it.each(['readings', 'meanings'])('adds each exact sound link inside the existing bordered %s capsule without a caller-supplied origin', kind => {
  const { container } = render(kind === 'readings'
    ? <MoreReadingsBadge count={1} spoken="占" reading="zhān / zhàn"/>
    : <CharacterMeaningsBadge glyph="占" reading="zhān" meaning="divine; observe"/>);
  for (const reading of ['zhān', 'zhàn']) {
    const link = screen.getByLabelText(`Sound 占 ${reading}`);
    expect(link.closest('.catalog-detail-audio-group')).toContainElement(screen.getByRole('button', { name: `Listen to 占 ${reading}` }));
  }
  expect(container.querySelectorAll('.catalog-detail-audio-group')).toHaveLength(2);
});

it('keeps speakers but omits sound links when the shared preference is off', () => {
  prefs.soundChartLinks = false;
  render(<MoreReadingsBadge count={1} spoken="占" reading="zhān / zhàn"/>);
  expect(screen.queryByLabelText('Sound 占 zhān')).toBeNull();
  expect(screen.getByRole('button', { name: 'Listen to 占 zhān' })).toBeInTheDocument();
});

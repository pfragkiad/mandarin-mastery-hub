import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Word } from '@/lib/mandarin';
import { loadVocabularyRecords } from '@/lib/mandarin';
import { VocabularyRecord } from './vocabulary-record';

const state = vi.hoisted(() => ({ items: [] as Word[], ensure: vi.fn() }));
vi.mock('./workspace', () => ({ useWorkspace: () => ({ items: state.items, ensureVocabularyRecords: state.ensure }) }));
vi.mock('@/lib/mandarin', async original => ({ ...(await original<object>()), loadVocabularyRecords: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); state.items = []; });
const full: Word = { id: 'exact-record', hanzi: '中国', pinyin: 'zhōng guó', meaning: 'China', type: 'Noun', collection: 'Places', level: 'HSK 3.0 · 1', sentence: 'Recorded example', translation: 'Example', audio: { url: '/exact.mp3', source: 'Test', license: 'Test' } };
const descriptor: Word = { ...full, browseOnly: true, audio: null, sentence: '', translation: '' };

it('keeps Start/guest/small-card descriptors inert until their own complete record arrives', async () => {
  let release!: () => void;
  vi.mocked(loadVocabularyRecords).mockReturnValue(new Promise(resolve => { release = () => resolve([full]); }));
  state.items = [descriptor];
  const contents = vi.fn((word: Word | null) => <p>{word?.audio?.url} {word?.sentence}</p>);
  const tree = () => <VocabularyRecord word={descriptor}>{contents}</VocabularyRecord>;
  const view = render(tree());
  expect(contents).not.toHaveBeenCalled();
  expect(state.ensure).toHaveBeenCalledWith(['exact-record']);
  await act(async () => { state.items = [full]; release(); view.rerender(tree()); });
  expect(contents).toHaveBeenLastCalledWith(full);
  expect(screen.getByText('/exact.mp3 Recorded example')).toBeInTheDocument();
});

it('never requests another part for a full record or a source-only lesson caption', () => {
  const view = render(<VocabularyRecord word={full}>{word => <p>{word?.hanzi}</p>}</VocabularyRecord>);
  expect(screen.getByText('中国')).toBeInTheDocument();
  view.rerender(<VocabularyRecord word={null}>{() => <p>Lesson caption</p>}</VocabularyRecord>);
  expect(screen.getByText('Lesson caption')).toBeInTheDocument();
  expect(loadVocabularyRecords).not.toHaveBeenCalled();
});

it('offers a retry instead of presenting a failed descriptor as a complete record', async () => {
  vi.mocked(loadVocabularyRecords).mockRejectedValue(new Error('Unavailable part'));
  await act(async () => { render(<VocabularyRecord word={descriptor}>{() => <p>Full card</p>}</VocabularyRecord>); });
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  expect(screen.queryByText('Full card')).not.toBeInTheDocument();
});

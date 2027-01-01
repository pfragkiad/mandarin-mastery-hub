import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DraftFilterForm, FilterFormClearButton, PinyinSearchInput } from './filter-form';

afterEach(() => vi.unstubAllGlobals());

describe('Phone filter sheet', () => {
  it('does not calculate closed panel choices on unrelated updates', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const fields = vi.fn(() => <span>Choices</span>);
    const props = { grouped: true, applied: { q: '' }, active: false, count: 10, onApply: vi.fn(), onClear: () => ({ q: '' }), filterFields: fields };
    const { rerender } = render(<DraftFilterForm {...props}>{() => null}</DraftFilterForm>);
    rerender(<DraftFilterForm {...props}>{() => null}</DraftFilterForm>);
    expect(fields).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    expect(fields).toHaveBeenCalled();
  });
  it('drafts sheet filters until Apply and removes only the selected applied chip', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const apply = vi.fn();
    render(<DraftFilterForm applied={{ q: 'qi', strokes: '10' }} active count={881} resetLabel="Reset" onApply={apply} onClear={() => ({ q: '', strokes: '' })} chips={[{ label: '10 strokes', clear: { strokes: '' } }]} filterFields={({ draft, patch }) => <select aria-label="Strokes" value={draft.strokes} onChange={e => patch({ strokes: e.target.value })}><option value="10">10</option><option value="5">5</option></select>}>{({ draft }) => <input aria-label="Query" value={draft.q} readOnly/>}</DraftFilterForm>);
    fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
    fireEvent.change(screen.getByLabelText('Strokes'), { target: { value: '5' } });
    expect(apply).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: 'Reset' }).at(-1) as HTMLElement);
    expect(screen.getByLabelText('Strokes')).toHaveValue('10');
    expect(apply).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Strokes'), { target: { value: '5' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Apply' }).at(-1) as HTMLElement);
    await waitFor(() => expect(apply).toHaveBeenLastCalledWith({ q: 'qi', strokes: '5' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove 10 strokes filter' }));
    await waitFor(() => expect(apply).toHaveBeenLastCalledWith({ q: 'qi', strokes: '' }));
  });
});

describe('Phone search-box clear', () => {
  const phone = () => vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const fields = ({ draft, patch }: { draft: { strokes: string }; patch: (next: { strokes: string }) => void }) => <select aria-label="Strokes" value={draft.strokes} onChange={e => patch({ strokes: e.target.value })}><option value="">All</option><option value="10">10</option></select>;

  it('clears only the applied search text and keeps the other filters', async () => {
    phone();
    const apply = vi.fn();
    render(<DraftFilterForm searchKey="q" applied={{ q: 'wo', strokes: '10', py: 'pinyin' }} active count={268} onApply={apply} onClear={() => ({ q: '', strokes: '', py: '' })} filterFields={fields}>{({ draft, patch }) => <div className="search-field"><input aria-label="Query" value={draft.q} onChange={e => patch({ q: e.target.value })}/></div>}</DraftFilterForm>);
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(apply).toHaveBeenCalledExactlyOnceWith({ q: '', strokes: '10', py: 'pinyin' }));
    expect(screen.getByLabelText('Query')).toHaveValue('');
  });

  it('empties unapplied typing without applying anything, and hides when there is no text', () => {
    phone();
    const apply = vi.fn();
    render(<DraftFilterForm searchKey="q" applied={{ q: '', strokes: '' }} active={false} count={407} onApply={apply} onClear={() => ({ q: '', strokes: '' })} filterFields={fields}>{({ draft, patch }) => <div className="search-field"><input aria-label="Query" value={draft.q} onChange={e => patch({ q: e.target.value })}/></div>}</DraftFilterForm>);
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Query'), { target: { value: 'zh' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByLabelText('Query')).toHaveValue('');
    expect(apply).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  });
});

describe('Search mode toggle', () => {
  it('offers Apply for the Pinyin toggle only once there is search text', async () => {
    const apply = vi.fn();
    render(<DraftFilterForm searchKey="q" searchModeKey="py" applied={{ q: '', py: undefined as string | undefined }} active={false} count={103} onApply={apply} onClear={() => ({ q: '', py: undefined })}>{({ draft, patch }) => <><input aria-label="Query" value={draft.q} onChange={event => patch({ q: event.target.value })}/><button type="button" onClick={() => patch({ py: draft.py ? undefined : 'pinyin' })}>Pinyin</button></>}</DraftFilterForm>);
    fireEvent.click(screen.getByRole('button', { name: 'Pinyin' }));
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Query'), { target: { value: 'ma' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(apply).toHaveBeenCalledExactlyOnceWith({ q: 'ma', py: 'pinyin' }));
  });
});

describe('Explicit filter edits', () => {
  it('submits only changed drafts and restores the applied input after an edit is undone', async () => {
    const apply = vi.fn();
    render(<DraftFilterForm applied={{ q: '' }} active={false} count={103} onApply={apply} onClear={() => ({ q: '' })}>{({ draft, patch }) => <input aria-label="Query" value={draft.q} onChange={event => patch({ q: event.target.value })}/>}</DraftFilterForm>);
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'comp' } });
    expect(apply).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(apply).toHaveBeenCalledExactlyOnceWith({ q: 'comp' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
  });

  it('clears an active filter immediately and resets the draft', async () => {
    const clear = vi.fn(() => ({ q: '' }));
    const view = render(<DraftFilterForm applied={{ q: 'comp' }} active count={103} onApply={vi.fn()} onClear={clear}>{({ draft, patch }) => <input aria-label="Query" value={draft.q} onChange={event => patch({ q: event.target.value })}/>}</DraftFilterForm>);
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(clear).toHaveBeenCalledOnce());
    expect(screen.getByRole('textbox')).toHaveValue('');
    view.rerender(<DraftFilterForm applied={{ q: '' }} active={false} count={103} onApply={vi.fn()} onClear={clear}>{({ draft }) => <input aria-label="Query" value={draft.q} readOnly/>}</DraftFilterForm>);
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
  });

  it('does not rerender the results owner when typing', () => {
    const ownerRender = vi.fn();
    function Owner() {
      ownerRender();
      return <DraftFilterForm applied={{ q: '' }} active={false} count={103} onApply={vi.fn()} onClear={() => ({ q: '' })}>{({ draft, patch }) => <input aria-label="Query" value={draft.q} onChange={event => patch({ q: event.target.value })}/>}</DraftFilterForm>;
    }
    render(<Owner/>);
    ownerRender.mockClear();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'c' } });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'co' } });
    expect(ownerRender).not.toHaveBeenCalled();
  });
});
describe('Auto-applied filter edits (games)', () => {
  it('submits each draft edit immediately and never shows the Apply button', async () => {
    const apply = vi.fn();
    render(<DraftFilterForm applied={{ q: '' }} active={false} count={103} autoApply onApply={apply} onClear={() => ({ q: '' })}>{({ draft, patch }) => <input aria-label="Query" value={draft.q} onChange={event => patch({ q: event.target.value })}/>}</DraftFilterForm>);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'comp' } });
    await waitFor(() => expect(apply).toHaveBeenCalledExactlyOnceWith({ q: 'comp' }));
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    await waitFor(() => expect(apply).toHaveBeenCalledTimes(2));
    expect(apply).toHaveBeenLastCalledWith({ q: '' });
  });
  it('shows Clear only while a filter is active', async () => {
    render(<DraftFilterForm applied={{ q: '' }} active={false} count={103} autoApply onApply={vi.fn()} onClear={() => ({ q: '' })}>{({ draft, patch }) => <input aria-label="Query" value={draft.q} onChange={event => patch({ q: event.target.value })}/>}</DraftFilterForm>);
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });
});


describe('Explicit game filters', () => {
  it('collects all edits into one Apply submission', async () => {
    const apply = vi.fn();
    render(<DraftFilterForm applied={{ strokes: '', course: '' }} active={false} count={12} resetLabel="Reset" onApply={apply} onClear={() => ({ strokes: '', course: '' })}>{({ draft, patch }) => <><input aria-label="Range" value={draft.strokes} onChange={e => patch({ strokes: e.target.value })}/><input aria-label="Course" value={draft.course} onChange={e => patch({ course: e.target.value })}/></>}</DraftFilterForm>);
    fireEvent.change(screen.getByLabelText('Range'), { target: { value: '1-14' } });
    fireEvent.change(screen.getByLabelText('Course'), { target: { value: 'conversational-mandarin' } });
    expect(apply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(apply).toHaveBeenCalledExactlyOnceWith({ strokes: '1-14', course: 'conversational-mandarin' }));
  });
  it('Reset discards unapplied changes without altering the applied filter', () => {
    const apply = vi.fn();
    const clear = vi.fn(() => ({ strokes: '' }));
    render(<DraftFilterForm applied={{ strokes: '1-5' }} active count={12} resetLabel="Reset" onApply={apply} onClear={clear}>{({ draft, patch }) => <input aria-label="Range" value={draft.strokes} onChange={e => patch({ strokes: e.target.value })}/>}</DraftFilterForm>);
    fireEvent.change(screen.getByLabelText('Range'), { target: { value: '6-10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(clear).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Range')).toHaveValue('1-5');
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  });
  it('Reset restores an unfiltered draft without applying or clearing anything', () => {
    const apply = vi.fn();
    const clear = vi.fn(() => ({ strokes: '' }));
    render(<DraftFilterForm applied={{ strokes: '' }} active={false} count={12} resetLabel="Reset" onApply={apply} onClear={clear}>{({ draft, patch }) => <input aria-label="Range" value={draft.strokes} onChange={e => patch({ strokes: e.target.value })}/>}</DraftFilterForm>);
    fireEvent.change(screen.getByLabelText('Range'), { target: { value: '6-10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(clear).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Range')).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument();
  });
});


describe('Game Apply and Reset lifecycle', () => {
  it('hides Apply and Reset after submission while Clear filters remains', async () => {    const apply = vi.fn();
    const clear = vi.fn(() => ({ level: '' }));
    const view = render(<DraftFilterForm applied={{ level: '' }} active={false} count={3596} resetLabel="Reset" onApply={apply} onClear={clear}>{({ draft, patch }) => <input aria-label="Level" value={draft.level} onChange={e => patch({ level: e.target.value })}/>}</DraftFilterForm>);
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Level'), { target: { value: 'HSK 3.0 · 2,HSK 3.0 · 3' } });
    expect(apply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(apply).toHaveBeenCalledExactlyOnceWith({ level: 'HSK 3.0 · 2,HSK 3.0 · 3' }));
    view.rerender(<DraftFilterForm applied={{ level: 'HSK 3.0 · 2,HSK 3.0 · 3' }} active count={100} resetLabel="Reset" onApply={apply} onClear={clear}>{({ draft }) => <input aria-label="Level" value={draft.level} readOnly/>}</DraftFilterForm>);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(clear).toHaveBeenCalledOnce());
    expect(screen.getByLabelText('Level')).toHaveValue('');
  });
});

/** Grid libraries keep the clear-all in the action row instead of a section heading, but it
 *  must still read as a labelled action and sit beside Apply/Reset: a bare icon-only X far to
 *  the right was read as "close the panel" and looked unrelated to the filters it undid. */
describe('Grid action-row clear-all', () => {
  it('labels the clear-all, keeps it beside Reset and never renders an icon-only X', async () => {
    const apply = vi.fn();
    const clear = vi.fn(() => ({ level: '' }));
    const view = render(<DraftFilterForm applied={{ level: 'HSK 3.0 · 1' }} active count={10} resetLabel="Reset" onApply={apply} onClear={clear}>{({ draft, patch }) => <input aria-label="Level" value={draft.level} onChange={event => patch({ level: event.target.value })}/>}</DraftFilterForm>);
    const clearButton = screen.getByRole('button', { name: 'Clear filters' });
    expect(clearButton).toHaveTextContent('Clear filters');
    expect(clearButton.className).toContain('filter-clear-heading');
    expect(document.querySelector('.filter-submit .close-x')).toBeNull();
    fireEvent.change(screen.getByLabelText('Level'), { target: { value: 'HSK 3.0 · 2' } });
    const labels = [...document.querySelectorAll('.filter-submit button')].map(button => button.textContent);
    expect(labels).toEqual(['Apply', 'Reset', 'Clear filters']);
    fireEvent.click(clearButton);
    await waitFor(() => expect(clear).toHaveBeenCalledOnce());
    expect(apply).not.toHaveBeenCalled();
    view.rerender(<DraftFilterForm applied={{ level: '' }} active={false} count={10} resetLabel="Reset" onApply={apply} onClear={clear}>{({ draft }) => <input aria-label="Level" value={draft.level} readOnly/>}</DraftFilterForm>);
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });
});

/** A grid's remembered display switch (the Glyphs grid's "Secondary entries") belongs to the
 *  filters it narrows, so the page hands it to the form and it lands in the shared action row
 *  immediately before the labelled clear-all — on desktop and in the phone Filters sheet. */
describe('Filter action-row trailing control', () => {
  it('sits in the action row immediately before Clear filters', () => {
    render(<DraftFilterForm applied={{ level: 'HSK 3.0 · 1' }} active count={10} resetLabel="Reset" trailingActions={<button type="button">Secondary entries</button>} onApply={vi.fn()} onClear={() => ({ level: '' })}>{({ draft }) => <input aria-label="Level" value={draft.level} readOnly/>}</DraftFilterForm>);
    expect([...document.querySelectorAll('.filter-submit button')].map(button => button.textContent)).toEqual(['Secondary entries', 'Clear filters']);
  });

  it('sits before Clear filters in the phone Filters sheet too', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    render(<DraftFilterForm applied={{ level: 'HSK 3.0 · 1' }} active count={10} trailingActions={<button type="button">Secondary entries</button>} onApply={vi.fn()} onClear={() => ({ level: '' })} filterFields={({ draft }) => <input aria-label="Level" value={draft.level} readOnly/>}>{({ draft }) => <input aria-label="Query" value={draft.level} readOnly/>}</DraftFilterForm>);
    fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
    const labels = [...document.querySelectorAll('.library-sheet-actions button')].map(button => button.textContent);
    expect(labels[0]).toBe('Secondary entries');
    expect(labels).toContain('Clear filters');
  });
});

/** Games place the clear-all on the "Filters" heading line (clearPlacement="heading") while
 *  keeping the action row below permanently mounted to reserve space for Apply and Reset. */
describe('Game filter heading clear-all', () => {
  it('puts the labelled clear on the Filters line and keeps permanent space for Apply/Reset', () => {
    render(<DraftFilterForm applied={{ strokes: '1-5' }} active count={12} resetLabel="Reset" clearPlacement="heading" onApply={vi.fn()} onClear={() => ({ strokes: '' })}>{({ draft }) => <><FilterFormClearButton/><input aria-label="Range" value={draft.strokes} readOnly/></>}</DraftFilterForm>);
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
    expect(document.querySelector('.filter-submit')).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument();
  });

  it('shows Apply and Reset for a pending draft, then clears every applied filter from the heading while keeping the reserved row', async () => {
    const apply = vi.fn();
    const clear = vi.fn(() => ({ strokes: '' }));
    const view = render(<DraftFilterForm applied={{ strokes: '1-5' }} active count={12} resetLabel="Reset" clearPlacement="heading" onApply={apply} onClear={clear}>{({ draft, patch }) => <><FilterFormClearButton/><input aria-label="Range" value={draft.strokes} onChange={event => patch({ strokes: event.target.value })}/></>}</DraftFilterForm>);
    fireEvent.change(screen.getByLabelText('Range'), { target: { value: '6-10' } });
    expect(screen.getByRole('button', { name: 'Apply' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(clear).toHaveBeenCalledOnce());
    view.rerender(<DraftFilterForm applied={{ strokes: '' }} active={false} count={12} resetLabel="Reset" clearPlacement="heading" onApply={apply} onClear={clear}>{({ draft }) => <><FilterFormClearButton/><input aria-label="Range" value={draft.strokes} readOnly/></>}</DraftFilterForm>);
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    expect(document.querySelector('.filter-submit')).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument();
  });
});

describe('One contextual library Apply', () => {
  it('moves the one Apply between the search box and Filters without losing the shared draft', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const apply = vi.fn();
    render(<DraftFilterForm grouped searchKey="q" searchModeKey="py" applied={{ q: 'shi4', py: undefined as 'pinyin' | 'exact' | 'english' | undefined, strokes: '' }} active count={10} onApply={apply} onClear={() => ({ q: '', py: undefined, strokes: '' })} filterFields={({ draft, patch }) => <input aria-label="Stroke filter" value={draft.strokes} onChange={e => patch({ strokes: e.target.value })}/>}>
      {({ draft, patch }) => <PinyinSearchInput ariaLabel="Query" placeholder="Search" value={draft.q} onChange={q => patch({ q })} py={draft.py} onPyChange={py => patch({ py })}/>}
    </DraftFilterForm>);
    fireEvent.change(screen.getByRole('textbox', { name: 'Query' }), { target: { value: 'he1' } });
    expect(screen.getAllByRole('button', { name: 'Apply' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Apply' }).closest('.search-field')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Stroke filter' }), { target: { value: '12' } });
    expect(screen.getAllByRole('button', { name: 'Apply' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Apply' }).closest('.library-sheet-actions')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Close filters' }));
    expect(screen.getAllByRole('button', { name: 'Apply' })).toHaveLength(1);
    fireEvent.change(screen.getByRole('textbox', { name: 'Query' }), { target: { value: 'shi4' } });
    expect(screen.getByRole('button', { name: 'Apply' }).closest('.mobile-filter-actions')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(apply).toHaveBeenCalledWith({ q: 'shi4', py: undefined, strokes: '12' }));
  });
});


describe('Independent search clear', () => {
  it('keeps pending popover edits when clearing an applied search', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const apply = vi.fn();
    const props = { grouped: true, searchKey: 'q' as const, searchModeKey: 'py' as const, active: true, count: 10, onApply: apply, onClear: () => ({ q: 'shi4', py: 'exact' as const, strokes: '' }), filterFields: ({ draft, patch }: { draft: { strokes: string }; patch: (next: { strokes: string }) => void }) => <input aria-label="Stroke filter" value={draft.strokes} onChange={e => patch({ strokes: e.target.value })}/> };
    type ClearDraft = { q: string; py: 'pinyin' | 'exact' | 'english' | undefined; strokes: string };
    const children = ({ draft, patch }: { draft: ClearDraft; patch: (next: { q: string } | { py: 'pinyin' | 'exact' | 'english' | undefined }) => void }) => <PinyinSearchInput ariaLabel="Query" placeholder="Search" value={draft.q} onChange={q => patch({ q })} py={draft.py} onPyChange={py => patch({ py })}/>;
    const view = render(<DraftFilterForm<ClearDraft> {...props} applied={{ q: 'shi4', py: 'exact', strokes: '10' }}>{children}</DraftFilterForm>);
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.change(screen.getByLabelText('Stroke filter'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Close filters' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(apply).toHaveBeenCalledExactlyOnceWith({ q: '', py: 'exact', strokes: '10' }));
    view.rerender(<DraftFilterForm<ClearDraft> {...props} applied={{ q: '', py: 'exact', strokes: '10' }}>{children}</DraftFilterForm>);
    expect(screen.getByLabelText('Query')).toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    expect(screen.getByLabelText('Stroke filter')).toHaveValue('5');
  });
});


it('panel Reset discards drafts first, then clears applied filters while preserving applied search', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const clear = vi.fn(() => ({ q: 'shi4', strokes: '' }));
  render(<DraftFilterForm grouped searchKey="q" applied={{ q: 'shi4', strokes: '10' }} active count={10} onApply={vi.fn()} onClear={clear} filterFields={() => <span>Choices</span>}>
    {({ draft, patch }) => <input aria-label="Query" value={draft.q} onChange={e => patch({ q: e.target.value })}/>}
  </DraftFilterForm>);
  fireEvent.change(screen.getByLabelText('Query'), { target: { value: 'he1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(clear).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Query')).toHaveValue('shi4');
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(clear).toHaveBeenCalledOnce();
  expect(screen.getByLabelText('Query')).toHaveValue('shi4');
});

describe('Pinyin | EN switch with Hanzi override', () => {
  it('defaults to Auto, switches to Pinyin + Exact, and disables both when Hanzi is typed', () => {
    const onPyChange = vi.fn();
    const view = render(<PinyinSearchInput ariaLabel="Query" placeholder="Search" value="chi" onChange={vi.fn()} py={undefined} onPyChange={onPyChange}/>);
    expect(screen.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Pinyin' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: 'Exact' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(onPyChange).toHaveBeenLastCalledWith('english');

    fireEvent.click(screen.getByRole('button', { name: 'Pinyin' }));
    expect(onPyChange).toHaveBeenLastCalledWith('pinyin');

    view.rerender(<PinyinSearchInput ariaLabel="Query" placeholder="Search" value="chi" onChange={vi.fn()} py="pinyin" onPyChange={onPyChange}/>);
    expect(screen.getByRole('button', { name: 'Pinyin' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Exact' })).toBeInTheDocument();

    view.rerender(<PinyinSearchInput ariaLabel="Query" placeholder="Search" value="水" onChange={vi.fn()} py="pinyin" onPyChange={onPyChange}/>);
    expect(screen.getByRole('button', { name: 'Pinyin' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'EN' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Exact' })).not.toBeInTheDocument();
  });
});

it.each([[false, false, false], [false, true, true], [true, false, true]] as const)('Filters active=%s edited=%s gives the requested action states', (active, edited, resetEnabled) => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  render(<DraftFilterForm grouped applied={{ strokes: active ? '1-25' : '' }} active={active} count={10} onApply={vi.fn()} onClear={() => ({ strokes: '' })} filterFields={({ draft, patch }) => <input aria-label="Strokes" value={draft.strokes} onChange={e => patch({ strokes: e.target.value })}/>}>
    {() => null}
  </DraftFilterForm>);
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  if (edited) fireEvent.change(screen.getByLabelText('Strokes'), { target: { value: '1-25' } });
  expect(screen.getByRole('button', { name: 'Reset' }).hasAttribute('disabled')).toBe(!resetEnabled);
  expect(screen.getByRole('button', { name: 'Apply' }).hasAttribute('disabled')).toBe(!edited);
});

/** Sound chart's live exception reuses the same field in both filter shells. */
describe('Live Sound chart filters', () => {
  it.each([false, true])('applies typing and dropdown edits without Apply (small=%s)', small => {
    vi.stubGlobal('matchMedia', () => ({ matches: small, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const apply = vi.fn();
    render(<DraftFilterForm live embeddedSearch searchKey="q" applied={{ q: '', initial: '' }} active={false} count={2} onApply={apply} onClear={() => ({ q: '', initial: '' })} filterFields={({ draft, patch }) => <select aria-label="Initial" value={draft.initial} onChange={e => patch({ initial: e.target.value })}><option value="">All</option><option value="b">b</option></select>}>
      {({ draft, patch }) => <input aria-label="Syllable query" value={draft.q} onChange={e => patch({ q: e.target.value })}/>}
    </DraftFilterForm>);
    fireEvent.change(screen.getByLabelText('Syllable query'), { target: { value: 'ba' } });
    expect(apply).toHaveBeenLastCalledWith({ q: 'ba', initial: '' });
    if (small) fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.change(screen.getByLabelText('Initial'), { target: { value: 'b' } });
    expect(apply).toHaveBeenLastCalledWith({ q: 'ba', initial: 'b' });
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();
  });
});

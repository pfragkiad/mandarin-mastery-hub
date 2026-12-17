import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, Shuffle, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { buildSheetPages, maskSheetAnswer, selectSheetEntries, type SheetColumns, type SheetGroup, type SheetPage, type SheetTileSize } from '@/lib/collection-sheet';
import { PRACTICE_PAPER, type PracticePaper } from '@/lib/practice-layout';
import { type FaceView } from '@/lib/face-view';
import { FaceToggles } from './face-toggles';
import { WritingCellGuides } from './writing-cell-guides';
import { splitSenses, useSenseTrim } from './use-sense-trim';
import { FilterWideningToggle } from './filter-form';

/**
 * The Collections page's Print tab: a study sheet of the open collection for paper practice.
 *
 * Inputs: the collection `name`, its `groups` (one per record type, each entry already
 * reduced to hanzi, the primary reading and that reading's primary meaning), `loading` while
 * cards may still resolve, and `unmatched`, the count of saved items with no card to print.
 *
 * State kept here (nothing is saved, and the grid's own Hanzi/Pinyin/EN choice is untouched):
 * - `view`: which faces the practice sheet shows, with the same Hanzi · EN · pīn buttons as
 *   the grids; hidden Hanzi become guided writing squares, other hidden faces blank lines.
 * - `columns` (1–3 per page), `tileSize` (Small, Normal ×1.5 or Large ×2) and `paper`.
 *   Larger tiles use taller rows and fewer entries; accompanying text grows more gently.
 * - `dividers`: whether a thin line separates the entries.
 * - `title`: the heading text, starting as the collection's name; the owner may type
 *   another one or clear it to print no title. `nameDate` adds the handwriting sheet's
 *   Name/Date lines to the page header.
 * - `seed` and `limit`: Shuffle draws a new random order (null = the collection's own order)
 *   and "Entries to print" keeps only that many, so shuffle + a number is a random sample.
 *   Both sheets, the previews and the print share the same selection.
 * - `job`: which sheet is being sent to the printer right now.
 *
 * Two previews sit side by side: the practice sheet as chosen, and the solution, which always
 * shows every face on the same pages with the same numbers. Pinyin stays on one line and
 * meanings wrap to two lines for Small or four for Normal/Large within the fixed row,
 * keeping the two sheets aligned.
 *
 * Printing: the preview is only a sample (its first pages), so the full sheet is rendered
 * into a body-level portal just for the print and everything else is hidden by the
 * `collection-printing` body class, the same way the handwriting sheet prints.
 */
type Job = 'practice' | 'solution' | 'both';
const ALL: FaceView = { hanzi: true, pinyin: true, translations: true };
const PREVIEW_PAGES = 2;
const pagesLabel = (count: number) => `${count.toLocaleString('en-US')} ${count === 1 ? 'page' : 'pages'}`;

/** Fit only the printed presentation: drop trailing top-level semicolon senses using the
 * shared measured fitter, preserving the first sense and the source meaning unchanged. */
function SheetMeaning({ text, tileSize }: { text: string; tileSize: SheetTileSize }) {
  const ref = useRef<HTMLSpanElement>(null);
  const maxLines = tileSize === 1 ? 2 : 4;
  // Runs before the sense trim measures: every render starts again from full-size text.
  useLayoutEffect(() => { const element = ref.current; if (element) resetMeaningFit(element); });
  const meaning = useSenseTrim(ref, text, maxLines);
  // Trimming comes first. Only when a single sense is left and it still does not fit its
  // lines is the text scaled down (in steps, to SHEET_MEANING_MIN_FIT) so it shows whole.
  const lastSense = splitSenses(meaning).length < 2;
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !lastSense) return;
    shrinkMeaningToFit(element);
    if (typeof ResizeObserver === 'undefined') return;
    // A single sense never re-renders on a column resize, so re-fit it here.
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => { if (Math.abs(element.clientWidth - width) >= 0.5) { width = element.clientWidth; resetMeaningFit(element); shrinkMeaningToFit(element); } });
    observer.observe(element);
    return () => observer.disconnect();
  });
  return <span ref={ref} className="collection-sheet-meaning" style={{ ['--sheet-meaning-lines' as string]: maxLines }} title={text}>{meaning}</span>;
}

/** Smallest scale a translation shrinks to; past it the last line ends in an ellipsis again. */
const SHEET_MEANING_MIN_FIT = 0.6;
function resetMeaningFit(element: HTMLElement) {
  element.style.removeProperty('--sheet-meaning-fit');
  element.removeAttribute('data-shrunk');
}
/** Scales an overflowing translation down until it fits the height its lines had at full size.
 * While shrunk the line clamp is lifted (data-shrunk), so smaller text may use more lines. */
function shrinkMeaningToFit(element: HTMLElement) {
  if (element.scrollHeight <= element.clientHeight + 1) return;
  element.setAttribute('data-shrunk', '');
  for (let fit = 0.95; fit >= SHEET_MEANING_MIN_FIT - 0.001; fit -= 0.05) {
    element.style.setProperty('--sheet-meaning-fit', fit.toFixed(2));
    if (element.scrollHeight <= element.clientHeight + 1) return;
  }
  // Still too long at the smallest size: keep that size and let the clamp cut it.
  element.removeAttribute('data-shrunk');
}

/** A printed reading that never ends in an ellipsis: when it is wider than its column the
 * text is scaled down until the whole reading fits on its one line. The scale is a CSS
 * variable on the element (display-only), re-measured when the text, the tile size or the
 * column's width changes, in the previews and in the printed copy alike. */
function SheetPinyin({ text, tileSize }: { text: string; tileSize: SheetTileSize }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const fit = () => {
      // Measure at full size first; scrollWidth is the unshrunk reading, clientWidth the column.
      element.style.setProperty('--sheet-pinyin-fit', '1');
      const available = element.clientWidth, needed = element.scrollWidth;
      if (available > 0 && needed > available) element.style.setProperty('--sheet-pinyin-fit', String(Math.floor((available / needed) * 980) / 1000));
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    // The element fills its column, so its own width changes only when the column does.
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => { if (Math.abs(element.clientWidth - width) >= 0.5) { width = element.clientWidth; fit(); } });
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, tileSize]);
  return <span ref={ref} className="collection-sheet-pinyin">{text}</span>;
}

function SheetPages({ title, nameDate, dividers, pages, columns, tileSize, view, solution, paper, limit, exact }: { /** Heading text; empty prints no title. */ title: string; nameDate: boolean; dividers: boolean; pages: SheetPage[]; /** Tracks per page; a last page with fewer filled columns keeps the same widths. */ columns: SheetColumns; tileSize: SheetTileSize; view: FaceView; solution: boolean; paper: PracticePaper; limit?: number; /** True in the print portal: pages take the paper's real size. */ exact?: boolean }) {
  const size = PRACTICE_PAPER[paper];
  const shown = solution ? ALL : view;
  return <>{pages.slice(0, limit).map((page, index) => <article key={index} className="collection-sheet-page" style={{ aspectRatio: `${size.width} / ${size.height}`, ...(exact ? { width: `${size.width}mm`, height: `${size.height - 1}mm`, aspectRatio: 'auto' } : {}) }}>
    <div className="collection-sheet-body" style={{ ['--sheet-w' as string]: size.width, ['--sheet-tile-size' as string]: tileSize }}>
      <header className="collection-sheet-header"><h2>{title}</h2>{nameDate && <span className="collection-sheet-name-date"><span>Name: ____________________</span><span>Date: ______________</span></span>}<span>{solution ? 'Solution' : 'Practice sheet'}</span><span>Page {index + 1} / {pages.length}</span></header>
      <div className={`collection-sheet-columns${dividers ? '' : ' no-dividers'}`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {page.map((rows, column) => <div key={column} className="collection-sheet-column">
          {rows.map((row, at) => <div key={at} className="collection-sheet-row">
              <span className="collection-sheet-number">{row.number}</span>
              {/* One square per code point, including supplementary Hanzi. The same paper
                  guides remain when the chosen practice view hides the answer. */}
              <span className="collection-sheet-hanzi" lang="zh-CN">
                {Array.from(row.hanzi).map((glyph, index) => <svg key={index} className="writing-cell collection-sheet-cell" viewBox="0 0 100 100" role="img" aria-label={shown.hanzi ? `Model ${glyph}` : 'Blank writing box'}>
                  <WritingCellGuides diagonal/>
                  {shown.hanzi && <text className="writing-glyph writing-font-fallback" x="50" y="52" dy=".33em" textAnchor="middle" fontSize="78">{glyph}</text>}
                </svg>)}
              </span>
              <span className="collection-sheet-text">
                {shown.pinyin ? <SheetPinyin text={row.pinyin} tileSize={tileSize}/> : <span className="collection-sheet-pinyin-blanks" aria-label="Pinyin writing guides">
                  {/* Six letter-widths per character; separate round dots cannot join into
                      the browser's uneven dotted-border dashes in previews or on paper. */}
                  {Array.from(row.hanzi).map((_, index) => <svg key={index} className="collection-sheet-pinyin-blank" viewBox="0 0 60 12" aria-hidden="true">
                    {Array.from({ length: 12 }, (_, dot) => <circle key={dot} cx={2.5 + dot * 5} cy="11" r=".65" fill="currentColor"/>) }
                  </svg>)}
                </span>}
                {/* Remount on size changes so previously trimmed senses can return. */}
                {shown.translations ? <SheetMeaning key={tileSize} tileSize={tileSize} text={solution || shown.hanzi ? row.meaning : maskSheetAnswer(row.hanzi, row.meaning)}/> : <span className="collection-sheet-blank"/>}
              </span>
            </div>)}
        </div>)}
      </div>
    </div>
  </article>)}</>;
}

export function CollectionPrint({ name, groups, loading, unmatched }: { name: string; groups: readonly SheetGroup[]; loading: boolean; unmatched: number }) {
  // Translation only: the first practice form the owner asked for.
  const [view, setView] = useState<FaceView>({ hanzi: false, pinyin: false, translations: true });
  const [columns, setColumns] = useState<SheetColumns>(2);
  const [tileSize, setTileSize] = useState<SheetTileSize>(1.5);
  const [paper, setPaper] = useState<PracticePaper>('A4');
  const [job, setJob] = useState<Job | null>(null);
  const [dividers, setDividers] = useState(false);
  // null follows the collection's name (also when another collection is opened); a string is
  // the owner's own heading, and an empty one prints no title.
  const [customTitle, setCustomTitle] = useState<string | null>(null);
  const [nameDate, setNameDate] = useState(false);
  const [seed, setSeed] = useState<number | null>(null);
  const [limitText, setLimitText] = useState('');
  const title = (customTitle ?? name).trim();
  const total = groups.reduce((sum, group) => sum + group.entries.length, 0);
  const typedLimit = Number(limitText);
  const limit = limitText.trim() && Number.isInteger(typedLimit) && typedLimit > 0 && typedLimit < total ? typedLimit : null;
  const entries = useMemo(() => selectSheetEntries(groups, seed, limit), [groups, seed, limit]);
  const pages = useMemo(() => buildSheetPages([{ label: '', entries }], columns, paper, tileSize), [entries, columns, paper, tileSize]);

  // The full sheet exists only while a print is under way: mount it, let fonts and layout
  // settle, open the browser's print dialog, then take it away again.
  useEffect(() => {
    if (!job) return;
    let live = true;
    const previous = document.title;
    document.body.classList.add('collection-printing');
    document.title = `${title || name} – ${job === 'solution' ? 'solution' : 'practice sheet'}`;
    void (async () => {
      await document.fonts.ready;
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      if (live) window.print();
      if (live) setJob(null);
    })();
    return () => { live = false; document.body.classList.remove('collection-printing'); document.title = previous; };
  }, [job, name]);

  if (!total) return <p className="library-note">{loading ? 'Loading the cards…' : 'There are no cards to print in this collection yet.'}</p>;
  const size = PRACTICE_PAPER[paper];
  const more = pages.length - PREVIEW_PAGES;
  // With Hanzi, pinyin and translations all shown the practice sheet already is the answer
  // sheet, so the separate solution (its preview and both of its print buttons) is switched off.
  const noSolution = view.hanzi && view.pinyin && view.translations;
  const solutionOff = noSolution ? 'The sheet already shows every answer' : undefined;
  const preview = (solution: boolean) => <section className="collections-print-preview" aria-label={solution ? 'Solution preview' : 'Practice sheet preview'}>
    <h3 className="eyebrow">{solution ? 'SOLUTION' : 'PRACTICE SHEET'}</h3>
    <SheetPages title={title} nameDate={nameDate} dividers={dividers} pages={pages} columns={columns} tileSize={tileSize} view={view} solution={solution} paper={paper} limit={PREVIEW_PAGES}/>
    {more > 0 && <p className="library-note">+{pagesLabel(more)} more in the print.</p>}
  </section>;

  return <section className="collections-print" aria-label={`Print ${name}`}>
    <style>{`@media print { @page { size: ${paper}; margin: 0; } }`}</style>
    <div className="practice-options collections-print-options">
      <div className="collections-print-show"><span>Show on the practice sheet</span><FaceToggles view={view} onChange={setView} label="Show on the practice sheet" size="toolbar"/></div>
      <label>Columns per page
        <select value={columns} onChange={event => setColumns(Number(event.target.value) as SheetColumns)}>
          <option value="1">1 column</option><option value="2">2 columns</option><option value="3">3 columns</option>
        </select>
      </label>
      <label>Tile size
        <select value={tileSize} onChange={event => setTileSize(Number(event.target.value) as SheetTileSize)}>
          <option value="1">Small</option><option value="1.5">Normal (×1.5)</option><option value="2">Large (×2.0)</option>
        </select>
      </label>
      <label>Paper size
        <select value={paper} onChange={event => setPaper(event.target.value === 'Letter' ? 'Letter' : 'A4')}>
          <option value="A4">A4</option><option value="Letter">Letter</option>
        </select>
      </label>
      <label>Sheet title
        <input type="text" value={customTitle ?? name} placeholder="No title" maxLength={80} onChange={event => setCustomTitle(event.target.value)}/>
      </label>
      <div className="toggle">
        <Switch id="collection-sheet-name-date" checked={nameDate} onCheckedChange={setNameDate}/>
        <label htmlFor="collection-sheet-name-date">Name and date lines</label>
      </div>
      <div className="toggle">
        <Switch id="collection-sheet-dividers" checked={dividers} onCheckedChange={setDividers}/>
        <label htmlFor="collection-sheet-dividers">Dividing lines</label>
      </div>
      <label>Entries to print
        <span className="filter-field-row">
          <input aria-label="Entries to print" type="number" inputMode="numeric" min={1} max={total} step={1} value={limitText} placeholder={`All ${total.toLocaleString('en-US')}`} onChange={event => setLimitText(event.target.value)}/>
          <FilterWideningToggle active={!limitText.trim()} onToggle={() => setLimitText(limitText.trim() ? '' : '1')} label="All" title="Print all entries"/>
        </span>
      </label>
      <div className="collections-print-order">
        {/* Math.random only ever runs in this click, never while rendering. */}
        <Button variant="outline" onClick={() => setSeed(Math.floor(Math.random() * 4294967296))} title={limit ? 'Pick another random set of entries' : 'Put the entries in a new random order'}><Shuffle aria-hidden="true"/>Shuffle</Button>
        {seed !== null && <Button variant="outline" onClick={() => setSeed(null)} title="Go back to the collection's own order"><Undo2 aria-hidden="true"/>Collection order</Button>}
      </div>
      <div className="collections-print-actions">
        <Button disabled={job !== null} onClick={() => setJob('practice')}><Printer aria-hidden="true"/>Print practice sheet</Button>
        <Button variant="outline" disabled={job !== null || noSolution} title={solutionOff} onClick={() => setJob('solution')}><Printer aria-hidden="true"/>Print solution</Button>
        <Button variant="outline" disabled={job !== null || noSolution} title={solutionOff} onClick={() => setJob('both')}><Printer aria-hidden="true"/>Print both</Button>
      </div>
    </div>
    <p className="library-source-note">{entries.length < total ? `${entries.length.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} cards` : `${total.toLocaleString('en-US')} ${total === 1 ? 'card' : 'cards'}`}{seed !== null ? entries.length < total ? ', picked at random' : ', shuffled' : entries.length < total ? ', the first in order' : ''} · {pagesLabel(pages.length)} per sheet on {paper} · primary reading and its first meaning, up to two lines · print at 100% without headers or footers{unmatched ? ` · ${unmatched.toLocaleString('en-US')} saved ${unmatched === 1 ? 'item has' : 'items have'} no card and ${unmatched === 1 ? 'is' : 'are'} left out` : ''}</p>
    <div className="collections-print-previews">{preview(false)}{!noSolution && preview(true)}</div>
    {job && createPortal(<div className="collection-print-root" style={{ width: `${size.width}mm` }}>
      {job !== 'solution' && <SheetPages title={title} nameDate={nameDate} dividers={dividers} pages={pages} columns={columns} tileSize={tileSize} view={view} solution={false} paper={paper} exact/>}
      {job !== 'practice' && <SheetPages title={title} nameDate={nameDate} dividers={dividers} pages={pages} columns={columns} tileSize={tileSize} view={view} solution paper={paper} exact/>}
    </div>, document.body)}
  </section>;
}

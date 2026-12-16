import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { trimTranslationPeriod } from './meaning-text';
import { primaryReading } from '@/lib/catalog-store';
import { exactReadingLead, glyphLead } from '@/lib/vocabulary-meaning';
import { leadingSense } from '@/lib/translation-senses';
import { Download, Printer } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { buildPracticePages, PRACTICE_CELLS_PER_ROW, PRACTICE_PAPER, type PracticePaper, type PracticeBlock, type PracticeToken } from '@/lib/practice-layout';
import { loadStrokeGeometry } from '@/lib/character-enrichment';
import { preparePracticePdf, downloadPracticePdf } from './practice-sheet-pdf';

type StrokeModel = { strokes: string[] } | null;

// Stroke outlines come from the same Hanzi Writer data the on-screen writer uses.
function useStrokeModels(tokens: PracticeToken[], outlines?: Record<string, StrokeModel>) {
  const key = [...new Set(tokens.map(t => t.text))].join('');
  const [state, setState] = useState<{ key: string; assets: Record<string, StrokeModel>; loading: boolean }>({ key: '', assets: {}, loading: true });
  useEffect(() => {
    let active = true;
    const assets: Record<string, StrokeModel> = {};
    const glyphs = Array.from(key).filter(g => { if (outlines?.[g]) { assets[g] = outlines[g]; return false; } return true; });
    setState({ key, assets: {}, loading: true });
    void Promise.all(glyphs.map(async glyph => {
      try {
        // Shared loader: Hanzi Writer Data, or a reviewed supplementary outline (e.g. ⺿).
        const { data } = await loadStrokeGeometry(glyph);
        assets[glyph] = { strokes: data.strokes };
      } catch { assets[glyph] = null; }
    })).then(() => { if (active) setState({ key, assets, loading: false }); });
    return () => { active = false; };
  }, [key, outlines]);
  return { assets: state.key === key ? state.assets : {}, loading: state.key !== key || state.loading };
}

function WritingCell({ token, kind, diagonal, assets, completedStrokes }: { token?: PracticeToken | undefined; kind: 'model' | 'trace' | 'blank'; diagonal: boolean; assets: Record<string, StrokeModel>; completedStrokes?: number }) {
  const model = token ? assets[token.text] : null;
  const glyph = kind === 'blank' ? '' : (token?.text ?? '');
  return (
    <svg className={`writing-cell ${kind}`} viewBox="0 0 100 100" role="img" aria-label={completedStrokes !== undefined ? `${glyph}: ${completedStrokes} of ${model?.strokes.length ?? 0} strokes` : kind === 'blank' ? 'Blank writing box' : `${kind === 'trace' ? 'Trace' : 'Model'} ${glyph}`}>
      <rect x=".6" y=".6" width="98.8" height="98.8" fill="none" stroke="currentColor" strokeWidth="1.2" className="cell-frame" />
      <path d="M50 1 V99 M1 50 H99" fill="none" stroke="currentColor" strokeWidth=".8" strokeDasharray="3 3" className="cell-cross" />
      {diagonal && <path d="M1 1 L99 99 M99 1 L1 99" fill="none" stroke="currentColor" strokeWidth=".65" strokeDasharray="3 3" className="cell-diagonal" />}
      {glyph && (model ? (
        <g className="writing-glyph" transform="translate(5,84.1015625) scale(.087890625,-.087890625)">
          {model.strokes.slice(0, completedStrokes).map((path, i) => <path d={path} key={i} />)}
        </g>
      ) : (
        <text className="writing-glyph writing-font-fallback" x="50" y="52" dy=".33em" textAnchor="middle" fontSize="78" lang="zh-CN">{glyph}</text>
      ))}
    </svg>
  );
}

/** Half-size models accumulate one recorded stroke per box, never a full glyph
 * in the first box. Missing outlines produce no sequence rather than font guesses. */
function CumulativeStrokeRow({ token, diagonal, assets }: { token: PracticeToken; diagonal: boolean; assets: Record<string, StrokeModel> }) {
  const model = assets[token.text];
  if (!model?.strokes.length) return null;
  return <div className="cumulative-stroke-row" aria-label={`Cumulative strokes for ${token.text}`}>
    {model.strokes.map((_, i) => <WritingCell key={i} token={token} kind="model" diagonal={diagonal} assets={assets} completedStrokes={i + 1}/>)}
  </div>;
}

function PracticeRows({ block, diagonal, pinyin, assets, singleCharacter, cumulative }: { block: PracticeBlock; diagonal: boolean; pinyin: boolean; assets: Record<string, StrokeModel>; singleCharacter: boolean; cumulative: boolean }) {
  if (block.kind === 'character')
    return (
      <div className="character-practice-block">
        {!singleCharacter && <div className="practice-row-label">
          <span lang="zh-CN" className="practice-row-glyph">{block.token.text}</span>
          {pinyin && block.token.pinyin && <span className="pinyin">{block.token.pinyin}</span>}
        </div>}
        {cumulative && !singleCharacter && <CumulativeStrokeRow token={block.token} diagonal={diagonal} assets={assets}/>}
        <div>
          {Array.from({ length: block.rows }, (_, r) => {
            // Graduated difficulty: model first, then tracing, then copying, last rows from memory.
            const traceCells = r === 0 ? 2 : r < Math.ceil(block.rows / 2) ? 2 : 0;
            return (
              <div className="writing-row" key={r}>
                {Array.from({ length: PRACTICE_CELLS_PER_ROW }, (_, i) => (
                  <WritingCell key={i} token={block.token} kind={r === 0 && i === 0 ? 'model' : i < (r === 0 ? 3 : traceCells) ? 'trace' : 'blank'} diagonal={diagonal} assets={assets} />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  return (
    <div className="whole-text-block">
      <h3>Write the whole text{block.segments > 1 ? ` — part ${block.segment} of ${block.segments}` : ''}</h3>
      <p className="whole-text-reference">
        {block.tokens.map((t, i) => <span key={i} className="whole-text-token"><span lang="zh-CN">{t.text}</span>{pinyin && t.pinyin && <span className="pinyin">{t.pinyin}</span>}</span>)}
      </p>
      <p className="practice-instruction">Trace once, then copy into the blank rows. Try the last row from memory.</p>
      {Array.from({ length: 3 }, (_, r) => (
        <div className="writing-row whole-text-row" key={r}>
          {Array.from({ length: PRACTICE_CELLS_PER_ROW }, (_, i) => (
            <WritingCell key={i} token={block.tokens[i]} kind={r === 0 && block.tokens[i] ? 'trace' : 'blank'} diagonal={diagonal} assets={assets} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** "Print sheet": the printable handwriting sheet is an action on the record. It sits at the
 *  end of the Trace | Recall row (via PracticeRowActions), with its label hidden by CSS when
 *  that row gets narrow. `disabled` is reserved for a record with nothing to print (a stroke
 *  with no recorded brush outline), never a guess. */
export function PracticePrintButton({ onPrint, disabled = false }: { onPrint: () => void; disabled?: boolean }) {
  return <Button variant="outline" size="sm" className="practice-print-action" disabled={disabled} onClick={onPrint} aria-label="Print sheet" title={disabled ? 'Nothing to print yet — no brush outline is recorded for this stroke' : 'Print a handwriting sheet to practise on paper'}><Printer aria-hidden="true"/><span className="practice-row-action-label">Print sheet</span></Button>;
}

/** Footer action row of a Practice window (Details link, Web search), in the shared detail
 *  action row with its divider. Renders nothing when there is no action to show. */
export function PracticeFooterRow({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <div className="detail-reference-row">
    <div className="word-detail-actions practice-footer-actions">{children}</div>
  </div>;
}

/** Printable A4 handwriting sheet for a character, word or phrase.
 *  Inputs: the text with its optional reading/meaning, optional ready stroke outlines, and
 *  `onClose`, which returns to the card that opened it. State: sheet options (rows, guides,
 *  pinyin, meaning) and the printing flag, all local and never saved.
 *  It is a popup form in the License-information style (title, one description line, built-in
 *  X) stacked on the calling card. It must be a real nested Dialog: the detail card is a modal
 *  Dialog, so a plain portal beside it receives no clicks. Printing hides everything except
 *  this window (body.practice-printing rules in styles.css). */
export function PracticeSheet({ text, pinyin: recordedPinyin, meaning: recordedMeaning, kind = 'Characters', onClose, outlines }: { text: string; pinyin?: string | undefined; meaning?: string | undefined; kind?: string; onClose: () => void; outlines?: Record<string, StrokeModel> | undefined }) {
  // Paper has one reading/meaning, not the character-wide definition. Exact vocabulary
  // entries and component-owned text stay independent of same-glyph character readings.
  const character = /^Characters?$/.test(kind) && Array.from(text).length === 1;
  const pinyin = character ? primaryReading(text) ?? recordedPinyin?.split('/')[0]?.trim() : recordedPinyin;
  const meaning = recordedMeaning ? character
    ? exactReadingLead(text, pinyin ?? '', recordedMeaning).lead
    : /^(?:Components?|Radicals?)$/.test(kind)
      ? glyphLead(kind, text, pinyin ?? '', recordedMeaning).lead
      : leadingSense(recordedMeaning).lead : undefined;
  const readings = pinyin?.trim().split(/\s+/) ?? [];
  const tokens = useMemo<PracticeToken[]>(() => {
    const glyphs = Array.from(text).filter(ch => /[㐀-鿿豈-﫿\u31C0-\u31EF]/.test(ch));
    return glyphs.map((ch, i) => ({ text: ch, pinyin: readings.length === glyphs.length ? readings[i] : undefined }));
  }, [text, pinyin]); // eslint-disable-line react-hooks/exhaustive-deps
  const [rows, setRows] = useState<1 | 2>(1);
  const [diagonal, setDiagonal] = useState(true);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [showCumulative, setShowCumulative] = useState(true);
  const [printing, setPrinting] = useState(false);
  const [paper, setPaper] = useState<PracticePaper>('A4');
  const preview = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<{ key: string; blob: Blob } | null>(null);
  const [pdfError, setPdfError] = useState('');
  const [pdfAttempt, setPdfAttempt] = useState(0);
  const models = useStrokeModels(tokens, outlines);
  const pages = useMemo(() => buildPracticePages(tokens, rows, showCumulative
    ? Object.fromEntries(Object.entries(models.assets).map(([glyph, model]) => [glyph, model?.strokes.length ?? 0]))
    : {}, paper), [tokens, rows, showCumulative, models.assets, paper]);
  const pdfKey = JSON.stringify([text, pinyin, meaning, paper, rows, diagonal, showPinyin, showMeaning, showCumulative, models.loading]);
  const readyPdf = pdf?.key === pdfKey ? pdf.blob : null;
  // Prepare before the click so Download remains a direct user gesture on phones.
  useEffect(() => {
    if (models.loading || !preview.current) return;
    let live = true;
    setPdfError('');
    void preparePracticePdf(preview.current, paper).then(blob => {
      if (live) setPdf({ key: pdfKey, blob });
    }, () => { if (live) setPdfError('The PDF could not be prepared. Try again, or use Print to save as PDF.'); });
    return () => { live = false; };
  }, [pdfKey, pdfAttempt, paper, models.loading]);
  const singleCharacter = new Set(tokens.map(t => t.text)).size === 1;
  useEffect(() => {
    document.body.classList.add('practice-printing');
    const previous = document.title;
    document.title = 'Mandarin handwriting practice';
    return () => {
      document.body.classList.remove('practice-printing');
      document.title = previous;
    };
  }, []);
  const print = async () => {
    setPrinting(true);
    try {
      await document.fonts.ready;
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      window.print();
    } finally { setPrinting(false); }
  };
  const fallback = Object.values(models.assets).some(asset => asset === null);
  const size = PRACTICE_PAPER[paper];
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    {/* Explicit dismissal only (X or Escape), like the detail cards underneath. */}
    <DialogContent className="practice-sheet-root" onInteractOutside={event => event.preventDefault()}>
      <DialogTitle className="no-print">Handwriting practice sheet</DialogTitle>
      <style>{`@media print { @page { size: ${paper}; margin: 0; } body.practice-printing .practice-page { width: ${size.width}mm; height: ${size.height - 1}mm; } }`}</style>
      <DialogDescription className="no-print">{pages.length} {paper} {pages.length === 1 ? 'page' : 'pages'} · Print at 100%, without headers or footers, or download a PDF.</DialogDescription>
      <div className="practice-preview-controls no-print">
        <div className="practice-options">
          <label>Paper size
            <select value={paper} onChange={e => setPaper(e.target.value === 'Letter' ? 'Letter' : 'A4')}>
              <option value="A4">A4</option><option value="Letter">Letter</option>
            </select>
          </label>
          {!singleCharacter && (
            <label>
              Rows per character
              <select value={rows} onChange={e => setRows(Number(e.target.value) as 1 | 2)}>
                <option value="1">1 row</option>
                <option value="2">2 rows</option>
              </select>
            </label>
          )}
          <label>
            Writing guides
            <select value={diagonal ? 'diagonal' : 'cross'} onChange={e => setDiagonal(e.target.value === 'diagonal')}>
              <option value="diagonal">米字格 · cross + diagonals</option>
              <option value="cross">田字格 · cross</option>
            </select>
          </label>
          <div className="toggle">
            <Switch id="sheet-pinyin" checked={showPinyin} onCheckedChange={setShowPinyin} />
            <label htmlFor="sheet-pinyin">Include pinyin</label>
          </div>
          <div className="toggle">
            <Switch id="sheet-meaning" checked={showMeaning} onCheckedChange={setShowMeaning} />
            <label htmlFor="sheet-meaning">Include meaning</label>
          </div>
          <div className="toggle">
            <Switch id="sheet-cumulative" checked={showCumulative} onCheckedChange={setShowCumulative} />
            <label htmlFor="sheet-cumulative">Include stroke steps</label>
          </div>
          <Button className="practice-preview-print" onClick={() => void print()} disabled={models.loading || printing}>
            <Printer />{models.loading ? 'Preparing models…' : printing ? 'Opening print dialog…' : 'Print practice sheet'}
          </Button>
          <Button className="practice-preview-download" variant="outline" disabled={!readyPdf} onClick={() => {
            if (readyPdf) void downloadPracticePdf(readyPdf, `mandarin-practice-${text}-${paper}.pdf`).catch(() => setPdfError('The PDF could not be downloaded. Try again, or use Print.'));
          }}><Download/>{readyPdf ? 'Download PDF' : 'Preparing PDF…'}</Button>
        </div>
        {pdfError && <p role="alert">{pdfError} <Button variant="link" onClick={() => { setPdf(null); setPdfAttempt(value => value + 1); }}>Try again</Button></p>}
        {fallback && <p className="muted text-sm">Some stroke outlines are unavailable; those models use your reading font instead.</p>}
      </div>
      <div ref={preview} className="practice-pages" aria-label="Practice sheet preview" aria-busy={models.loading}>
        {pages.map((page, i) => (
          <article className="practice-page" style={{ aspectRatio: `${size.width} / ${size.height}` }} key={i}>
            <header className="practice-paper-header">
              <div className="practice-paper-heading">
                <h2>Mandarin handwriting practice</h2>
                <div className="practice-name-date">
                  <span>Name: ____________________</span>
                  <span>Date: ______________</span>
                </div>
                {pages.length > 1 && <span>Page {i + 1} / {pages.length}</span>}
              </div>
              <div className="practice-reference">
                <span lang="zh-CN">{text}</span>
                {showPinyin && pinyin && <span className="pinyin">{pinyin}</span>}
              </div>
              {/* Paper-only text: dictionary references must never mount audio controls. */}
              {showMeaning && meaning && <p className="practice-translation">{trimTranslationPeriod(meaning)}</p>}
              {showCumulative && singleCharacter && tokens[0] && <CumulativeStrokeRow token={tokens[0]} diagonal={diagonal} assets={models.assets}/>}
              {!singleCharacter && <p className="practice-instruction">Read the model. Trace the light characters. Write in the empty squares.</p>}
            </header>
            <div className="practice-blocks">
              {page.blocks.map((block, j) => <PracticeRows key={j} block={block} diagonal={diagonal} pinyin={showPinyin} assets={models.assets} singleCharacter={singleCharacter} cumulative={showCumulative} />)}
            </div>
          </article>
        ))}
      </div>
    </DialogContent>
  </Dialog>;
}

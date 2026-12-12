import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { MeaningText } from './meaning-text';
import { Printer } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { buildPracticePages, PRACTICE_CELLS_PER_ROW, type PracticeBlock, type PracticeToken } from '@/lib/practice-layout';
import { loadStrokeGeometry } from '@/lib/character-enrichment';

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

function WritingCell({ token, kind, diagonal, assets }: { token?: PracticeToken | undefined; kind: 'model' | 'trace' | 'blank'; diagonal: boolean; assets: Record<string, StrokeModel> }) {
  const model = token ? assets[token.text] : null;
  const glyph = kind === 'blank' ? '' : (token?.text ?? '');
  return (
    <svg className={`writing-cell ${kind}`} viewBox="0 0 100 100" role="img" aria-label={kind === 'blank' ? 'Blank writing box' : `${kind === 'trace' ? 'Trace' : 'Model'} ${glyph}`}>
      <rect x=".6" y=".6" width="98.8" height="98.8" fill="none" stroke="currentColor" strokeWidth="1.2" className="cell-frame" />
      <path d="M50 1 V99 M1 50 H99" fill="none" stroke="currentColor" strokeWidth=".8" strokeDasharray="3 3" className="cell-cross" />
      {diagonal && <path d="M1 1 L99 99 M99 1 L1 99" fill="none" stroke="currentColor" strokeWidth=".65" strokeDasharray="3 3" className="cell-diagonal" />}
      {glyph && (model ? (
        <g className="writing-glyph" transform="translate(5,84.1015625) scale(.087890625,-.087890625)">
          {model.strokes.map((path, i) => <path d={path} key={i} />)}
        </g>
      ) : (
        <text className="writing-glyph writing-font-fallback" x="50" y="52" dy=".33em" textAnchor="middle" fontSize="78" lang="zh-CN">{glyph}</text>
      ))}
    </svg>
  );
}

function PracticeRows({ block, diagonal, pinyin, assets, singleCharacter }: { block: PracticeBlock; diagonal: boolean; pinyin: boolean; assets: Record<string, StrokeModel>; singleCharacter: boolean }) {
  if (block.kind === 'character')
    return (
      <div className="character-practice-block">
        {!singleCharacter && <div className="practice-row-label">
          <span lang="zh-CN" className="practice-row-glyph">{block.token.text}</span>
          {pinyin && block.token.pinyin && <span className="pinyin">{block.token.pinyin}</span>}
        </div>}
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

/** Footer action row of a Practice window: the printable handwriting sheet is an action on the
 *  record, so it sits at the bottom of the practice card in the shared detail action row
 *  (.detail-reference-row > .word-detail-actions) with the same horizontal divider above it as
 *  every other detail card. `disabled` is reserved for a record with nothing to print (a stroke
 *  with no recorded brush outline), never a guess. */
export function PracticePrintAction({ onPrint, disabled = false, children }: { onPrint: () => void; disabled?: boolean; children?: ReactNode }) {
  return <div className="detail-reference-row">
    <div className="word-detail-actions practice-footer-actions">
      <Button variant="outline" size="sm" className="practice-print-action" disabled={disabled} onClick={onPrint} title={disabled ? 'Nothing to print yet — no brush outline is recorded for this stroke' : 'Print a handwriting sheet to practise on paper'}><Printer aria-hidden="true"/>Print sheet</Button>
      {children}
    </div>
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
export function PracticeSheet({ text, pinyin, meaning, onClose, outlines }: { text: string; pinyin?: string | undefined; meaning?: string | undefined; onClose: () => void; outlines?: Record<string, StrokeModel> | undefined }) {
  const readings = pinyin?.trim().split(/\s+/) ?? [];
  const tokens = useMemo<PracticeToken[]>(() => {
    const glyphs = Array.from(text).filter(ch => /[㐀-鿿豈-﫿\u31C0-\u31EF]/.test(ch));
    return glyphs.map((ch, i) => ({ text: ch, pinyin: readings.length === glyphs.length ? readings[i] : undefined }));
  }, [text, pinyin]); // eslint-disable-line react-hooks/exhaustive-deps
  const [rows, setRows] = useState<1 | 2>(1);
  const [diagonal, setDiagonal] = useState(true);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [printing, setPrinting] = useState(false);
  const models = useStrokeModels(tokens, outlines);
  const pages = useMemo(() => buildPracticePages(tokens, rows), [tokens, rows]);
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
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    {/* Explicit dismissal only (X or Escape), like the detail cards underneath. */}
    <DialogContent className="practice-sheet-root" onInteractOutside={event => event.preventDefault()}>
      <DialogTitle className="no-print">Handwriting practice sheet</DialogTitle>
      <DialogDescription className="no-print">{pages.length} A4 {pages.length === 1 ? 'page' : 'pages'} · Print at 100%, without headers or footers. You can also save it as a PDF.</DialogDescription>
      <div className="practice-preview-controls no-print">
        <div className="practice-options">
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
          <Button className="practice-preview-print" onClick={() => void print()} disabled={models.loading || printing}>
            <Printer />{models.loading ? 'Preparing models…' : printing ? 'Opening print dialog…' : 'Print practice sheet'}
          </Button>
        </div>
        {fallback && <p className="muted text-sm">Some stroke outlines are unavailable; those models use your reading font instead.</p>}
      </div>
      <div className="practice-pages" aria-label="Practice sheet preview" aria-busy={models.loading}>
        {pages.map((page, i) => (
          <article className="practice-page" key={i}>
            <header className="practice-paper-header">
              <div className="practice-paper-heading">
                <h2>Mandarin handwriting practice</h2>
                <span>Page {i + 1} / {pages.length}</span>
              </div>
              <div className="practice-name-date">
                <span>Name: ____________________</span>
                <span>Date: ______________</span>
              </div>
              <div className="practice-reference">
                <span lang="zh-CN">{text}</span>
                {showPinyin && pinyin && <span className="pinyin">{pinyin}</span>}
              </div>
              {showMeaning && meaning && <p className="practice-translation"><MeaningText text={meaning}/></p>}
              <p className="practice-instruction">{singleCharacter ? 'Read the model. Trace the light characters, copy them, then write the last rows from memory.' : 'Read the model. Trace the light characters. Write in the empty squares.'}</p>
            </header>
            <div className="practice-blocks">
              {page.blocks.map((block, j) => <PracticeRows key={j} block={block} diagonal={diagonal} pinyin={showPinyin} assets={models.assets} singleCharacter={singleCharacter} />)}
            </div>
            <footer className="practice-paper-footer">
              <p>Stroke outlines: Hanzi Writer Data / Make Me a Hanzi — Arphic Public License.</p>
            </footer>
          </article>
        ))}
      </div>
    </DialogContent>
  </Dialog>;
}

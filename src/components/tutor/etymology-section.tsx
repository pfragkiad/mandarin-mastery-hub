import { WiktionaryGlyphNotes } from './glyph-notes';
import { hasGlyphNotes, loadGlyphNotesIndex, softRedirectTarget, type GlyphNotesIndex } from '@/lib/glyph-notes';
import { TileStampHint } from './tile-stamp-hint';
import { Fragment, useEffect, useId, useState } from 'react';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { requestDetailTab } from '@/lib/detail-tab-memory';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ChevronDown, TriangleAlert } from 'lucide-react';
import { EtymologyIcon } from './etymology-icon';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { CardSourceAction, CardSourceUnavailable, type CardSourceDestination } from './record-card-footer';
import { HintBody, SourceInfo } from './source-info';
import { HowellEntry, HowellKeyInfo } from './howell-entry';
import { useWorkspace } from './workspace';
import { HintChar, HintGlyphs, LessonHintsProvider, useLessonHints } from './lesson-hints';
import { SentenceHints } from './sentence-section';
import { glyphScript, libraryDestination } from '@/lib/character-library';
import { openDetailsHint } from '@/lib/tile-hints';
import { etymologyNoteText, hasAnyOwnEtymologyText, inheritableCounterpart, loadEtymologyIndex, resolveDisplayEtymology, resolveEtymology, resolveSourceHeadword, type EtymologyEntry, type EtymologyIndex, type EtymologyRequest, type EtymologyView, type InheritableRelatedForm, type RelatedForm } from '@/lib/etymology';

/**
 * Etymology tab content of a glyph detail card (Characters, Components, Radicals and radical
 * forms), shown inside the record card's drawer (StrokeGuide, writing-practice.tsx).
 * - useEtymologyView(request, enabled): resolves the EtymologyView (lib/etymology.ts) only while
 *   `enabled` (the drawer is open), so a collapsed drawer downloads nothing. `undefined` = not
 *   resolved yet; `null` = no entry, or any identity/integrity check failed (fail closed).
 * - etymologyHasContent(view): the owner's rule — only source text or a record to link counts;
 *   the tab hides when the resolved view has neither.
 * - EtymologyPanel: the tab body. Sources are credited in License information, not in a tab (i).
 * Display rules follow public/data/etymology/README.md: source text is never altered or spoken
 * (Howell's note is only laid out from its own notation, see howell-entry.tsx, with its hanzi as
 * exact-form tiles), each entry keeps its own attribution, and components and radicals only
 * link to the standalone character. Shuowen English is a source-bound, unreviewed AI draft;
 * the original Chinese stays behind the remembered Advanced disclosure.
 */
const SOURCE_LABEL: Record<EtymologyEntry['sourceId'], { name: string; kind: string }> = {
  howell: { name: 'Lawrence J. Howell', kind: 'author interpretation' },
  shuowen: { name: 'Shuowen Jiezi 說文解字', kind: 'historical dictionary · Classical Chinese' },
};

// The original Chinese starts folded; opening it once is
// remembered on this device, read after mount so server and first client render agree.
const CLASSICAL_OPEN_KEY = 'tutor.etymology.classicalOpen';
function useClassicalOpen(): [boolean, () => void] {
  const [open, setOpen] = useState(false);
  useEffect(() => { try { setOpen(localStorage.getItem(CLASSICAL_OPEN_KEY) === '1'); } catch { /* storage unavailable */ } }, []);
  const toggle = () => setOpen(prev => { try { localStorage.setItem(CLASSICAL_OPEN_KEY, prev ? '0' : '1'); } catch { /* ignore */ } return !prev; });
  return [open, toggle];
}

/** Howell's note: its own source header, then the structured layout (howell-entry.tsx). */
function HowellBlock({ entry, glyph }: { entry: EtymologyEntry; glyph: string }) {
  return <div className="etymology-entry etymology-entry-howell">
    <div className="etymology-entry-head">
      <span className="etymology-source-name">{SOURCE_LABEL.howell.name}</span>
      <span className="etymology-source-kind">{SOURCE_LABEL.howell.kind}</span>
      <HowellKeyInfo/>
    </div>
    <HowellEntry text={entry.text} selfGlyph={glyph}/>
  </div>;
}

/** Per-entry review wording: English counts as corrected only when the supplied review
 * changed the translation itself; flag-only or assessment-only reviews leave it unchanged. */
const corrected = (entry: EtymologyEntry) => entry.translation?.editorialReview?.changes.includes('translation') ?? false;
const DECISION_LABEL = { clear: 'uncertainty flag cleared', revised_retained: 'English revised, uncertainty retained', checked_retained: 'checked, English unchanged, uncertainty retained' } as const;

/** Warning triangle before an uncertain English passage (owner-requested, replacing the
 *  visible uncertainty sentence). Keep the learner-facing caution and comparison;
 *  unchecked review bookkeeping stays in the source data, not the hint. */
function UncertainMark({ checked }: { checked: boolean }) {
  return <Popover>
    <PopoverTrigger className="etymology-uncertain-trigger" aria-label="Uncertain translation"><TriangleAlert aria-hidden="true"/></PopoverTrigger>
    <PopoverContent className="source-info-popover" align="start"><HintBody>
      Uncertain translation<br/>
      {checked && <>The latest review checked this passage and kept the flag.<br/></>}
      Compare with the original Chinese under Advanced.
    </HintBody></PopoverContent>
  </Popover>;
}

/** Every review note for the Shuowen block, one (i) row each (owner-requested: the visible
 *  block keeps only the title, English and ⚠). Per passage: whether the supplied review
 *  changed the English, a changed review headword, the editorial-reading note and the
 *  reviewer's decision + reason. Several passages are numbered so notes stay attached. */
function ShuowenReviewNotes({ entries }: { entries: EtymologyEntry[] }) {
  const translated = entries.filter(entry => entry.translation);
  const editorial = translated.some(entry => entry.translation?.editorialReview);
  const many = translated.length > 1;
  return <SourceInfo inline className="detail-footnote">
    Not verified modern etymology.<br/>
    {editorial ? 'English · AI-generated draft, partly reviewed' : 'English · AI-generated draft'}
    {translated.map((entry, index) => {
      const review = entry.translation?.editorialReview;
      const reading = review?.sourceReading;
      const prefix = many ? `Passage ${index + 1}: ` : '';
      return <Fragment key={entry.id}>
        {editorial && review && <><br/>{prefix}{corrected(entry) ? 'English partly corrected in a supplied editorial review.' : 'English unchanged by the supplied editorial review.'}</>}
        {reading && reading.headword !== entry.headword && <><br/>{prefix}Translated for the review headword <span lang="lzh">{reading.headword}</span>, not <span lang="lzh">{entry.headword}</span>.</>}
        {reading && <><br/>{prefix}Editorial reading (shown under Advanced): {reading.note}</>}
        {review?.caseEvidence && <><br/>{prefix}Supplied reviewer assessment · {DECISION_LABEL[review.caseEvidence.decision]}. {review.caseEvidence.reviewerNote}</>}
      </Fragment>;
    })}
  </SourceInfo>;
}

/** Shuowen block, kept deliberately short (owner-requested simplification): visible = the
 *  plain title (no inline draft tag — the owner removed it 2026-11-25 as a third copy of the
 *  same note) plus the review-notes (i), which carries the "English · AI-generated draft"
 *  disclosure, then each English passage (⚠ when uncertain). The unchanged Classical
 *  Chinese, plus any editorial Chinese reading, sits behind the remembered Advanced toggle.
 *  Duplicate headwords keep their own source IDs; review headwords never change library
 *  associations, pronunciation or geometry. HintGlyphs preserves the exact source text;
 *  quick cards describe modern exact records, not inferred Classical readings. */
/** Keep the passage byte-for-byte readable while making each Han character an
 * independent modern-record hint, never a direct link or a Classical reading. */
function ShuowenGlyphs({ text }: { text: string }) {
  const hints = useLessonHints();
  if (!hints?.enabled) return <>{text}</>;
  return <>{Array.from(text).map((glyph, index) => /^\p{Script=Han}$/u.test(glyph)
    ? <HintChar key={index} glyph={glyph} className="reference-glyph-target shuowen-inline-glyph" lang="zh-CN"/>
    : glyph)}</>;
}

export function ShuowenSection({ entries }: { entries: EtymologyEntry[] }) {
  const panelId = useId();
  const [open, toggle] = useClassicalOpen();
  const translated = entries.some(entry => entry.translation);
  const hasReading = entries.some(entry => entry.translation?.editorialReview?.sourceReading);
  return <div className={`etymology-entry etymology-entry-shuowen etymology-advanced${open ? ' is-open' : ''}${translated ? ' has-translation' : ''}`}>
    <div className="etymology-entry-head">
      <span className="etymology-source-name"><HintGlyphs text={SOURCE_LABEL.shuowen.name}/></span>
      <span className="etymology-source-kind">historical dictionary</span>
      {translated && <ShuowenReviewNotes entries={entries}/>}
    </div>
    {entries.map(entry => {
      const t = entry.translation;
      return t && <div key={entry.id} className="etymology-translation" data-source-entry={entry.id}>
        <p className="etymology-text" lang="en">{t.uncertain && <UncertainMark checked={Boolean(t.editorialReview?.caseEvidence)}/>}<span className="etymology-translation-text" lang="en"><ShuowenGlyphs text={t.text}/></span></p>
      </div>;
    })}
    <button type="button" className="etymology-advanced-toggle" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={toggle}>
      <ChevronDown className="etymology-advanced-chevron" aria-hidden="true"/>
      <span className="etymology-level-pill">Advanced</span>
      <span className="etymology-source-kind">Original Classical Chinese</span>
    </button>
    {open && <div id={panelId} className="etymology-advanced-body more-examples-panel">
      <p className="etymology-advanced-note">The original is written in Classical Chinese (文言).{translated && (hasReading ? ' Some English follows a separate editorial reading shown below.' : '')}</p>
      {entries.map(entry => {
        const reading = entry.translation?.editorialReview?.sourceReading;
        return <div key={entry.id} className="etymology-classical-entry">
          <p className="etymology-text etymology-classical" lang="lzh"><ShuowenGlyphs text={entry.text}/></p>
          {reading && <>
            <p className="etymology-advanced-note">Editorial reading · partial review · imported original above is unchanged</p>
            <p className="etymology-text etymology-classical" lang="lzh"><ShuowenGlyphs text={`${reading.headword} — ${reading.text}`}/></p>
          </>}
        </div>;
      })}
    </div>}
  </div>;
}

const requestKey = (request: EtymologyRequest) => [request.recordId, request.glyph, request.familyId ?? '', request.formKey ?? ''].join('|');
const NO_REQUESTS: EtymologyRequest[] = [];

/** Resolves every exact request (in order) while `enabled`; earlier results for other request
 *  lists are ignored. `undefined` until all have resolved; each item is a view or null (fail
 *  closed). Used by word cards, whose Etymology tab lists each of the word's characters. */
export function useEtymologyViews(requests: readonly EtymologyRequest[], enabled: boolean): (EtymologyView | null)[] | undefined {
  const key = requests.map(requestKey).join('\u241e');
  const [state, setState] = useState<{ key: string; views: (EtymologyView | null)[] } | null>(null);
  const known = state?.key === key;
  useEffect(() => {
    if (!requests.length || !enabled || known) return;
    let live = true;
    void Promise.all(requests.map(request => resolveDisplayEtymology(request))).then(views => { if (live) setState({ key, views }); });
    return () => { live = false; };
    // `key` encodes every field of every request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled, known]);
  if (!requests.length) return [];
  return state && known ? state.views : undefined;
}

/** Resolves the view for one exact request while `enabled` (glyph detail cards). */
export function useEtymologyView(request: EtymologyRequest | null, enabled: boolean): EtymologyView | null | undefined {
  const views = useEtymologyViews(request ? [request] : NO_REQUESTS, enabled);
  if (!request) return null;
  return views === undefined ? undefined : views[0] ?? null;
}

/** Owner's rule: only source text or a record to link counts; absent or blocked states
 *  (发 with no related form, #96 jade 王) have nothing to show. */
export function etymologyHasContent(view: EtymologyView | null): view is EtymologyView {
  if (!view) return false;
  if (view.wiktionary?.status === 'exact-headword' && view.wiktionary.entries.length > 0) return true;
  if (view.status === 'exact-headword') return view.entries.length > 0;
  if (view.status === 'context-review-required') return Boolean(view.standalone);
  if (view.status === 'no-exact-headword') return view.related.length > 0;
  return false;
}

/** The tab's source note: each entry's attribution and source link (licences are listed in Preferences). */
/** Exact record link tile: the recorded ID wins; the glyph index only supplies its page.
 *  Opening it asks the next card to show its Etymology tab. Inputs: record ID and its glyph. */
export function EtymologyRecordLink({ id, glyph }: { id: string; glyph: string }) {
  const { preferences } = useWorkspace();
  const tab = id.split(':')[0] as 'Characters';
  const destination = libraryDestination(glyph, preferences.includeTraditional);
  const search = destination && destination.id === id ? destination : { tab, id };
  const hint = openDetailsHint(glyph, tab);
  if (preferences.gridHints === true) return <SentenceHints backLabel={glyph}><HintChar glyph={glyph} className={`decomposition-glyph${glyphScript(glyph) === 'Traditional' ? ' traditional-character' : ''}${glyphRadicalLinks(glyph).length ? ' is-radical' : ''}`}><strong lang="zh-CN">{glyph}</strong></HintChar></SentenceHints>;
  return <Button asChild variant="ghost" className={`decomposition-glyph${glyphScript(glyph) === 'Traditional' ? ' traditional-character' : ''}${glyphRadicalLinks(glyph).length ? ' is-radical' : ''}`}><Link to="/characters" search={search} resetScroll={false} onClick={event => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) requestDetailTab('etymology'); }} title={hint} aria-label={hint}><strong lang="zh-CN">{glyph}</strong><TileStampHint glyph={glyph} radicals={glyphRadicalLinks(glyph).map(radical => radical.number)} traditional={glyphScript(glyph) === 'Traditional'}/></Link></Button>;
}

const LoadingLines = () => <div className="section-placeholder" aria-busy="true"><span className="sr-only">Loading etymology…</span><div className="section-placeholder-lines" aria-hidden="true">{[34, 92, 58].map((width, i) => <span className="section-placeholder-block" key={i} style={{ width: `${width}%` }}/>)}</div></div>;

/**
 * Traditional-form notes shown in place for a simplified character without its own entry
 * (owner-requested: saves opening 師 to read 师's history). `form` comes from
 * inheritableCounterpart (one plain simplified → traditional pair only, using exact script
 * metadata), and `inherited` is that form's own resolved view, loaded only while `enabled`.
 * The notes stay attributed to the traditional form; review notices remain source-specific,
 * nothing is copied into the simplified record. `undefined` = still loading.
 */
export function useInheritedEtymology(view: EtymologyView | null | undefined, enabled: boolean): { form: InheritableRelatedForm | null; inherited: EtymologyView | null | undefined } {
  const form = inheritableCounterpart(view, glyph => glyphScript(glyph) === 'Traditional');
  const inherited = useEtymologyView(form ? { recordId: form.recordId, glyph: form.glyph } : null, enabled && Boolean(form));
  const usable = inherited === undefined ? undefined : inherited?.status === 'exact-headword' && etymologyHasContent(inherited) ? inherited : null;
  return { form, inherited: form ? usable : null };
}

/** "师 → 師" on one line: the simplified glyph (static, it is this record), an arrow and the
 *  traditional form's record link (opens its card on Etymology). */
export function ScriptPairArrow({ form, label = 'traditional form' }: { form: { recordId: string; glyph: string }; label?: string }) {
  return <><ArrowRight className="etymology-pair-arrow" aria-label={label}/><EtymologyRecordLink id={form.recordId} glyph={form.glyph}/></>;
}

/**
 * Wiktionary soft-redirect forwarding (owner-requested, same presentation as the
 * simplified → traditional forwarding above). When a character's only etymology content is a
 * Wiktionary soft redirect naming exactly one form (softRedirectTarget: 丢 → 丟), that form's
 * own resolved notes are shown in place, attributed to it and marked with the soft-redirect
 * asterisk note. Fails closed to the plain redirect line with links when the character has
 * other content, the target has no exact record or notes, or the target is itself a redirect
 * (no chains). Nothing is copied into the redirecting record. `undefined` = still loading.
 */
export function useSoftRedirectEtymology(view: EtymologyView | null | undefined, enabled: boolean): { target: { recordId: string; glyph: string } | null; forwarded: EtymologyView | null | undefined } {
  const glyph = view && !etymologyHasContent({ ...view, wiktionary: null }) ? softRedirectTarget(view.wiktionary) : null;
  const target = glyph ? { recordId: `Characters:${glyph}`, glyph } : null;
  const resolved = useEtymologyView(target, enabled && Boolean(target));
  const usable = resolved === undefined ? undefined : etymologyHasContent(resolved) && !softRedirectTarget(resolved.wiktionary) ? resolved : null;
  return { target: target && usable !== null ? target : null, forwarded: target ? usable : null };
}

/** "丢 → 丟" row, the attribution sentence with its asterisk, the target form's own notes and
 *  the asterisk note naming the Wiktionary soft redirect (linked to that redirect entry).
 *  `headless`: the caller's heading already shows the pair (word cards). */
function SoftRedirectEtymology({ view, target, forwarded, headless }: { view: EtymologyView; target: { recordId: string; glyph: string }; forwarded: EtymologyView; headless: boolean }) {
  const traditional = glyphScript(target.glyph) === 'Traditional' ? 'traditional-character' : undefined;
  const sourceUrl = view.wiktionary?.entries[0]?.sourceUrl;
  return <div className="etymology-inherited">
    {!headless && <div className="etymology-inherited-row"><span className="decomposition-glyph decomposition-glyph-static"><strong lang="zh-CN">{view.glyph}</strong></span><ScriptPairArrow form={target} label="Wiktionary soft redirect"/></div>}
    <p className="glyph-usage-meaning etymology-inherited-note">No entry for <span lang="zh-CN">{view.glyph}</span> in Howell or Shuowen Jiezi. These notes are for <span lang="zh-CN" className={traditional}>{target.glyph}</span><sup className="etymology-fallback-asterisk" aria-hidden="true">*</sup>:</p>
    <EtymologyPanel view={forwarded} forwardRedirect={false}/>
    <p className="etymology-fallback-note">* {sourceUrl ? <a href={sourceUrl} target="_blank" rel="noopener noreferrer">Wiktionary soft redirect</a> : 'Wiktionary soft redirect'}: its Chinese (zh) entry for <span lang="zh-CN">{view.glyph}</span> points to <span lang="zh-CN" className={traditional}>{target.glyph}</span>.</p>
  </div>;
}

/** Note + the traditional form's notes. `headless` drops the "师 → 師" row when the caller's own
 *  heading already shows it (word cards). */
function InheritedEtymology({ view, form, inherited, headless }: { view: EtymologyView; form: RelatedForm & { recordId: string }; inherited: EtymologyView; headless: boolean }) {
  return <div className="etymology-inherited">
    {!headless && <div className="etymology-inherited-row"><span className="decomposition-glyph decomposition-glyph-static"><strong lang="zh-CN">{view.glyph}</strong></span><ScriptPairArrow form={form}/></div>}
    <p className="glyph-usage-meaning etymology-inherited-note">No entry for <span lang="zh-CN">{view.glyph}</span> in Howell or Shuowen Jiezi. These notes are for its traditional form <span lang="zh-CN" className="traditional-character">{form.glyph}</span>:</p>
    <EtymologyPanel view={inherited}/>
  </div>;
}

function useSourceHeadwordView(glyph: string | null, enabled: boolean): EtymologyView | null | undefined {
  const [state, setState] = useState<{ glyph: string; view: EtymologyView | null } | null>(null);
  const known = glyph !== null && state?.glyph === glyph;
  useEffect(() => {
    if (!glyph || !enabled || known) return;
    let live = true;
    void resolveSourceHeadword(glyph).then(view => { if (live) setState({ glyph, view }); });
    return () => { live = false; };
  }, [glyph, enabled, known]);
  if (!glyph) return null;
  return state && known ? state.view : undefined;
}

function SourceVariantEtymology({ view, variant, headless }: { view: EtymologyView; variant: RelatedForm; headless: boolean }) {
  const resolved = useSourceHeadwordView(variant.glyph, true);
  if (resolved === undefined) return <LoadingLines/>;
  if (!resolved || !etymologyHasContent(resolved)) return null;
  const isTraditional = variant.explanation?.includes('kTraditionalVariant') ?? false;
  const kindLabel = isTraditional ? 'traditional variant' : 'Unicode variant';
  return <div className="etymology-inherited">
    {!headless && <div className="etymology-inherited-row"><span className="decomposition-glyph decomposition-glyph-static"><strong lang="zh-CN">{view.glyph}</strong></span><ArrowRight className="etymology-pair-arrow" aria-label={kindLabel}/><span className={`decomposition-glyph decomposition-glyph-static${isTraditional ? ' traditional-character' : ''}`}><strong lang="zh-CN">{variant.glyph}</strong></span></div>}
    <p className="glyph-usage-meaning etymology-inherited-note">No entry for <span lang="zh-CN">{view.glyph}</span> in Howell or Shuowen Jiezi. These notes are for its {kindLabel} form <span lang="zh-CN" className={isTraditional ? 'traditional-character' : undefined}>{variant.glyph}</span>:</p>
    <EtymologyPanel view={resolved}/>
  </div>;
}

/** "No exact headword": the traditional form's notes in place when inheritableCounterpart
 *  allows it, source-only variant notes when no catalogue link exists, otherwise links. */
function RelatedEtymology({ view, headless }: { view: EtymologyView; headless: boolean }) {
  const { form, inherited } = useInheritedEtymology(view, true);
  if (form && inherited === undefined) return <LoadingLines/>;
  if (form && inherited) return <InheritedEtymology view={view} form={form} inherited={inherited} headless={headless}/>;
  const linked = view.related.filter((item): item is RelatedForm & { recordId: string } => item.recordId !== null);
  const sourceOnly = view.related.filter(item => item.recordId === null);
  if (!linked.length && sourceOnly.length > 0) {
    return <SourceVariantEtymology view={view} variant={sourceOnly[0]!} headless={headless}/>;
  }
  const recordLink = (id: string, target: string) => <EtymologyRecordLink id={id} glyph={target}/>;
  return <>
    <p className="glyph-usage-meaning">No entry for <span lang="zh-CN">{view.glyph}</span> in Howell or Shuowen Jiezi. Related written forms have their own notes:</p>
    <div className="glyph-usage-parents">{linked.map(item => <div key={item.recordId} className="glyph-usage-reference">{recordLink(item.recordId, item.glyph)}{item.explanation && <span className="glyph-usage-meaning">{etymologyNoteText(item.explanation)}</span>}</div>)}</div>
  </>;
}

/** Standalone-character notes shown in place for a radical or component whose own record is
 *  `context-review-required` (owner-requested: mirrors InheritedEtymology without the arrow tile
 *  because the glyph is the same, keeping attribution to the standalone character). */
function StandaloneEtymology({ view }: { view: EtymologyView }) {
  const standalone = useEtymologyView(view.standalone ? { recordId: view.standalone, glyph: view.glyph } : null, Boolean(view.standalone));
  if (!view.standalone) return null;
  if (standalone === undefined) return <LoadingLines/>;
  if (standalone?.status === 'exact-headword' && etymologyHasContent(standalone)) {
    return <div className="etymology-inherited">
      <div className="glyph-usage-meaning etymology-inherited-note etymology-standalone-note">
        <span>These notes are for the standalone character</span>
        <EtymologyRecordLink id={view.standalone} glyph={view.glyph}/>
      </div>
      <EtymologyPanel view={standalone}/>
    </div>;
  }
  return <div className="glyph-usage-reference"><EtymologyRecordLink id={view.standalone} glyph={view.glyph}/><span className="glyph-usage-meaning">The sources describe the standalone character <span lang="zh-CN">{view.glyph}</span>. How that applies to this form hasn’t been reviewed, so its notes stay on the character’s own card.</span></div>;
}

/** The tab's body; `undefined` (still resolving) shows pulsing text lines. `headless`: see
 *  InheritedEtymology (the caller already shows the simplified → traditional pair). */
function OriginalEtymologyPanel({ view, headless = false }: { view: EtymologyView | null | undefined; headless?: boolean }) {
  if (view === undefined) return <LoadingLines/>;
  if (!etymologyHasContent(view ? { ...view, wiktionary: null } : null) || !view) return null;
  if (view.status === 'exact-headword') {
    const howell = view.entries.filter(entry => entry.sourceId === 'howell');
    const shuowen = view.entries.filter(entry => entry.sourceId === 'shuowen');
    return <>
      {howell.map(entry => <HowellBlock key={entry.id} entry={entry} glyph={view.glyph}/>)}
      {shuowen.length > 0 && <LessonHintsProvider enabled backLabel={view.glyph}><ShuowenSection entries={shuowen}/></LessonHintsProvider>}
    </>;
  }
  if (view.status === 'context-review-required') {
    return <StandaloneEtymology view={view}/>;
  }
  return <RelatedEtymology view={view} headless={headless}/>;
}

/** Shared presentation adds Wiktionary independently; no source prose is merged. */
export function EtymologyPanel({ view, headless = false, forwardRedirect = true }: { view: EtymologyView | null | undefined; headless?: boolean; forwardRedirect?: boolean }) {
  const { target, forwarded } = useSoftRedirectEtymology(view, forwardRedirect);
  if (forwardRedirect && view && target) return <div className="etymology-entries">{forwarded ? <SoftRedirectEtymology view={view} target={target} forwarded={forwarded} headless={headless}/> : <LoadingLines/>}</div>;
  return <div className="etymology-entries"><OriginalEtymologyPanel view={view} headless={headless}/>{view?.wiktionary && <WiktionaryGlyphNotes view={view.wiktionary}/>}</div>;
}

// The index once loaded, so cards mounted later (paging, Start shuffles) mark at once.
let loadedIndex: EtymologyIndex | null = null;
/** Scroll marker on a Characters grid card when any displayed script form owns etymology
 * text (owner's choice: the book stays the Lessons marker). Loads the shared index lazily
 * after mount; nothing shows while loading or if it fails. Inputs are exact record IDs and
 * glyphs: the card head plus its other displayed forms, never inferred canonical identities. */
export function EtymologyIndicator({ recordId, hanzi, relatedRecords = [], destination, unavailableLabel, familyId, formKey }: { familyId?: number | undefined; formKey?: string | undefined; recordId: string; hanzi: string; relatedRecords?: readonly { recordId: string; glyph: string }[]; destination?: CardSourceDestination; unavailableLabel?: string | undefined }) {
  const [index, setIndex] = useState<EtymologyIndex | null>(null);
  const current = index ?? loadedIndex;
  const [wikiIndex, setWikiIndex] = useState<GlyphNotesIndex | null>(null);
  useEffect(() => {
    let live = true;
    void loadGlyphNotesIndex('wiktionary').then(result => { if (live) setWikiIndex(result); }).catch(() => {});
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (current) return;
    let live = true;
    loadEtymologyIndex().then(result => { loadedIndex = result; if (live) setIndex(result); }).catch(() => { /* no marker */ });
    return () => { live = false; };
  }, [current]);
  const forms = [{ recordId, glyph: hanzi, familyId, formKey }, ...relatedRecords];
  const owns = Boolean(current) && hasAnyOwnEtymologyText(current!, forms);
  // Forms without their own headword may still fill the tab (a source-only variant such as
  // 爲 for 为/為, or linked related forms). Those live in the shard, so resolve exactly the
  // forms the index marks no-exact-headword and reuse the tab's own content rule.
  const pending = current && !owns ? forms.filter(form => !form.recordId.startsWith('Characters:') || (current.records[form.recordId]?.glyph === form.glyph && current.records[form.recordId]?.status === 'no-exact-headword')) : [];
  const pendingKey = pending.map(form => `${form.recordId}/${'familyId' in form ? form.familyId ?? '' : ''}/${'formKey' in form ? form.formKey ?? '' : ''}`).join('|');
  const [related, setRelated] = useState<{ key: string; has: boolean } | null>(null);
  useEffect(() => {
    if (!pendingKey) return;
    let live = true;
    void Promise.all(pending.map(form => resolveEtymology(form))).then(views => { if (live) setRelated({ key: pendingKey, has: views.some(etymologyHasContent) }); });
    return () => { live = false; };
    // pendingKey identifies the exact forms; the array itself is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingKey]);
  // Still resolving a shard: keep the slot empty rather than promise an absence.
  if (!current || (pendingKey && related?.key !== pendingKey)) return null;
  const wikiOwns = wikiIndex && forms.some(form => hasGlyphNotes(wikiIndex, form));
  const has = wikiOwns || owns || (pendingKey ? related?.key === pendingKey && related.has : false);
  if (has) return destination ? <CardSourceAction destination={destination} label={`Open etymology for ${hanzi}`}><EtymologyIcon className="catalog-source-icon" aria-hidden="true"/></CardSourceAction> : <span title="Etymology notes available"><EtymologyIcon className="catalog-source-icon" aria-label="Etymology notes available"/></span>;
  return unavailableLabel ? <CardSourceUnavailable label={unavailableLabel} text="Etymology"><EtymologyIcon className="catalog-source-icon" aria-hidden="true"/></CardSourceUnavailable> : null;
}

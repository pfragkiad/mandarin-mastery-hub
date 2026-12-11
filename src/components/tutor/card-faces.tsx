import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { glyphDecomposition } from '@/lib/character-library';
import { historyPosition } from '@/lib/detail-trail';
import { noteDetailEntry, takeRequestedTab } from '@/lib/detail-tab-memory';
import type { EtymologyRequest, EtymologyView } from '@/lib/etymology';
import type { CardView } from './card-view';
import { useCharacterEnrichment } from './character-enrichment';
import { EtymologyInfo, EtymologyPanel, etymologyHasContent, useEtymologyViews } from './etymology-section';
import { WordEtymologyInfo, WordEtymologyPanel } from './word-etymology';
import { WordCharacterPicker } from './word-character-picker';
import { characterDecompositionPanel, type PanelDrawer } from './writing-practice';

/**
 * The record card's Decomposition and Etymology tabs (card-view.tsx), shared by glyph and
 * vocabulary detail cards. Both sit beside Usage and Practice in one tab row and fill the same
 * bordered frame as those faces.
 *
 * - A single glyph (or a one-character word) shows the card's own breakdown / notes.
 * - A multi-character record (word, phrase, idiom) shows ONE character at a time, chosen with
 *   the small character card selector at the top of the tab: glyph, reading + speaker, meaning.
 *   That choice is this component's own state: it never follows or moves the character being
 *   practised, and it is shared by the two tabs so switching between them keeps the character.
 *
 * Nothing is inferred: each character shows only its own exact recorded tree and its own exact
 * `Characters:<glyph>` etymology request; a character with neither says so.
 */

/** Resolved etymology of a card, fetched once by the card so the tab row can grey out an
 *  Etymology tab with no notes (offered while still loading, exactly as the old drawer did). */
export function useCardEtymology(etymology: EtymologyRequest | EtymologyRequest[] | null) {
  const requests = useMemo(() => etymology === null ? [] : Array.isArray(etymology) ? etymology : [etymology], [etymology]);
  const views = useEtymologyViews(requests, requests.length > 0);
  return { requests, views, list: Array.isArray(etymology), available: requests.length > 0 && (views === undefined || views.some(etymologyHasContent)) };
}
export type CardEtymology = ReturnType<typeof useCardEtymology>;

/** An Etymology tile link asks the NEXT card to open on its Etymology tab (detail-tab-memory.ts).
 *  The card calls this with its identity; the request is honoured once, after the navigation. */
export function useRequestedCardTab(cardKey: string, onView: (view: CardView) => void) {
  const historyKey = historyPosition().key ?? '';
  noteDetailEntry(historyKey, cardKey);
  useEffect(() => {
    const requested = takeRequestedTab(historyKey, cardKey);
    if (requested) onView(requested);
  }, [historyKey, cardKey]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** One face's frame: the source note (i) floats at the top right, content flows beside it. */
function Face({ label, info, children }: { label: string; info?: ReactNode; children: ReactNode }) {
  return <div className="card-view-panel card-face" role="region" aria-label={label}>
    {info && <span className="card-face-info">{info}</span>}
    {children}
  </div>;
}

/** The selected character's own recorded breakdown (its enrichment loads only once chosen). */
function CharacterDecompositionFace({ glyph, selector }: { glyph: string; selector: ReactNode }) {
  const tree = glyphDecomposition(glyph).decomposition;
  const enrichment = useCharacterEnrichment(glyph, tree?.root);
  const panel = characterDecompositionPanel(glyph, enrichment);
  return <Face label={`Decomposition of ${glyph}`} info={panel?.info}>
    {selector}
    {panel ? panel.body : <p className="glyph-usage-meaning">No breakdown recorded for <span lang="zh-CN">{glyph}</span>.</p>}
  </Face>;
}

/** The selected character's own notes, or the plain "no entry" line the word list used. */
function CharacterEtymologyFace({ glyph, view, selector }: { glyph: string; view: EtymologyView | null | undefined; selector: ReactNode }) {
  const has = view !== undefined && etymologyHasContent(view);
  return <Face label={`Etymology of ${glyph}`} info={has ? <EtymologyInfo view={view}/> : undefined}>
    {selector}
    <div className="etymology-section">
      {view === undefined || has ? <EtymologyPanel view={view}/> : <p className="glyph-usage-meaning">No entry for <span lang="zh-CN">{glyph}</span> in Howell or Shuowen Jiezi.</p>}
    </div>
  </Face>;
}

/**
 * Inputs: `view` = the card's current face (renders nothing on Usage and Practice, but stays
 * mounted so the chosen character survives tab switches); `decomposition` = the card's own
 * breakdown for a single glyph; `etymology` = useCardEtymology's result; `characters` = the
 * distinct Han characters of a multi-character record, in order of first appearance (omit or
 * pass one for single-glyph cards).
 */
export function CardFaces({ view, decomposition, etymology, characters }: { view: CardView; decomposition: PanelDrawer | null; etymology: CardEtymology; characters?: readonly string[] | undefined }) {
  const [position, setPosition] = useState(0);
  const multi = characters && characters.length > 1 ? characters : null;
  if (view !== 'decomposition' && view !== 'etymology') return null;
  if (multi) {
    const glyph = multi[Math.min(position, multi.length - 1)]!;
    const selector = <div className="card-face-selector"><WordCharacterPicker options={multi.map(item => ({ glyph: item }))} value={multi.indexOf(glyph)} onChange={setPosition}/></div>;
    if (view === 'decomposition') return <CharacterDecompositionFace key={glyph} glyph={glyph} selector={selector}/>;
    const index = etymology.requests.findIndex(request => request.glyph === glyph);
    return <CharacterEtymologyFace glyph={glyph} view={etymology.views === undefined ? undefined : etymology.views[index] ?? null} selector={selector}/>;
  }
  if (view === 'decomposition') return decomposition ? <Face label="Decomposition" info={decomposition.info}><div className="card-face-body">{decomposition.body}</div></Face> : null;
  const { views, requests, list } = etymology;
  const first = views === undefined ? undefined : views[0] ?? null;
  return <Face label="Etymology" info={views && (list ? <WordEtymologyInfo views={views}/> : first && <EtymologyInfo view={first}/>)}>
    <div className="etymology-section">{list ? <WordEtymologyPanel requests={requests} views={views}/> : <EtymologyPanel view={first}/>}</div>
  </Face>;
}

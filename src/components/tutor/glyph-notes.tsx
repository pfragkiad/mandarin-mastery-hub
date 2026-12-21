import { useEffect, useState } from 'react';
import { SourceInfo } from './source-info';
import { LessonHintsProvider } from './lesson-hints';
import { WiktionaryEntry } from './wiktionary-entry';
import { wiktionaryPassages } from '@/lib/wiktionary-structure';
import type { EtymologyRequest } from '@/lib/etymology';
import { resolveGlyphNotes, type GlyphNotesView } from '@/lib/glyph-notes';

/** Facts-only annotations: original hints are pedagogical prose, never historical
 * evidence or inferred component bindings. Type-only entries receive no invented text. */
export function MnemonicHintFact({ request }: { request: EtymologyRequest }) {
  const key = [request.recordId, request.glyph, request.familyId ?? '', request.formKey ?? ''].join('|');
  const [state, setState] = useState<{ key: string; view: GlyphNotesView | null } | null>(null);
  useEffect(() => {
    let live = true;
    void resolveGlyphNotes('makemeahanzi', request).then(view => { if (live) setState({ key, view }); });
    return () => { live = false; };
    // The key covers every exact identity field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const view = state?.key === key ? state.view : null;
  if (!view || view.status !== 'exact-headword' || !view.entries.length) return null;
  return <div className="catalog-mnemonic-fact"><dt className="catalog-rank-label">Mnemonic hint<SourceInfo inline className="detail-footnote" label="About this mnemonic hint">Make Me a Hanzi mnemonic hint</SourceInfo></dt><dd>
    {view.entries.map(entry => <div key={entry.id}>
      <p className="glyph-note-text">{entry.text || 'No mnemonic hint text recorded for this form.'}</p>
    </div>)}
  </dd></div>;
}

/** Additional source: raw records retain their narrative and individual attribution;
 * the shared renderer omits owner-excluded context only from display. Never execute
 * HTML or turn reconstruction into audio. */
export function WiktionaryGlyphNotes({ view }: { view: GlyphNotesView }) {
  if (view.status !== 'exact-headword' || !view.entries.length) return null;
  const passages = wiktionaryPassages(view.entries.filter(entry => entry.sourceId === 'wiktionary'));
  return <LessonHintsProvider enabled backLabel={view.glyph}><section className="etymology-entry etymology-entry-wiktionary" aria-label="Wiktionary glyph origin">
    <div className="etymology-entry-head"><span className="etymology-source-name">Wiktionary glyph origin</span><SourceInfo inline className="detail-footnote" label="About Wiktionary glyph origin">
      {view.entries.map((entry, index) => entry.sourceId === 'wiktionary' && <span key={entry.id}>
        {index > 0 && <br/>}{view.entries.length > 1 && <>Source record {index + 1}: </>}
        <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">Wiktionary source</a> · <a href={entry.historyUrl} target="_blank" rel="noopener noreferrer">Page history and contributors</a>
        {entry.textScope === 'origin-section-with-additional-context' && <><br/>Wiktionary origin notes — includes additional word-history context</>}
      </span>)}
    </SourceInfo></div>
    {passages.map(({ entry }) => <div key={entry.id} className="glyph-note-passage" data-source-entry={entry.id}>
      <WiktionaryEntry entry={entry} glyph={view.glyph}/>
    </div>)}
  </section></LessonHintsProvider>;
}

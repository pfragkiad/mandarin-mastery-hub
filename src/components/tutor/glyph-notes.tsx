import { useEffect, useState } from 'react';
import { SourceInfo } from './source-info';
import { LessonHintsProvider } from './lesson-hints';
import { WiktionaryEntry } from './wiktionary-entry';
import { wiktionaryPassages } from '@/lib/wiktionary-structure';
import type { EtymologyRequest } from '@/lib/etymology';
import { resolveGlyphNotes, type GlyphNoteEntry, type GlyphNotesView } from '@/lib/glyph-notes';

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

type WiktionaryNoteEntry = Extract<GlyphNoteEntry, { sourceId: 'wiktionary' }>;

function fallbackTemplateSummary(entry: WiktionaryNoteEntry): string {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const template of entry.etymologyTemplates) {
    const raw = template.name.trim();
    if (!raw || raw === ',' || raw === 'IPAfont') continue;
    const args = template.args as Record<string, unknown> | undefined;
    const variantTarget = raw === 'zh-see' && typeof args?.['1'] === 'string' && args['1'].trim() ? args['1'].trim() : '';
    const label = variantTarget ? `${raw} → ${variantTarget}` : raw;
    if (!seen.has(label)) { seen.add(label); names.push(label); }
  }
  return names.length ? `source template${names.length > 1 ? 's' : ''}: ${names.join(', ')}` : 'plain Chinese prose (no Wiktionary template)';
}

/** Additional source: raw records retain their narrative and individual attribution;
 * the shared renderer omits owner-excluded context only from display. Never execute
 * HTML or turn reconstruction into audio. */
export function WiktionaryGlyphNotes({ view }: { view: GlyphNotesView }) {
  if (view.status !== 'exact-headword' || !view.entries.length) return null;
  const wiktionaryEntries = view.entries.filter((entry): entry is WiktionaryNoteEntry => entry.sourceId === 'wiktionary');
  const passages = wiktionaryPassages(wiktionaryEntries);
  const fallbackEntries = wiktionaryEntries.filter(entry => entry.textScope === 'chinese-etymology-without-glyph-template');
  const fallbackDetails = [...new Set(fallbackEntries.map(fallbackTemplateSummary))];
  return <LessonHintsProvider enabled backLabel={view.glyph}><section className="etymology-entry etymology-entry-wiktionary" aria-label="Wiktionary glyph origin">
    <div className="etymology-entry-head"><span className="etymology-source-name">Wiktionary glyph origin{fallbackEntries.length > 0 && <sup className="etymology-fallback-asterisk" aria-hidden="true">*</sup>}</span><SourceInfo inline className="detail-footnote" label="About Wiktionary glyph origin">
      {wiktionaryEntries.map((entry, index) => <span key={entry.id}>
        {index > 0 && <br/>}{wiktionaryEntries.length > 1 && <>Source record {index + 1}: </>}
        <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">Wiktionary source</a> · <a href={entry.historyUrl} target="_blank" rel="noopener noreferrer">Page history and contributors</a>
        {entry.textScope === 'origin-section-with-additional-context' && <><br/>Wiktionary origin notes — includes additional word-history context</>}
        {entry.textScope === 'chinese-etymology-without-glyph-template' && <><br/>* Fallback Wiktionary Chinese (zh) note — {fallbackTemplateSummary(entry)}</>}
      </span>)}
    </SourceInfo></div>
    {passages.map(({ entry }) => <div key={entry.id} className="glyph-note-passage" data-source-entry={entry.id}>
      <WiktionaryEntry entry={entry} glyph={view.glyph}/>
    </div>)}
    {fallbackEntries.length > 0 && <p className="etymology-fallback-note">* Fallback Wiktionary Chinese (zh) etymology note — shown because no other etymology or structured glyph-origin template is recorded ({fallbackDetails.join('; ')}).</p>}
  </section></LessonHintsProvider>;
}

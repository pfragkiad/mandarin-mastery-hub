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
      {/* A form with no recorded hint text is an absence, not a statement: it reuses the
          shared grey-italic small "nothing recorded" note instead of reading like the hint. */}
      <p className={entry.text ? 'glyph-note-text' : 'glyph-note-text meaning-missing'}>{entry.text || 'No mnemonic hint text recorded for this form.'}</p>
    </div>)}
  </dd></div>;
}

type WiktionaryNoteEntry = Extract<GlyphNoteEntry, { sourceId: 'wiktionary' }>;

/** Learner-facing names for the Chinese varieties Wiktionary tags in a note. Only
 * these recorded codes are named; other languages and reference templates are skipped. */
const CHINESE_VARIETIES: Record<string, string> = {
  zh: 'Chinese', och: 'Old Chinese', ltc: 'Middle Chinese', cmn: 'Mandarin', yue: 'Cantonese',
  nan: 'Min Nan', 'nan-hbl': 'Hokkien', wuu: 'Wu', hak: 'Hakka', gan: 'Gan', hsn: 'Xiang', cdo: 'Min Dong', lzh: 'Classical Chinese',
};
/** Templates whose first argument is the language the tagged form belongs to. */
const LANGUAGE_ARG_TEMPLATES = new Set(['lang', 'lw', 'contraction', 'blend', 'der', 'inh', 'bor', 'obor', 'onomatopoeic', 'onom', 'unknown']);

/** Which Chinese varieties a fallback note's recorded tags identify, e.g.
 * "Chinese (zh), Middle Chinese (ltc)". Read only from exact template names/arguments. */
export function wiktionaryVarietySummary(entries: WiktionaryNoteEntry[]): string {
  const codes = new Set<string>();
  for (const entry of entries) {
    if (entry.sourceLanguage in CHINESE_VARIETIES) codes.add(entry.sourceLanguage);
    for (const template of entry.etymologyTemplates) {
      const prefix = /^(zh|och|ltc)-(l|m|see)$/.exec(template.name)?.[1];
      const arg = LANGUAGE_ARG_TEMPLATES.has(template.name) ? (template.args as Record<string, string>)['1'] : undefined;
      const code = prefix ?? arg;
      if (code && code in CHINESE_VARIETIES) codes.add(code);
    }
  }
  return Object.keys(CHINESE_VARIETIES).filter(code => codes.has(code)).map(code => `${CHINESE_VARIETIES[code]} (${code})`).join(', ');
}

/** Additional source: raw records retain their narrative and individual attribution;
 * the shared renderer omits owner-excluded context only from display. Never execute
 * HTML or turn reconstruction into audio. */
export function WiktionaryGlyphNotes({ view }: { view: GlyphNotesView }) {
  if (view.status !== 'exact-headword' || !view.entries.length) return null;
  const wiktionaryEntries = view.entries.filter((entry): entry is WiktionaryNoteEntry => entry.sourceId === 'wiktionary');
  const passages = wiktionaryPassages(wiktionaryEntries);
  const isFallbackScope = (scope: WiktionaryNoteEntry['textScope']) =>
    scope === 'chinese-etymology-without-glyph-template' || scope === 'chinese-soft-redirect-to-etymology';
  const fallbackEntries = wiktionaryEntries.filter(entry => isFallbackScope(entry.textScope));
  return <LessonHintsProvider enabled backLabel={view.glyph}><section className="etymology-entry etymology-entry-wiktionary" aria-label="Wiktionary glyph origin">
    <div className="etymology-entry-head"><span className="etymology-source-name">Wiktionary glyph origin{fallbackEntries.length > 0 && <sup className="etymology-fallback-asterisk" aria-hidden="true">*</sup>}</span><SourceInfo inline className="detail-footnote" label="About Wiktionary glyph origin">
      {wiktionaryEntries.map((entry, index) => <span key={entry.id}>
        {index > 0 && <br/>}{wiktionaryEntries.length > 1 && <>Source record {index + 1}: </>}
        <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">Wiktionary source</a> · <a href={entry.historyUrl} target="_blank" rel="noopener noreferrer">Page history and contributors</a>
        {entry.textScope === 'origin-section-with-additional-context' && <><br/>Wiktionary origin notes — includes additional word-history context</>}
        {isFallbackScope(entry.textScope) && <><br/>* Forms cited: {wiktionaryVarietySummary([entry])}</>}
      </span>)}
    </SourceInfo></div>
    {passages.map(({ entry }) => <div key={entry.id} className="glyph-note-passage" data-source-entry={entry.id}>
      <WiktionaryEntry entry={entry} glyph={view.glyph}/>
    </div>)}
    {fallbackEntries.length > 0 && <p className="etymology-fallback-note">* Forms cited: {wiktionaryVarietySummary(fallbackEntries)}</p>}
  </section></LessonHintsProvider>;
}

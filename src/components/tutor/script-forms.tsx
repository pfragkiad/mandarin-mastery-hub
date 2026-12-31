import { TileStampHint } from './tile-stamp-hint';
import { useEffect, useId, useState, type CSSProperties } from 'react';
import { openDetailsHint, practiceHint, switchFormHint } from '@/lib/tile-hints';
import { formSwitchColumns } from '@/lib/form-switch-columns';
import { Link } from '@tanstack/react-router';
import { ArrowLeftRight, ChevronDown, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SourceInfo } from '@/components/tutor/source-info';
import { associationNote, characterVariants, CONTEXT_DEPENDENT, oneToOnePairHint, oneToOneRecordedWordHint, regionalFormSentence, regionalFormsFor, regionalTraditionalTag, regionalTraditionalTriple, relatedGroup, scriptGroup, selectorScriptGroup, verifiedOneToOneRow, type AssociationNote, type RegionalForm } from '@/lib/character-variants';
import { componentCardGlyphs, componentFamilyGroup } from '@/lib/component-families';
import { resolveEtymology, type RelatedForm } from '@/lib/etymology';
import { FormSwitchThumb } from './form-switch-thumb';
import { VerifiedPairBadge } from './verified-pair-badge';
import { catalog } from '@/lib/catalog-store';
import { libraryEntries, type LibraryEntry } from '@/lib/character-library';
import { RANK_SOURCES, kindRankSource, usageOrder, usageRank } from '@/lib/usage-frequency';
import type { PracticeMode } from '@/lib/practice-mode';
import { useWorkspace } from './workspace';
import type { CharactersSearch } from './characters-page';

// Form picker for a simplified/traditional script group.
// Inputs: the glyph whose record is shown; `destination` picks where each tile leads —
// 'reference' (default) swaps the Characters detail card to that form's own record (URL id),
// 'practice' switches Practice to that exact form (keeping the active mode). Both *replace*
// the history entry: a form switch is the same card / same practice page, so browser Back
// returns to where the learner came from instead of stepping through earlier forms,
// mirroring RadicalForms. Either way the selected form shows its own reading, meaning,
// strokes and rank — a traditional form never borrows the simplified rank or vice versa.
// `hideLabel` drops the heading where the surrounding panel already labels the record
// (Practice shows a Traditional pill). Reuses the radical-family tile styles.
// `kind` picks which library's records form the group (Characters or Components), so a
// component's tiles only offer forms that exist as Components records, ranked by the
// component-exposure scope rather than character frequency.
// `layout="switch"` is Practice's header form switch: wide tiles with the glyph beside its
// form label and stroke count, no rank (Practice shows no ranks). `hideGlyph` (Recall) keeps
// each tile's label and strokes but blurs the hanzi past reading so the answer never shows.
export type ScriptFormKind = 'Characters' | 'Components';
/** Library records of `kind` for each form in the glyph's selector script group (forms without a record drop out). */
// libraryEntries() returns one stable list per catalogue version, so its hanzi table is built
// once per list rather than over the whole catalogue for every card and form switch.
const recordTables = new WeakMap<LibraryEntry[], Map<string, LibraryEntry>>();
function recordsByHanzi(kind: ScriptFormKind) {
  const entries = libraryEntries(kind);
  let table = recordTables.get(entries);
  if (!table) { table = new Map(entries.map(entry => [entry.hanzi, entry])); recordTables.set(entries, table); }
  return table;
}
export function scriptFormRecords(glyph: string, kind: ScriptFormKind = 'Characters') {
  const records = recordsByHanzi(kind);
  const group = kind === 'Characters' ? selectorScriptGroup(glyph) : scriptGroup(glyph);
  return group.flatMap(form => { const entry = records.get(form); return entry ? [entry] : []; });
}

/** Records shown on one library card: Components use radical-family card groups
 * (component-families.ts, plus script partners when Traditional is included);
 * Characters use script groups only when Traditional is included. */
export function cardFormRecords(glyph: string, kind: ScriptFormKind, includeTraditional: boolean) {
  if (kind === 'Characters') return includeTraditional ? scriptFormRecords(glyph, kind) : [];
  const records = recordsByHanzi('Components');
  return componentCardGlyphs(glyph, includeTraditional).flatMap(form => { const entry = records.get(form); return entry ? [entry] : []; });
}

/** Source-only Unihan variants (not in characters.json, e.g. 爲 for 为/為) for Characters detail cards. */
function useSourceVariants(glyph: string, enabled: boolean): RelatedForm[] {
  const [state, setState] = useState<{ glyph: string; items: RelatedForm[] } | null>(null);
  const known = state?.glyph === glyph;
  useEffect(() => {
    if (!enabled || known) return;
    let live = true;
    void resolveEtymology({ recordId: `Characters:${glyph}`, glyph }).then(view => {
      if (!live) return;
      const items = view?.status === 'no-exact-headword' ? view.related.filter(item => item.recordId === null) : [];
      setState({ glyph, items });
    });
    return () => { live = false; };
  }, [glyph, enabled, known]);
  return enabled && known ? state.items : [];
}

// `grouping`: 'script' (default) offers only Simplified/Traditional partners; 'card' offers
// everything the Components card shows, including the radical-family forms (刀 刂 ⺈), whose
// tiles read Main form / Variant. Each tile still opens that exact form's own record.
export function ScriptForms({ glyph, kind = 'Characters', destination = 'reference', mode, hideLabel = false, grouping = 'script', layout = 'tiles', hideGlyph = false }: { glyph: string; kind?: ScriptFormKind; destination?: 'reference' | 'practice'; mode?: PracticeMode; hideLabel?: boolean; grouping?: 'script' | 'card'; layout?: 'tiles' | 'switch'; hideGlyph?: boolean }) {
  const { preferences } = useWorkspace();
  const forms = grouping === 'card' ? cardFormRecords(glyph, kind, preferences.includeTraditional) : scriptFormRecords(glyph, kind);
  const sourceVariants = useSourceVariants(glyph, kind === 'Characters' && destination === 'reference' && layout === 'switch' && preferences.includeTraditional);
  const family = grouping === 'card' && kind === 'Components' ? componentFamilyGroup(glyph) : undefined;
  const totalForms = forms.length + sourceVariants.length;
  if (totalForms < 2) return null;
  const regionalTriple = kind === 'Characters' && !family ? regionalTraditionalTriple(glyph) : null;
  const regionalTag = regionalTriple ? (hanzi: string) => regionalTraditionalTag(glyph, hanzi) : () => null;
  const formLabel = (hanzi: string, script: string | undefined) => {
    const tag = regionalTag(hanzi);
    if (tag) return `Traditional (${tag})`;
    return script === 'Traditional' ? 'Traditional' : family ? (hanzi === family.head ? 'Main form' : 'Variant') : 'Simplified';
  };
  const baseSwitchNote = layout === 'switch' && hideLabel ? scriptFormsSwitchNote(forms, family) : null;
  const sourceVariantNote = sourceVariants.length > 0 ? <>Forms marked “Not in catalogue” are Unihan variants with etymology notes only — they have no character entry, stroke geometry or audio in the catalogue, so they cannot be opened.</> : null;
  const switchNote = baseSwitchNote && sourceVariantNote ? <>{baseSwitchNote}<br/>{sourceVariantNote}</> : baseSwitchNote ?? sourceVariantNote;
  // Only a plain verified pair replaces its information icon; other notes stay intact.
  const verifiedForm = !family && !sourceVariants.length && forms.length === 2
    ? forms.find(entry => entry.script === 'Traditional' && oneToOnePairHint(forms[0]?.hanzi ?? '', entry.hanzi)) : undefined;
  const formList = <div className={`radical-form-list${layout === 'switch' && totalForms > 2 ? ' is-multiple' : ''}`} role="group" aria-label={`Script forms of ${glyph}`} style={layout === 'switch' ? { '--form-switch-cols': formSwitchColumns(totalForms) } as CSSProperties : undefined}>
    {/* Practice's tray: one frame that slides to the chosen form instead of a border appearing. */}
    {layout === 'switch' && <FormSwitchThumb/>}
    {layout === 'switch' && verifiedForm && <span className="form-pair-marker"><VerifiedPairBadge glyph={verifiedForm.hanzi}/></span>}
    {forms.map(entry => {
      const selected = entry.hanzi === glyph;
      const rankSource = kindRankSource(kind, preferences.rankSource);
      const rankName = RANK_SOURCES.find(item => item.id === rankSource)?.label ?? 'Written';
      const rank = usageOrder.loaded ? usageRank(entry, kind, preferences.includeTraditional, rankSource) : null;
      const scriptName = formLabel(entry.hanzi, entry.script).toLowerCase();
      const strokes = entry.strokes !== undefined ? `${entry.strokes} ${entry.strokes === 1 ? 'stroke' : 'strokes'}` : 'Strokes not recorded';
      const isTraditionalTile = entry.script === 'Traditional' || Boolean(regionalTag(entry.hanzi));
      const stamp = !hideGlyph && isTraditionalTile ? <TileStampHint glyph={entry.hanzi} traditional/> : null;
      const content = layout === 'switch'
        ? <>{stamp}<FormSwitchGlyph glyph={entry.hanzi} hidden={hideGlyph}/><span className="form-switch-text"><b>{formLabel(entry.hanzi, entry.script)}</b><small>{strokes}</small></span></>
        : <>{stamp}<strong lang="zh-CN">{entry.hanzi}</strong><span>{strokes}</span><small>{formLabel(entry.hanzi, entry.script)}{usageOrder.loaded && <> · {rank === null ? 'Unranked' : `${rankName} #${rank.toLocaleString('en-US')}`}</>}</small></>;
      return <Button key={entry.id} asChild variant="ghost" className={`radical-form-choice ${isTraditionalTile ? 'is-traditional' : ''} ${selected ? 'is-selected' : ''}`}>
        {destination === 'practice'
          ? <Link to="/strokes" search={prev => { const { focus: _focus, family: _family, variant: _variant, ...rest } = prev as Record<string, unknown>; return { ...rest, character: entry.hanzi, ...(mode ? { mode } : {}) }; }} replace resetScroll={false} aria-current={selected ? 'true' : undefined} title={practiceHint(entry.hanzi, selected)} aria-label={`${scriptName} form · ${practiceHint(entry.hanzi, selected)}`}>{content}</Link>
          : <Link to="/characters" search={prev => { const { variant: _variant, ...rest } = prev as CharactersSearch; return { ...rest, id: entry.id }; }} replace resetScroll={false} data-replace="true" aria-current={selected ? 'true' : undefined} title={switchFormHint(entry.hanzi, selected)} aria-label={`${scriptName} form · ${switchFormHint(entry.hanzi, selected)}`}>{content}</Link>}
      </Button>;
    })}
    {sourceVariants.map(variant => {
      const isTraditional = variant.explanation?.includes('kTraditionalVariant') ?? false;
      const kindLabel = isTraditional ? 'Traditional variant' : 'Unicode variant';
      const reason = 'Not in the character catalogue (no stroke, audio or usage data) — shown for etymology reference only';
      return <span key={`source:${variant.glyph}`} role="note" aria-disabled="true" title={reason} aria-label={`${variant.glyph} · ${kindLabel} · ${reason}`} className={`radical-form-choice is-unavailable${isTraditional ? ' is-traditional' : ''}`}>
        <FormSwitchGlyph glyph={variant.glyph} hidden={hideGlyph}/>
        <span className="form-switch-text"><b>{kindLabel}</b><small>Not in catalogue</small></span>
      </span>;
    })}
  </div>;
  return <div className={`radical-family-section script-forms${layout === 'switch' ? ' form-switch' : ''}`}>
    {!hideLabel && <h3 className="eyebrow flex-wrap"><span>{family ? 'COMPONENT FORMS' : 'SCRIPT FORMS'}</span><SourceInfo inline className="detail-footnote"><ScriptFormsNote forms={forms} family={family}/></SourceInfo></h3>}
    {switchNote && !verifiedForm ? <div className="form-switch-row">{formList}<SourceInfo inline align="end" className="detail-footnote" label="About these forms">{switchNote}</SourceInfo></div> : formList}
    {!family && !regionalTriple && <AssociationNotes forms={forms.map(entry => entry.hanzi)}/>}
  </div>;
}

/** Caveat/provenance shown beside the form-switch tray (top right) when applicable:
 *  script pairs without a recorded usage qualification, verified 1-to-1 relationships,
 *  or component-family groups. */
function scriptFormsSwitchNote(forms: LibraryEntry[], family: ReturnType<typeof componentFamilyGroup>) {
  const triple = !family && forms[0] ? regionalTraditionalTriple(forms[0].hanzi) : null;
  if (triple) {
    return <>Taiwan’s standard traditional form is {triple.taiwan}; Hong Kong’s standard traditional form is {triple.hongKong}.</>;
  }
  const missingQualification = forms.slice(1).some(entry =>
    !associationNote(forms[0]!.hanzi, entry.hanzi) && !verifiedOneToOneRow(forms[0]!.hanzi, entry.hanzi)
  );
  if (family) {
    return <>Forms of Kangxi radical #{family.familyId} that share its reading · {catalog.radicalStrokes.source}{forms.some(entry => entry.script === 'Traditional') && missingQualification ? <><br/>No usage scope or regional note is recorded for this pair. That does not prove the forms are interchangeable in every context.</> : null}</>;
  }
  if (!missingQualification) {
    // Verified pairs (书 / 書) say so beside the selector instead of showing no note at all.
    const rows = forms.slice(1).map(entry => verifiedOneToOneRow(forms[0]!.hanzi, entry.hanzi)).filter((row): row is string => Boolean(row));
    return rows.length ? <>These are a one-to-one simplified–traditional pair. The traditional form is the same in Taiwan and Hong Kong.</> : null;
  }
  return <>No usage scope or regional note is recorded for this pair. That does not prove the forms are interchangeable in every context.</>;
}

/** Provenance of a form group (shown in the SCRIPT/COMPONENT FORMS heading's ⓘ). */
function ScriptFormsNote({ forms, family }: { forms: LibraryEntry[]; family: ReturnType<typeof componentFamilyGroup> }) {
  const simplified = forms[0]?.hanzi;
  const verifiedRows = simplified
    ? forms.slice(1).map(entry => verifiedOneToOneRow(simplified, entry.hanzi)).filter((row): row is string => Boolean(row))
    : [];
  const missingQualification = simplified
    ? forms.slice(1).some(entry => !associationNote(simplified, entry.hanzi) && !verifiedOneToOneRow(simplified, entry.hanzi))
    : false;
  if (family) {
    return <>Forms of Kangxi radical #{family.familyId} that share its reading · {catalog.radicalStrokes.source}{forms.some(entry => entry.script === 'Traditional') ? <><br/>Simplified ↔ traditional links · {VARIANT_LINK_SOURCE}</> : null}</>;
  }
  return <>{verifiedRows.length > 0 ? <>These are a one-to-one simplified–traditional pair. The traditional form is the same in Taiwan and Hong Kong.</> : <>Simplified ↔ traditional links · {VARIANT_LINK_SOURCE}</>}{missingQualification && <><br/>No usage scope or regional note is recorded for this pair. That does not prove the forms are interchangeable in every context.</>}</>;
}

/** Hanzi of a form-switch tile. In Recall the glyph stays on its tile but carries the same
 *  heavy blur as the practice hero (.form-switch-glyph.is-blurred), so no outline can be
 *  implied; the tile keeps the glyph's own box, so the row never shifts, and screen readers
 *  still hear the tile's label. */
export function FormSwitchGlyph({ glyph, hidden }: { glyph: string; hidden: boolean }) {
  return hidden ? <strong lang="zh-CN" className="form-switch-glyph is-blurred" aria-hidden="true">{glyph}</strong> : <strong lang="zh-CN">{glyph}</strong>;
}

/** Learner-facing provenance for simplified ↔ traditional links: the upstream dataset, never our data file name. */
const VARIANT_LINK_SOURCE = 'Unicode Unihan 17.0.0, with reviewed usage notes';

/** Short learner label for a recorded association classification (unknown values shown as recorded). */
export function classificationLabel(classification: string) {
  switch (classification) {
    case 'context_dependent_not_error': return 'Some meanings only';
    case 'orthographic_variant': return 'Orthographic variant';
    case 'regional_variant': return 'Regional variant';
    case 'traditional': return '2013 traditional column';
    case 'attested_alternate_form': return 'Alternate form';
    default: return classification.replace(/_/g, ' ');
  }
}

export type SpellingExample = { simplified: string; traditional: string; note?: string };
/** Splits a recorded example ("了解 → 了解 / 瞭解 (both accepted in Taiwan); 吃了 → 吃了") into
 *  rows for the spelling table. Text is never reworded: each row keeps its two sides and its
 *  parenthetical note verbatim. Returns null when any part is not "A → B (note)", so the
 *  caller falls back to the recorded line as written rather than guessing a split. */
export function parseSpellingExamples(example: string): SpellingExample[] | null {
  const rows: SpellingExample[] = [];
  // Split on ";" only outside parentheses: a row note may itself contain ";".
  const parts: string[] = [];
  let depth = 0, current = '';
  for (const ch of example) {
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ';' && depth === 0) { parts.push(current); current = ''; } else current += ch;
  }
  parts.push(current);
  for (const part of parts.map(item => item.trim()).filter(Boolean)) {
    const match = part.match(/^(.+?)\s*→\s*(.+?)(?:\s*\(([^()]*)\))?$/);
    if (!match) return null;
    rows.push({ simplified: match[1]!.trim(), traditional: match[2]!.trim(), ...(match[3] ? { note: match[3].trim() } : {}) });
  }
  return rows.length ? rows : null;
}

/** Recorded notes for every simplified → traditional pair among `forms` (first form is the
 *  simplified key). Learner view: the key caveat in one muted line; the explanation (verbatim) and
 *  the recorded example as a small spelling table sit behind a "Spelling notes" inline disclosure,
 *  with the usage caveat, evidence scope and source link as its footnote. Pairs without a note show nothing. */
function AssociationNotes({ forms }: { forms: string[] }) {
  const [simplified, ...rest] = forms;
  if (!simplified) return null;
  const notes = rest.flatMap(traditional => { const note = associationNote(simplified, traditional); return note ? [{ traditional, note }] : []; });
  if (!notes.length) return null;
  return <ul className="association-notes">{notes.map(({ traditional, note }) => <AssociationNoteRow key={traditional} simplified={simplified} traditional={traditional} note={note}/>)}</ul>;
}

// One pair note. Collapsed (default): the pair, its classification pill and the one-line
// caveat with a "Spelling notes" toggle, plus the shared (i) holding the note's evidence
// scope, usage caveat and source link. Expanded: the recorded explanation verbatim and the
// spelling table, inline under the line (pushing the sections below down, never covering
// them) with a green left border tying it to the highlighted card. The drawer's own content
// reads larger than the surrounding card text (styles.css .association-note-details).
// State: `open` is local to this note, so it resets when another card is shown.
function AssociationNoteRow({ simplified, traditional, note }: { simplified: string; traditional: string; note: AssociationNote }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rows = note.example ? parseSpellingExamples(note.example) : null;
  const contextual = note.classification === CONTEXT_DEPENDENT;
  // Evidence scope, usage caveat and the source link no longer crowd the drawer: they sit
  // behind the shared (i) beside the "Spelling notes" arrow, one tidy row per line.
  const hint = (note.usageCaveat || note.unchangedSense || note.evidenceScope || note.sourceUrl)
    ? <SourceInfo inline className="association-note-source" label="About this spelling note">{note.usageCaveat && <>{note.usageCaveat}<br/></>}{note.unchangedSense && <>{simplified} stays unchanged for: {note.unchangedSense}<br/></>}{note.evidenceScope && <>{note.evidenceScope}<br/></>}{note.sourceUrl && <a href={note.sourceUrl} target="_blank" rel="noreferrer">Source</a>}</SourceInfo>
    : null;
  return <li className="association-note">
    <div className="association-note-head"><span lang="zh-CN">{simplified}</span><span aria-hidden="true">↔</span><span lang="zh-CN" className="traditional-character">{traditional}</span><span className="association-note-kind">{classificationLabel(note.classification)}</span></div>
    <div className="association-note-summary">
      {contextual && <p className="association-note-caveat">Possible correspondence, not an automatic replacement.</p>}
      <button type="button" className="association-note-toggle" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(value => !value)}>Spelling notes<ChevronDown aria-hidden="true" className={open ? 'is-open' : undefined}/></button>
      {hint}
    </div>
    {open && <div className="association-note-details" id={panelId}>
      <p className="association-note-text">{note.explanation}</p>
      {note.example && <div className="spelling-examples">
        <span className="variant-etymology-caption">Spelling examples</span>
        {rows
          ? <table><thead><tr><th scope="col">Simplified</th><th scope="col">Traditional</th>{rows.some(row => row.note) && <th scope="col"><span className="sr-only">Note</span></th>}</tr></thead>
              {/* Both columns share one lang so the two spellings render in the same Hanzi font. */}
              <tbody>{rows.map((row, index) => <tr key={index}><td lang="zh-CN">{row.simplified}</td><td lang="zh-CN" className="traditional-character">{row.traditional}</td>{rows.some(item => item.note) && <td>{row.note ?? ''}</td>}</tr>)}</tbody></table>
          : <p>{note.example}</p>}
      </div>}
    </div>}
  </li>;
}

// Related characters: a context-dependent association set (了 ↔ 瞭, 发 ↔ 發/髮).
// These forms never share a library card, but tile switches replace the current history
// entry like script/radical forms: Back and Close keep their original destination.
// Inputs: the shown glyph and its library kind; Traditional forms hide when
// Include traditional is off. The simplified key adds "Simplified & Traditional" only
// when a note documents it staying unchanged in traditional writing (alsoTraditional).
export function RelatedWrittenForms({ glyph, kind = 'Characters' }: { glyph: string; kind?: ScriptFormKind }) {
  const { preferences } = useWorkspace();
  const group = relatedGroup(glyph);
  if (group.length < 2) return null;
  const records = new Map(libraryEntries(kind).map(entry => [entry.hanzi, entry]));
  const forms = group.flatMap(form => { const entry = records.get(form); return entry && (preferences.includeTraditional || entry.script !== 'Traditional' || form === glyph) ? [entry] : []; });
  if (forms.length < 2) return null;
  const head = group[0]!;
  const label = (entry: (typeof forms)[number]) => entry.hanzi === head
    ? entry.script === 'Traditional' ? 'Traditional' : 'Simplified'
    : entry.script === 'Traditional' ? 'Traditional' : entry.script === 'Simplified' ? 'Simplified' : 'Shared form';
  return <div className="radical-family-section script-forms related-forms">
    <h3 className="eyebrow flex-wrap"><ArrowLeftRight size={13} aria-hidden="true"/><span>RELATED CHARACTERS</span><SourceInfo inline className="detail-footnote">These forms correspond only for some meanings, so each keeps its own card, reading, meaning, strokes and rank.<br/>Simplified ↔ traditional links · {VARIANT_LINK_SOURCE}</SourceInfo></h3>
    {/* Reuse the selector's capped row and text stack, retaining each exact form's own reading/rank. */}
    <div className="radical-form-list" role="group" aria-label={`Related characters of ${glyph}`}>
      {forms.map(entry => {
        const selected = entry.hanzi === glyph;
        const rankSource = kindRankSource(kind, preferences.rankSource);
        const rankName = RANK_SOURCES.find(item => item.id === rankSource)?.label ?? 'Written';
        const rank = usageOrder.loaded ? usageRank(entry, kind, preferences.includeTraditional, rankSource) : null;
        // "Also traditional" only when a note documents the key unchanged in traditional writing.
        const alsoTraditional = entry.hanzi === head && entry.script === 'Simplified' && characterVariants.alsoTraditional.has(head);
        const content = <>{entry.script === 'Traditional' && <TileStampHint glyph={entry.hanzi} traditional/>}<strong lang="zh-CN">{entry.hanzi}</strong><span className="form-switch-text"><b>{entry.pinyin || 'Pinyin not recorded'}</b><small>{label(entry)}{usageOrder.loaded && <> · {rank === null ? 'Unranked' : `${rankName} #${rank.toLocaleString('en-US')}`}</>}{alsoTraditional && <><br/>Simplified &amp; Traditional</>}</small></span></>;
        return <Button key={entry.id} asChild variant="ghost" className={`radical-form-choice related-form-choice ${entry.script === 'Traditional' ? 'is-traditional' : ''} ${selected ? 'is-selected' : ''}`}>
          {selected
            ? <span aria-current="true" title={switchFormHint(entry.hanzi, true)}>{content}</span>
            : <Link to="/characters" search={prev => { const { variant: _variant, ...rest } = prev as CharactersSearch; return { ...rest, tab: kind, id: entry.id }; }} replace resetScroll={false} data-replace="true" title={openDetailsHint(entry.hanzi, kind)} aria-label={openDetailsHint(entry.hanzi, kind)}>{content}</Link>}
        </Button>;
      })}
    </div>
    <AssociationNotes forms={[head, ...forms.map(entry => entry.hanzi).filter(form => form !== head)]}/>
  </div>;
}

// Regional forms: characters whose recorded Taiwan and Hong Kong written shapes differ
// (峰 / 峯, 裡 / 裏). A presentation layer only: it states the regions in one plain sentence
// per difference and links the exact forms that have their own Characters record and are not
// already offered by this card's Script forms or Related characters tiles. Each form keeps its
// own card, reading, meaning, rank and strokes; nothing is merged. A difference a pair note on
// this card already explains keeps its links but not a repeated sentence (regionalFormsFor). Tile switches replace the
// history entry like the other form switches. Traditional tiles hide when Include
// traditional is off, as in Related characters.
export function RegionalForms({ glyph }: { glyph: string }) {
  const { preferences } = useWorkspace();
  const found = regionalFormsFor(glyph);
  const triple = preferences.includeTraditional ? regionalTraditionalTriple(glyph) : null;
  const inSelector = triple ? new Set([triple.simplified, triple.taiwan, triple.hongKong]) : new Set<string>();
  const coveredBySelector = (entry: RegionalForm) =>
    inSelector.size > 0 && [entry.glyph, ...entry.taiwan, ...entry.hongKong].every(form => inSelector.has(form));
  const entries = found.map(item => item.entry);
  const sentences = found.filter(item => !item.explained && !coveredBySelector(item.entry)).map(item => regionalFormSentence(item.entry));
  const onCard = new Set([...(preferences.includeTraditional ? selectorScriptGroup(glyph) : scriptGroup(glyph)), ...relatedGroup(glyph)]);
  const records = new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry]));
  const others = [...new Set(entries.flatMap(entry => [entry.glyph, ...entry.taiwan, ...entry.hongKong]))].filter(form => !onCard.has(form))
    .flatMap(form => { const entry = records.get(form); return entry && (preferences.includeTraditional || entry.script !== 'Traditional') ? [entry] : []; });
  const current = records.get(glyph);
  const tiles = others.length && current ? [current, ...others] : [];
  if (!sentences.length && !tiles.length) return null;
  return <div className="radical-family-section script-forms related-forms regional-forms">
    <h3 className="eyebrow flex-wrap"><Globe size={13} aria-hidden="true"/><span>REGIONAL FORMS</span><SourceInfo inline className="detail-footnote">Written shapes recorded for Taiwan and Hong Kong. Each form keeps its own card, reading, meaning, strokes and rank; a different shape does not mean every meaning matches.<br/>Regional shapes · OpenCC character tables</SourceInfo></h3>
    {sentences.map(sentence => <p key={sentence} className="association-note-text regional-form-line">{sentence}</p>)}
    {tiles.length > 0 && <div className="radical-form-list" role="group" aria-label={`Regional forms of ${glyph}`}>
      {tiles.map(entry => {
        const selected = entry.hanzi === glyph;
        const rankSource = kindRankSource('Characters', preferences.rankSource);
        const rankName = RANK_SOURCES.find(item => item.id === rankSource)?.label ?? 'Written';
        const rank = usageOrder.loaded ? usageRank(entry, 'Characters', preferences.includeTraditional, rankSource) : null;
        const content = <>{entry.script === 'Traditional' && <TileStampHint glyph={entry.hanzi} traditional/>}<strong lang="zh-CN">{entry.hanzi}</strong><span className="form-switch-text"><b>{entry.pinyin || 'Pinyin not recorded'}</b><small>{usageOrder.loaded ? rank === null ? 'Unranked' : `${rankName} #${rank.toLocaleString('en-US')}` : ''}</small></span></>;
        return <Button key={entry.id} asChild variant="ghost" className={`radical-form-choice related-form-choice ${entry.script === 'Traditional' ? 'is-traditional' : ''} ${selected ? 'is-selected' : ''}`}>
          {selected
            ? <span aria-current="true" title={switchFormHint(entry.hanzi, true)}>{content}</span>
            : <Link to="/characters" search={prev => { const { variant: _variant, ...rest } = prev as CharactersSearch; return { ...rest, tab: 'Characters', id: entry.id }; }} replace resetScroll={false} data-replace="true" title={openDetailsHint(entry.hanzi, 'Characters')} aria-label={openDetailsHint(entry.hanzi, 'Characters')}>{content}</Link>}
        </Button>;
      })}
    </div>}
  </div>;
}

/**
 * Simplified | Traditional switch of one idiom, below its heading (the heading itself always
 * shows the Simplified entry). Inputs: the two recorded written forms and which one is being
 * studied; `hideGlyph` blurs the tiles in Recall. Choosing a tile only sets `form` in the URL
 * search with a replaced history entry (same card, like every other form switch); the card then
 * draws, breaks down and annotates that form's own characters.
 */
/** Recorded vocabulary forms share the idiom selector; multiple traditional forms retain exact URLs. */
export function VocabularyForms({ simplified, traditional, selected, hideGlyph = false, idiom = false }: { simplified: string; traditional: readonly string[]; selected: string; hideGlyph?: boolean; idiom?: boolean }) {
  const tiles = [{ text: simplified, label: 'Simplified', form: undefined }, ...traditional.map((text, index) => ({ text, label: 'Traditional', form: index === 0 ? 'traditional' : text }))];
  const recordedHint = traditional.length === 1 && !idiom ? oneToOneRecordedWordHint(simplified, traditional[0]!) : undefined;
  return <div className="radical-family-section script-forms form-switch idiom-forms">
    <div className={`radical-form-list${tiles.length > 2 ? ' is-multiple' : ''}`} role="group" aria-label={`Script forms of ${simplified}`} style={{ '--form-switch-cols': formSwitchColumns(tiles.length) } as CSSProperties}>
      <FormSwitchThumb/>
      {/* Every recorded idiom traditional field is one distinct counterpart of its simplified
          headword; the badge never certifies an inferred or context-dependent character pair. */}
      {traditional.length === 1 && (idiom || recordedHint) && <span className="form-pair-marker"><VerifiedPairBadge glyph={traditional[0]!} simplified={simplified} idiom={idiom} recordedHint={recordedHint}/></span>}
      {tiles.map(tile => {
        const current = tile.text === selected;
        const hint = current ? `Drawing the ${tile.label.toLowerCase()} form` : `Draw the ${tile.label.toLowerCase()} form`;
        return <Button key={tile.text} asChild variant="ghost" className={`radical-form-choice ${tile.form ? 'is-traditional' : ''} ${current ? 'is-selected' : ''}`}>
          {/* The character position belongs to the other form's character list, so it restarts. */}
          <Link to="." search={((prev: Record<string, unknown>) => { const { form: _form, focus: _focus, ...rest } = prev; return tile.form ? { ...rest, form: tile.form } : rest; }) as never} replace resetScroll={false} data-replace="true" aria-current={current ? 'true' : undefined} title={hint} aria-label={`${tile.label} form · ${hint}${tiles.length > 2 ? ` ${tile.text}` : ''}`}>
            {!hideGlyph && tile.form && <TileStampHint glyph={tile.text} traditional counterpart={simplified}/>}<FormSwitchGlyph glyph={tile.text} hidden={hideGlyph}/><span className="form-switch-text"><b>{tile.label}</b></span>
          </Link>
        </Button>;
      })}
    </div>
  </div>;
}

export function IdiomForms({ simplified, traditional, selected, hideGlyph = false }: { simplified: string; traditional: string; selected: 'simplified' | 'traditional'; hideGlyph?: boolean }) {
  return <VocabularyForms simplified={simplified} traditional={[traditional]} selected={selected === 'traditional' ? traditional : simplified} hideGlyph={hideGlyph} idiom/>;
}

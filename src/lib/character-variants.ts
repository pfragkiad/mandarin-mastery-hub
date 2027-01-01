// Simplified ↔ traditional script groups (public/data/character-variants-v1.4.0.json, v1.4.0, owner-curated from
// the original Unihan import, scripts/import-character-variants.py). Loaded lazily with
// the catalogue. Groups only decide presentation — which records share one library card;
// every glyph keeps its own record, reading, meaning, rank and strokes.
//
// v1.4.0 also records per-pair associationNotes. A pair classified
// `context_dependent_not_error` (了 ↔ 瞭, 后 ↔ 後, 发 ↔ 發/髮 …) is a possible correspondence
// for some meanings only, so the whole association set of that simplified key is kept OFF
// shared cards: each form gets its own card and the set is presented as "Related written
// forms" with the recorded explanation, example and caveat. Ordinary associations
// (no note, or orthographic / regional / traditional-column / attested alternate notes on
// a key with no context-dependent pair) keep sharing one card as before.

/** One recorded note for a simplified → traditional association (verbatim from v1.4.0). */
export type AssociationNote = {
  classification: string;
  explanation: string;
  example?: string;
  usageCaveat?: string;
  unchangedSense?: string;
  sourceUrl?: string;
  evidenceScope?: string;
  /** Present only on strictly one-to-one printed-shape pairs (兑 ↔ 兌): the plain sentence
   *  naming which region writes which shape. Separate from verified1to1 (simplification pairs). */
  oneToOneShape?: { regions: string };
  lexicalEvidence?: { examples?: { simplifiedInput: string; attestedTargets: { attestedForm: string }[] }[] };
};

export type CharacterVariantFile = {
  schemaVersion: number;
  source: string;
  groups: Record<string, string[]>;
  revision?: { version?: string };
  verified1to1?: Record<string, Record<string, string>>;
  associationNotes?: Record<string, Record<string, AssociationNote>>;
  regionalForms?: RegionalForm[];
};

/** One character whose recorded Taiwan and Hong Kong written shapes differ (targets in
 *  source order; an unchanged side lists the character itself). Presentation only. */
export type RegionalForm = { glyph: string; taiwan: string[]; hongKong: string[] };

/** Classifications whose correspondence depends on meaning/context and so never share a card. */
export const CONTEXT_DEPENDENT = 'context_dependent_not_error';

/** Regional traditional pairs whose forms differ in meaning (顎 jaw vs 齶 palate),
 *  so they must stay separate instead of sharing a Simplified / Traditional (TW) / (HK) selector. */
const REGIONAL_TRADITIONAL_MEANING_DIFF = new Set(['腭', '顎', '齶']);

/** One-to-one Simplified + Taiwan Traditional + Hong Kong Traditional triple with no meaning change. */
export type RegionalTraditionalTriple = { simplified: string; taiwan: string; hongKong: string };

/** Simplified-radical → Traditional Kangxi radical heading pairs that always share a card
 *  even when the simplified key also has a context-dependent form (卤 ↔ 鹵 are both Kangxi
 *  radical #197, while 滷 "gravy/brine" keeps its own card under Related characters). */
const RADICAL_SCRIPT_PAIRS: Record<string, string> = { 卤: '鹵' };

export const characterVariants = {
  source: '',
  version: '',
  /** Card groups: simplified head → traditional forms that share its card. */
  groups: {} as Record<string, string[]>,
  head: {} as Record<string, string>,
  /** Context-dependent association sets: simplified key → every recorded traditional form. */
  related: {} as Record<string, string[]>,
  relatedHead: {} as Record<string, string>,
  verified1to1: {} as Record<string, Record<string, string>>,
  notes: {} as Record<string, Record<string, AssociationNote>>,
  /** Simplified keys documented as staying unchanged in traditional writing for some meaning. */
  alsoTraditional: new Set<string>(),
  /** Regional differences indexed by every exact form they mention. */
  regional: new Map<string, RegionalForm[]>(),
};

/** True when a note documents the simplified key itself remaining unchanged in traditional
 *  writing: a recorded `unchangedSense`, an example written "A → A" containing the key
 *  (皇后 → 皇后, 茶几 → 茶几), or lexical evidence attesting the unchanged input. Never inferred
 *  from the classification alone. */
export function documentsUnchangedUse(simplified: string, note: AssociationNote) {
  if (note.unchangedSense?.trim()) return true;
  for (const part of (note.example ?? '').split(';')) {
    const match = part.match(/^\s*(\S+)\s*→\s*(\S+)/);
    if (match?.[1] && match[1] === match[2] && match[1].includes(simplified)) return true;
  }
  return (note.lexicalEvidence?.examples ?? []).some(example => example.simplifiedInput.includes(simplified) && example.attestedTargets.some(target => target.attestedForm === example.simplifiedInput));
}

export function hydrateCharacterVariants(file: CharacterVariantFile) {
  const notes = file.associationNotes ?? {};
  characterVariants.source = file.source;
  characterVariants.version = file.revision?.version ?? '';
  characterVariants.verified1to1 = file.verified1to1 ?? {};
  characterVariants.notes = notes;
  characterVariants.groups = {};
  characterVariants.head = {};
  characterVariants.related = {};
  characterVariants.relatedHead = {};
  characterVariants.alsoTraditional = new Set();
  characterVariants.regional = new Map();
  for (const entry of file.regionalForms ?? []) {
    for (const form of new Set([entry.glyph, ...entry.taiwan, ...entry.hongKong])) characterVariants.regional.set(form, [...(characterVariants.regional.get(form) ?? []), entry]);
  }
  for (const [simplified, forms] of Object.entries(file.groups)) {
    const keyNotes = notes[simplified] ?? {};
    const contextual = forms.some(form => keyNotes[form]?.classification === CONTEXT_DEPENDENT);
    if (contextual) {
      const radicalPartner = RADICAL_SCRIPT_PAIRS[simplified];
      const paired = radicalPartner && forms.includes(radicalPartner) ? [radicalPartner] : [];
      const related = paired.length > 0 ? forms.filter(form => !paired.includes(form)) : forms;
      if (paired.length > 0) {
        characterVariants.groups[simplified] = paired;
        for (const form of paired) characterVariants.head[form] = simplified;
      }
      if (related.length > 0) {
        characterVariants.related[simplified] = related;
        for (const form of related) characterVariants.relatedHead[form] = simplified;
      }
      if (forms.some(form => keyNotes[form] && documentsUnchangedUse(simplified, keyNotes[form]))) characterVariants.alsoTraditional.add(simplified);
    } else {
      characterVariants.groups[simplified] = forms;
      for (const form of forms) characterVariants.head[form] = simplified;
    }
  }
}

/** The simplified glyph that owns this glyph's card (itself when it heads or has no group). */
export const scriptHead = (glyph: string) => characterVariants.head[glyph] ?? glyph;
/** Simplified head first, then its recorded traditional forms; a lone glyph returns [glyph]. */
export const scriptGroup = (glyph: string) => { const head = scriptHead(glyph); return [head, ...(characterVariants.groups[head] ?? [])]; };

/** Clean Simplified + Traditional (TW) + Traditional (HK) triple when Taiwan and Hong Kong
 *  record distinct one-to-one traditional shapes with no change of meaning (e.g. 湿 / 溼 / 濕).
 *  Context-dependent sets (台/臺/檯, 参/參/蔘, 里/裏/裡), printed-shape pairs where HK uses the
 *  simplified form (兑/兌), and meaning-differing pairs (腭/顎/齶) return null. */
export function regionalTraditionalTriple(glyph: string): RegionalTraditionalTriple | null {
  if (REGIONAL_TRADITIONAL_MEANING_DIFF.has(glyph)) return null;
  const candidates = new Set<RegionalForm>();
  for (const form of scriptGroup(glyph)) {
    for (const entry of characterVariants.regional.get(form) ?? []) candidates.add(entry);
  }
  for (const entry of candidates) {
    if (entry.taiwan.length !== 1 || entry.hongKong.length !== 1) continue;
    const tw = entry.taiwan[0]!;
    const hk = entry.hongKong[0]!;
    if (tw === hk || REGIONAL_TRADITIONAL_MEANING_DIFF.has(tw) || REGIONAL_TRADITIONAL_MEANING_DIFF.has(hk)) continue;
    if (characterVariants.relatedHead[tw] || characterVariants.relatedHead[hk] || characterVariants.related[tw] || characterVariants.related[hk]) continue;
    const twHead = characterVariants.head[tw];
    const hkHead = characterVariants.head[hk];
    const simplified = twHead && hkHead ? (twHead === hkHead ? twHead : undefined) : (twHead ?? hkHead);
    if (!simplified || simplified === tw || simplified === hk) continue;
    if (glyph === simplified || glyph === tw || glyph === hk) return { simplified, taiwan: tw, hongKong: hk };
  }
  return null;
}

/** Forms offered in the Characters detail/practice form selector: adds the Taiwan/Hong Kong
 *  traditional partner for clean one-to-one triples so all three switch directly at the top. */
export function selectorScriptGroup(glyph: string): string[] {
  const triple = regionalTraditionalTriple(glyph);
  if (!triple) return scriptGroup(glyph);
  const rest = (characterVariants.groups[triple.simplified] ?? []).filter(form => form !== triple.taiwan && form !== triple.hongKong);
  return [triple.simplified, triple.taiwan, triple.hongKong, ...rest];
}

/** Region tag ('TW' or 'HK') for a traditional tile inside a clean three-form selector, else null. */
export function regionalTraditionalTag(glyph: string, form: string): 'TW' | 'HK' | null {
  const triple = regionalTraditionalTriple(glyph);
  if (!triple) return null;
  if (form === triple.taiwan) return 'TW';
  if (form === triple.hongKong) return 'HK';
  return null;
}

/** Context-dependent association set containing `glyph` (simplified key first), or [] when none. */
export const relatedGroup = (glyph: string) => {
  const head = characterVariants.relatedHead[glyph] ?? (characterVariants.related[glyph] ? glyph : undefined);
  return head ? [head, ...(characterVariants.related[head] ?? [])] : [];
};
/** Recorded note for the association between a simplified key and one traditional form. */
export const associationNote = (simplified: string, traditional: string) => characterVariants.notes[simplified]?.[traditional];

/** 2013 《通用规范汉字表》 Appendix 1 row number when the pair is verified 1-to-1 across
 *  Appendix 1 and OpenCC 1.4.2 (with no Taiwan/HK glyph divergence), or undefined. */
export const verifiedOneToOneRow = (simplified: string, traditional: string) => characterVariants.verified1to1[simplified]?.[traditional];

/** Hint for the 1-1 marker, or undefined when the exact pair is not one-to-one. Two separate
 *  facts qualify: a verified simplification pair (书 ↔ 書) and a strict printed-shape pair
 *  (兑 ↔ 兌), whose hint names the regions instead of promising one traditional form for
 *  Taiwan and Hong Kong. Contextual, multi-form and unreviewed pairs never qualify. */
export const VERIFIED_PAIR_HINT = 'These are a one-to-one simplified–traditional pair. The traditional form is the same in Taiwan and Hong Kong.';
export function oneToOnePairHint(simplified: string, traditional: string) {
  if (verifiedOneToOneRow(simplified, traditional)) return VERIFIED_PAIR_HINT;
  const shape = associationNote(simplified, traditional)?.oneToOneShape;
  return shape ? `These are a one-to-one pair: two printed shapes of the same character, not a simplification. ${shape.regions}` : undefined;
}

/** A source-recorded word pair qualifies only when each changed position is independently verified. */
export function oneToOneRecordedWordHint(simplified: string, traditional: string): string | undefined {
  const left = Array.from(simplified);
  const right = Array.from(traditional);
  if (left.length !== right.length || simplified === traditional) return undefined;
  const changed = left.flatMap((glyph, index) => glyph === right[index] ? [] : [[glyph, right[index]!] as const]);
  if (!changed.every(([from, to]) => oneToOnePairHint(from, to))) return undefined;
  return `These recorded word forms differ only in verified one-to-one character pairs: ${changed.map(([from, to]) => `${from} / ${to}`).join(', ')}.`;
}

const listed = (forms: string[]) => forms.length > 1 ? `${forms.slice(0, -1).join(', ')} or ${forms[forms.length - 1]}` : forms[0] ?? '';
/** Plain sentence for one regional difference, stated only from its recorded targets. When
 *  one side keeps the character unchanged, that side anchors the sentence so a narrower form
 *  (蔘) never reads as replacing every use of the other (參). */
export function regionalFormSentence({ glyph, taiwan, hongKong }: RegionalForm) {
  const keeps = (side: string[]) => side.length === 1 && side[0] === glyph;
  if (keeps(taiwan) && !hongKong.includes(glyph)) return `Where Taiwan writes ${glyph}, Hong Kong writes ${listed(hongKong)}.`;
  if (keeps(hongKong) && !taiwan.includes(glyph)) return `Where Hong Kong writes ${glyph}, Taiwan writes ${listed(taiwan)}.`;
  return `For ${glyph}: Taiwan writes ${listed(taiwan)}; Hong Kong writes ${listed(hongKong)}.`;
}

/** Regional differences mentioning any form on the card of `glyph` (its script group and
 *  related set). `explained` marks the ones a displayed pair note on that card already covers
 *  by naming both regions and every form involved, so the sentence is not repeated; their
 *  forms still link to each other. */
export function regionalFormsFor(glyph: string): { entry: RegionalForm; explained: boolean }[] {
  const related = relatedGroup(glyph);
  const cardForms = [...new Set([...scriptGroup(glyph), ...related])];
  const heads = [scriptHead(glyph), ...(related[0] ? [related[0]] : [])];
  const explained = (entry: RegionalForm) => heads.some(head => Object.values(characterVariants.notes[head] ?? {}).some(note =>
    /Taiwan/.test(note.explanation) && /Hong Kong/.test(note.explanation) && [entry.glyph, ...entry.taiwan, ...entry.hongKong].every(form => note.explanation.includes(form))));
  return [...new Set(cardForms.flatMap(form => characterVariants.regional.get(form) ?? []))].map(entry => ({ entry, explained: explained(entry) }));
}
/** Sentences to show on that card: one per difference no pair note already explains. */
export const regionalFormSentences = (glyph: string) => regionalFormsFor(glyph).filter(item => !item.explained).map(item => regionalFormSentence(item.entry));

/** Collapse grouped traditional records into their simplified card, keeping first-seen order.
 * `all` resolves a head that the filtered list itself lacks (e.g. a search matching only 爺).
 * `head` picks the card owner; Components pass componentCardHead so radical-family forms
 * (刂, ⺈) also fold into their main form's card. First-seen order means a card sits at its
 * best-ranked member's position in a rank-sorted list. */
export function collapseScriptForms<T extends { id: string; hanzi: string }>(entries: T[], all: T[], head: (glyph: string) => string = scriptHead): T[] {
  const byGlyph = new Map(all.map(entry => [entry.hanzi, entry]));
  const seen = new Set<string>();
  const out: T[] = [];
  for (const entry of entries) {
    const card = byGlyph.get(head(entry.hanzi)) ?? entry;
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    out.push(card);
  }
  return out;
}

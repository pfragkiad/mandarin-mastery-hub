import { glyphScript, knownCatalogueGlyphs, type DecompositionNode } from './character-library';
import { isExcludedGraphicalCodePoint } from './babelstone-components';
import { catalog } from './catalog-store';
import { resolveEnrichment, treeEncoding, visibleGSourceDecompositions } from './character-enrichment';
import { inheritableCounterpart, resolveEtymology, type EtymologyView } from './etymology';
import { howellInline, howellPresentation } from './howell-structure';
import { hasKnownDecomposition } from './ids-tree';
import { contextualRadical, declaredRadicalHeading, occurrenceContext, sharedFamilyHeadings } from './radical-context';
import { graphicalRelationships, loadGraphicalRelationships } from './graphical-relationships';

/** The "combined reason" for reading an unlisted graphical part as a structural variant of a
 *  radical inside one character (owner's rule, all three legs required):
 *  ETYMOLOGY (Howell's account, or failing that Shuowen's "从…" formula, names the form as an element) + HANZI graphical structure
 *  (records that radical at the very same place) + DICTIONARY RADICAL (the character's own
 *  declared Unihan radical). The etymology may be the character's own entry or, when it has
 *  none, its single plain traditional counterpart's (现 → 現): the owner treats both as the
 *  same case. Shared by breakdown tiles and the graphical detail card so they always agree.
 *  Nothing is inferred from shape, and nothing of the form is copied onto the part.
 *
 *  ETYMOLOGY ALONE (owner's rule, 顼): where the radical and Hanzi legs cannot answer (顼's
 *  dictionary radical is 頁), the etymology still identifies the part when it names a form
 *  this very part is already owner-approved as in other characters (𤣩 → 玉; 頊: 从頁玉聲)
 *  and nothing conflicts: Howell keeps priority, exactly one such form is named, and that
 *  form is not itself another part of the same breakdown. See occurrenceForm.
 *
 *  RADICAL ALONE (owner's rule, 琏; the weaker group): a character with no etymology notes
 *  at all (none of its own, none through a traditional counterpart) is still identified when
 *  its dictionary radical is clear at this place: the Hanzi structure records it there, or
 *  the part is already approved as exactly that radical elsewhere. Notes that exist but do
 *  not name the form are never overridden this way (有: radical 月, Howell reads meat). */

/** The Hanzi leaf at `path`, only when both trees are laid out the same way down to this
 *  place (same operator and number of parts at every step), so the two leaves really are the
 *  same slot. Null otherwise. */
function alignedLeaf(hanziTree: DecompositionNode | undefined, gTree: DecompositionNode | undefined, path: readonly number[]): DecompositionNode | null {
  if (!hanziTree || !gTree) return null;
  let node: DecompositionNode | undefined = hanziTree;
  let mirror: DecompositionNode | undefined = gTree;
  for (const step of path) {
    if (!node || !mirror || node.glyph !== mirror.glyph || node.children?.length !== mirror.children?.length) return null;
    node = node.children?.[step]; mirror = mirror.children?.[step];
  }
  return node && mirror && !node.children?.length && !mirror.children?.length ? node : null;
}

/** The Kangxi radical the Hanzi graphical structure records at `path` of the same character.
 *  It answers only when both trees are laid out the same way down to this place and the
 *  Hanzi leaf there resolves to the character's own declared (Unihan) radical: 王 on the left
 *  of 现 is 玉 #96. Anything else (no tree, a different layout, a position guess, several
 *  candidates) yields null. */
export function structuralRadicalAt(parent: string, hanziTree: DecompositionNode | undefined, gTree: DecompositionNode | undefined, path: readonly number[]): string | null {
  const node = alignedLeaf(hanziTree, gTree, path);
  const place = node && hanziTree ? occurrenceContext(hanziTree, parent, [...path]) : null;
  if (!node || !place) return null;
  const context = contextualRadical(node.glyph, place.position, place.owner);
  const declared = declaredRadicalHeading(parent);
  // A canonical radical already has its exact identity and needs no contextual
  // conversion flag. The enclosing component's radical cannot replace the
  // parent character's required dictionary leg; position-only guesses also fail.
  return declared && context.basis !== 'position' && context.radicals.length === 1
    && context.radicals[0]!.glyph === declared ? declared : null;
}

/** Which source supplied the etymology leg, and under which headword. */
export type EtymologyEvidence = { headword: string; source: 'howell' | 'shuowen' };

/** Shuowen's own structural formula: the form stands after 从 in the same sentence, as the
 *  meaning part ("从玉敻聲") or the sound part ("从頁玉聲"). Sound glosses (讀若…) and
 *  alternative readings (一曰…) after the formula never count. */
function shuowenNames(text: string, target: string) {
  return text.split('。').some(sentence => {
    const at = sentence.indexOf('从');
    return at >= 0 && (sentence.slice(at + 1).split(/讀|一曰/u)[0] ?? '').includes(target);
  });
}
/** Applicable notes: a verified view when present, null for confirmed absence,
 *  undefined when lookup/integrity failed. Only confirmed absence permits Tier D. */
async function etymologyNotes(parent: string): Promise<EtymologyView | null | undefined> {
  const own = await resolveEtymology({ recordId: `Characters:${parent}`, glyph: parent });
  if (!own) return undefined;
  if (own.entries.length) return own;
  if (own.status !== 'no-exact-headword') return undefined;
  const form = inheritableCounterpart(own, glyph => glyphScript(glyph) === 'Traditional');
  if (!form) return null;
  const view = await resolveEtymology({ recordId: form.recordId, glyph: form.glyph });
  if (!view) return undefined;
  return view.entries.length ? view : view.status === 'no-exact-headword' ? null : undefined;
}

/** Etymology leg: do the notes shown for `parent` name `target` as one of its elements? It
 *  reads exactly the notes the Etymology tab shows for that character: its own entries, or,
 *  with none of its own, the single plain traditional counterpart's (现 → 現), by the same
 *  inheritableCounterpart rule. Howell has priority; Shuowen is consulted only when Howell
 *  has no entry at all. What counts, and nothing else:
 *  - Howell: an exact hanzi in the parsed "Elements" line ("見# appear + 玉 jewel"), or the
 *    entry's own "<headword> adds <form>" sentence ("環 adds 玉 jewel");
 *  - Shuowen: the original Chinese formula after 从 ("从玉敻聲", "从頁玉聲"), never the
 *    English draft.
 *  Other prose mentions never count. Null on any load or integrity failure. */
export async function etymologyEvidence(parent: string, target: string): Promise<EtymologyEvidence | null> {
  const view = await etymologyNotes(parent);
  if (!view) return null;
  for (const entry of view.entries) {
    if (entry.sourceId !== 'howell') continue;
    const named = howellPresentation(entry.text).blocks.some(block => block.kind === 'composition'
      && block.parts.some(part => howellInline(part.text).some(token => token.kind === 'glyph' && token.glyph === target)));
    if (named || entry.text.includes(`${view.glyph} adds ${target}`)) return { headword: view.glyph, source: 'howell' };
  }
  // Howell has priority: where he has an entry that does not name the form (有: Howell reads
  // the part differently from Shuowen's 从月), Shuowen never overrides him.
  if (view.entries.some(entry => entry.sourceId === 'howell')) return null;
  for (const entry of view.entries) {
    if (entry.sourceId === 'shuowen' && entry.headword === view.glyph && shuowenNames(entry.text, target)) return { headword: view.glyph, source: 'shuowen' };
  }
  return null;
}

/** How a place was identified: all three legs, the etymology alone (no conflict), or, the
 *  weaker group, the dictionary radical alone where no etymology notes exist. */
export type IdentificationBasis = 'combined' | 'etymology' | 'radical';
export type OccurrenceForm = ({ basis: 'combined' | 'etymology' } & EtymologyEvidence | { basis: 'radical' }) & { form: string };

const approvedCache = new Map<string, Promise<{ forms: string[]; parents: Set<string> }>>();
/** The owner-approved links of this exact part token, re-verified against live data by the
 *  relationships adapter: the forms it is approved as, and the characters approved. */
function approvedLinks(part: string) {
  const key = `${catalog.version}|${part}`;
  let hit = approvedCache.get(key);
  if (!hit) {
    hit = (async () => {
      const partIds = [...new Set((await loadGraphicalRelationships()).filter(row => row.token === part).map(row => row.partId))];
      const rows = (await Promise.all(partIds.map(partId => graphicalRelationships({ partId })))).flat().filter(row => row.token === part);
      return { forms: [...new Set(rows.map(row => row.target.glyph))], parents: new Set(rows.map(row => row.parent.glyph)) };
    })().catch(() => ({ forms: [], parents: new Set<string>() }));
    approvedCache.set(key, hit);
  }
  return hit;
}
/** The forms this part is owner-approved as in other characters. Empty with no approval. */
export async function approvedForms(part: string): Promise<string[]> {
  return (await approvedLinks(part)).forms;
}

function leaves(node: DecompositionNode): string[] {
  return node.children?.length ? node.children.flatMap(leaves) : [node.glyph];
}

/** The form one not-yet-approved occurrence of `part` in `parent` stands for, or null.
 *  1. combined: `structuralRadical` (Hanzi structure + dictionary radical, see
 *     structuralRadicalAt) is named by the etymology;
 *  2. etymology alone: the etymology names exactly one form this part is approved as
 *     elsewhere, and that form is not itself another leaf of this breakdown (the source
 *     could then mean that leaf). Howell's priority lives in etymologyEvidence;
 *  3. radical alone: no etymology notes exist, and the dictionary radical is clear here
 *     (`structuralRadical`, or the declared radical is a form this part is approved as). */
export async function occurrenceForm(part: string, parent: string, structuralRadical: string | null, gTree: DecompositionNode | undefined): Promise<OccurrenceForm | null> {
  if (structuralRadical) {
    const evidence = await etymologyEvidence(parent, structuralRadical);
    if (evidence) return { form: structuralRadical, basis: 'combined', ...evidence };
  }
  const present = gTree ? leaves(gTree) : null;
  const approved = present ? (await approvedForms(part)).filter(form => !present.includes(form)) : [];
  const named: OccurrenceForm[] = [];
  for (const form of approved) {
    const evidence = await etymologyEvidence(parent, form);
    if (evidence) named.push({ form, basis: 'etymology', ...evidence });
  }
  if (named.length) return named.length === 1 ? named[0]! : null;
  // 3. radical alone, only where no etymology notes exist to ask.
  if (await etymologyNotes(parent) !== null) return null;
  if (structuralRadical) return { form: structuralRadical, basis: 'radical' };
  const declared = declaredRadicalHeading(parent);
  return declared && approved.includes(declared) ? { form: declared, basis: 'radical' } : null;
}

/** One character where a part is identified without its own approval: `form` is the related
 *  form and `basis` which rule applied; with an etymology basis, `headword` is the entry
 *  that names it (the character itself or its traditional counterpart) and `source` that
 *  entry's dictionary. */
export type CombinedReasonParent = { parent: string } & OccurrenceForm;

/** Every leaf path of `part` in a tree, in reading order. */
function leafPaths(node: DecompositionNode, part: string, path: number[] = []): number[][] {
  if (!node.children?.length) return node.glyph === part ? [path] : [];
  return node.children.flatMap((child, index) => leafPaths(child, part, [...path, index]));
}

const cache = new Map<string, Promise<CombinedReasonParent | null>>();
/** Checks one character: `tree` is its recorded Hanzi graphical structure. The G-source tree
 *  comes only from the checksum-validated enrichment, so a stale sidecar fails closed. */
export function combinedReasonParent(part: string, parent: string, tree: DecompositionNode | undefined): Promise<CombinedReasonParent | null> {
  const key = `${catalog.version}|${part}|${parent}|${JSON.stringify(treeEncoding(tree))}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const promise = (async () => {
    if (!tree) return null;
    const hanzi = hasKnownDecomposition(tree) ? tree : undefined;
    const record = await resolveEnrichment(parent, tree);
    for (const alternative of visibleGSourceDecompositions(record)) {
      if (!alternative.tree) continue;
      for (const path of leafPaths(alternative.tree, part)) {
        const found = await occurrenceForm(part, parent, structuralRadicalAt(parent, hanzi, alternative.tree, path), alternative.tree);
        if (found) return { parent, ...found };
      }
    }
    return null;
  })().catch(() => null);
  cache.set(key, promise);
  return promise;
}

function allLeafPaths(node: DecompositionNode, path: number[] = []): { glyph: string; path: number[] }[] {
  if (!node.children?.length) return [{ glyph: node.glyph, path }];
  return node.children.flatMap((child, index) => allLeafPaths(child, [...path, index]));
}

/** For the Hanzi graphical structure of `parent`: the form identified at each place
 *  (key: child indexes joined by "."), taken from the G-source breakdown's graphical part at
 *  the very same slot — its approved occurrence, else occurrenceForm. The Hanzi tile there
 *  may then present that radical (王 in 顼 as jade, not king); contextualRadical still only
 *  accepts a recorded family form, so nothing is renamed by shape. Places where two
 *  G-source alternatives disagree are dropped. */
export async function identifiedHanziForms(parent: string, hanziTree: DecompositionNode | undefined, alternatives: readonly { tree?: DecompositionNode | null | undefined; expression: string; qualifiers: string }[]): Promise<Record<string, string>> {
  const found: Record<string, string> = {};
  const dropped = new Set<string>();
  if (!hanziTree) return found;
  const known = knownCatalogueGlyphs();
  const hanziLeaves = allLeafPaths(hanziTree);
  for (const alternative of alternatives) {
    if (!alternative.tree) return {};
    const gLeaves = new Map(allLeafPaths(alternative.tree).map(leaf => [leaf.path.join('.'), leaf]));
    for (const place of hanziLeaves) {
      const key = place.path.join('.');
      const leaf = gLeaves.get(key);
      if (!leaf || !alignedLeaf(hanziTree, alternative.tree, leaf.path)) { delete found[key]; dropped.add(key); continue; }
      // Only a numbered or unlisted Unicode graphical component can supply this
      // contextual pointer; an ordinary lexical G leaf keeps its own identity.
      const graphical = /^\{\d+\}$/.test(leaf.glyph) || ([...leaf.glyph].length === 1
        && !known.has(leaf.glyph) && !isExcludedGraphicalCodePoint(leaf.glyph.codePointAt(0)!));
      if (!graphical) { delete found[key]; dropped.add(key); continue; }
      const structural = structuralRadicalAt(parent, hanziTree, alternative.tree, leaf.path);
      const exact = (await graphicalRelationships({ parent, token: leaf.glyph, expression: alternative.expression, qualifiers: alternative.qualifiers, path: leaf.path }))[0];
      const form = exact?.target.glyph
        ?? (await occurrenceForm(leaf.glyph, parent, structural, alternative.tree))?.form;
      if (!form) { delete found[key]; dropped.add(key); continue; }
      if (dropped.has(key)) continue;
      if (found[key] && found[key] !== form) { delete found[key]; dropped.add(key); } else found[key] = form;
    }
  }
  return found;
}
/** A VISUAL STAND-IN (owner's generic rule for conflicting cases; 聽): the part is written
 *  like the shape that is `notForms` elsewhere (𤣩 → 玉), but this character's etymology
 *  notes exist and name none of those forms, so the shape here is not that form. Shown as a
 *  dual display: the modern shape (correct for writing) and the etymological origin (correct
 *  for understanding). `origin` is Howell's own wording when he places the part inside
 *  another character ("the right-hand element of 廷"); nothing is resolved beyond that. */
export type StandIn = { parent: string; notForms: string[]; headword: string; source: EtymologyEvidence['source']; origin: { phrase: string; glyph: string } | null };

/** Howell's "<place> element of <character>" wording, kept verbatim. */
const ORIGIN = /\b((?:the )?(?:(?:right|left)-hand|top|upper|lower|bottom|inner|outer|central|middle) (?:element|side|portion|part|half) of) (\p{Script=Han})/u;

const standInCache = new Map<string, Promise<StandIn | null>>();
/** Is `part` a visual stand-in in `parent`? Only for a part approved as some form elsewhere,
 *  in a character whose notes (own, or its plain traditional counterpart's) name none of
 *  those forms. Callers ask only for places that are neither approved nor identified. A
 *  character without notes is never a stand-in: it stays "not identified yet". */
export function standInOccurrence(part: string, parent: string): Promise<StandIn | null> {
  const key = `${catalog.version}|${part}|${parent}`;
  let hit = standInCache.get(key);
  if (!hit) {
    hit = (async () => {
      const { forms: notForms, parents } = await approvedLinks(part);
      // An approved character is never a stand-in, whatever the notes parser can read.
      const view = notForms.length && !parents.has(parent) ? await etymologyNotes(parent) : null;
      if (!view) return null;
      for (const form of notForms) if (await etymologyEvidence(parent, form)) return null;
      const howell = view.entries.find(entry => entry.sourceId === 'howell');
      const match = howell ? ORIGIN.exec(howell.text) : null;
      return { parent, notForms, headword: view.glyph, source: howell ? 'howell' as const : 'shuowen' as const, origin: match ? { phrase: match[1]!.replace(/^the /, ''), glyph: match[2]! } : null };
    })().catch(() => null);
    standInCache.set(key, hit);
  }
  return hit;
}

/** Stand-ins for places of the Hanzi graphical structure (key: child indexes joined by
 *  "."): a Hanzi leaf that is a recorded shape of a form (王 for 玉) which a G-source part of
 *  the same character merely stands in for. The tile then drops the look-alike's own
 *  reading and meaning (王 in 聽 is not "king"). Matching is by recorded family forms only. */
export async function hanziStandIns(parent: string, hanziTree: DecompositionNode | undefined, alternatives: readonly { tree?: DecompositionNode | null | undefined; expression: string; qualifiers: string }[]): Promise<Record<string, StandIn>> {
  const found: Record<string, StandIn> = {};
  const dropped = new Set<string>();
  if (!hanziTree) return found;
  const hanziLeaves = allLeafPaths(hanziTree);
  for (const alternative of alternatives) {
    if (!alternative.tree) return {};
    const gLeaves = new Map(allLeafPaths(alternative.tree).map(leaf => [leaf.path.join('.'), leaf]));
    for (const place of hanziLeaves) {
      const key = place.path.join('.');
      const leaf = gLeaves.get(key);
      let standIn: StandIn | null = null;
      if (leaf && alignedLeaf(hanziTree, alternative.tree, leaf.path) && (await approvedForms(leaf.glyph)).length
        && !(await graphicalRelationships({ parent, token: leaf.glyph, expression: alternative.expression, qualifiers: alternative.qualifiers, path: leaf.path })).length
        && !(await occurrenceForm(leaf.glyph, parent, structuralRadicalAt(parent, hanziTree, alternative.tree, leaf.path), alternative.tree))) {
        const candidate = await standInOccurrence(leaf.glyph, parent);
        const families = sharedFamilyHeadings(place.glyph);
        if (candidate?.notForms.some(form => families.includes(form))) standIn = candidate;
      }
      // Suppression belongs only to this aligned occurrence. A different or
      // unsupported alternative must not suppress a look-alike at another slot.
      if (!standIn) { delete found[key]; dropped.add(key); }
      else if (!dropped.has(key)) {
        if (found[key] && [...found[key]!.notForms].sort().join('|') !== [...standIn.notForms].sort().join('|')) {
          delete found[key]; dropped.add(key);
        } else found[key] = standIn;
      }
    }
  }
  return found;
}
export function resetCombinedReasonParents() { cache.clear(); approvedCache.clear(); standInCache.clear(); }

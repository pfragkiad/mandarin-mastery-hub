/** Presentation-only partitions of Wiktionary prose. Compound layout is authorized only
 * by an exact recorded Han-compound expansion, never by shape or inferred etymology.
 * Every separator is retained for source reconstruction; unknown syntax remains prose. */
import { fishPinyinSyllables } from './fish-pronunciation';
import { parsePinyin, toneMark } from './pinyin-guide';

export type WiktionaryTemplate = { name: string; expansion: string };
export type WiktionaryPiece = { sep: string; text: string };
export type WiktionaryBlock =
  | { kind: 'prose' | 'gap'; text: string }
  | { kind: 'compound'; header: string; parts: WiktionaryPiece[]; suffix: string }
  | { kind: 'path'; prefix: string; steps: WiktionaryPiece[] };
export type WiktionaryToken = { kind: 'text' | 'meaning' | 'glyph' | 'arrow' | 'reconstruction'; text: string };

/** Positions outside paired quotes and parentheses. Unbalanced notation cannot authorize
 * splitting. Apostrophes are not quote delimiters (e.g. one's, Old Chinese *l'oːɡ). */
function outside(text: string): number[] | null {
  const positions: number[] = [];
  let depth = 0, quote = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === quote && text[i - 1] !== '\\') quote = '';
    } else if (ch === '"' || ch === '“') quote = ch === '“' ? '”' : '"';
    else if (ch === '(') depth++;
    else if (ch === ')') { if (--depth < 0) return null; }
    else if (depth === 0) positions.push(i);
  }
  return depth || quote ? null : positions;
}
function pieces(text: string, separators: string[]): WiktionaryPiece[] | null {
  const positions = outside(text);
  if (!positions) return null;
  const out: WiktionaryPiece[] = [];
  let start = 0, pending = '';
  for (const i of positions) {
    if (i < start) continue;
    const sep = separators.find(value => text.startsWith(value, i));
    if (!sep) continue;
    out.push({ sep: pending, text: text.slice(start, i) });
    start = i + sep.length; pending = sep;
  }
  out.push({ sep: pending, text: text.slice(start) });
  return out;
}
function compound(expansion: string): Extract<WiktionaryBlock, { kind: 'compound' }> | null {
  const colon = outside(expansion)?.find(i => expansion[i] === ':');
  if (colon === undefined) return null;
  const headerEnd = colon + 1 + (expansion.slice(colon + 1).match(/^\s*/)?.[0].length ?? 0);
  const parts = pieces(expansion.slice(headerEnd), [' + ']);
  return parts && parts.length > 1 && parts.every(part => part.text.trim())
    ? { kind: 'compound', header: expansion.slice(0, headerEnd), parts, suffix: '' } : null;
}
function proseBlocks(text: string): WiktionaryBlock[] {
  return text.split(/(\r?\n)/).filter(Boolean).map(line => {
    if (/^\r?\n$/.test(line)) return { kind: 'gap', text: line };
    const prefix = line.match(/^\s*;?/)?.[0] ?? '';
    const steps = pieces(line.slice(prefix.length), [' > ', ' → ']);
    // Only an explicit chain of quoted translations is a meaning path; comparisons,
    // arrows inside a translation and linguistic formulas remain in their narrative.
    if (steps && steps.length > 1 && steps.every(step => /^(?:"[^"\n]+"|“[^”\n]+”)[.;]?\s*$/.test(step.text)))
      return { kind: 'path', prefix, steps };
    return { kind: 'prose', text: line };
  });
}
export function wiktionaryPresentation(text: string, templates: WiktionaryTemplate[]): WiktionaryBlock[] {
  const matches: { at: number; expansion: string; block: Extract<WiktionaryBlock, { kind: 'compound' }> }[] = [];
  for (const template of templates) {
    if (template.name !== 'Han compound' || !template.expansion) continue;
    const block = compound(template.expansion);
    if (!block) continue;
    let at = text.indexOf(template.expansion);
    while (at >= 0) {
      matches.push({ at, expansion: template.expansion, block });
      at = text.indexOf(template.expansion, at + template.expansion.length);
    }
  }
  matches.sort((a, b) => a.at - b.at || b.expansion.length - a.expansion.length);
  const blocks: WiktionaryBlock[] = [];
  let start = 0;
  for (const match of matches) {
    if (match.at < start) continue;
    const before = text.slice(start, match.at);
    const qualifier = /^(?:Possibly a |Originally an? |Perhaps an? )$/i.test(before) ? before : '';
    blocks.push(...proseBlocks(qualifier ? '' : before));
    start = match.at + match.expansion.length;
    // The sentence's period stays attached to its final part, never on a lone line.
    const suffix = text[start] === '.' ? '.' : '';
    blocks.push({ ...match.block, header: qualifier + match.block.header, suffix }); start += suffix.length;
  }
  blocks.push(...proseBlocks(text.slice(start)));
  return blocks;
}
export function wiktionarySourceText(blocks: WiktionaryBlock[]): string {
  return blocks.map(block => block.kind === 'compound'
    ? block.header + block.parts.map(part => part.sep + part.text).join('') + block.suffix
    : block.kind === 'path' ? block.prefix + block.steps.map(step => step.sep + step.text).join('') : block.text).join('');
}

// Source language labels and non-Han scripts identify explicitly foreign context,
// not OC/MC, Chinese dialects or the owner-allowed Japanese context.
// Never infer a language from Latin pronunciation.
const foreignContext = /\b(?:Tibetan|Burmese|Korean|Vietnamese|Thai|Khmer|Mizo|Lai|Mon|English|French|Sanskrit|Mongolian|Turkic|Lahu|Tangkhul|Manipuri|Kinnauri|Garo|Bisu|Qiang|Anong|Lhao Vo|Puroik|Achang|Naga|Tamangic|Bantawa|Malay|Indonesian|Jingpho|Ainu|Pali|Arabic|Persian|Manchu|Russian|Latin|Portuguese|Dutch|Hindi|Shan|Zhuang|Tai|Austroasiatic|Sino-Tibetan|Tibeto-Burman|Tagalog|Proto-(?!Chinese\b|Sinitic\b|Min\b)[A-Za-z-]+)\b|[\p{Script=Tibetan}\p{Script=Myanmar}\p{Script=Thai}\p{Script=Khmer}\p{Script=Hangul}\p{Script=Devanagari}\p{Script=Arabic}\p{Script=Cyrillic}]/u;
const offPageInstruction = /^see\s+(?:(?:also\s+)?(?:etymology\b|there\b|below\b|above\b|these entries\b|the latter\b|the etymology\b)|[^\n]*\bfor (?:more|further|etymology|this form's historical forms)\b)/i;

/** Learner-facing display exception: omit off-page instructions and foreign-language
 * context. Run after lossless source parsing so exact compound evidence and original
 * records are untouched. Sentence boundaries must be outside quotations/reconstructions;
 * malformed notation stays unchanged rather than authorizing a destructive guess. */
export function wiktionaryDisplayText(text: string): string {
  return text.split(/\r?\n/).map(line => {
    const positions = outside(line);
    if (!positions) return line;
    const sentences: string[] = [];
    let start = 0;
    for (const i of positions) {
      if (/[.!?]/.test(line[i] ?? '') && (!line[i + 1] || /\s/.test(line[i + 1] ?? ''))) {
        sentences.push(line.slice(start, i + 1)); start = i + 1;
      }
    }
    if (start < line.length) sentences.push(line.slice(start));
    return sentences.map(sentence => {
      const terminal = sentence.trim().match(/[.!?]$/)?.[0] ?? '';
      const clauses = pieces(sentence, ['; ', ';']) ?? [{ sep: '', text: sentence }];
      const kept = clauses.flatMap(clause => {
        const value = clause.text.trim().replace(/\s*\((?:see (?:above|below|there)[^()]*|etymology \d+[^()]*)\)/gi, '').trim();
        if (!value || offPageInstruction.test(value.replace(/^[:*#\s]+/, ''))) return [];
        const foreign = foreignContext.exec(value);
        if (!foreign) return [value];
        // A Chinese cognate list may end with a separately named foreign comparison.
        // Keep its exact Chinese prefix, but not the foreign list that follows it.
        const comma = outside(value)?.filter(i => i < foreign.index && value.slice(i, i + 2) === ', ').at(-1);
        if (comma !== undefined && /\p{Script=Han}/u.test(value.slice(0, comma))
          && value.slice(comma + 2, foreign.index).trim() === '') return [value.slice(0, comma)];
        return [];
      });
      if (!kept.length) return '';
      const result = kept.join('; ');
      return terminal && !/[.!?]$/.test(result) ? result + terminal : result;
    }).filter(Boolean).join(' ');
  }).filter(line => line.trim()).join('\n');
}
/** Paired quotes mark source translations, not dictionary senses. Reconstructions and
 * source pronunciation stay literal text; OC spans only receive presentation colour.
 * Only exact written Han characters are targets. */
export function wiktionaryInline(text: string): WiktionaryToken[] {
  const tokens: WiktionaryToken[] = [];
  let start = 0;
  for (const match of text.matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|\bOC\s+\*[^()\r\n“”;"\p{Script=Han}]*|\p{Script=Han}|[→←]| > /gu)) {
    const at = match.index;
    if (at > start) tokens.push({ kind: 'text', text: text.slice(start, at) });
    const value = match[0];
    tokens.push({ kind: value.startsWith('"') || value.startsWith('“') ? 'meaning'
      : value.startsWith('OC') ? 'reconstruction'
      : /^\p{Script=Han}$/u.test(value) ? 'glyph' : 'arrow', text: value });
    start = at + value.length;
  }
  if (start < text.length) tokens.push({ kind: 'text', text: text.slice(start) });
  return tokens;
}

/** Collapse only identical source text or a complete exact excerpt of another passage
 * for the same headword. All original records remain attached for attribution. Partial
 * overlaps, spelling changes and merely similar claims are never normalized or merged. */
export function wiktionaryPassages<T extends { text: string; headword: string }>(entries: T[]): { entry: T; sources: T[] }[] {
  const contains = (full: T, part: T) => {
    if (full.headword !== part.headword) return false;
    if (full.text === part.text) return true;
    if (!part.text) return false;
    let at = full.text.indexOf(part.text);
    while (at >= 0) {
      const before = Array.from(full.text.slice(0, at)).at(-1) ?? '';
      const after = Array.from(full.text.slice(at + part.text.length))[0] ?? '';
      if ((!before || !/[\p{L}\p{N}]/u.test(before)) && (!after || !/[\p{L}\p{N}]/u.test(after))) return true;
      at = full.text.indexOf(part.text, at + 1);
    }
    return false;
  };
  const owners = entries.map((entry, index) => ({ entry, index })).filter(({ entry, index }) =>
    !entries.some((other, j) => (other.text.length > entry.text.length || (other.text === entry.text && j < index)) && contains(other, entry)));
  const groups = owners.map(owner => ({ ...owner, sources: [] as T[], first: entries.length }));
  entries.forEach((entry, index) => {
    const group = groups.find(candidate => contains(candidate.entry, entry));
    if (group) { group.sources.push(entry); group.first = Math.min(group.first, index); }
  });
  return groups.sort((a, b) => a.first - b.first).map(({ entry, sources }) => ({ entry, sources }));
}

/** Explicit Mandarin pinyin immediately after its written Han reference. Reuse the
 * shared syllable splitter and tone formatter, require recorded tone information and
 * one syllable per written character, and retain the original slices for reconstruction.
 * OC/MC, starred reconstructions and foreign romanizations never become speech controls. */
export function wiktionaryReadings(text: string): { text: string; reading?: string; glyph?: string }[] {
  const out: { text: string; reading?: string; glyph?: string }[] = [];
  let start = 0;
  for (const match of text.matchAll(/\(([^()\n]+)\)/g)) {
    const glyph = text.slice(0, match.index).match(/([\p{Script=Han}]+)\s*$/u)?.[1];
    const raw = match[1]?.split(',')[0]?.trim() ?? '';
    if (!glyph || !raw || !/^[a-züv:āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹ1-5\s'’-]+$/i.test(raw)
      || !/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹ1-5]/i.test(raw)) continue;
    const syllables = fishPinyinSyllables(raw);
    if (!syllables || syllables.length !== Array.from(glyph).length) continue;
    const parsed = syllables.map(parsePinyin);
    if (parsed.some(syllable => !syllable)) continue;
    const offset = match.index + 1 + (match[1]?.indexOf(raw) ?? 0);
    out.push({ text: text.slice(start, offset) }, { text: text.slice(offset, offset + raw.length), glyph,
      reading: parsed.map(syllable => syllable ? toneMark(syllable.base, syllable.tone ?? 5) : '').join(' ') });
    start = offset + raw.length;
  }
  out.push({ text: text.slice(start) });
  return out;
}

/** Quotation marks identify an English source gloss, not Howell's Japanese meaning
 * notation. Omit only the paired outer marks for display; the source token stays intact. */
export function wiktionaryTranslationText(text: string): string {
  return /^(?:"[^"\n]*"|“[^”\n]*”)$/.test(text) ? text.slice(1, -1) : text;
}

/** Existing source word readings suppress automatic character pronunciations too:
 * a word's exact reading must never be reinterpreted as readings of its constituents. */
export function wiktionaryPronunciationGlyphs(text: string): string[] {
  return [...new Set(wiktionaryReadings(text).flatMap(piece => piece.reading && piece.glyph ? Array.from(piece.glyph) : []))];
}

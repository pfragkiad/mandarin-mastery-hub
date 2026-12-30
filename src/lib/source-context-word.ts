import type { Word } from './mandarin';
import type { CatalogRow } from './catalog-store';
import { parsePinyin, toneMark } from './pinyin-guide';

type Occurrence = { forms: string[]; owner: string; field: string; sourceText?: string };
const contextEntry = (word: Word) => word.entry?.sourceName === 'Meaning reference context';
const CITED_PLACEHOLDER = 'Cited expression; the supplied evidence does not record an independent English definition.';
const isPlaceholderMeaning = (text: string) => !text.trim() || /^Cited (?:expression|dictionary form);/i.test(text.trim());
const ALT_FORM_NOTE = /(?:used in|in)\s+([\p{Script=Han}/／|]+)\s*[,:]\s*(?:an?\s+)?alternative form of\s+([\p{Script=Han}]+(?:\s*[/／|]\s*[\p{Script=Han}]+)*)(?:\s*\(([^)]+)\))?([^;]*)/iu;
/** Only explicit co-listed source spellings may remove a repeated scope; unrelated
 * contextual compounds and qualifications remain exactly as written. */
function occurrences(word: Word): Occurrence[] {
  const rows = word.entry?.studyMetadata?.meaningSource?.['reference_occurrences'];
  if (!Array.isArray(rows)) return [];
  return rows.filter((row): row is Occurrence => row && Array.isArray(row.forms) &&
    row.forms.every((form: unknown) => typeof form === 'string') &&
    typeof row.owner === 'string' && typeof row.field === 'string' && row.forms.includes(word.hanzi));
}

export function sourceContextMeaning(word: Word): string {
  if (!contextEntry(word)) return word.meaning;
  const forms = new Set([word.hanzi, ...occurrences(word).flatMap(row => row.forms)]);
  return word.meaning.replace(/\s*\(in ([^()]*)\)/g, (original, form: string) => forms.has(form.trim()) ? '' : original);
}

export const impliedReadingNote = (word: Word): string | undefined =>
  contextEntry(word) && !word.entry?.pinyinDisplay.trim() && word.pinyin
    ? 'Implied from source-context character readings; the word pronunciation is not recorded.' : undefined;

/** Resolve placeholder "Cited expression" entries whose source note explicitly names a
 * whole-expression "alternative form of <target>" (e.g. 𥐞碭/𥐞砀 → 芒碭). Single-character
 * alternative-form notes are skipped so a character gloss never becomes a compound meaning.
 * Fail closed when no unique non-placeholder target gloss or trailing English description exists. */
export function resolveSourceContextWords(list: Word[]): Word[] {
  const byForm = new Map<string, Word[]>();
  for (const w of list) {
    if (w.entry?.entryKind !== 'word' || isPlaceholderMeaning(w.meaning)) continue;
    for (const form of [w.hanzi, w.entry.traditional]) {
      if (!form) continue;
      const bucket = byForm.get(form);
      if (bucket) bucket.push(w);
      else byForm.set(form, [w]);
    }
  }
  return list.map(word => {
    if (!contextEntry(word) || word.variantNote || word.meaning !== CITED_PLACEHOLDER) return word;
    for (const row of occurrences(word)) {
      if (typeof row.sourceText !== 'string') continue;
      const match = row.sourceText.match(ALT_FORM_NOTE);
      if (!match) continue;
      const srcForms = (match[1] ?? '').split(/[/／|]/).map(s => s.trim()).filter(Boolean);
      const dstRaw = (match[2] ?? '').trim();
      const dstForms = dstRaw.split(/[/／|]/).map(s => s.trim()).filter(Boolean);
      if (!dstForms.length || dstForms.some(form => Array.from(form).length < 2)) continue;
      const inSrc = srcForms.includes(word.hanzi);
      const inDst = dstForms.includes(word.hanzi);
      if (!inSrc && !inDst) continue;
      if (inSrc) {
        const targets = dstForms.flatMap(form => byForm.get(form) ?? []).filter(t => t.id !== word.id);
        const uniqueMeanings = [...new Set(targets.map(t => t.meaning))];
        if (uniqueMeanings.length === 1 && targets[0]) {
          const target = targets[0];
          const pinyin = match[3]?.trim();
          const altNote = `alternative form of ${dstRaw}${pinyin ? ` (${pinyin})` : ''}`;
          const dict = target.entry?.sourceName || 'Vocabulary';
          return {
            ...word,
            meaning: target.meaning,
            variantNote: {
              note: altNote,
              source: `Gloss recorded for ${target.hanzi}, the form this entry is an alternative form of · ${dict}`,
            },
          };
        }
      }
      const desc = (match[4] ?? '').replace(/^\s*,\s*/, '').trim();
      if (desc && /[A-Za-z]/.test(desc)) return { ...word, meaning: `(source context) ${desc}` };
    }
    return word;
  });
}

/** Presentation-only fallback requested for contextual expressions, never a new lexical
 * reading or recording. Exact source-scoped readings win; otherwise require one unique
 * character reading. Missing/conflicting/polyphonic evidence leaves the whole word silent.
 * Call with the lazy hydrated catalogue so no reference data enters a page bundle. */
export function sourceContextWord(word: Word, characters: readonly CatalogRow[]): Word {
  if (!contextEntry(word)) return word;
  const meaning = sourceContextMeaning(word);
  if (word.pinyin.trim()) return meaning === word.meaning ? word : { ...word, meaning };
  const refs = occurrences(word);
  const glyphs = Array.from(word.hanzi);
  const readings = glyphs.map(glyph => {
    if (!/^\p{Script=Han}$/u.test(glyph)) return null;
    const scoped = refs.filter(row => /^(?:reading|supplement):/.test(row.owner) && row.owner.split(':')[1] === glyph &&
      // Fields such as "meaning" are metadata locators, not pinyin. Toned fields
      // are explicit; a neutral field must also be that glyph's recorded reading.
      (/[1-5āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹ]/i.test(row.field) ||
        characters.some(character => character[0] === glyph && character[1].split('/').some(reading => reading.trim() === row.field))))
      .map(row => parsePinyin(row.field)).filter(value => value !== null);
    const choices = scoped.length ? scoped : characters.filter(row => row[0] === glyph)
      .flatMap(row => row[1].split('/').map(value => parsePinyin(value)));
    if (!choices.length || choices.some(value => value === null)) return null;
    const unique = new Set(choices.map(value => value ? toneMark(value.base, value.tone ?? 5) : ''));
    return unique.size === 1 ? [...unique][0] ?? null : null;
  });
  const pinyin = glyphs.length && readings.every(Boolean) ? readings.join(' ') : '';
  return meaning === word.meaning && !pinyin ? word : { ...word, meaning, pinyin };
}
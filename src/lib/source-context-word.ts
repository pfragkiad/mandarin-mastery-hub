import type { Word } from './mandarin';
import type { CatalogRow } from './catalog-store';
import { parsePinyin, toneMark } from './pinyin-guide';

type Occurrence = { forms: string[]; owner: string; field: string };
const contextEntry = (word: Word) => word.entry?.sourceName === 'Meaning reference context';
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
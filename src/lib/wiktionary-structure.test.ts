import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { wiktionaryInline, wiktionaryPresentation, wiktionarySourceText, wiktionaryPassages, wiktionaryReadings, wiktionaryTranslationText, wiktionaryPronunciationGlyphs, type WiktionaryTemplate } from './wiktionary-structure';
const root = join(process.cwd(), 'public/data/etymology/wiktionary/glyphs');
function fixture(glyph: string) {
  const index = JSON.parse(readFileSync(join(root, '../index.json'), 'utf8')) as { records: Record<string, { file: string }> };
  const file = index.records[`Characters:${glyph}`]!.file;
  const shard = JSON.parse(readFileSync(join(root, '..', file), 'utf8')) as { characters: Record<string, { entries: { text: string; glyphOriginEvidence: WiktionaryTemplate[] }[] }> };
  return shard.characters[glyph]!.entries[0]!;
}
describe('recorded Wiktionary presentation', () => {
  it('marks OC reconstructions without changing symbols, quotes or Mandarin readings', () => {
    const text = 'Phono-semantic (OC *baːs): phonetic 甫 (fǔ) (OC *paʔ), semantic 衣 (“clothes”).';
    const tokens = wiktionaryInline(text);
    expect(tokens.filter(token => token.kind === 'reconstruction').map(token => token.text)).toEqual(['OC *baːs', 'OC *paʔ']);
    expect(tokens.map(token => token.text).join('')).toBe(text);
    expect(tokens.find(token => token.kind === 'meaning')?.text).toBe('“clothes”');
    expect(wiktionaryInline('OC *hljaːʔ, *hljaːs').filter(token => token.kind === 'reconstruction')).toEqual([{ kind: 'reconstruction', text: 'OC *hljaːʔ, *hljaːs' }]);
  });
  it('舍: separates explicit phonetic/semantic elements and its three quoted meaning steps', () => {
    const entry = fixture('舍');
    const blocks = wiktionaryPresentation(entry.text, entry.glyphOriginEvidence);
    const formation = blocks.find(b => b.kind === 'compound');
    expect(formation?.kind === 'compound' && formation.parts.map(p => p.text)).toEqual(['phonetic 余 (OC *la)', 'semantic 口']);
    expect(formation?.kind === 'compound' && formation.header).toContain('OC *hljaːʔ, *hljaːs');
    expect(blocks.find(b => b.kind === 'path')).toMatchObject({ steps: [{ text: '"to stop, to halt, to rest"' }, { text: '"resting place"' }, { text: '"lodging house"' }] });
    expect(wiktionarySourceText(blocks)).toBe(entry.text);
  });
  it('休: preserves curly quoted translations and the following narrative', () => {
    const entry = fixture('休');
    const blocks = wiktionaryPresentation(entry.text, entry.glyphOriginEvidence);
    expect(blocks.find(b => b.kind === 'compound')).toMatchObject({ parts: [{ text: '人 (“man”)' }, { text: '木 (“tree”)' }] });
    expect(wiktionaryInline('人 (“man”)')).toEqual([{ kind: 'glyph', text: '人' }, { kind: 'text', text: ' (' }, { kind: 'meaning', text: '“man”' }, { kind: 'text', text: ')' }]);
    expect(wiktionarySourceText(blocks)).toBe(entry.text);
  });
  it('學: keeps possible classification, both recorded phonetic roles and reconstruction uncertainty', () => {
    const entry = fixture('學');
    const blocks = wiktionaryPresentation(entry.text, entry.glyphOriginEvidence);
    expect(blocks[0]).toMatchObject({ kind: 'compound', header: 'Possibly a phono-semantic compound (形聲 /形声, *gˤruk): ' });
    const formation = blocks.find(b => b.kind === 'compound');
    expect(formation?.kind === 'compound' && formation.parts.map(p => p.text)).toEqual(['phonetic 爻 (*gˤraw)', 'phonetic 六 (*C.ruk)']);
    expect(wiktionarySourceText(blocks)).toBe(entry.text);
  });
  it('never creates structure from missing or changed template evidence', () => {
    const entry = fixture('舍');
    for (const evidence of [[], entry.glyphOriginEvidence.map(t => ({ ...t, expansion: `${t.expansion} changed` }))])
      expect(wiktionaryPresentation(entry.text, evidence).some(b => b.kind === 'compound')).toBe(false);
  });
  it.each(['A (broken + 口', 'A “broken + 口', '“a > b” > “c”', 'A + B > C', '*hljaːʔ > *la', '𠂤 (“mound”)\r\nuncertain'])('retains literal text and never invents structure for %s', text => {
    expect(wiktionarySourceText(wiktionaryPresentation(text, []))).toBe(text);
    expect(wiktionaryInline(text).map(t => t.text).join('')).toBe(text);
    expect(wiktionaryPresentation(text, []).some(b => b.kind === 'compound')).toBe(false);
  });
  it('does not split inside quoted translations or change Old Chinese strings', () => {
    const template = { name: 'Han compound', expansion: 'Compound: semantic 口 (“a + b”) + phonetic 舍 (OC *hljaːʔ)' };
    expect(wiktionaryPresentation(template.expansion, [template])).toMatchObject([{ kind: 'compound', parts: [{ text: 'semantic 口 (“a + b”)' }, { text: 'phonetic 舍 (OC *hljaːʔ)' }] }]);
  });
  it('reconstructs every recorded entry exactly from blocks and inline tokens', () => {
    let count = 0;
    for (const file of readdirSync(root).filter(f => f.endsWith('.json'))) {
      const shard = JSON.parse(readFileSync(join(root, file), 'utf8')) as { characters: Record<string, { entries: { text: string; glyphOriginEvidence: WiktionaryTemplate[] }[] }> };
      for (const character of Object.values(shard.characters)) for (const entry of character.entries) {
        const blocks = wiktionaryPresentation(entry.text, entry.glyphOriginEvidence);
        expect(wiktionarySourceText(blocks)).toBe(entry.text);
        expect(wiktionaryInline(entry.text).map(t => t.text).join('')).toBe(entry.text);
        expect(wiktionaryReadings(entry.text).map(t => t.text).join('')).toBe(entry.text);
        count++;
      }
    }
    expect(count).toBe(9258);
  });
});

describe('presentation-only repeated passage suppression', () => {
  const row = (text: string, id: string, headword = '厲') => ({ text, id, headword });
  it('shows exact duplicates once and retains each original source record', () => {
    const a = row('semantic 厂 + phonetic 蠆.', 'a'), b = row(a.text, 'b');
    expect(wiktionaryPassages([a, b])).toEqual([{ entry: a, sources: [a, b] }]);
    expect([a.id, b.id]).toEqual(['a', 'b']);
  });
  it('shows a complete contained excerpt only in its full passage, retaining source order and attribution', () => {
    const short = row('semantic 厂 + phonetic 蠆.', 'short');
    const other = row('A separate proposed account.', 'other');
    const full = row(`Introductory context.\n${short.text}\nUncertain conclusion.`, 'full');
    expect(wiktionaryPassages([short, other, full])).toEqual([{ entry: full, sources: [short, full] }, { entry: other, sources: [other] }]);
  });
  it('keeps partial overlaps, different headwords, whitespace changes and lexical substrings distinct', () => {
    for (const entries of [
      [row('A shared sentence. First theory.', 'a'), row('A shared sentence. Second theory.', 'b')],
      [row('same', 'a'), row('same', 'b', '厄')],
      [row('A + B', 'a'), row('A  + B', 'b')],
      [row('part', 'a'), row('counterpart', 'b')],
    ]) expect(wiktionaryPassages(entries)).toHaveLength(2);
  });
  it('keeps every raw record attached exactly once across the whole source', () => {
    let duplicates = 0;
    for (const file of readdirSync(root).filter(f => f.endsWith('.json'))) {
      const shard = JSON.parse(readFileSync(join(root, file), 'utf8')) as { characters: Record<string, { entries: { id: string; headword: string; text: string }[] }> };
      for (const character of Object.values(shard.characters)) {
        const groups = wiktionaryPassages(character.entries);
        expect(groups.flatMap(group => group.sources.map(s => s.id)).sort()).toEqual(character.entries.map(s => s.id).sort());
        expect(new Set(groups.map(g => g.entry.text)).size).toBe(groups.length);
        duplicates += character.entries.length - groups.length;
      }
    }
    expect(duplicates).toBe(1241);
  });
});


describe('source-recorded Mandarin reading controls', () => {
  it('keeps 黄’s recorded huáng instead of a character-default reading', () => {
    expect(wiktionaryReadings('phonetic 黄 (huáng).')).toContainEqual({ text: 'huáng', reading: 'huáng', glyph: '黄' });
  });
  it('formats explicit multi-character and numbered pinyin without changing source slices', () => {
    expect(wiktionaryReadings('天明 (tiānmíng)')).toContainEqual({ text: 'tiānmíng', reading: 'tiān míng', glyph: '天明' });
    expect(wiktionaryReadings('黃 (huang2, “yellow”)')).toContainEqual({ text: 'huang2', reading: 'huáng', glyph: '黃' });
  });
  it.each(['黃 (OC *ɡʷaːŋ)', '子 (*ʔslɯʔ, “child”)', '黄 (MC hwang)', 'A foreign form (nók)', '黃 (wood)', '天明 (míng)'])('leaves non-Mandarin or unbound pronunciation literal: %s', text => {
    expect(wiktionaryReadings(text).some(part => part.reading)).toBe(false);
    expect(wiktionaryReadings(text).map(part => part.text).join('')).toBe(text);
  });
});


describe('Wiktionary source gloss display', () => {
  it.each([['“clothes”', 'clothes'], ['"resting place"', 'resting place'], ['"quoted \'inner\' text"', "quoted 'inner' text"]])('omits only paired outer quotation marks from %s', (source, displayed) => {
    expect(wiktionaryTranslationText(source)).toBe(displayed);
    expect(wiktionaryInline(source).map(token => token.text).join('')).toBe(source);
  });
  it.each(['“unclosed', 'plain clothes', '*bag/pouch*'])('leaves non-quoted and Howell notation untouched: %s', text => {
    expect(wiktionaryTranslationText(text)).toBe(text);
  });
});


describe('missing modern tile pronunciation', () => {
  it('keeps explicit huáng, suppressing a duplicate automatic reading', () => {
    expect(wiktionaryPronunciationGlyphs('phonetic 黄 (huáng)')).toEqual(['黄']);
  });
  it('allows the exact record reading when only a historical reconstruction exists', () => {
    expect(wiktionaryPronunciationGlyphs('phonetic 甫 (OC *paʔ)')).toEqual([]);
  });
  it('never adds individual character readings beside an existing word reading', () => {
    expect(wiktionaryPronunciationGlyphs('天明 (tiānmíng)')).toEqual(['天', '明']);
  });
});

import { useEffect, useMemo, useState } from 'react';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { openDetailsHint } from '@/lib/tile-hints';
import { Link } from '@tanstack/react-router';
import { ChevronRight, Puzzle, ScrollText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { libraryEntries, type LibraryEntry, type LibraryKind } from '@/lib/character-library';
import { characterWords, glyphUsage, glyphParentCharactersGSource, radicalParentCharacters } from '@/lib/glyph-usage';
import { idiomsForCharacter, loadIdioms } from '@/lib/idioms';
import type { Word } from '@/lib/mandarin';
import { useWorkspace } from './workspace';
import { MeaningText } from './meaning-text';
import { SentenceExample } from './sentence-example';
import { MoreExamples, SentenceHints, SentenceSection, ExampleCardMeta } from './sentence-section';
import { wordHskPill } from './word-identity-pills';
import { ExamplePronunciation } from './example-pronunciation';
import { MultiReadingSpeakers, isMultiReading } from './reading-speakers';
import { catalog, characterAudioRequest } from '@/lib/catalog-store';
import { parseRankSource, sortByUsage, usageOrder, usageRank } from '@/lib/usage-frequency';
import { UsageLabel } from './usage-label';
import { defaultWordRankSource, WORD_RANK_SOURCES, wordFrequencyStore, wordRank } from '@/lib/word-frequency';
import { SectionPlaceholder } from './section-placeholder';
import { loadCharacterHskExample, type CharacterHskExample } from '@/lib/character-hsk-examples';
import { isLearningExample, loadCharacterTatoebaExample, ownSentencePinyin, type CharacterTatoebaExample } from '@/lib/character-tatoeba-examples';
import { TatoebaSentenceSource, tatoebaSentenceHasNote } from './tatoeba-sentence-source';
import { PagedExamples } from './paged-examples';
import { SmallGridMeaning } from './small-grid-meaning';
import { SoundExampleGlyph } from './sound-example-glyph';
import { CopyHanzi } from './copy-hanzi';
import { sectionIcons } from '@/lib/section-icons';
import { wordTileFit } from './word-card';
import { ExampleSection } from './example-tabs';
import { CharacterSmallCard } from './character-small-card';
import { pairScriptForms } from '@/lib/syllable-characters';
import { DetailExampleReference } from './detail-example-reference';
import { componentCharacterExamples, exactGlyphFirst, isExactGlyphExample, radicalComponentExamples } from './exact-glyph-examples';
import { toSentenceWord } from './use-sentence-words';

/** Characters-only word bank from the live workspace. Shared small cards keep
 * exact vocabulary links and whole-word audio independent of character hints;
 * Show all reveals every matching record inside the shared bounded scroller. */
export function CharacterWordsSection({ entry }: { entry: LibraryEntry }) {
  // Standalone section fixtures omit readiness and represent an already-loaded bank;
  // the real WorkspaceProvider always supplies the exact source flags.
  const { items, preferences, ensureVocabulary, vocabularyReady = true, ensureWordFrequency, wordFrequencyVersion = 0 } = useWorkspace();
  // Card headers show each word's recorded rank in the learner's preferred word source; the
  // table loads lazily and missing forms read as unranked, never a substituted rank.
  useEffect(() => { ensureWordFrequency?.(); }, [ensureWordFrequency]);
  const wordSource = defaultWordRankSource(preferences.wordRankSource);
  const ranksReady = wordFrequencyStore.loaded && wordFrequencyVersion >= 0;
  // Character detail pages can be opened directly (or hard-refreshed) before
  // any Vocabulary screen has loaded the full word bank.
  useEffect(() => { ensureVocabulary?.(); }, [ensureVocabulary]);
  const matches = useMemo(() => exactGlyphFirst(entry.hanzi, characterWords(entry.hanzi, items, preferences.includeTraditional)), [entry.hanzi, items, preferences.includeTraditional]);
  const WordsIcon = sectionIcons.Words;
  return <ExampleSection id="word" label="In a word" icon={WordsIcon} count={vocabularyReady ? matches.length : undefined}>
    {!matches.length ? <p className="library-note">No recorded words yet.</p> : <SentenceHints backLabel={entry.hanzi}>
      <PagedExamples key={entry.id} kind="word" label="Word examples" searchTexts={matches.map(word => `${word.hanzi} ${word.pinyin ?? ''} ${word.meaning ?? ''}`)} cards={matches.map(word => {
        const hsk = wordHskPill(word);
        const hint = openDetailsHint(word.hanzi, 'word');
        const own = toSentenceWord(word);
        const same = isExactGlyphExample(entry.hanzi, word.hanzi);
        const ownerKind = entry.id.startsWith('Components:') ? 'component' : entry.id.startsWith('Radicals:') ? 'radical' : 'character';
        return <div className={`glyph-usage-example glyph-parent-card${same ? ' is-exact-glyph' : ''}`} key={word.id}>
          <ExampleCardMeta identity={<>{hsk && <span className="word-hsk-id hsk-level-pill" title={hsk.title}>{hsk.label}</span>}{ranksReady ? <UsageLabel rank={wordRank(word, wordSource)} source={wordSource} subject={word.hanzi} rankings={WORD_RANK_SOURCES.map(source => ({ label: source.label, rank: wordRank(word, source.id) }))} note="All meanings and readings of this written word are counted together." compact/> : !hsk && <UsageLabel rank={null} compact/>}{same && <span className="example-card-topic exact-glyph-label">Same as {ownerKind}</span>}</>} link={<Link to="/vocabulary" search={{ tab: 'word', word: word.id }} resetScroll={false} className="detail-arrow-link small-card-target" title={hint} aria-label={hint}><ChevronRight aria-hidden="true"/></Link>}/>
          <DetailExampleReference>
            <span className="pinyin-character-glyphs word-example-glyphs" style={wordTileFit(word.hanzi).style}>{Array.from(word.hanzi).map((glyph, index) => <SoundExampleGlyph key={index} glyph={glyph} word={own} className={word.script === 'Traditional' ? 'traditional-character' : ''} fallback={<Button asChild variant="ghost" className={`decomposition-glyph${word.script === 'Traditional' ? ' traditional-character' : ''}`}><Link to="/vocabulary" search={{ tab: 'word', word: word.id }} resetScroll={false} title={hint}><strong lang="zh-CN">{glyph}</strong></Link></Button>}/>)}<CopyHanzi text={word.hanzi}/></span>
            <span className="glyph-usage-facts">
              {preferences.pinyin && word.pinyin && <span className="glyph-usage-facts-row"><span className="example-pinyin-row"><span className="pinyin">{word.pinyin}</span><ExamplePronunciation request={{ text: word.hanzi, reading: word.pinyin, audio: word.audio ?? null }} label={word.hanzi}/></span></span>}
              <SmallGridMeaning text={word.meaning}/>
            </span>
          </DetailExampleReference>
          {/* Shown instead of the header note when this row has no header line (see CharacterSmallCard). */}
          {same && <p className="small-card-same-footer exact-glyph-label">Same as {ownerKind}</p>}
        </div>;
      })}/>
    </SentenceHints>}
  </ExampleSection>;
}

/** Optional sourced examples, fetched only for a Characters detail card.
 * Vocabulary/lessons stay first and Tatoeba may add a separately annotated
 * sentence. Bind state to the exact record so navigation cannot flash old text.
 */
function useFallbackExample(recordId: string, enabled: boolean, lessonEnabled: boolean) {
  const [loaded, setLoaded] = useState<{ recordId: string; hsk: CharacterHskExample | null; tatoeba: CharacterTatoebaExample | null; done: boolean } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void (async () => {
      const tatoebaRequest = loadCharacterTatoebaExample(recordId);
      const hsk = lessonEnabled ? await loadCharacterHskExample(recordId) : null;
      if (cancelled) return;
      setLoaded({ recordId, hsk, tatoeba: null, done: false });
      const tatoeba = await tatoebaRequest;
      if (!cancelled) setLoaded({ recordId, hsk, tatoeba, done: true });
    })();
    return () => { cancelled = true; };
  }, [recordId, enabled, lessonEnabled]);
  return enabled && loaded?.recordId === recordId ? loaded : null;
}

/** Component parents resolve through lazily loaded BabelStone G-source trees; null while loading. */
export function useGSourceParents(entry: LibraryEntry, kind: LibraryKind | null, includeTraditional: boolean, catalogVersion: number, displayedForms?: string[]): LibraryEntry[] | null {
  const [parents, setParents] = useState<LibraryEntry[] | null>(null);
  // Only grouped-card availability includes displayed variants. Detail callers omit
  // them and keep their exact-form examples; never synthesize a variant record.
  const formsKey = displayedForms?.join('') ?? '';
  const subjects = useMemo(() => {
    if (!formsKey) return [entry];
    const forms = new Set(Array.from(formsKey));
    return [entry, ...libraryEntries('Components').filter(row => row.id !== entry.id && forms.has(row.hanzi))];
  }, [entry, formsKey, catalogVersion]);
  useEffect(() => {
    if (kind !== 'Components') { setParents(null); return; }
    let cancelled = false;
    setParents(null);
    Promise.all(subjects.map(subject => glyphParentCharactersGSource(subject, libraryEntries('Characters'), includeTraditional)))
      .then(groups => { if (!cancelled) setParents([...new Map(groups.flat().map(row => [row.id, row])).values()]); });
    return () => { cancelled = true; };
  }, [subjects, kind, includeTraditional, catalogVersion]);
  return parents;
}

/** Radical parents: dictionary radical assignment, with multi-form families checked against
 * lazily loaded BabelStone G-source trees; null while loading. `familyGlyph` is the family
 * heading the dictionary assignment names (variant cards pass it). */
export function useRadicalParents(entry: LibraryEntry, kind: LibraryKind, includeTraditional: boolean, catalogVersion: number, familyGlyph?: string): LibraryEntry[] | null {
  const [parents, setParents] = useState<LibraryEntry[] | null>(null);
  useEffect(() => {
    if (kind !== 'Radicals') { setParents(null); return; }
    let cancelled = false;
    setParents(null);
    radicalParentCharacters(entry, libraryEntries('Characters'), includeTraditional, familyGlyph)
      .then(rows => { if (!cancelled) setParents(rows); });
    return () => { cancelled = true; };
  }, [entry, kind, includeTraditional, catalogVersion, familyGlyph]);
  return parents;
}

export function GlyphUsageExamples({ entry, kind, familyGlyph }: { entry: LibraryEntry; kind: LibraryKind; familyGlyph?: string | undefined }) {
  const { items, preferences, catalogVersion, ensureVocabulary, ensureSentencePhrases, vocabularyReady = true, sentencePhrasesReady = true } = useWorkspace();
  // Load vocabulary and sentence phrases lazily when a glyph detail card opens,
  // so direct visits and hard refreshes populate "In a word" and "In a phrase".
  useEffect(() => {
    ensureVocabulary?.();
    if (kind === 'Characters') ensureSentencePhrases?.();
  }, [ensureVocabulary, ensureSentencePhrases, kind]);
  const examples = useMemo(() => glyphUsage(entry, kind, items, libraryEntries('Characters'), preferences.includeTraditional, Infinity), [entry, kind, items, preferences.includeTraditional, catalogVersion]);
  const fallback = useFallbackExample(entry.id, kind === 'Characters', examples.length === 0);
  // A record with vocabulary examples needs no HSK/Tatoeba fallback. Until both lazy
  // vocabulary sources settle, however, its phrase count is pending rather than zero.
  const fallbackLoading = kind === 'Characters' && (!vocabularyReady || !sentencePhrasesReady || (examples.length === 0 && !fallback?.done));
  const hskExample = fallback?.hsk;
  const tatoeba = fallback?.tatoeba && isLearningExample(fallback.tatoeba) ? fallback.tatoeba : null;
  // Parent characters arrive in Written order; a spoken Preferences source re-orders the same
  // exact records by its own ranks (unranked last), so the list matches the ranks its cards show.
  const parentRankSource = parseRankSource(preferences.rankSource);
  const gSourceParentsWritten = useGSourceParents(entry, kind, preferences.includeTraditional, catalogVersion);
  const radicalParentsWritten = useRadicalParents(entry, kind, preferences.includeTraditional, catalogVersion, familyGlyph);
  const gSourceParents = useMemo(() => gSourceParentsWritten && parentRankSource !== 'written' ? sortByUsage(gSourceParentsWritten, 'Characters', preferences.includeTraditional, parentRankSource) : gSourceParentsWritten, [gSourceParentsWritten, parentRankSource, preferences.includeTraditional]);
  const radicalParents = useMemo(() => radicalParentsWritten && parentRankSource !== 'written' ? sortByUsage(radicalParentsWritten, 'Characters', preferences.includeTraditional, parentRankSource) : radicalParentsWritten, [radicalParentsWritten, parentRankSource, preferences.includeTraditional]);
  // Resolve only recorded component candidates when a radical detail opens;
  // sidecars remain lazy, and a record change cancels the previous result.
  const [componentParents, setComponentParents] = useState<LibraryEntry[] | null>(null);
  useEffect(() => {
    setComponentParents(null);
    if (kind !== 'Radicals') return;
    let cancelled = false;
    void radicalComponentExamples(entry, libraryEntries('Components'), catalog.componentRadicals, preferences.includeTraditional, familyGlyph)
      .then(rows => { if (!cancelled) setComponentParents(rows); });
    return () => { cancelled = true; };
  }, [entry, kind, preferences.includeTraditional, catalogVersion, familyGlyph]);
  const loadedParents = kind === 'Components' ? gSourceParents : radicalParents;
  const parents = useMemo(() => kind === 'Components' || kind === 'Radicals'
    ? componentCharacterExamples(entry.hanzi, loadedParents ?? [], libraryEntries('Characters'), preferences.includeTraditional)
    : loadedParents ?? [], [kind, entry.hanzi, loadedParents, preferences.includeTraditional, catalogVersion]);
  // Reading lookup for the Tatoeba sentence's own pinyin line: exact glyph → recorded
  // reading, Characters first, then Components and Radicals as fallback. Built only
  // when a Tatoeba example is shown; multi-reading entries keep their " / " join for
  // ownSentencePinyin to take the dictionary-primary first reading.
  const tatoebaReadingFor = useMemo(() => {
    if (!tatoeba) return null;
    const readings = new Map<string, string>();
    for (const entryKind of ['Characters', 'Components', 'Radicals'] as const)
      for (const row of libraryEntries(entryKind))
        if (row.hanzi && row.pinyin && !readings.has(row.hanzi)) readings.set(row.hanzi, row.pinyin);
    return (glyph: string) => readings.get(glyph) ?? null;
  }, [tatoeba, catalogVersion]);
  // While the BabelStone sidecars load (up to ~20s on a first component card), show a pulsing
  // placeholder in the section's own shape; once loaded with no sourced parent characters, hide
  // the whole "In a character" section (owner choice).
  const parentGrid = (rows: LibraryEntry[], targetKind: 'Characters' | 'Components') => { const pairs = pairScriptForms(rows); return <SentenceHints backLabel={entry.hanzi}><PagedExamples key={`${targetKind}:${entry.id}:${familyGlyph ?? ''}:${preferences.includeTraditional}`} kind={targetKind === 'Characters' ? 'character' : 'component'} label={targetKind === 'Characters' ? 'Character examples' : 'Component examples'} searchTexts={pairs.map(({ forms }) => forms.map(form => `${form.hanzi} ${form.pinyin} ${form.meaning}`).join(' '))} cards={pairs.map(({ key, forms }) => {
      // A simplified ↔ traditional pair with the same translation and reading shares one card.
      const parent = forms[0]!;
      const same = forms.some(form => isExactGlyphExample(entry.hanzi, form.hanzi));
      return <CharacterSmallCard key={key} entry={parent} partners={forms.slice(1)} kind={targetKind} sameLabel={same ? `Same as ${kind === 'Components' ? 'component' : kind === 'Radicals' ? 'radical' : 'character'}` : undefined}/>;
    })}/></SentenceHints>; };
  if (kind === 'Components' || kind === 'Radicals') return <>
    <ExampleSection id="character" label="In a character" icon={Puzzle} count={loadedParents === null ? undefined : parents.length}>
      {loadedParents === null ? <SectionPlaceholder heading={null} label="In a character" shape="tiles"/> : parentGrid(parents, 'Characters')}
    </ExampleSection>
    {kind === 'Radicals' && <ExampleSection id="component" label="In a component" icon={sectionIcons.Components} count={componentParents === null ? undefined : componentParents.length}>
      {componentParents === null ? <SectionPlaceholder heading={null} label="In a component" shape="tiles"/> : parentGrid(componentParents, 'Components')}
    </ExampleSection>}
  </>;
  // Register actual content separately from loading, so the shared detail drawer can
  // hide word/phrase tabs only after both exact sources settle empty. External search
  // remains in the independent action row.
  const sentenceExamples = examples.map(({ word, sentence }) => {
    // Phrase examples use the same small-card header and tile/facts body as In a word.
    // The complete sentence stays inside one bordered box with no direct card/character
    // links; its own speaker/source controls and existing Hanzi quick cards still work.
    const hsk = wordHskPill(word);
    return <div className="glyph-usage-example glyph-parent-card detail-sentence-card" key={word.id}>
      <ExampleCardMeta identity={hsk && <span className="word-hsk-id hsk-level-pill" title={hsk.title}>{hsk.label}</span>}/>
      <SentenceExample smallCard heading="" sentence={sentence ? word.sentence : word.hanzi} pinyin={sentence ? word.sentencePinyin : word.pinyin} translation={sentence ? word.translation : word.meaning} audioRequest={sentence ? { text: word.sentence, reading: word.sentencePinyin ?? null, audio: word.entry?.examples[0]?.audio ?? null } : { ...characterAudioRequest(word.hanzi, word.pinyin), audio: word.audio ?? null }}/>
    </div>;
  });
  if (hskExample) sentenceExamples.push(<div className="glyph-usage-example glyph-parent-card detail-sentence-card" key="lesson">
      <SentenceExample smallCard heading="" sentence={hskExample.sentence} pinyin={hskExample.pinyin} translation={hskExample.translation}/>
      <p className="detail-footnote">Source: <Link to="/lessons/$lessonId" params={{ lessonId: hskExample.source.lessonId }} title={`Click to open lesson ${hskExample.source.title}`}>{hskExample.source.collection} · {hskExample.source.title}</Link>{hskExample.source.status === 'draft' && ' · Draft lesson example'}</p>
    </div>);
  if (tatoeba) sentenceExamples.push(<div className="glyph-usage-example glyph-parent-card detail-sentence-card" key={tatoeba.id}>
      {/* Pinyin is our own, built per character from recorded catalogue readings
          (ownSentencePinyin), never the Tatoeba transcription. */}
      <SentenceExample smallCard heading="" sentence={tatoeba.sentence} pinyin={tatoebaReadingFor ? ownSentencePinyin(tatoeba.sentence, tatoebaReadingFor) : undefined} translation={tatoeba.translation} sourceDetails={tatoebaSentenceHasNote(tatoeba) ? <TatoebaSentenceSource example={tatoeba}/> : undefined}/>
    </div>);
  return <SentenceSection hanzi={entry.hanzi} count={fallbackLoading ? undefined : sentenceExamples.length}>
    {sentenceExamples.length > 0 ? <MoreExamples key={entry.id} examples={sentenceExamples}/> : fallbackLoading ? <SectionPlaceholder heading={null} label="In a phrase" shape="cards" rows={2}/> : null}
  </SentenceSection>;
}

/** All ranked idioms containing the exact Characters record, loaded lazily. */
export function CharacterIdiomsSection({ entry }: { entry: LibraryEntry }) {
  return <WrittenFormIdiomsSection entry={entry}/>;
}

/** Shared character/word examples: exact whole written-form containment only,
 * never a semantic association or a match against individual characters of a word. */
export function WrittenFormIdiomsSection({ entry }: { entry: { id: string; hanzi: string; script?: string | undefined } }) {
  const [idioms, setIdioms] = useState<Word[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    loadIdioms()
      .then(({ words }) => { if (!cancelled) setIdioms(words); })
      .catch(() => { if (!cancelled) setIdioms([]); });
    return () => { cancelled = true; };
  }, []);
  const matches = useMemo(() => (idioms ? idiomsForCharacter(idioms, entry.hanzi, entry.script, Infinity) : []), [idioms, entry.hanzi, entry.script]);
  return <ExampleSection id="idiom" label="In an idiom" icon={ScrollText} count={idioms === null ? undefined : matches.length} className="glyph-usage-section sentence-section idiom-examples-section">
    {idioms === null ? <SectionPlaceholder heading={null} label="In an idiom" shape="cards" rows={2}/> : <SentenceHints backLabel={entry.hanzi}>
      <PagedExamples key={entry.id} kind="idiom" label="Idiom examples" searchTexts={matches.map(idiom => `${idiom.hanzi} ${idiom.idiomMeta?.traditional ?? ''} ${idiom.pinyin} ${idiom.meaning}`)} cards={matches.map(idiom => {
        const showTrad = entry.script === 'Traditional' && Boolean(idiom.idiomMeta?.traditional?.includes(entry.hanzi));
        const display = showTrad ? (idiom.idiomMeta?.traditional ?? idiom.hanzi) : idiom.hanzi;
        return <div className="glyph-usage-example glyph-parent-card detail-sentence-card" key={idiom.id}>
          <ExampleCardMeta identity={<UsageLabel rank={idiom.idiomMeta?.rank ?? null} scale="idiom" compact title={`How often ${idiom.hanzi} appears in the THUOCL chengyu corpus.`}/>}/>
          <SentenceExample
            smallCard
            smallCardLayout="side"
            heading=""
            sentence={display}
            pinyin={idiom.pinyin}
            translation={idiom.meaning}
            audioRequest={{ text: idiom.hanzi, reading: idiom.pinyin, audio: idiom.audio ?? null }}
          />
        </div>;
      })}/>
    </SentenceHints>}
  </ExampleSection>;
}

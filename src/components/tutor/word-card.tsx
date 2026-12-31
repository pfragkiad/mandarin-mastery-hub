import { VocabularyRecord } from './vocabulary-record';
import { AudioPlaybackIcon } from './audio-playback-icon';
import { AudioControlGroup } from './audio-control-group';
import { MeaningText, MeaningHanziHidden } from './meaning-text';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { RecallHeadword, recallHeadwordComplete } from './practice-header';
import { RecallRevealTarget, recallHeroNeedsReveal, requestRecallReveal } from './recall-reveal';
import { IdiomForms, VocabularyForms } from './script-forms';
import { GitBranch, Quote } from 'lucide-react';
import { EtymologyIcon } from './etymology-icon';
import { Link, useSearch } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { vocabularyKind, wordCollections, words as vocabularyWords, type Word } from '@/lib/mandarin';
import { primarySubtopicLabel } from '@/lib/vocabulary-subtopics';
import { phraseParts, wordCharacters, isChineseGlyph } from '@/lib/vocabulary-decomposition';
import { wordEtymologyRequests } from './word-etymology';
import { EtymologyIndicator } from './etymology-section';
import { matchedWordSpans, phraseTileLines } from '@/lib/phrase-tile-fit';
import { playPronunciation, audioCandidates, audioMessage } from '@/lib/audio';
import { useWorkspace } from './workspace';
import { DetailCardPlaceholder } from './section-placeholder';
import { GuestTop, RecordKindSwitch, useGuestView, type GuestFaces } from './record-kind-switch';
import { catalog, characterAudioRequest } from '@/lib/catalog-store';
import { sourceContextWord, impliedReadingNote } from '@/lib/source-context-word';
import { usePronunciationAvailability } from './use-pronunciation-availability';
import { RecordRowHeading, RecordRowReading, RecordRowPrimary, RecordRowSenses, RecordRowToggle, RecordRowTools, rowSenses, useClampedMeaning } from './record-row';
import { RailBookmark, CardPracticeActions, CardSideRail, CardSourceAction, CardSourceUnavailable, CardTopMeta, DetailBookmark, DetailWebAction, FindSimilarAction, RecordCardFooter } from './record-card-footer';
import { TileSpeaker } from './tile-speaker';
import { WordMeaningsBadge } from './reading-speakers';
import { wordLead } from '@/lib/vocabulary-meaning';
import { CopyHanzi } from './copy-hanzi';
import { TileStampHint } from './tile-stamp-hint';
import { SoundChartLink } from './sound-chart-link';
import { TonePairLink } from './tone-pair-link';
import { VocabularyDecomposition, VocabularyDecompositionInfo } from './vocabulary-decomposition';
import { ExampleTabs } from './example-tabs';
import { WordLessonIndicator, WordLessonsSection } from './lesson-links';
import { WrittenFormIdiomIndicator } from './section-action-indicators';
import { WrittenFormIdiomsSection } from './glyph-usage';
import { SentenceExample } from './sentence-example';
import { externalExampleSources } from '@/lib/external-examples';
import { ExampleCardMeta, MoreExamples, SentenceHints, SentenceSection } from './sentence-section';
import { HintChar, useLessonHints } from './lesson-hints';
import { isHanziChar } from '@/lib/sentence-align';
import { RecordDetailTitle } from './record-detail-title';
import { CardViewTabs, resolveCardView, useCardView, useEmptyUsage } from './card-view';
import { drawUnavailable } from '@/lib/stroke-availability';
import { CardFaces, useCardEtymology, useRequestedCardTab } from './card-faces';
import { StrokesPage } from './writing-practice';
import { WordIdentityPills, wordHskPill, SentenceStylePill } from './word-identity-pills';
import { UsageLabel } from './usage-label';
import { WordFrequencySources, WordFrequencySourcesLabel } from './frequency-sources';
import { SourceInfo } from './source-info';
import { formatUsagePercentage } from '@/lib/usage-frequency';
import { defaultWordRankSource, WORD_RANK_SOURCES, wordFrequencyStore, wordRank, type WordRankSource } from '@/lib/word-frequency';
import { idiomRankBandLabel } from '@/lib/idioms';
import { wordInk, wordRadicalNumber } from '@/lib/card-ink';
import { useSideFit } from './use-side-fit';
import { useSenseTrim } from './use-sense-trim';
import { useCardTopRowFit } from './use-card-top-row-fit';
import { useCardFooterFit } from './use-card-footer-fit';
import { usePhrasePairing } from './phrase-pairing';
import { examplePinyin, orderExamples, phraseStyle } from '@/lib/data-contract';
import { toSentenceWord } from './use-sentence-words';
import { learnerNote } from '@/lib/learner-note';
import { hasRecordedMetadata, missingMetadataClass } from './metadata-presentation';
import { recordedWordForms } from '@/lib/word-forms';
import { vocabularyReadingKey } from '@/lib/vocabulary-groups';
import { ReadingsPopup } from './readings-popup';

/** Alternate recordings remain bound to the exact reading and source record. */
function GroupedVocabularySpeaker({ source, forms }: { source: Word; forms: string[] }) {
  const { preferences } = useWorkspace();
  const [error, setError] = useState<string | null>(null);
  const request = { ...characterAudioRequest(source.hanzi, source.pinyin), audio: source.audio ?? null };
  const hasRecording = audioCandidates(request).some(candidate => candidate.kind === 'recording');
  const available = usePronunciationAvailability(hasRecording, source.pinyin, request.text);
  const listen = async () => {
    const result = await playPronunciation(request, preferences.slow);
    setError(audioMessage(result));
  };
  return <><span lang="zh">{forms.join(' / ')}</span><Button variant="ghost" size="icon" disabled={!available} aria-label={`Listen to ${source.hanzi} ${source.pinyin}`} onClick={() => void listen()}><AudioPlaybackIcon text={request.text} reading={request.reading}/></Button>
    {error && <span role="status">{error}</span>}</>;
}

/** The existing readings popup keeps additional readings and their meanings on the same card. */
function GroupedVocabularyReadings({ word, speaker }: { word: Word; speaker: ReactNode }) {
  const primaryKey = vocabularyReadingKey(word.pinyin);
  const readings = new Map<string, { source: Word; meanings: string[]; forms: string[] }>();
  for (const source of word.groupedSources ?? []) {
    const key = vocabularyReadingKey(source.pinyin);
    if (!key || key === primaryKey) continue;
    const existing = readings.get(key);
    if (existing) {
      if (!existing.meanings.includes(source.meaning)) existing.meanings.push(source.meaning);
      for (const form of recordedWordForms(source)) if (!existing.forms.includes(form)) existing.forms.push(form);
    } else readings.set(key, { source, meanings: [source.meaning], forms: recordedWordForms(source) });
  }
  if (!readings.size) return null;
  const items = [{ reading: word.pinyin, meaning: word.meaning },
    ...[...readings.values()].map(({ source, meanings }) => ({ reading: source.pinyin, meaning: meanings.join('; ') }))];
  return <ReadingsPopup count={readings.size} glyph={word.hanzi} items={items} recordReviews={{}}
    primary={word.pinyin} speaker={reading => {
      const entry = readings.get(vocabularyReadingKey(reading));
      return entry ? <GroupedVocabularySpeaker source={entry.source} forms={entry.forms}/> : speaker;
    }}/>;
}

/**
 * Detail heading glyphs of a multi-character word or phrase.
 * Inputs: the record and its character ↔ syllable `pairing` (usePhrasePairing).
 * Hover keeps the per-character pairing ring; with the remembered "Glyph quick cards" switch
 * on, each Han character is also a quick-card target (the same popup as lessons and
 * "In a phrase"), so a tap reaches that character's Characters/Components/Radicals cards.
 * Word context: a word's characters sit in that exact record (shown unlinked, it is the open
 * card); a phrase's characters get the words-first words it contains, never itself.
 * Hints off: the plain pairing glyphs, unchanged.
 */
function HeadwordGlyphs({ word, pairing, text = word.hanzi }: { word: Word; pairing: ReturnType<typeof usePhrasePairing>; text?: string }) {
  const hints = useLessonHints();
  const phrase = vocabularyKind(word) === 'phrase' || vocabularyKind(word) === 'idiom';
  const chars = Array.from(text);
  const own = toSentenceWord(word);
  const contexts = useMemo(() => (hints?.enabled && phrase ? hints.wordsFor(text, false, text, text === word.hanzi ? pairing.wordGuard : undefined) : null), [hints, phrase, text, word.hanzi, pairing.wordGuard]);
  // shows this word (unlinked, the open card) plus the Character/Component/Radical rows.
  if (!phrase && chars.length === 1) return hints?.enabled && isHanziChar(text) ? <HintChar glyph={text} word={own}/> : <>{text}</>;
  if (!hints?.enabled) return <>{chars.map(pairing.glyph)}</>;
  return <>{chars.map((ch, i) => isHanziChar(ch)
    ? <HintChar key={i} glyph={ch} word={phrase ? contexts?.[i] ?? null : own} {...pairing.glyphProps(i)}/>
    : pairing.glyph(ch, i))}</>;
}

/**
 * Grid card headword glyphs with the grids' Glyph quick cards (gridHints, provider in the
 * Vocabulary results): each Han character becomes a quick-card target — not a tab stop, since
 * it sits inside the card's own button — with the same word context as the detail headword
 * (a word's characters in that exact record, a phrase's characters in the words-first words
 * it contains). Hints off or outside a provider: the plain pairing glyphs.
 */
function useCardHintGlyph(word: Word, pairing: ReturnType<typeof usePhrasePairing>) {
  const hints = useLessonHints();
  const phrase = vocabularyKind(word) === 'phrase' || vocabularyKind(word) === 'idiom';
  const contexts = useMemo(() => (hints?.enabled && phrase ? hints.wordsFor(word.hanzi, false, word.hanzi, pairing.wordGuard) : null), [hints, phrase, word.hanzi, pairing.wordGuard]);
  const own = toSentenceWord(word);
  return (ch: string, index: number): ReactNode => hints?.enabled && isHanziChar(ch)
    ? <HintChar key={index} glyph={ch} word={phrase ? contexts?.[index] ?? null : own} focusable={false} {...pairing.glyphProps(index)}/>
    : pairing.glyph(ch, index);
}

/** Full word detail, shared by the floating dialog (mobile) and the side panel (desktop).
 *  Mirrors the catalog-detail structure used on the Characters page so both side
 *  columns read the same way. */
/** Always the unified record card (its URL carries the card's face): the Usage | Learn &
 *  Practice switch, the shared Strokes | Decomposition | Etymology drawer and the Print sheet
 *  footer (card-view.tsx, StrokesPage `embedded`). There is no other word detail layout. */
/** `guest` (record-kind-switch.tsx): this card is shown as another card's "view as" — it renders
 *  only its heading, facts row, tab row and Usage tab; the host card keeps Practice,
 *  Decomposition and Etymology mounted below it. Without `guest` it is a full card, and may
 *  itself host another entry of the same single character (`hosted`). */
function FullWordDetailContent({ word: recordedWord, onNavigate, rankSource, guest }: { word: Word; onNavigate?: () => void; /** The grid's chosen word frequency source; its row is marked in the Frequency block. */ rankSource?: WordRankSource | undefined; guest?: GuestFaces | undefined }) {
  const { catalogVersion, ensureCatalog } = useWorkspace();
  useEffect(() => { ensureCatalog?.(); }, [ensureCatalog]);
  const word = useMemo(() => sourceContextWord(recordedWord, catalog.characters), [recordedWord, catalogVersion]);
  const card = useCardView();
  const hosted = useGuestView(word.hanzi, { word: word.id }, !guest);
  const [hostedUsageEmpty, setHostedUsageEmpty] = useState(false);
  // An empty Usage face (nothing recorded to show) opens Learn & Practice directly.
  const usage = useEmptyUsage(word.id);
  // While hosting, the Usage tab shown is the guest's, so its emptiness decides the open tab.
  const usageEmpty = hosted ? hostedUsageEmpty : usage.empty;
  const reportUsageEmpty = guest?.onUsageEmpty;
  useEffect(() => { reportUsageEmpty?.(usage.empty); }, [reportUsageEmpty, usage.empty]);
  // Multi-character records pick one character per Decomposition / Etymology tab (card-faces.tsx):
  // each distinct Han character once, in order of first appearance.
  // An idiom recorded in both scripts keeps its Simplified heading; the form switch below it
  // (URL `form=traditional`, replaced history) picks which form's characters Draw,
  // Decomposition and Etymology use. `studied` is the same record with that form's hanzi.
  const includeTraditional = useWorkspace().preferences.includeTraditional;
  const idiomTraditional = includeTraditional && word.idiomMeta?.traditional && word.idiomMeta.traditional !== word.hanzi ? word.idiomMeta.traditional : null;
  const traditionalForms = useMemo(() => word.groupedSources && includeTraditional
    ? recordedWordForms(word).filter(form => form !== word.hanzi) : [], [word, includeTraditional]);
  const formSearch = useSearch({ strict: false }) as Record<string, unknown>;
  const alternatives = idiomTraditional ? [idiomTraditional] : traditionalForms;
  const selectedForm = formSearch['form'] === 'traditional' ? alternatives[0]
    : alternatives.find(form => form === formSearch['form']);
  const studyTraditional = Boolean(selectedForm);
  const studied = useMemo(() => {
    if (!selectedForm) return word;
    if (idiomTraditional) return { ...word, hanzi: selectedForm };
    const source = word.groupedSources?.find(item => recordedWordForms(item).includes(selectedForm));
    const reading = source?.pinyin ?? word.groupedSourceReadings?.find(item => item.forms.includes(selectedForm))?.pinyin;
    return { ...word, hanzi: selectedForm, pinyin: reading ?? word.pinyin, audio: source?.audio ?? null, ...(source ? { meaning: source.meaning } : {}) };
  }, [word, selectedForm, idiomTraditional]);
  const faceCharacters = useMemo(() => [...new Set(Array.from(studied.hanzi).filter(isChineseGlyph))], [studied.hanzi]);
  const multiCharacter = faceCharacters.length > 1;
  // Recall hides the answer in the shared heading too.
  const [audioError, setAudioError] = useState<string | null>(null);
  // Characters finished in Recall (reported by the embedded practice): revealed in the hidden headword.
  const [ownRecallRevealed, setRecallRevealed] = useState('');
  const recallRevealed = guest ? guest.recallRevealed : ownRecallRevealed;
  // Only a fully completed record restores its ordinary per-character quick-card targets.
  // Reset/Reset all reports an incomplete set immediately, removing every hero hint again.
  const [canTts, setCanTts] = useState(false);
  const request = { ...characterAudioRequest(word.hanzi, word.pinyin), audio: word.audio ?? null };
  const source = audioCandidates(request)[0]?.label ?? 'Browser TTS';
  const hasRecording = audioCandidates(request).some(c => c.kind === 'recording');
  const audioAvailable = usePronunciationAvailability(hasRecording, word.pinyin, request.text);
  const { saved, toggleSaved, preferences, wordFrequencyVersion, ensureWordFrequency } = useWorkspace();
  const isWordRecord = vocabularyKind(word) === 'word';
  useEffect(() => { if (isWordRecord) ensureWordFrequency(); }, [isWordRecord, ensureWordFrequency]);
  const activeWordSource = rankSource ?? defaultWordRankSource(preferences.wordRankSource);
  const showWordFrequency = isWordRecord && wordFrequencyStore.loaded && wordFrequencyVersion >= 0;
  const bookmarked = saved.includes(word.id);
  const listen = async (preferTts = false) => { const r = await playPronunciation(request, preferences.slow, preferTts); setAudioError(audioMessage(r)); setCanTts(!r.ok && r.canUseTts); };
  const close = onNavigate ?? (() => {});
  // Etymology is inherited from the word's own characters (exact Characters:<glyph> requests);
  // a one-character word asks exactly like that character's card, so both show the same notes.
  const etymology = useMemo(() => {
    if (vocabularyKind(word) !== 'word') return null;
    // Every word lists its characters under headings, as its Decomposition does — even a
    // one-character word (百) and a repeated one (爸爸, listed once).
    const requests = wordEtymologyRequests(wordCharacters(word).map(part => part.text));
    return requests.length ? requests : null;
  }, [word]);
  // Unified card: every vocabulary kind (words, phrases and idioms alike) shows the notes of
  // the ONE character picked in Learn & Practice, so each Han character gets its own request.
  const characterEtymology = useMemo(() => {
    const requests = wordEtymologyRequests(Array.from(studied.hanzi).filter(isChineseGlyph));
    return requests.length ? requests : null;
  }, [studied]);
  // HSK is a detail fact; the heading retains radical and phrase-style pills.
  // Traditional comes from the title's own `script` pill.
  const hskPill = wordHskPill(word);
  const idiom = word.idiomMeta;
  const idiomBand = idiom ? idiomRankBandLabel(idiom.rank) : undefined;
  const hasPills = wordRadicalNumber(word.hanzi) !== undefined || (vocabularyKind(word) === 'phrase' && phraseStyle(word.entry) !== 'Unclassified');
  const kindLabel = idiom ? 'Idiom' : vocabularyKind(word) === 'phrase' ? 'Phrase' : 'Word';
  const topics = wordCollections(word).filter(Boolean);
  // Phrases and idioms never show a type anywhere on the card: their label is the placeholder
  // "Example Phrase" (derived sentences) or "Unspecified", not a part of speech. Ordinary words
  // keep theirs, both in the facts row and in the footer.
  const showType = vocabularyKind(word) === 'word' && Boolean(word.type);
  // Phrases pair each heading character with its pinyin syllable on hover (as in "In a phrase").
  // Multi-character words pair the same way; single glyphs have nothing to pair.
  // Every multi-character kind shows the chosen character's own notes; a one-character word
  // keeps the word's inherited notes. Resolved here so the tab row can grey out an empty tab.
  const cardEtymology = useCardEtymology(multiCharacter ? characterEtymology : etymology);
  const canDraw = !drawUnavailable(word.hanzi);
  const view = resolveCardView(card.view, { usageEmpty, decomposition: guest ? guest.decomposition : true, etymology: guest ? guest.etymology : cardEtymology.available, draw: canDraw });
  const practising = view === 'practice';
  const recall = practising && card.mode === 'recall';
  const recallComplete = recall && recallHeadwordComplete(studied.hanzi, recallRevealed);
  // The hero's reveal asks for the character currently practised, so its confirmation belongs to
  // that character alone: once it is finished or revealed, the headword keeps no dead reveal target.
  const practiceCharacters = useMemo(() => Array.from(studied.hanzi).filter(isChineseGlyph), [studied.hanzi]);
  const recallHeroLocked = recallHeroNeedsReveal(recall, recallRevealed, practiceCharacters[card.focus] ?? practiceCharacters[0] ?? '');
  useRequestedCardTab(guest?.cardKey ?? `word-${word.id}`, card.setView);
  const pairing = usePhrasePairing(word.hanzi, word.pinyin, vocabularyKind(word) === 'phrase' || vocabularyKind(word) === 'idiom' || Array.from(word.hanzi.replace(/\s/g, '')).length > 1);
  const speaker = <Button variant="ghost" size="icon" className={hasRecording ? '' : 'audio-tts-only'} disabled={!audioAvailable} aria-label={audioAvailable ? `Listen to ${word.hanzi}` : `No audio available for ${word.hanzi}`} title={audioAvailable ? `Listen · ${source}` : undefined} onClick={() => listen()}><AudioPlaybackIcon text={request.text} reading={request.reading}/></Button>;
  // Every heading is a hint target: multi-character headings per character, one-character
  // words as a whole, so 八 reaches its Character/Component/Radical cards in one tap.
  const headwordHints = true;
  const usageNote = learnerNote(word.entry?.studyMetadata?.posNote);
  const metadataRank = showWordFrequency ? wordRank(word, activeWordSource) : null;
  const metadataSource = WORD_RANK_SOURCES.find(source => source.id === activeWordSource)?.label;
  const metadataSummary = <>
    {showWordFrequency && metadataRank !== null && <span>{metadataSource} #{metadataRank.toLocaleString('en-US')}</span>}
    {idiom && <span>Frequency #{idiom.rank.toLocaleString('en-US')}</span>}
    {hskPill && <span className="catalog-hsk-value">HSK: {hskPill.label.replace(/^(?:HSK|ID)\s*/, '')}</span>}
    {!hskPill && !idiom && hasRecordedMetadata(word.level) && <span>{word.level}</span>}
    {showType && hasRecordedMetadata(word.type) && <span>{word.type}</span>}
  </>;
  const metadataDetails = (showType || topics.length > 0 || hskPill || word.level || idiom || showWordFrequency) && <dl className="catalog-facts">
      {idiom && <div><dt className="catalog-rank-label">Frequency rank<SourceInfo inline className="detail-footnote">Corpus frequency rank · THUOCL chengyu frequency list · Percentage is the cumulative share of idiom occurrences up to this rank.</SourceInfo></dt><dd><UsageLabel rank={idiom.rank} scale="idiom" groupLabel={idiomBand} title={`How often ${word.hanzi} appears in the THUOCL chengyu corpus.`}/></dd></div>}
      {idiom?.cumPct != null && <div><dt>Corpus frequency</dt><dd>{formatUsagePercentage(idiom.cumPct)}</dd></div>}
      {showWordFrequency && <div className="catalog-frequency-fact"><WordFrequencySourcesLabel/><dd><WordFrequencySources word={word} active={activeWordSource}/></dd></div>}
      {!hskPill && !idiom && word.level && <div><dt>Level</dt><dd className={`catalog-record-value ${missingMetadataClass(word.level)}`}>{word.level}</dd></div>}
      {hskPill && <div><dt>HSK</dt><dd className="catalog-record-value catalog-hsk-value" title={hskPill.title}>{hskPill.label.replace(/^(?:HSK|ID)\s*/, '')}</dd></div>}
      {showType && <div><dt>Part of speech</dt><dd className={`catalog-record-value ${missingMetadataClass(word.type)}`}>{word.type}</dd></div>}
      {topics.length > 0 && <div><dt>{topics.length > 1 ? 'Topics' : 'Topic'}</dt><dd className="catalog-record-value">{topics.map((topic, index) => <span key={topic} className={missingMetadataClass(topic)}>{index > 0 ? ' · ' : ''}{topic}</span>)}</dd></div>}
    </dl>;
  // Reviewed same-reading senses share the existing meanings control.
  const detailLead = wordLead(word);
  const headMeaning = detailLead.lead;
  const moreMeanings = detailLead.more ? <WordMeaningsBadge key={word.id} hanzi={word.hanzi} pinyin={word.pinyin} meaning={word.meaning} more={detailLead.more} speaker={<TileSpeaker available={audioAvailable} hasRecording={hasRecording} label={`Listen to ${word.hanzi}`} unavailableLabel={`No audio available for ${word.hanzi}`} onActivate={() => { void listen(); }}/>}/> : null;
  const groupedReadings = word.groupedSources?.some(source => vocabularyReadingKey(source.pinyin) !== vocabularyReadingKey(word.pinyin));
  const detailSource = (!idiom && !word.entry) || word.variantNote || word.groupedSources?.length
    ? <>{!idiom && !word.entry && <>Added this session<br/></>}
      {word.variantNote && <>Recorded meaning: {word.variantNote.note}<br/>{word.variantNote.source}<br/></>}
      {word.groupedSources?.length && <>Additional recorded forms and meanings: <a href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict" target="_blank" rel="noopener noreferrer">CC-CEDICT</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></>}
    </> : undefined;
  // One hints provider for the whole card: the heading and "In a phrase" share one popup.
  return <MeaningHanziHidden.Provider value={recall}><SentenceHints backLabel={word.hanzi}>
    {/* Owner-created file metadata stays internal; only genuine public sources and audio credits belong in this hint. */}
    {/* Top of the card: this record's own heading, facts, tab row and Usage tab — or, when
        viewed as another entry of the same character, that entry's (GuestTop). One fixed slot,
        so the tabs rendered after it are never remounted by a switch. */}
    {hosted ? <GuestTop view={hosted} fallback={<DetailCardPlaceholder/>} faces={{ cardKey: `word-${word.id}`, decomposition: true, etymology: cardEtymology.available, recallRevealed, onUsageEmpty: setHostedUsageEmpty }}/> : <>
    <RecordDetailTitle metadataSummary={metadataSummary} metadataDetails={metadataDetails} hideCopy={recall}
      stateControl={<DetailBookmark recordId={word.id} hanzi={word.hanzi} bookmarked={bookmarked} onBookmark={() => toggleSaved(word.id)}/>}
      hanzi={word.hanzi} {...(recall ? { glyphContent: recallComplete ? <HeadwordGlyphs word={word} pairing={pairing}/> : recallHeroLocked ? <RecallRevealTarget multiCharacter={multiCharacter} onReveal={() => requestRecallReveal(guest?.cardKey ?? `word-${word.id}`)}><RecallHeadword text={studied.hanzi} revealed={recallRevealed}/></RecallRevealTarget> : <RecallHeadword text={studied.hanzi} revealed={recallRevealed}/> } : headwordHints ? { glyphContent: <HeadwordGlyphs word={word} pairing={pairing}/> } : {})}
      {...(idiomTraditional ? { formSwitch: <IdiomForms simplified={word.hanzi} traditional={idiomTraditional} selected={studyTraditional ? 'traditional' : 'simplified'} hideGlyph={recall}/> }
        : traditionalForms.length ? { formSwitch: <VocabularyForms simplified={word.hanzi} traditional={traditionalForms} selected={selectedForm ?? word.hanzi} hideGlyph={recall}/> } : {})}
      {...((pairing.paired || !word.pinyin || groupedReadings) ? { pinyinContent: <>{word.pinyin && <span className="pinyin" title={impliedReadingNote(word)}>{pairing.pinyinText ?? word.pinyin}</span>}<AudioControlGroup>{speaker}{vocabularyKind(word) === 'word' && <TonePairLink word={word} variant="header"/>}</AudioControlGroup>{groupedReadings && <GroupedVocabularyReadings word={word} speaker={speaker}/>}</> } : {})}
      {...(moreMeanings ? { meaningExtra: moreMeanings } : {})} {...(detailSource ? { source: detailSource } : {})}
      pill={!idiom && hasPills ? <WordIdentityPills word={word} traditional={false} hsk={false}/> : undefined}
      category={<RecordKindSwitch glyph={word.hanzi} label={kindLabel} current={{ word: word.id }}/>}
      compactHero={idiom ? 'idiom' : vocabularyKind(word) === 'phrase' ? 'phrase' : false}
      glyphClassName="vocabulary-hanzi" pinyin={word.pinyin} meaning={headMeaning}
      {...(usageNote ? { meaningNote: recall ? <MeaningText text={usageNote} sentence/> : usageNote } : {})}
      script={word.script} audio={speaker} chartLink={vocabularyKind(word) === 'word' ? (Array.from(word.hanzi).length === 1 ? <SoundChartLink reading={word.pinyin} from={word.hanzi} variant="header"/> : <TonePairLink word={word} variant="header"/>) : undefined}/>
    {audioError && <p role="status" className="library-note">{audioError}{canTts && <> <Button variant="link" size="sm" className="h-auto p-0" onClick={() => listen(true)}>Use Browser TTS</Button></>}</p>}
    {/* HSK level/index is plain metadata immediately before Part of speech; only its value is red. */}
    {/* Usage | Practice: the same card, heading and facts; switching replaces the history entry. */}
    <CardViewTabs view={view} onChange={card.setView} onPractice={card.openPractice} usageEmpty={usageEmpty} decomposition etymology={cardEtymology.available} draw={canDraw}/>
    {/* Usage face only (Practice shows the writing card instead), framed like the Practice
        face so the shared character drawer below clearly sits outside both tabs. */}
    {/* Availability must keep observing the same panel while other faces are selected. */}
    {<div className="card-view-panel" ref={usage.ref} hidden={view !== 'details'}>
    {/* Words always offer the phrase tab, even with no recorded
        example; a phrase is itself a sentence, so it shows the section only when one is recorded. */}
    <ExampleTabs key={word.id}>
    {(word.sentence || vocabularyKind(word) === 'word') && <SentenceSection hanzi={word.hanzi} count={word.entry?.examples.length || (word.sentence ? 1 : 0)}>
      {/* The first conversational example is always visible (orderExamples, stable);
          further ones open from the show-more arrow. Each keeps its own exact audio and note. */}
      {word.entry?.examples.length ? <MoreExamples key={word.id} examples={orderExamples(word.entry.examples).map(example => {
        const style = example.style === 'conversational' ? 'Conversational' : example.style === 'written' ? 'Written' : '';
        return <div className="glyph-usage-example glyph-parent-card detail-sentence-card" key={example.id}>
          {/* The recorded sentence style rides the card's shared header row above the Hanzi box,
              the same place and pill form the HSK/rank pills use in every other small grid card. */}
          <ExampleCardMeta identity={style ? <SentenceStylePill style={style}/> : undefined}/>
          <SentenceExample smallCard heading="" sentence={example.simplified} pinyin={examplePinyin(example)} translation={example.english} note={example.notes} audioRequest={{ text: example.simplified, reading: examplePinyin(example), audio: example.audio ?? null }}/>
        </div>;
      })}/> : word.sentence && <MoreExamples examples={[<div key="sentence" className="glyph-usage-example glyph-parent-card detail-sentence-card"><SentenceExample smallCard heading="" sentence={word.sentence} pinyin={word.sentencePinyin} translation={word.translation} audioRequest={{ text: word.sentence, reading: word.sentencePinyin ?? null, audio: null }} /></div>]}/>}
    </SentenceSection>}
    {/* Course lessons that teach this exact HSK word (recorded entry number, never spelling):
        one more "In a…" tab beside the examples. */}
    {vocabularyKind(word) === 'word' && <WrittenFormIdiomsSection entry={word}/>}
    <WordLessonsSection word={word}/>
    </ExampleTabs>
    </div>}
    </>}
    {/* Decomposition and Etymology tabs: a one-character word shows its own breakdown and
        inherited notes; longer records choose one character with the tab's own selector. */}
    {!guest && <CardFaces key={`${word.id}:${selectedForm ?? ''}`} view={view} etymology={cardEtymology} characters={faceCharacters}
      decomposition={{ info: <VocabularyDecompositionInfo word={word}/>, body: <VocabularyDecomposition word={studied} bare/> }}/>}
    {/* Practice face (the word's character strip, writing square and Strokes drawer) + the
        Print sheet footer shown under every tab. */}
    {!guest && <StrokesPage key={selectedForm ?? 'recorded'} initialCharacter={studied.hanzi} focus={card.focus} mode={card.mode} onModeChange={card.setMode}
      embedded={{ view, cardKey: `word-${word.id}`, word: studied, onFocus: card.setFocus, onRecallRevealed: setRecallRevealed, etymology: null, decomposition: null,
        rowActions: (faceCharacters.length === 1 ? word.hanzi : undefined) ? <FindSimilarAction similar={word.hanzi} onNavigate={close}/> : undefined,
        footer: (preferences.cardExamplesLinks === true && (hosted?.kind === 'glyph' ? hosted.library === 'Characters' : Boolean(word.sentence || vocabularyKind(word) === 'word')) ? externalExampleSources(word.hanzi)[0] : undefined) ? <DetailWebAction hanzi={word.hanzi} internetSearch={preferences.cardExamplesLinks === true && (hosted?.kind === 'glyph' ? hosted.library === 'Characters' : Boolean(word.sentence || vocabularyKind(word) === 'word')) ? externalExampleSources(word.hanzi)[0] : undefined}/> : undefined }}/>}
  </SentenceHints></MeaningHanziHidden.Provider>;
}

/**
 * Fits a Comfortable word headword inside the fixed-height (82px) hanzi box:
 * up to 4 characters stay on one line, shrinking as the count grows; longer words
 * split evenly over two lines with a smaller size so they never need a third line.
 * Returns CSS variables only (read by `.word-hanzi-tile` in Comfortable word cards),
 * so Compact and Phrase cards ignore them.
 */
export function wordTileFit(hanzi: string): { lines: 1 | 2; style: CSSProperties; parts: string[] } {
  const glyphs = Array.from(hanzi.replace(/\s/g, ''));
  const count = glyphs.length;
  const maxInner = 160; // widest box content, leaving room for the pinyin/translation column
  if (count <= 4) {
    // 60px = the glyph cards' Comfortable tile size, so one- and two-character words match them.
    const size = count <= 2 ? 60 : Math.min(60, Math.floor(maxInner / count));
    return { lines: 1, style: { '--tile-size': `${size}px`, '--tile-per-line': count } as CSSProperties, parts: [hanzi] };
  }
  const perLine = Math.ceil(count / 2);
  const size = Math.min(32, Math.floor(maxInner / perLine));
  // Explicit balanced split, top-heavy (5 → 3+2, 7 → 4+3): CSS text-wrap: balance alone
  // puts the shorter line first (2+3), which reads as an orphan at the top.
  const parts = [glyphs.slice(0, perLine).join(''), glyphs.slice(perLine).join('')];
  return { lines: 2, style: { '--tile-size': `${size}px`, '--tile-per-line': perLine } as CSSProperties, parts };
}

// `revealed` marks a card peeked in a Hide mode; in panel mode clicks never open the panel —
// the page's onOpenChange reveals only, and `onDetails` is the sole way into the detail sheet.
// `header` (Start's random cards only) replaces the top label row (type, HSK pill, sentence icon)
// with the caller's own row (section link + shuffle); body and footer stay the exact grid card.
// `hideInternetSearch` (Start's random tone-pair card) drops the external example-search link
// from the footer while leaving every other card action, including the preference, untouched.
function FullWordCard({ word: recordedWord, rowList = false, list = false, initiallyOpen = false, open: controlledOpen, onOpenChange, revealed = false, pinyinRevealed = false, hidePractice = false, hideInternetSearch = false, onDetails, header, rankSource }: { word: Word; rowList?: boolean; list?: boolean; initiallyOpen?: boolean; open?: boolean; onOpenChange?: (open: boolean, onPinyinReveal?: () => void) => void; revealed?: boolean; pinyinRevealed?: boolean; hidePractice?: boolean; hideInternetSearch?: boolean; onDetails?: () => void; header?: ReactNode; /** Words grid: the source whose rank the card shows. */ rankSource?: WordRankSource | undefined }) {
  const { catalogVersion, ensureCatalog } = useWorkspace();
  // Extension Hanzi's device-speech fallback chooses a familiar exact-reading
  // character by written rank. Ordinary grid words do not need that table.
  const needsSpeechRanks = Array.from(recordedWord.hanzi).some(glyph => /^\p{Script=Han}$/u.test(glyph) && !/^[\u4e00-\u9fff]$/.test(glyph));
  useEffect(() => { if (needsSpeechRanks) ensureCatalog?.(); }, [needsSpeechRanks, ensureCatalog]);
  const word = useMemo(() => sourceContextWord(recordedWord, catalog.characters), [recordedWord, catalogVersion]);
  const [internalOpen, setInternalOpen] = useState(initiallyOpen);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const request = { ...characterAudioRequest(word.hanzi, word.pinyin), audio: word.audio ?? null };
  const source = audioCandidates(request)[0]?.label ?? 'Browser TTS';
  const hasRecording = audioCandidates(request).some(c => c.kind === 'recording');
  const audioAvailable = usePronunciationAvailability(hasRecording, word.pinyin, request.text);
  const { saved, toggleSaved, preferences, wordFrequencyVersion } = useWorkspace();
  const activeWordSource = rankSource ?? defaultWordRankSource(preferences.wordRankSource);
  const bookmarked = saved.includes(word.id);
  const listen = async () => { await playPronunciation(request, preferences.slow); };
  // Word and phrase cards use the same top-row labels;
  // only the Comfortable class changes the layout around them.
  const headword = vocabularyKind(word) === 'word';
  const singleGlyph = Array.from(word.hanzi.replace(/\s/g, '')).length === 1;
  const isPhrase = vocabularyKind(word) === 'phrase' || vocabularyKind(word) === 'idiom';
  const comfortableWord = headword || isPhrase;
  // Compact phrases share the exact Words/Comfortable top row (type, merged HSK pill, sentence
  // icon) and hide the footer type, so the labels sit in the same place in every view.
  const wordStyleTop = headword || isPhrase;
  // A book joins the top-right icons when a course lesson teaches this exact HSK word.
  const tileFit = wordTileFit(word.hanzi);
  // Phrases: up to 12 glyphs per line, breaking after punctuation or at matched word edges
  // (the same textual word matching as the phrase breakdown); CSS sizes the box from the longest line.
  const { vocabularyVersion } = useWorkspace();
  const phraseLines = useMemo(() => isPhrase ? phraseTileLines(word.hanzi, matchedWordSpans(phraseParts(word, vocabularyWords).map(part => ({ text: part.text, matched: Boolean(part.word) })))) : [], [isPhrase, word, vocabularyVersion]);
  const phraseLongest = Math.max(1, ...phraseLines.map(line => Array.from(line).length));
  // Phrase cards pair each box character with its pinyin syllable on hover; line glyphs are
  // indexed through the whole headword so the pairing survives the box's line breaks.
  const pairing = usePhrasePairing(word.hanzi, word.pinyin, isPhrase || !singleGlyph);
  const cardGlyph = useCardHintGlyph(word, pairing);
  const hintsOn = Boolean(useLessonHints()?.enabled);
  const lineStarts = phraseLines.reduce<number[]>((starts, line, i) => [...starts, i === 0 ? 0 : starts[i - 1]! + Array.from(phraseLines[i - 1]!).length], []);
  // Recorded HSK level and official id only; either part is omitted when not supplied.
  const hskLevel = word.entry?.hskLevel ?? null;
  // The Words/Phrases tab already names the kind, so word and phrase cards carry no
  // WORD/PHRASE label; only session additions (neither kind) keep their level label.
  const levelLabel = wordStyleTop ? '' : word.level.toUpperCase();
  // Idiom cards name their subject in the header: the recorded subtopic when the importer
  // attached one (primary first), otherwise the parent topic. Nothing is inferred from the
  // idiom's text, so a record with neither shows no subject label at all.
  const idiomTopicLabel = vocabularyKind(word) === 'idiom' ? primarySubtopicLabel(word) ?? word.collection : '';
  const idiomTraditional = vocabularyKind(word) === 'idiom' && preferences.includeTraditional && word.idiomMeta?.traditional && word.idiomMeta.traditional !== word.hanzi ? word.idiomMeta.traditional : null;
  // Phrase cards wear the same subject label where the type used to sit: the recorded subtopic
  // (inherited from the parent word) when there is one, otherwise the parent topic. A phrase
  // with neither keeps its type text, so the row is never left without a label.
  const phraseTopicLabel = vocabularyKind(word) === 'phrase' ? primarySubtopicLabel(word) ?? word.collection : '';
  // Every Words/Phrases card puts pinyin+audio and the translation beside
  // the hanzi box when both fit uncut; otherwise useSideFit marks the body data-stacked and CSS
  // stacks box / pinyin+audio / translation, as on glyph cards.
  const bodyRef = useRef<HTMLButtonElement>(null);
  // Before stacking, the pinyin and translation may shrink a few pixels; and once any card of a
  // grid row stacks, the whole row stacks so neighbouring cards never mix layouts.
  // A translation that overflows the card's line limit (two lines clamped in the Compact grid,
  // three in Comfortable) drops its last semicolon senses on the card only; the first always stays.
  // A word entry with several senses shows its first sense; "+N meanings" follows the audio.
  const leading = wordLead(word);
  // List rows lead like grid cards; their fold-out lists this exact entry's further senses.
  const trimmedMeaning = useSenseTrim(bodyRef, rowList ? '' : leading.lead);
  const cardMeaning = rowList ? leading.lead : trimmedMeaning;
  const [rowOpen, setRowOpen] = useState(false);
  const rowClipped = useClampedMeaning(bodyRef, rowList, [word.id, preferences.font, preferences.meaning]);
  // Etymology notes belong to the word's characters (word-etymology.tsx); the menu offers the tab only when one has notes.
  const rowEtymology = wordEtymologyRequests(Array.from(word.hanzi).filter(isChineseGlyph));
  const rowMore = rowList ? rowSenses(leading.lead, word.meaning, leading.more, rowClipped) : [];
  // List wraps independently of the grid's two-line fit and never shrinks its full reading.
  useSideFit(bodyRef, !rowList, [word.hanzi, idiomTraditional, word.pinyin, word.meaning, preferences.pinyin, preferences.meaning, preferences.font], { shrinkText: true, rowSync: true });
  // The HSK, Radical, Traditional and phrase-style pills come from WordIdentityPills, shared with the detail card.
  // One-character words that are sourced radicals (八, 门) share their Characters card's gold
  // ink and Radical #N pill (card-ink.ts wordInk/wordRadicalNumber, the one central rule).
  const ink = wordInk(word);
  const radicalNumber = wordRadicalNumber(word.hanzi);
  // Words/Phrases top rows keep one line too: the header font steps down before the row
  // wraps (use-card-top-row-fit.ts). Only words with a Radical pill allow its abbreviation
  // step; the rest use the font steps alone.
  const rowRef = useRef<HTMLSpanElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  useCardTopRowFit(rowRef, radicalNumber !== undefined, [word.id, word.type, idiomTopicLabel, phraseTopicLabel, word.hskId, hskLevel, word.script, wordStyleTop, preferences.font, preferences.pinyin, preferences.meaning, wordFrequencyVersion, activeWordSource]);
  // The button row gets its own, independent attempt: a smaller button font before Recall and
  // the bookmark drop to a second line.
  useCardFooterFit(footerRef, [word.id, word.type, word.hskId, hskLevel, word.script, wordStyleTop, preferences.font, preferences.pinyin, preferences.meaning]);
  const hasSideRail = header === undefined;
  // Share section slots between Grid and List, including the confirmed word-only
  // Lessons exception. Phrase availability uses exactly the detail section's sources.
  const railIndicators = <>
    {headword && <>
      <WordLessonIndicator word={word} destination={{ to: '/vocabulary', word: word.id, tab: vocabularyKind(word), examples: 'lesson' }} unavailableLabel={`No lessons recorded for ${word.hanzi}`}/>
      {word.sentence || word.entry?.examples.length
        ? <CardSourceAction destination={{ to: '/vocabulary', word: word.id, tab: vocabularyKind(word), examples: 'phrase' }} label={`Open phrases for ${word.hanzi}`}><Quote className="catalog-source-icon" aria-hidden="true"/></CardSourceAction>
        : <CardSourceUnavailable label={`No phrases recorded for ${word.hanzi}`} text="Phrases"><Quote className="catalog-source-icon" aria-hidden="true"/></CardSourceUnavailable>}
      <WrittenFormIdiomIndicator hanzi={word.hanzi} script={word.script} destination={{ to: '/vocabulary', word: word.id, tab: vocabularyKind(word), examples: 'idiom' }}/>
    </>}
    {Array.from(word.hanzi).some(isChineseGlyph)
      ? <CardSourceAction destination={{ to: '/vocabulary', word: word.id, tab: vocabularyKind(word), card: 'decomposition' }} label={`Open decomposition for ${word.hanzi}`}><GitBranch className="catalog-source-icon" aria-hidden="true"/></CardSourceAction>
      : <CardSourceUnavailable label={`No decomposition recorded for ${word.hanzi}`} text="Decomposition"><GitBranch className="catalog-source-icon" aria-hidden="true"/></CardSourceUnavailable>}
    {rowEtymology[0]
      ? <EtymologyIndicator recordId={rowEtymology[0].recordId} hanzi={rowEtymology[0].glyph} relatedRecords={rowEtymology.slice(1)} destination={{ to: '/vocabulary', word: word.id, tab: vocabularyKind(word), card: 'etymology' }} unavailableLabel={`No etymology recorded for ${word.hanzi}`}/>
      : <CardSourceUnavailable label={`No etymology recorded for ${word.hanzi}`} text="Etymology"><EtymologyIcon className="catalog-source-icon" aria-hidden="true"/></CardSourceUnavailable>}
  </>;
  const cardHeader = header !== undefined ? header : <div className="word-card-top"><span className="word-level-wrap" ref={rowRef}>{levelLabel && <span className={`word-level ${missingMetadataClass(levelLabel)}`}>{levelLabel}</span>}{phraseTopicLabel && <CardTopMeta lead={!levelLabel}><span className={`card-top-pos ${missingMetadataClass(phraseTopicLabel)}`}>{phraseTopicLabel}</span></CardTopMeta>}{headword && wordFrequencyStore.loaded && (rowList ? <><span className="row-ranks-all">{WORD_RANK_SOURCES.map((source, index) => <span key={source.id}>{index > 0 && " / "}<UsageLabel rank={wordRank(word, source.id)} source={source.id} subject={word.hanzi} note="All meanings and readings of this written word are counted together." compact/></span>)}</span>{/* A row with no room for both source ranks keeps the grid's single label. */}<span className="row-rank-single"><UsageLabel rank={wordRank(word, activeWordSource)} source={activeWordSource} subject={word.hanzi} rankings={WORD_RANK_SOURCES.map(source => ({ label: source.label, rank: wordRank(word, source.id) }))} note="All meanings and readings of this written word are counted together." compact/></span></> : <UsageLabel rank={wordRank(word, activeWordSource)} source={activeWordSource} subject={word.hanzi} rankings={WORD_RANK_SOURCES.map(source => ({ label: source.label, rank: wordRank(word, source.id) }))} note="All meanings and readings of this written word are counted together." compact/>)}<WordIdentityPills word={word}/>{vocabularyKind(word) === 'idiom' && idiomTopicLabel && <CardTopMeta><span className={`card-top-pos ${missingMetadataClass(idiomTopicLabel)}`}>{idiomTopicLabel}</span></CardTopMeta>}</span></div>;
  const rowTools = <RecordRowTools
        hanzi={word.hanzi}
        onDetails={onDetails ?? (() => setOpen(true))}
        bookmark={<RailBookmark recordId={word.id} hanzi={word.hanzi} bookmarked={bookmarked} onBookmark={() => toggleSaved(word.id)}/>}
        pinned={!hidePractice && <CardPracticeActions hanzi={word.hanzi}/>}
        rest={<>
          {railIndicators}
          {!hideInternetSearch && !isPhrase && preferences.cardExamplesLinks === true && <DetailWebAction hanzi={word.hanzi} internetSearch={externalExampleSources(word.hanzi)[0]}/>}
        </>}
      />;
  return <><article data-entry-id={word.id} className={`word-card ${rowList ? `record-row-card small-grid-content${rowOpen ? ' is-row-expanded' : ''}` : ''} ${hasSideRail ? 'has-side-rail' : ''} ${wordStyleTop ? 'headword-card' : ''} ${comfortableWord ? 'comfortable-word-card' : ''} ${list ? 'word-list-item' : ''} ${ink ? `${ink} card-ink` : ''} ${open ? 'is-selected' : ''} ${revealed ? 'is-revealed' : pinyinRevealed ? 'is-pinyin-revealed' : ''}`}>
    {/* Word cards: the top row shows the HSK/identity pills on the left;
        lesson/sentence indicators sit in the right side rail above the bookmark. */}
    <RecordRowHeading enabled={rowList} header={cardHeader} tools={rowList && hasSideRail ? rowTools : null}/>
    <Button ref={bodyRef} variant="ghost" className={`word-open${rowList ? ' glyph-usage-reference' : ''}`} onClick={() => { if (onOpenChange) onOpenChange(true, () => { if (audioAvailable && preferences.pinyin) void listen(); }); else setOpen(true); }} aria-label={`Study ${word.hanzi}`}><span className="word-character"><RecordRowReading enabled={rowList} metadata={cardHeader}>{preferences.pinyin && <span className={rowList ? 'pinyin example-pinyin-row' : 'pinyin'}>{(pairing.pinyinText ?? word.pinyin) && <span className="pinyin-text" title={impliedReadingNote(word)}>{pairing.pinyinText ?? word.pinyin}</span>}<AudioControlGroup><TileSpeaker available={audioAvailable} hasRecording={hasRecording} label={`Listen to ${word.hanzi}`} unavailableLabel={`No audio available for ${word.hanzi}`} title={`Listen · ${source}`} onActivate={() => { void listen(); }}/>{/* Single-character words read exactly like their glyph, so they get the same
    Sound chart link as Glyphs cards (the link renders only for one attested
    syllable + tone, and honours the "Sound chart links on cards" setting). */}
    {singleGlyph && preferences.soundChartLinks !== false && <SoundChartLink reading={word.pinyin} from={word.hanzi} variant="tile"/>}{!singleGlyph && headword && preferences.soundChartLinks !== false && <TonePairLink word={word} variant="tile"/>}</AudioControlGroup></span>}</RecordRowReading>{isPhrase ? <span lang="zh-CN" className="word-hanzi-tile phrase-hanzi-tile" style={{ '--tile-per-line': phraseLongest } as CSSProperties}>{phraseLines.map((line, index) => <span key={index} className="word-hanzi-line">{pairing.paired || hintsOn ? Array.from(line).map((ch, i) => cardGlyph(ch, lineStarts[index]! + i)) : line}</span>)}<CopyHanzi text={word.hanzi}/></span> : idiomTraditional ? <span className="tile-hanzi-row word-hanzi-forms"><span lang="zh-CN" className={`word-hanzi-tile${tileFit.lines === 2 ? ' is-two-line' : ''}`} style={tileFit.style}>{(() => { const g = (text: string, start: number) => pairing.paired || hintsOn ? Array.from(text).map((ch, i) => cardGlyph(ch, start + i)) : text; return tileFit.lines === 2 ? <><span className="word-hanzi-line">{g(tileFit.parts[0]!, 0)}</span><span className="word-hanzi-line">{g(tileFit.parts[1]!, Array.from(tileFit.parts[0]!).length)}</span></> : g(word.hanzi, 0); })()}<CopyHanzi text={word.hanzi}/></span><span lang="zh-Hant" className={`word-hanzi-tile traditional-character tile-stamp-traditional${tileFit.lines === 2 ? ' is-two-line' : ''}`} style={tileFit.style} title="Traditional form">{(() => { const tradFit = wordTileFit(idiomTraditional); const g = (text: string, start: number) => pairing.paired || hintsOn ? Array.from(text).map((ch, i) => cardGlyph(ch, start + i)) : text; return tradFit.lines === 2 ? <><span className="word-hanzi-line">{g(tradFit.parts[0]!, 0)}</span><span className="word-hanzi-line">{g(tradFit.parts[1]!, Array.from(tradFit.parts[0]!).length)}</span></> : g(idiomTraditional, 0); })()}<CopyHanzi text={idiomTraditional}/><TileStampHint glyph={idiomTraditional} traditional counterpart={word.hanzi}/></span></span> : <span lang="zh-CN" className={`word-hanzi-tile${tileFit.lines === 2 ? ' is-two-line' : ''}`} style={tileFit.style}>{(() => { const g = (text: string, start: number) => pairing.paired || hintsOn ? Array.from(text).map((ch, i) => cardGlyph(ch, start + i)) : text; return tileFit.lines === 2 ? <><span className="word-hanzi-line">{g(tileFit.parts[0]!, 0)}</span><span className="word-hanzi-line">{g(tileFit.parts[1]!, Array.from(tileFit.parts[0]!).length)}</span></> : g(word.hanzi, 0); })()}<CopyHanzi text={word.hanzi}/></span>}</span>{preferences.meaning && <span className={`word-meaning${rowList ? ' glyph-usage-meaning' : ''}`} title={word.meaning}>{rowList ? <RecordRowPrimary open={rowOpen}><MeaningText text={cardMeaning} qualifierPills="senses" stackExamples={rowOpen} notes/></RecordRowPrimary> : <MeaningText text={cardMeaning} qualifierPills="senses"/>}{/* "+N meanings" follows the translation. */}{!rowList && leading.more > 0 && <> <WordMeaningsBadge hanzi={word.hanzi} pinyin={word.pinyin} meaning={word.meaning} more={leading.more} speaker={<TileSpeaker available={audioAvailable} hasRecording={hasRecording} label={`Listen to ${word.hanzi}`} unavailableLabel={`No audio available for ${word.hanzi}`} onActivate={() => { void listen(); }}/>}/></>}</span>}</Button>
    {/* Phrases and idioms carry no type in the footer: their "Example Phrase" label adds nothing
        and the row's width belongs to the actions; ordinary words keep their part of speech. */}
    {rowList && hasSideRail ? <>
      {/* List row: roomy rows use a right-hand action grid; narrower rows keep
          the bookmark outside and put every action, including Trace/Recall, in "⋯". */}
      <RecordRowToggle hanzi={word.hanzi} open={rowOpen} onToggle={() => setRowOpen(value => !value)} senses={rowMore}/>
      {rowOpen && rowMore.length > 0 && <RecordRowSenses senses={rowMore}/>}
    </> : <>
    <RecordCardFooter internetSearch={!hideInternetSearch && !isPhrase && preferences.cardExamplesLinks === true ? externalExampleSources(word.hanzi)[0] : undefined} footerRef={footerRef} metadata={isPhrase ? '' : <span className={missingMetadataClass(word.type)}>{word.type}</span>} hanzi={word.hanzi} hidePractice={hidePractice} onDetails={onDetails ?? (() => setOpen(true))}/>
    {hasSideRail && <CardSideRail recordId={word.id} hanzi={word.hanzi} bookmarked={bookmarked} onBookmark={() => toggleSaved(word.id)} indicators={railIndicators}/>}
    </>}
  </article></>;
}

/** Full record readiness is shared by grids, Start and hosted detail entries. */
export function WordDetailContent(props: Parameters<typeof FullWordDetailContent>[0]) {
  return <VocabularyRecord word={props.word}>{word => word ? <FullWordDetailContent {...props} word={word}/> : null}</VocabularyRecord>;
}

/** Full record readiness is shared by grids, Start and hosted detail entries. */
export function WordCard(props: Parameters<typeof FullWordCard>[0]) {
  return <VocabularyRecord word={props.word}>{word => word ? <FullWordCard {...props} word={word}/> : null}</VocabularyRecord>;
}

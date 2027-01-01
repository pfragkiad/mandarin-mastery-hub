import { hanziPronunciationSearch, orderPronunciationMatches } from '@/lib/hanzi-pronunciation-search';
import { PronunciationSearchNote, PronunciationSearchLabel } from './pronunciation-search-label';
import { MnemonicHintFact } from './glyph-notes';
import { GridPairMarker } from './verified-pair-badge';
import { ClickHint, HintPill } from './click-hint';
import { AudioPlaybackIcon } from './audio-playback-icon';
import { AudioControlGroup } from './audio-control-group';
import { StrokePractice } from './stroke-practice';
import { SoundMeaningFact } from './sound-meaning-fact';
import { RecallRevealTarget, requestRecallReveal } from './recall-reveal';
import { orderLibrary, newShuffleSeed, type LibrarySort as Sort } from '@/lib/library-order';
import { ReshuffleButton, type LibrarySortControl } from './library-sort';
import { MeaningText, MeaningHanziHidden } from './meaning-text';
import { openDetailsHint } from '@/lib/tile-hints';
import { revealToFaceView } from '@/lib/face-view';
import { cardMnemonic, mnemonicFor } from '@/lib/mnemonics';
import { MnemonicPreview, TileMnemonicButton, type MnemonicChoice, type MnemonicFacts, type MnemonicFamily } from './mnemonic';
import { pronunciationAvailable, ttsAvailable } from '@/lib/audio';
import { CharacterLessonsSection } from './lesson-links';
import { UsageLabel } from './usage-label';
import { DetailSheet } from './detail-sheet';
import { usePracticeGrid } from './use-practice-grid';
import { HintBody, SourceInfo } from '@/components/tutor/source-info';
import { ComponentFormReference } from './component-form-reference';
import { Fragment, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useSideFit } from './use-side-fit';
import { useSenseTrim } from './use-sense-trim';
import { exactReadingLead, glyphLead, glyphMeaning, uniqueFormSenses } from '@/lib/vocabulary-meaning';
import { expandSecondaryReadings, secondaryMeaningMatch, SECONDARY_MEANINGS_KEY, SECONDARY_RESULTS_KEY, secondaryMeaningsHidden } from '@/lib/secondary-reading-results';
import { glyphMatchRank, orderBySearchMatch, startSearchMode, type SearchMode } from '@/lib/site-search';
import { useCardTopRowFit } from './use-card-top-row-fit';
import { useCardFooterFit } from './use-card-footer-fit';
import { RadicalPill } from './radical-pill';
import { CatalogPagination, StickyPagination } from './catalog-pagination';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { nearestRecordedRank } from '@/lib/rank-jump';
import { useLibraryDensity } from './use-library-density';
import { useFooterFitColumns } from './use-footer-fit-columns';
import { libraryShortcutBlocked } from '@/lib/shortcut-notice';
import { useKeyboardPaging } from '@/lib/keyboard-paging';
import { Link } from '@tanstack/react-router';
import { Search, GitBranch, Keyboard, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { babelStoneId, parseBabelStoneId, parseUnicodeGraphicalId, unicodeCodePointLabel, unicodeGraphicalId } from '@/lib/babelstone-components';
import { guestGridTarget, useRecordGridAction } from './record-grid-action';
import { BabelStoneCard, BabelStoneDetail, filterBabelStoneItems, sortGraphicalItems, UnicodeGraphicalDetail, useBabelStoneItems, type GraphicalItem } from './babelstone-library';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { RANK_SOURCES, characterFrequency, sortByUsage, usageGroups, usageGroupLabel, usagePercentage, formatUsagePercentage, usageRank, parseGameUsageFilter, usageRankMaximum, usageOrder, parseRankSource, kindRankSource, exposureTopPercent, exposureFrequencyBand, exposureFrequencyHint, usageGroupFor, type RankSource } from '@/lib/usage-frequency';
import { FrequencySources, FrequencySourcesLabel, WrittenRankBar } from './frequency-sources';
import { parseRankRange, rankRangeLabel } from '@/lib/rank-range';
import { formatStrokeRangeLabel } from '@/lib/stroke-range';
import { libraryEntries, glyphDecomposition, filterLibrary, libraryPage, libraryDestination, glyphIndex, glyphScript, plannedCounts, radicalCardRecord, radicalVariantEntryFallback, radicalVariantFallback, radicalVariantMeaning, radicalVariantEntry, savedGlyphEntry, savedGlyphDestination, type LibraryKind, type LibraryEntry } from '@/lib/character-library';
import { playCharacter, characterRecording, catalog, characterAddition, characterDictionaryRadicals, primaryReading, primaryReadings, readingMeanings } from '@/lib/catalog-store';
import { strokeSpeech } from '@/lib/stroke-names';
import { useInferredStrokeOrder } from './inferred-stroke-order';
import { useRecordScroll, focusRecordCard } from '@/lib/selection-scroll';
import { includeSelectedRecord } from '@/lib/record-selection';

import { usePronunciationAvailability } from './use-pronunciation-availability';
import { useWorkspace } from './workspace';
import { useLibraryMinimal } from './library-minimal';
import { DetailCardPlaceholder } from './section-placeholder';
import { GuestTop, RadicalKindSwitch, RecordKindSwitch, useGuestView, type GuestFaces } from './record-kind-switch';
import { RecordRowHeading, RecordRowReading, RecordRowPrimary, RecordRowSenses, RecordRowToggle, RecordRowTools, rowSenses, useClampedMeaning } from './record-row';
import { RailBookmark, CardPracticeActions, CardSideRail, CardSourceAction, CardSourceUnavailable, CardTopMeta, DetailBookmark, DetailWebAction, FindSimilarAction, RecordCardFooter } from './record-card-footer';
import { TileSpeaker } from './tile-speaker';
import { CharacterWordsSection, CharacterIdiomsSection, GlyphUsageExamples } from './glyph-usage';
import { ExampleTabs, ToggleHint } from './example-tabs';
import type { ExampleTabSearch } from '@/lib/detail-example-tabs';
import { SentenceHints } from './sentence-section';
import { SoundExampleGlyph } from './sound-example-glyph';
import { CopyHanzi } from './copy-hanzi';
import { TileStampHint } from './tile-stamp-hint';
import { externalExampleSources } from '@/lib/external-examples';
import { RecordDetailTitle } from './record-detail-title';
import { recallHeadwordComplete } from './practice-header';
import { PointedMeaning, PointedParts } from './pointed-meaning';
import { cardMeaningPointers, meaningPointers, pairedReadingRows } from '@/lib/meaning-pointers';
import { PairedReadings } from './paired-readings';
import { GlyphReadingSpeaker } from './reading-speakers';
import { CharacterDecomposition, useCharacterEnrichment } from './character-enrichment';
import { decompositionHasContent } from '@/lib/character-enrichment';
import { hasKnownDecomposition } from '@/lib/ids-tree';
import { RadicalIdentityCards, RadicalIdentityInfo } from './radical-identity';
import { RadicalVariantEtymology } from './radical-variant-etymology';
import { EtymologyIndicator } from './etymology-section';
import { radicalIdentity } from '@/lib/radical-identities';
import { glyphTitleInk, isRadicalGlyph } from '@/lib/card-ink';
import { glyphRecordInk } from '@/lib/record-ink';
import { cardReadingSplit, glyphPresentation, glyphRadicalLinks } from '@/lib/glyph-presentation';
import { historicalRadicalHeading, orderedRadicalForms, radicalStrokes, radicalFamily, radicalForm } from '@/lib/radical-strokes';
import { isRadicalSubstitute, radicalSubstituteEntries } from '@/lib/radical-substitute';
import { RadicalSubstituteHint } from './radical-substitute-hint';
import { DetailLoading, useDetailLoading } from './detail-loading';
import { StrokeDrawingTile } from './stroke-drawing-tile';
import { strokeExamples, strokeWritable } from '@/lib/stroke-examples';
import { drawUnavailable } from '@/lib/stroke-availability';
import { GridCardPlaceholder } from './section-placeholder';
import { DraftFilterForm, FilterWideningToggle, PinyinSearchInput } from './filter-form';
import { FrequencyRangeControl, StrokeRangeControl } from './game-controls';
import { LibraryTools } from './library-tools';
import { CollectionFilter, collectionFilterLabel, parseCollectionIds, type CollectionChoice } from './saved-filter';
import { DEFAULT_COLLECTION_ID } from '@/lib/collections';
import { cardRevealClass } from './card-reveal-toggle';
import { HintChar, LessonHintsProvider, useLessonHints } from './lesson-hints';
import { useCardPeek } from './card-peek';
import { libraryFilterOptions } from '@/lib/library-filter-options';
import { RadicalForms } from './radical-forms';
import { ScriptForms, RelatedWrittenForms, RegionalForms, cardFormRecords } from './script-forms';
import { sourceVariantForms, sourceVariantLabel } from '@/lib/source-variant-forms';
import { CharacterMeaningsBadge, MoreReadingsBadge, MultiReadingSpeakers, hasReadingOptions, splitReadings } from './reading-speakers';
import { SoundChartLink } from './sound-chart-link';
import { componentCardGlyphs, componentCardHead } from '@/lib/component-families';
import { collapseScriptForms, scriptGroup, scriptHead, verifiedOneToOneRow } from '@/lib/character-variants';
import { usePublishSections } from '@/lib/section-switch';
import { useOneLineTitle } from './one-line-title';
import { shownGlyph } from '@/lib/radical-display-glyph';
import { CardViewTabs, resolveCardView, useCardView, useEmptyUsage } from './card-view';
import { GridFindSimilarAction } from './find-similar-grid-action';
import { CardFaces, useCardEtymology, useRequestedCardTab } from './card-faces';
import { StrokesPage } from './writing-practice';

const kinds: LibraryKind[] = ['Characters', 'Components', 'Radicals', 'Strokes'];
// Motivational small-caps line shared by every tab of the Glyphs section; per-tab sources
// are listed in License information (Preferences), so the title carries no (i).
const glyphsMotto = 'STUDY THE BLOCKS · ONE CHARACTER AT A TIME';
// The graphical view's visible intro sentence above the search.
const graphicalComponentsNote = 'Graphical components are shapes that appear inside characters without being characters themselves: numbered BabelStone parts and standard characters that have no card of their own.';
/** Strokes speak their recorded Chinese name (㇐ → 横); other glyphs speak themselves. */
/** Hint for the purple "+N" tab count: `shared` Traditional forms folded into a
 * Simplified card, plus `standalone` Traditional records with no linked Simplified
 * form that keep their own card and are already part of the `cards` total. */
export function traditionalCountHint(shared: number, standalone: number, cards: number) {
  const n = (v: number) => v.toLocaleString('en-US');
  const sharedLine = `${n(shared)} Traditional ${shared === 1 ? 'form shares' : 'forms share'} a card with ${shared === 1 ? 'its' : 'their'} Simplified form`;
  if (!standalone) return sharedLine;
  return `${sharedLine}. ${n(standalone)} other Traditional ${standalone === 1 ? 'form has' : 'forms have'} no linked Simplified form and ${standalone === 1 ? 'keeps its' : 'keep their'} own card, included in the ${n(cards)}`;
}

/** Purple rule for a radical family card's forms: the first (head) form is purple only
 * when it is the family's historical Kangxi heading (貝 beside 贝); later forms are also
 * purple when their exact glyph is a Traditional-script record (糹, 釒, 飠). The card and
 * the Radicals tab "+N" both use this, so the count always equals the purple forms shown. */
function radicalFormIsTraditional(glyph: string, familyId: number, head: boolean) {
  return historicalRadicalHeading(glyph, familyId) || (!head && glyphScript(glyph) === 'Traditional');
}
/** Distinct forms shown on a radical family card, in the reference selector's order,
 * each flagged with the purple rule above. Substitutes (radical-substitute.ts, 西 under 襾)
 * have their own card, so the family card never shows them beside its own reading. */
function radicalCardForms(familyId: number) {
  const family = radicalFamily(familyId);
  const glyphs = family ? [...new Set(orderedRadicalForms(family).filter(form => !isRadicalSubstitute(familyId, form.key)).map(form => form.character))] : [];
  return glyphs.map((glyph, index) => ({ glyph, traditional: radicalFormIsTraditional(glyph, familyId, index === 0) }));
}
/**
 * Memory-picture popup choices for a radical family card (MnemonicFamily in mnemonic.tsx): one
 * per distinct family form that owns its exact picture, in the selector's order. Each choice's
 * pinyin, translation and speech follow the detail card's rules for that exact form (the form's
 * own record, else radicalVariantFallback with the exact family + form key, else the family's
 * component-form meaning), so a variant never borrows another form's facts. The opening card's
 * own glyph keeps exactly the facts that card shows (`own`). Built lazily, when the popup opens.
 */
function radicalMnemonicFamily(heading: LibraryEntry, slow: import('@/lib/audio').PronunciationSpeed, onError: (error: string | null) => void, own: { glyph: string; facts: MnemonicFacts | undefined }): MnemonicFamily | undefined {
  const family = heading.kangxiIndex ? radicalFamily(heading.kangxiIndex) : undefined;
  if (!family) return undefined;
  const seen = new Set<string>();
  // Substitutes keep their own picture on their own card, never in the family's popup.
  const pictured = orderedRadicalForms(family).filter(form => !isRadicalSubstitute(family.id, form.key) && !seen.has(form.character) && seen.add(form.character) && mnemonicFor(form.character));
  if (pictured.length < 2) return undefined;
  return { familyId: family.id, choices: () => pictured.map((form): MnemonicChoice => {
    const mnemonic = mnemonicFor(form.character)!;
    if (form.character === own.glyph) return { formKey: form.key, mnemonic, facts: own.facts };
    const exact = form.character === heading.hanzi ? heading : (['Radicals', 'Characters', 'Components'] as LibraryKind[]).flatMap(kind => libraryEntries(kind)).find(item => item.hanzi === form.character);
    const fallback = form.character !== heading.hanzi ? radicalVariantFallback(form.character, exact?.pinyin ?? '', family.id, form.key) : null;
    const info = glyphPresentation(form.character, 'Radicals', exact?.pinyin ?? '', exact?.meaning ?? '');
    const meaning = fallback ? `${fallback.meaning}; component form of ${fallback.headingGlyph}` : radicalVariantMeaning(form.character, info.meaning, family.id) ?? info.meaning;
    const spoken = fallback ? fallback.spoken : info.speech;
    const reading = fallback ? fallback.reading : info.reading || null;
    const speech = spoken && pronunciationAvailable(Boolean(characterRecording(spoken, reading)), reading, ttsAvailable()) ? spoken : null;
    return { formKey: form.key, mnemonic, facts: { pinyin: (fallback ? fallback.pinyin : info.reading) || undefined, meaning: meaning || undefined, ...(speech ? { onListen: () => { void playCharacter(speech, slow, reading).then(onError); }, listenLabel: `Listen to ${speech}` } : {}) } };
  }) };
}
/**
 * Purple Traditional "+N" hints. Both share TraditionalHintContent, so the tab
 * hint (hover/focus, desktop) and the small-screen page-total hint (tap, phones
 * hide the tabs) read and look identical. Inputs: shared count and hint text.
 * The tab version is a span with a tooltip because it sits inside the tab
 * button (a nested popover button would be invalid and would switch tabs).
 */
const traditionalHintClass = 'source-info-popover count-hint w-auto';
// `tone` 'family' marks the Components radical-family count (刂, ⺈ on 刀's card), coloured
// like the Radical # pill instead of Traditional purple.
type HintTone = 'traditional' | 'family';
const hintNoun = (tone: HintTone) => tone === 'family' ? 'radical-family forms' : 'Traditional forms';
/** Shared (i)-style card body for the "+N" hints: a coloured title row naming the count,
 *  then the explanation as a separated muted row (HintBody), matching every other hint. */
function CountHintBody({ count, hint, tone }: { count: number; hint: string; tone: HintTone }) {
  return <HintBody><strong className={`count-hint-title count-hint-${tone}`}>+{count.toLocaleString('en-US')} {hintNoun(tone)}</strong><br/>{hint}</HintBody>;
}
/** Page-total "+N" beside the card count, the only place these extras show (the header dropdown lists plain counts). */
function TraditionalTotalHint({ count, hint, tone = 'traditional' }: { count: number; hint: string; tone?: HintTone }) {
  return <Popover>
    <PopoverTrigger className={`catalog-total-traditional${tone === 'family' ? ' catalog-total-family' : ''}`} aria-label={`Plus ${count.toLocaleString('en-US')} ${hintNoun(tone)}. ${hint}`}>+{count.toLocaleString('en-US')}</PopoverTrigger>
    <PopoverContent side="bottom" align="start" collisionPadding={12} className={traditionalHintClass}><CountHintBody count={count} hint={hint} tone={tone}/></PopoverContent>
  </Popover>;
}

/** Hint for the Components family "+N" (component-families.ts membership rules). */
export function familyCountHint(shared: number) {
  return `${shared.toLocaleString('en-US')} radical-family ${shared === 1 ? 'form shares' : 'forms share'} a card with ${shared === 1 ? 'its' : 'their'} main form, such as 刂 and ⺈ on 刀's card. Forms with their own sound, such as 王 (wáng), keep their own card`;
}

/** Hint for the Radicals tab "+N": Traditional forms always share their family's card. */
export function radicalTraditionalCountHint(shared: number) {
  return `${shared.toLocaleString('en-US')} Traditional ${shared === 1 ? 'form shares' : 'forms share'} a card with ${shared === 1 ? 'its' : 'their'} radical family, shown in purple beside the other forms`;
}

function speechTarget(entry: LibraryEntry, kind: LibraryKind) {
  if (kind !== 'Strokes') { const info = glyphPresentation(entry.hanzi, kind, entry.pinyin, entry.meaning); return { text: info.speech, reading: info.reading || null }; }
  const { name, reading } = strokeSpeech(entry);
  return { text: name, reading };
}
/** Exact detail-heading glyph with the existing quick-card preference and word lookup.
 * Display symbols remain presentation only; hint records resolve from the original glyph. */
function DetailGlyphHint({ glyph, display, currentReading, currentMeaning }: { glyph: string; display: string; currentReading?: string | undefined; currentMeaning?: LibraryEntry['matchedMeaning'] | undefined }) {
  const hints = useLessonHints();
  return hints?.enabled
    ? <HintChar glyph={glyph} currentReading={currentReading} currentMeaning={currentMeaning} word={hints.wordFor(glyph)}>{display}</HintChar>
    : <>{display}</>;
}

/** `guest` (record-kind-switch.tsx): this card is shown as another card's "view as" — it renders
 *  only its heading, form selector, facts row, notes, tab row and Usage tab (no section frame);
 *  the host card keeps Practice, Decomposition and Etymology mounted below it. Without `guest`
 *  it is a full card, and may itself host another entry of the same single character (`hosted`). */
export function CharacterDetails({ entry: input, kind, variant, rankSource, guest }: { entry: LibraryEntry; kind: LibraryKind; variant?: string | undefined; /** The grid's chosen frequency source; its row is marked in the Frequency block. */ rankSource?: RankSource | undefined; guest?: GuestFaces | undefined }) {
  const heading = input.radicalHeadingId ? savedGlyphEntry(input.radicalHeadingId) ?? input : input;
  const selectedVariant = variant ?? input.radicalVariant;
  const form = kind === 'Radicals' && heading.kangxiIndex ? radicalForm(heading.kangxiIndex, selectedVariant) : undefined;
  const exact = form ? ['Radicals', 'Characters', 'Components'].flatMap(k => libraryEntries(k as LibraryKind)).find(item => item.hanzi === form.character) : undefined;
  // An exact variant never inherits the heading's script classification.
  // Nor its breakdown: the selected form shows only its own exact glyph's recorded tree.
  const { script: headingScript, decomposition: headingTree, ...headingWithoutScript } = heading;
  const entry = form ? { ...headingWithoutScript, ...glyphDecomposition(form.character), ...(exact?.script ? { script: exact.script } : {}), hanzi: form.character, strokes: form.strokeCount, pinyin: exact?.pinyin ?? '', meaning: exact?.meaning ?? '', note: `${form.strokeCount} ${form.strokeCount === 1 ? 'stroke' : 'strokes'} · Kangxi family #${heading.kangxiIndex} · ${form.formKind}` } : heading;
  const { preferences, saved, toggleSaved } = useWorkspace();
  // One card, two faces (card-view.tsx): Usage, or writing Practice with Trace/Recall. Stroke
  // records have no usage examples, so a stroke with a recorded outline shows the same switch
  // with Usage greyed out and always opens on Practice (StrokePractice `embedded`); a
  // stroke with no recorded outline (strokeWritable) offers no writing at all.
  const card = useCardView();
  const unified = kind !== 'Strokes';
  // An empty Usage face (nothing recorded to show) opens Learn & Practice directly.
  const usage = useEmptyUsage(`${heading.id}:${form?.key ?? ''}`);
  const hosted = useGuestView(entry.hanzi, { id: entry.id, kind }, !guest && unified);
  const [hostedUsageEmpty, setHostedUsageEmpty] = useState(false);
  // While hosting, the Usage tab shown is the guest's, so its emptiness decides the open tab.
  const usageEmpty = hosted ? hostedUsageEmpty : unified && usage.empty;
  const reportUsageEmpty = guest?.onUsageEmpty;
  useEffect(() => { reportUsageEmpty?.(usage.empty); }, [reportUsageEmpty, usage.empty]);
  const strokePractice = kind === 'Strokes' && strokeWritable(entry.hanzi);
  const [ownRecallRevealed, setRecallRevealed] = useState('');
  const recallRevealed = guest ? guest.recallRevealed : ownRecallRevealed;
  // Resolve alternatives only for an otherwise unknown tree; raw trees stay checksum-bound.
  const unknownTreeRecord = useCharacterEnrichment(entry.hanzi, entry.decomposition && !hasKnownDecomposition(entry.decomposition.root) ? entry.decomposition.root : undefined);
  const hasBreakdown = decompositionHasContent(entry.decomposition?.root, unknownTreeRecord);
  // Decomposition and Etymology are tabs of this card (card-faces.tsx). Etymology looks up this
  // exact record or family-qualified radical form: the selected form's own ID, never the heading's.
  const etymologyKey = form ? radicalVariantEntry(heading, form).id : heading.id;
  const etymologyFamily = kind === 'Radicals' && heading.kangxiIndex ? radicalFamily(heading.kangxiIndex) : undefined;
  const etymologyFormKey = form?.key ?? etymologyFamily?.forms.find(item => item.character === heading.hanzi)?.key;
  const etymologyRequest = useMemo(() => unified ? { recordId: etymologyKey, glyph: entry.hanzi, familyId: etymologyFamily?.id, formKey: etymologyFormKey } : null, [unified, etymologyKey, entry.hanzi, etymologyFamily?.id, etymologyFormKey]);
  const cardEtymology = useCardEtymology(etymologyRequest);
  const cardDecomposition = unified && entry.decomposition && hasBreakdown ? entry.decomposition : null;
  // No recorded handwriting outline for this exact form (齉): Draw is struck through like any empty tab.
  const hasOutline = !drawUnavailable(form?.character ?? entry.hanzi);
  const inferredOrder = useInferredStrokeOrder({ recordId: etymologyKey, glyph: entry.hanzi,
    family: etymologyFamily?.id, formKey: etymologyFormKey }, unified && !guest && !hasOutline);
  const canDraw = hasOutline || inferredOrder !== null;
  const view = resolveCardView(card.view, { usageEmpty, decomposition: guest ? guest.decomposition : cardDecomposition !== null, etymology: guest ? guest.etymology : cardEtymology.available, draw: canDraw });
  const practising = unified ? view === 'practice' : strokePractice;
  // Recall hides the answer wherever the card would show it: hero, form tiles, memory picture.
  const recall = practising && canDraw && card.mode === 'recall';
  const recallComplete = recall && recallHeadwordComplete(entry.hanzi, recallRevealed);
  useRequestedCardTab(guest?.cardKey ?? heading.id, card.setView);
  const info = glyphPresentation(entry.hanzi, kind, entry.pinyin, entry.meaning);
  // Every radical character/form shows its own family pill, like the canonical Traditional
  // form. Dictionary indexing and decomposition cannot replace that top-level identity.
  const ownRadicals = glyphRadicalLinks(entry.hanzi);
  // Name the recorded owning radical, not a guessed simplified/traditional partner.
  // Only call it a traditional character when its exact script and lexical record agree;
  // substitutes such as 西 → 襾 keep neutral Kangxi wording.
  const owningRadical = ownRadicals.length === 1 ? ownRadicals[0] : undefined;
  const traditionalRadicalCharacter = owningRadical && glyphScript(owningRadical.glyph) === 'Traditional' && catalog.characters.some(row => row[0] === owningRadical.glyph && Boolean(row[1]));
  const dualCharacterNote = owningRadical
    ? `Corresponds to ${traditionalRadicalCharacter ? 'traditional ' : ''}Kangxi radical ${owningRadical.glyph}${traditionalRadicalCharacter ? ' (also an ordinary traditional character)' : ''}. In modern Chinese, ${entry.hanzi} is also an ordinary standalone character.`
    : `In modern Chinese, ${entry.hanzi} is also an ordinary standalone character.`;
  const noteRadical = entry.note.match(/·\s*(.+?) radical$/)?.[1] ?? (kind === 'Components' ? catalog.componentRadicals[entry.hanzi] : undefined);
  const kangxiNumber = kind === 'Radicals' ? heading.kangxiIndex : radicalIdentity(entry.hanzi).radicals[0]?.number ?? info.characterRadical?.number;
  const dictionaryRadicals = kind === 'Characters' ? characterDictionaryRadicals(entry.hanzi) : [];
  const factRadicals = ownRadicals.length ? ownRadicals : dictionaryRadicals.length ? dictionaryRadicals : noteRadical ? glyphRadicalLinks(noteRadical) : [];
  const radicalFact = (() => {
    if (kind === 'Strokes') return null;
    // Keep the existing identity precedence; dictionary assignments use only the
    // exact sourced form's links, never a decomposition or look-alike match.
    if (factRadicals.length) return <RadicalIdentityCards radicals={factRadicals}/>;
    return (info.canonicalRadical?.number ?? kangxiNumber) ? <HintPill className="word-hsk-id radical-tag" title={`Kangxi radical #${kangxiNumber}`}>Radical #{kangxiNumber}</HintPill> : null;
  })();
  const strokeNameFact = (() => {
    if (kind !== 'Strokes') return null;
    const { name } = strokeSpeech(entry);
    if (!name) return null;
    // A stroke name is one word: the shared Vocabulary box and foreground ink, with each
    // exact character offered as a quick-card hint target (the same behaviour every other
    // word gets) instead of an immediate link. With quick cards turned off, the original
    // per-character record link remains, so navigation is never lost.
    return <div><dt>Name</dt><dd><SentenceHints backLabel={entry.hanzi}><span className="pinyin-character-glyphs word-example-glyphs">{[...name].map((glyph, index) => {
      const destination = libraryDestination(glyph, preferences.includeTraditional);
      return <SoundExampleGlyph key={index} glyph={glyph} fallback={destination
        ? <Button asChild variant="ghost" className="decomposition-glyph"><Link to="/characters" search={destination} resetScroll={false} title={openDetailsHint(glyph, destination.tab)} aria-label={`Open the record for ${glyph}`}><strong lang="zh-CN">{glyph}</strong></Link></Button>
        : <strong lang="zh-CN" className="decomposition-glyph decomposition-glyph-static">{glyph}</strong>}/>;
    })}</span></SentenceHints></dd></div>;
  })();
  const bookmarkId = form ? radicalVariantEntry(heading, form).id : heading.id;
  const bookmarked = saved.includes(bookmarkId);
  const [audioError, setAudioError] = useState<string | null>(null);
  // The exact family + form key lets a reviewed contextual identity (#96 jade 王) apply here only.
  const fallback = form && form.character !== heading.hanzi ? radicalVariantFallback(entry.hanzi, entry.pinyin, heading.kangxiIndex, form.key) : kind === 'Components' ? radicalVariantFallback(entry.hanzi, entry.pinyin) : null;
  const base = speechTarget(entry, kind);
  const spoken = fallback ? fallback.spoken : base.text;
  const matchedReading = kind === 'Characters' ? entry.matchedReading : undefined;
  const matchedMeaning = kind === 'Characters' ? entry.matchedMeaning : undefined;
  const selectedReading = matchedReading ?? matchedMeaning?.reading;
  const reading = selectedReading ?? (fallback ? fallback.reading : base.reading);
  const recording = spoken ? characterRecording(spoken, reading) : null;
  const audioAvailable = usePronunciationAvailability(Boolean(recording), reading, spoken ?? undefined);
  const listen = async () => setAudioError(spoken ? await playCharacter(spoken, preferences.slow, reading) : null);
  // A Characters record with a reviewed split (了 le / liǎo) lists each reading's own meaning.
  // The family's own radical card (干 #51) shows the same reviewed split, validated against this
  // exact record's readings and meaning (cardReadingSplit); variant forms keep their own text.
  const perReading = kind === 'Characters' && !fallback ? readingMeanings(entry.hanzi) : ((kind === 'Radicals' && !form) || (kind === 'Components' && !info.component)) && !fallback ? cardReadingSplit(entry.hanzi, entry.pinyin, entry.meaning) : null;
  // A reviewed sense owned by a related character (干's "dried" → 乾) gets a link to that card.
  // Per-reading lines (了 le / liǎo) carry their own speakers when every line is an exact recorded
  // reading and no "Component name ·" prefix is needed; otherwise the pinyin line stays.
  // A character whose senses belong to different related characters (发 fā → 發, fà / fǎ → 髮)
  // keeps every reading, each on the same line as its own sense (PairedReadings), instead of a
  // row of readings above one joined translation. Radical cards pair the lines without links.
  const pairedReadings = !selectedReading && perReading && spoken && reading && !(!fallback && info.componentName) ? pairedReadingRows(entry.hanzi, entry.pinyin, entry.meaning, kind !== 'Radicals') : null;
  const pointedMeaning = !selectedReading && (kind === 'Characters' || kind === 'Components') && !fallback ? meaningPointers(entry.hanzi, entry.meaning) : null;
  // Exact lexical records use the same sense order as their cards, including dual forms
  // presented as Components. Pure form descriptions and related-character pointers stay intact.
  const ownMeaningEligible = !info.component || Boolean(info.characterPinyin);
  const shownMeaning = kind !== 'Strokes' && ownMeaningEligible && !fallback && !pointedMeaning ? glyphMeaning(kind, entry.hanzi, entry.pinyin, info.meaning) : info.meaning;
  // The detail heading leads with the record's primary sense, exactly like its own card
  // (vocabulary-meaning.ts glyphLead), and the further senses sit behind the same "+N meanings"
  // pill at the end of the translation. Composed texts (a radical form's component-form note, a
  // component fallback, a component name) keep their full wording: the reviewed lead only
  // describes the record's own meaning. The pill's form lists the heading's full text, so it
  // appears only when that full text is exactly what the heading shows.
  const detailMeaning = kind === 'Radicals' && form && fallback
    ? `${fallback.meaning}; component form of ${fallback.headingGlyph}`
    : kind === 'Radicals' && form
      ? radicalVariantMeaning(entry.hanzi, info.meaning, heading.kangxiIndex) ?? info.meaning
      : kind === 'Components' && fallback?.meaning
        ? (/component form of/i.test(info.meaning) ? info.meaning : `${fallback.meaning}; ${info.meaning}`)
        : kind === 'Components'
          ? stripKangxiLabel(shownMeaning)
          : shownMeaning;
  const detailLeadSource = kind !== 'Strokes' && ownMeaningEligible && !fallback && !pairedReadings && !pointedMeaning
    ? glyphLead(kind, entry.hanzi, entry.pinyin, info.meaning)
    : null;
  const detailLead = detailLeadSource && detailLeadSource.more > 0 && detailLeadSource.full === detailMeaning ? detailLeadSource : null;
  const selectedLead = selectedReading ? exactReadingLead(entry.hanzi, selectedReading, entry.meaning) : null;
  const headingMeaning = matchedMeaning?.text ?? selectedLead?.lead ?? detailLead?.lead ?? detailMeaning;
  const headingMeaningExtra = <>
    {matchedMeaning && <> <span className="word-hsk-id phrase-style-pill translation-qualifier secondary-meaning-pill">Secondary meaning</span></>}
    {(selectedLead || detailLead) && <CharacterMeaningsBadge glyph={entry.hanzi} reading={entry.pinyin} meaning={info.meaning} kind={kind} specificReading={selectedReading} currentMeaning={matchedMeaning} onError={setAudioError} chartFrom={preferences.soundChartLinks !== false ? entry.hanzi : undefined}/>}
  </>;
  const headingReading = selectedReading && spoken ? <>
    <span className="pinyin">{selectedReading}</span>
    <AudioControlGroup><GlyphReadingSpeaker spoken={spoken} reading={selectedReading} variant="header" onError={setAudioError}/>{preferences.soundChartLinks !== false && <SoundChartLink reading={selectedReading} from={entry.hanzi} variant="header"/>}</AudioControlGroup>
    {matchedReading && <span className="word-hsk-id phrase-style-pill translation-qualifier sound-secondary-pill">Secondary reading</span>}
    <MoreReadingsBadge count={primaryReadings(entry.hanzi, entry.pinyin).added} spoken={spoken} reading={entry.pinyin} currentReading={matchedReading} currentMeaning={matchedMeaning}/>
  </> : undefined;
  const percentage = usagePercentage(heading.hanzi, kind, preferences.includeTraditional, heading.kangxiIndex);
  // Radical cards: the title shows the selected form as one plain hanzi (pinyin above, its own
  // translation below), and the family's forms follow in Practice's form switch — same tiles,
  // labels and sliding frame, and the same "only with another form" rule (a one-form family
  // needs no switch: the title's hanzi already is that form) — linking to this card's exact
  // family + form key, so the title, reading and translation always follow the URL selection.
  // The hanzi wears the same identity ink as its switch tile: purple for the historical
  // heading or a Traditional-script form in Practice's mixed radical-Traditional ink
  // (--trad-radical, as on its tile and Practice's title), gold otherwise.
  const radicalFamilyRecord = kind === 'Radicals' && heading.kangxiIndex ? radicalFamily(heading.kangxiIndex) : undefined;
  // A selected substitute (西 under 襾) wears its own olive ink instead: an associated glyph, not a variant.
  const substituteSelected = Boolean(radicalFamilyRecord && form && isRadicalSubstitute(radicalFamilyRecord.id, form.key));
  const radicalTitleInk = substituteSelected ? 'card-ink-substitute' : radicalFamilyRecord ? (historicalRadicalHeading(entry.hanzi, radicalFamilyRecord.id) || glyphScript(entry.hanzi) === 'Traditional' ? 'traditional-character card-ink-radical' : 'card-ink-radical') : '';
  const radicalSwitch = radicalFamilyRecord && orderedRadicalForms(radicalFamilyRecord).length > 1 ? <RadicalForms familyId={radicalFamilyRecord.id} selectedKey={form?.key ?? radicalFamilyRecord.forms.find(item => item.character === heading.hanzi)?.key} hideLabel layout="switch" hideGlyph={recall}/> : undefined;
  // Characters/Components with other script (or component-family) forms follow the same
  // pattern: the record's own hanzi in the title and Practice's form switch below the meaning
  // (each tile opens that form's own record); any form-group note sits beside the switch.
  const scriptGrouped = kind === 'Characters' || (kind === 'Components' && cardFormRecords(entry.hanzi, kind, preferences.includeTraditional).length > 1);
  const scriptSwitch = scriptGrouped ? <ScriptForms glyph={entry.hanzi} kind={kind as 'Characters' | 'Components'} grouping="card" hideLabel layout="switch" hideGlyph={recall}/> : undefined;
  // Memory picture: the shown form's own picture first; otherwise a radical family shares its one
  // picture across every form (owner's choice: #162 shows 辶's picture on 辵 too), labelled with the
  // form it belongs to, so it is never presented as the selected form's own.
  const mnemonic = kind === 'Strokes' ? null : mnemonicFor(entry.hanzi) ?? (radicalFamilyRecord && !substituteSelected ? cardMnemonic(radicalCardForms(radicalFamilyRecord.id).map(item => item.glyph)) : null);
  // The popup repeats the title's own translation, including a radical form's component-form meaning.
  const detailMnemonicMeaning = kind === 'Radicals' && form ? fallback ? `${fallback.meaning}; component form of ${fallback.headingGlyph}` : radicalVariantMeaning(entry.hanzi, info.meaning, heading.kangxiIndex) ?? info.meaning : shownMeaning;
  const detailMnemonicFacts: MnemonicFacts = { pinyin: fallback ? fallback.pinyin : info.reading || undefined, meaning: detailMnemonicMeaning || undefined, ...(audioAvailable ? { onListen: () => { void listen(); } } : {}) };
  // Original definitions are visible beside the readings; dictionary credits belong in
  // License Information, not a duplicate reading-source hint or technical release-date note.
  const componentSource = fallback?.sourceNote ? { note: fallback.sourceNote, sourceUrl: fallback.sourceUrl } : info.componentReview;
  const importedSource = kind === 'Characters' ? characterAddition(entry.hanzi) : undefined;
  const sourceNote = info.definition ? <>{info.source}<br/><a href={info.definition.sourceUrl} target="_blank" rel="noreferrer">Dictionary source</a></> : importedSource ? <>{info.source}{importedSource.sourceLinks.map(link => <Fragment key={link.url}><br/><a href={link.url} target="_blank" rel="noreferrer">{link.label}</a></Fragment>)}</> : componentSource ? <>{info.source}<br/>{componentSource.note}<br/><a href={componentSource.sourceUrl} target="_blank" rel="noreferrer">Component reading source</a></> : info.source || undefined;
  const metadataSource = kind === 'Characters' ? rankSource ?? parseRankSource(preferences.rankSource) : 'written';
  const metadataRank = usageRank(heading, kind, preferences.includeTraditional, metadataSource);
  // Reuse the full fact's exact identity/dictionary precedence, never a graphical guess.
  // A form already identified as a radical has its heading pill; do not repeat it here.
  const summaryRadicals = (kind === 'Characters' || kind === 'Components') && !ownRadicals.length && !kangxiNumber ? factRadicals : [];
  const metadataSummary = <>
    {kind !== 'Strokes' && usageOrder.loaded && metadataRank !== null && <span>{RANK_SOURCES.find(source => source.id === metadataSource)?.label} #{metadataRank.toLocaleString('en-US')}</span>}
    {(entry.strokes != null || kind === 'Strokes') && <span>{entry.strokes ?? 1} {entry.strokes === 1 || kind === 'Strokes' ? 'stroke' : 'strokes'}</span>}
    {summaryRadicals.map(radical => <span key={radical.id}>Radical {radical.glyph}(#{radical.number})</span>)}
  </>;
  const metadataDetails = <dl className="catalog-facts">{radicalFact && kind !== 'Radicals' && (kind !== 'Characters' || recall) && <div><dt className="catalog-rank-label">Radical{<RadicalIdentityInfo glyph={entry.hanzi} fallbackRadical={factRadicals[0]}/>}</dt><dd>{radicalFact}</dd></div>}{/* Exact Radical/role matches share one card; other source-stated parts stay separate. Hidden in Recall. */}{kind === 'Characters' && !recall && <SoundMeaningFact recordId={etymologyKey} glyph={entry.hanzi} radicalCard={radicalFact} radicals={factRadicals} radicalGlyphs={factRadicals.map(radical => radical.glyph)} radicalLabel={<>Radical{<RadicalIdentityInfo glyph={entry.hanzi} fallbackRadical={factRadicals[0]}/>}</>}/>}<div className="catalog-stroke-mnemonic-fact">{!recall && etymologyRequest && <MnemonicHintFact request={etymologyRequest}/>}<div><dt>Stroke count</dt><dd>{entry.strokes ?? (kind === 'Strokes' ? 1 : 'Not recorded')}</dd></div></div>{strokeNameFact}{/* Characters: one block lists all three recorded sources (rank + individual share each). */}{kind === 'Characters' && usageOrder.loaded && <div className="catalog-frequency-fact"><FrequencySourcesLabel/><dd><FrequencySources glyph={heading.hanzi} includeTraditional={preferences.includeTraditional} active={rankSource ?? parseRankSource(preferences.rankSource)}/></dd></div>}{(kind === 'Components' || kind === 'Radicals') && usageOrder.loaded && <div className="catalog-frequency-fact"><dt className="catalog-rank-label">Frequency rank<SourceInfo inline className="detail-footnote">{exposureFrequencyHint(kind)}</SourceInfo></dt><dd>{(() => { const rank = usageRank(heading, kind, preferences.includeTraditional); return <WrittenRankBar rank={rank} percent={percentage} topPercent={exposureTopPercent(kind, preferences.includeTraditional)} band={exposureFrequencyBand(kind, rank)} group={usageGroupFor(kind, rank)?.label}/>; })()}</dd></div>}{/* Components show no separate share percentage (owner); the rank bar's tooltip keeps it. */}{percentage !== null && kind === 'Radicals' && <div><dt>Radical assignment share</dt><dd>{formatUsagePercentage(percentage)}</dd></div>}</dl>;
  const body = <MeaningHanziHidden.Provider value={recall}>
    {/* Top of the card: this record's own heading, facts, tab row and Usage tab — or, when
        viewed as another entry of the same character, that entry's (GuestTop). One fixed slot,
        so the tabs rendered after it are never remounted by a switch. */}
    {hosted ? <GuestTop view={hosted} fallback={<DetailCardPlaceholder/>} faces={{ cardKey: heading.id, decomposition: cardDecomposition !== null, etymology: cardEtymology.available, recallRevealed, onUsageEmpty: setHostedUsageEmpty }}/> : <>
    <RecordDetailTitle glyphBadge={substituteSelected && !recall ? <RadicalSubstituteHint familyId={radicalFamilyRecord?.id}/> : undefined} metadataSummary={metadataSummary} metadataDetails={metadataDetails} hideCopy={recall} stateControl={kind !== 'Strokes' ? <DetailBookmark recordId={bookmarkId} hanzi={entry.hanzi} bookmarked={bookmarked} onBookmark={() => toggleSaved(bookmarkId)}/> : null} glyphContent={recall && !recallComplete ? <RecallRevealTarget onReveal={() => requestRecallReveal(guest?.cardKey ?? heading.id)}><span className="practice-title-glyph is-blurred" aria-hidden="true">{kind === 'Radicals' ? shownGlyph(entry.hanzi) : entry.hanzi}</span></RecallRevealTarget> : kind !== 'Strokes' ? <SentenceHints backLabel={entry.hanzi}><DetailGlyphHint currentReading={matchedReading} currentMeaning={matchedMeaning} glyph={entry.hanzi} display={kind === 'Radicals' ? shownGlyph(entry.hanzi) : entry.hanzi}/></SentenceHints> : undefined} glyphAside={mnemonic && !recall ? <MnemonicPreview mnemonic={mnemonic} labelled={mnemonic.glyph !== entry.hanzi} facts={detailMnemonicFacts} family={kind === 'Radicals' && !substituteSelected ? radicalMnemonicFamily(heading, preferences.slow, setAudioError, { glyph: entry.hanzi, facts: detailMnemonicFacts }) : undefined}/> : undefined} hanzi={kind === 'Radicals' ? shownGlyph(entry.hanzi) : entry.hanzi} source={sourceNote} pill={kangxiNumber ? <HintPill className="word-hsk-id" title="Official Kangxi radical index">Radical #{kangxiNumber}</HintPill> : undefined} category={kind === 'Radicals' ? <RadicalKindSwitch glyph={entry.hanzi} id={entry.id}/> : kind === 'Characters' || kind === 'Components' ? <RecordKindSwitch glyph={entry.hanzi} label={kind === 'Components' ? 'Component' : info.label} current={{ id: entry.id, kind }}/> : kind === 'Strokes' ? <span className="practice-kind">{info.label}</span> : undefined}  glyphClassName={recall && !recallComplete ? '' : radicalTitleInk || glyphTitleInk(entry, kind)} formSwitch={radicalSwitch ?? scriptSwitch} pinyin={fallback ? fallback.pinyin : info.componentName ? `Component name · ${info.reading}` : info.reading} pinyinFallback={fallback ? '' : info.readingFallback} meaning={headingMeaning} meaningExtra={headingMeaningExtra} script={entry.script} readingsInMeaning={Boolean(pairedReadings)} meaningContent={pairedReadings ? <h2 className="paired-readings-heading"><PairedReadings rows={pairedReadings} speaker={each => <AudioControlGroup><GlyphReadingSpeaker spoken={spoken as string} reading={each} variant="header" onError={setAudioError}/><SoundChartLink reading={each} from={entry.hanzi} variant="header"/></AudioControlGroup>}/></h2> : pointedMeaning ? <PointedMeaning parts={pointedMeaning}/> : undefined} pinyinContent={headingReading ?? (spoken && reading && hasReadingOptions(spoken, reading) ? <MultiReadingSpeakers spoken={spoken} reading={reading} variant="header" prefix={!fallback && info.componentName ? 'Component name · ' : undefined} onError={setAudioError} chartFrom={kind !== 'Strokes' ? entry.hanzi : undefined}/> : undefined)} audio={<Button variant="ghost" size="icon" className={recording ? '' : 'audio-tts-only'} disabled={!audioAvailable} aria-label={audioAvailable ? `Listen to ${spoken ?? entry.hanzi}` : `No audio available for ${spoken ?? entry.hanzi}`} title={audioAvailable ? recording ? 'Listen to pronunciation' : 'Mandarin speech · no recording for this character' : undefined} onClick={listen}><AudioPlaybackIcon text={spoken} reading={reading}/></Button>}
      // Beside the speaker: this exact reading's Sound chart card (Glyphs only, never Strokes).
      chartLink={kind !== 'Strokes' && reading ? <SoundChartLink reading={reading} from={entry.hanzi} variant="header"/> : undefined}/>
    {audioError && <p role="status" className="library-note">{audioError}</p>}
    {/* Facts follow the title's variant selector; exact Kangxi provenance lives on
        the Radical label above its card. All script forms share this template. */}
    {/* Usage | Practice: the same card, heading and facts; switching replaces the history entry. */}
    {unified && <CardViewTabs view={view} onChange={card.setView} onPractice={canDraw ? card.openPractice : undefined} usageEmpty={usageEmpty} decomposition={cardDecomposition !== null} etymology={cardEtymology.available} draw={canDraw} derivedDraw={inferredOrder !== null}/>}
    {strokePractice && <CardViewTabs view="practice" onChange={() => undefined} onPractice={card.setMode} usageEmpty/>}
    {(kind === 'Characters' || kind === 'Components') && !recall && <ComponentFormReference glyph={entry.hanzi}/>}
    {/* Usage face only (Practice shows the writing card instead), framed like the Practice
        face so the shared drawer below clearly sits outside both tabs. */}
    {/* Keep exact usage sources mounted on every face: a late parent must be able to
        re-enable Usage even while Draw or Decomposition is selected. */}
    {unified && <div className="card-view-panel" ref={usage.ref} hidden={view !== 'details'}>
    {/* Context-dependent simplified/traditional associations keep separate cards; Related characters links them with the recorded explanation. */}
    {(kind === 'Characters' || kind === 'Components') && <RelatedWrittenForms glyph={entry.hanzi} kind={kind}/>}
    {/* Taiwan / Hong Kong shape differences: a sentence per difference plus links to exact forms with their own card. */}
    {kind === 'Characters' && <RegionalForms glyph={entry.hanzi}/>}
    {/* Etymology audit notes belong to radical variant cards only (below the facts), never the family's main form. */}
    {kind === 'Radicals' && form && heading.kangxiIndex && form.character !== heading.hanzi && <RadicalVariantEtymology familyId={heading.kangxiIndex} formKey={form.key} reading={fallback?.pinyin ?? info.reading}/>}
    {info.component && !fallback && <p className="catalog-record-note">{info.componentName ? `${info.componentName.text} is a component name, not a standalone character reading.` : info.characterPinyin ? dualCharacterNote : 'No standalone character pronunciation is assigned to this form.'}</p>}
    {<ExampleTabs key={bookmarkId}>
      {kind === 'Characters' && <CharacterWordsSection entry={entry}/>}
      <GlyphUsageExamples entry={entry} kind={kind} familyGlyph={kind === 'Radicals' ? heading.hanzi : undefined}/>
      {kind === 'Characters' && <CharacterIdiomsSection entry={entry}/>}
      {/* Lessons whose recorded headword is exactly this character (Characters records only):
          one more "In a…" tab beside the examples. */}
      {kind === 'Characters' && <CharacterLessonsSection recordId={entry.id} hanzi={entry.hanzi}/>}
    </ExampleTabs>}
    </div>}
    </>}
    {/* Decomposition and Etymology tabs (card-faces.tsx). Every glyph card with a recorded tree —
        Characters, Components and Radicals (each form its own exact tree) — offers the same
        BabelStone + Hanzi graphical structure breakdown; strokes never do. */}
    {unified && !guest && <CardFaces view={view} etymology={cardEtymology}
      decomposition={cardDecomposition ? { info: null, body: <div className="decomposition-section"><CharacterDecomposition character={entry.hanzi} tree={cardDecomposition.root} source={cardDecomposition.source} status={cardDecomposition.status}/></div> } : null}/>}
    {/* Practice face + footer (StrokesPage `embedded`): the writing card and its Strokes drawer
        show on Practice only; Print sheet and Find similar end the Trace | Recall row; the footer holds Web search. */}
    {unified && !guest && canDraw && <StrokesPage initialCharacter={entry.hanzi} family={form ? heading.kangxiIndex : undefined} variant={form?.key} mode={card.mode} onModeChange={card.setMode}
      embedded={{ view, cardKey: heading.id, component: kind === 'Components', onRecallRevealed: setRecallRevealed, decomposition: null, etymology: null,
        inferredQuery: { recordId: etymologyKey, glyph: entry.hanzi, family: etymologyFamily?.id, formKey: etymologyFormKey },
        rowActions: <FindSimilarAction similar={entry.hanzi}/>,
        footer: ((hosted?.kind === 'word' || (hosted?.kind === 'glyph' ? hosted.library === 'Characters' : kind === 'Characters')) && preferences.cardExamplesLinks === true ? externalExampleSources(entry.hanzi)[0] : undefined) ? <DetailWebAction hanzi={entry.hanzi} internetSearch={(hosted?.kind === 'word' || (hosted?.kind === 'glyph' ? hosted.library === 'Characters' : kind === 'Characters')) && preferences.cardExamplesLinks === true ? externalExampleSources(entry.hanzi)[0] : undefined}/> : undefined }}/>}
    {/* Stroke records: the single-stroke writer is this card's Learn & Practice face, with the
        shared Print sheet footer. Without a recorded outline nothing can be written, so the card
        says so and offers no writing or print action. */}
    {strokePractice && <StrokePractice key={entry.hanzi} glyph={entry.hanzi} mode={card.mode} onModeChange={card.setMode} embedded/>}
    {kind === 'Strokes' && !strokePractice && <div className="record-gap"><p>No representative brush outline is recorded for this stroke yet, so it can’t be traced or recalled. None is inferred.</p></div>}
  </MeaningHanziHidden.Provider>;
  // A guest's parts join the host's own section; a full card owns its frame.
  return guest ? body : <section className={`catalog-detail ${kind === 'Radicals' && historicalRadicalHeading(entry.hanzi, heading.kangxiIndex) ? 'historical-radical-detail' : ''}`} aria-label={`Details for ${entry.hanzi}`}>{body}</section>;
}
/** Tiles already show the Kangxi ID badge, so drop the redundant "Kangxi radical N" gloss fragment. */
export const stripKangxiLabel = (meaning: string) => meaning.split(/;\s*/).filter(part => !/^(?:Kangxi )?radical\s*#?\s*\d+$/i.test(part.trim())).join('; ') || meaning;
const MemoCharacterDetails = memo(CharacterDetails);

/** A grouped Components card ranks by its best-ranked form (刀's card shows 刂's #32),
 * matching where the card sits in the rank-sorted list; each form keeps its own rank in the details. */
const recordCache = new WeakMap<LibraryEntry[], Map<string, LibraryEntry>>();
/** Exact-glyph record lookup within one library (cached per catalogue version's entry list). */
function libraryRecords(kind: 'Characters' | 'Components') {
  const list = libraryEntries(kind);
  let map = recordCache.get(list);
  if (!map) { map = new Map(list.map(item => [item.hanzi, item])); recordCache.set(list, map); }
  return map;
}
const componentRecords = () => libraryRecords('Components');
/**
 * Per-tile stroke counts for a card showing several forms (预 / 預, 刀 / 刂 / ⺈), in tile order.
 * Each count comes from that exact form's own record — the Characters/Components record of the
 * same glyph, or the radical family's recorded form — never from the head form; a form with no
 * recorded count stays undefined (shown as "–"). `traditional` mirrors the tile's purple rule.
 */
function formStrokeCounts(forms: string[], entry: LibraryEntry, kind: LibraryKind, familyId: number | undefined): { glyph: string; strokes: number | undefined; traditional: boolean }[] {
  if (familyId !== undefined) {
    const family = radicalFamily(familyId);
    const recorded = family ? orderedRadicalForms(family) : [];
    return forms.map((glyph, index) => ({ glyph, strokes: recorded.find(form => form.character === glyph)?.strokeCount, traditional: radicalFormIsTraditional(glyph, familyId, index === 0) }));
  }
  const records = libraryRecords(kind === 'Components' ? 'Components' : 'Characters');
  return forms.map((glyph, index) => ({ glyph, strokes: index === 0 ? entry.strokes : records.get(glyph)?.strokes, traditional: index === 0 ? entry.script === 'Traditional' : Boolean(historicalRadicalHeading(glyph, entry.kangxiIndex)) || glyphScript(glyph) === 'Traditional' }));
}
/** Glyphs a Components card shows: its whole group when it heads one, else just itself. */
function componentCardForms(entry: LibraryEntry, includeTraditional: boolean): string[] {
  const glyphs = componentCardGlyphs(entry.hanzi, includeTraditional);
  return glyphs[0] === entry.hanzi && glyphs.length > 1 ? glyphs : [entry.hanzi];
}
function componentCardRank(entry: LibraryEntry, forms: string[], includeTraditional: boolean): number | null {
  if (forms.length < 2) return usageRank(entry, 'Components', includeTraditional);
  const records = componentRecords();
  const ranks = forms.flatMap(glyph => { const record = records.get(glyph); const rank = record ? usageRank(record, 'Components', includeTraditional) : null; return rank === null ? [] : [rank]; });
  return ranks.length ? Math.min(...ranks) : null;
}

// `revealed` marks a card peeked in a Hide mode; `onDetails` is the only way to open the panel.
/**
 * One Glyphs grid card. Inputs: the exact record and its library kind,
 * selection state, `onSelect` (card face) and `onDetails` (Details button). `header` (Start's random
 * cards only) replaces the top label row — rank, pills and availability icons — with the caller's
 * own row (section link + shuffle), so Start shows the exact grid card body and footer; the
 * indicator lookups (BabelStone component parents) are skipped since nothing shows them.
 */
export function CatalogTile({ entry, kind, selected, onSelect, revealed = false, pinyinRevealed = false, onDetails, header, rowList = false, rankSource: gridRankSource }: { rowList?: boolean; entry: LibraryEntry; kind: LibraryKind; selected: boolean; onSelect: (id: string, onPinyinReveal?: () => void) => void; revealed?: boolean; pinyinRevealed?: boolean; onDetails?: (id: string, matchReading?: string) => void; header?: ReactNode; /** Characters grid: the source whose rank the card shows. */ rankSource?: RankSource | undefined }) {
  const { preferences, saved, toggleSaved } = useWorkspace();
  // Cards outside the Characters grid (Start, Saved…) have no grid choice: use the Preferences default.
  const rankSource = gridRankSource ?? kindRankSource(kind, preferences.rankSource);
  const indicators = header === undefined;
  const unknownTreeRecord = useCharacterEnrichment(entry.hanzi, indicators && entry.decomposition && !hasKnownDecomposition(entry.decomposition.root) ? entry.decomposition.root : undefined);
  const hasBreakdown = decompositionHasContent(entry.decomposition?.root, unknownTreeRecord);
  const componentForms = kind === 'Components' ? componentCardForms(entry, preferences.includeTraditional) : undefined;
  // Saved variant cards carry their exact family + form key; ordinary cards pass neither.
  const fallback = (kind === 'Radicals' || kind === 'Components' ? radicalVariantFallback(entry.hanzi, entry.pinyin, entry.radicalVariant ? entry.kangxiIndex : undefined, entry.radicalVariant) : null) ?? radicalVariantEntryFallback(entry);
  const base = speechTarget(entry, kind);
  const spoken = fallback ? fallback.spoken : base.text;
  // Secondary-reading search result (了 liǎo): the card shows this exact reading's pinyin, audio
  // and first meaning instead of the primary reading's, with a "Secondary reading" pill.
  const matched = kind === 'Characters' ? entry.matchedReading : undefined;
  const matchedMeaning = kind === 'Characters' ? entry.matchedMeaning : undefined;
  const matchedLead = matched ? exactReadingLead(entry.hanzi, matched, entry.meaning) : null;
  const reading = matched ?? (fallback ? fallback.reading : base.reading);
  const recording = spoken ? characterRecording(spoken, reading) : null;
  const audioAvailable = usePronunciationAvailability(Boolean(recording), reading, spoken ?? undefined);
  const [audioError, setAudioError] = useState<string | null>(null);
  const info = glyphPresentation(entry.hanzi, kind, entry.pinyin, entry.meaning);
  // Reviewed per-reading meanings (干 gān / gàn) show every reading's senses on the grid card.
  // Characters use the authored primary meaning of their primary reading (vocabulary-meaning.ts).
  // Cards show that first sense of the record's own translation; "+N meanings" follows it.
  // Radicals and Components read their own text, never the same-glyph character's (glyphLead).
  const leadOnly = kind !== 'Strokes' && (!info.component || Boolean(info.characterPinyin)) && !fallback;
  // Grid cards and List rows both lead with the authored first meaning; List's fold-out lists the rest.
  const ownMeaning = glyphLead(kind, entry.hanzi, entry.pinyin, entry.meaning);
  const splitMeaning = leadOnly ? ownMeaning.lead : info.meaning;
  const tileMeaning = matchedMeaning ? matchedMeaning.text : matchedLead ? matchedLead.lead : kind === 'Components' && fallback?.meaning ? (/component form of/i.test(info.meaning) ? info.meaning : `${fallback.meaning}; ${info.meaning}`) : kind === 'Radicals' || kind === 'Components' ? stripKangxiLabel(splitMeaning) : splitMeaning;
  const componentRadical = kind === 'Components' ? radicalIdentity(entry.hanzi).radicals : info.characterRadical ? [info.characterRadical] : [];
  const hasPinyin = Boolean(info.reading || fallback?.pinyin);
  const hasMeaning = Boolean(info.meaning);
  const [side, setSide] = useState<'top' | 'bottom'>('top');
  const [clipped, setClipped] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const tileRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const tile = tileRef.current;
    if (!tile) return;
    const sync = () => {
      if (!tile.isConnected) return;
      const spans = [tile.querySelector<HTMLElement>('.pinyin'), tile.querySelector<HTMLElement>('.catalog-entry-meaning')];
      setClipped(spans.some(el => el ? el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1 : false));
    };
    const engage = () => { sync(); const grid = tile.closest('.catalog-entry-grid'); const tops = grid ? [...grid.children].map(cell => (cell as HTMLElement).offsetTop) : [0]; setSide(tile.offsetTop - Math.min(...tops) < 20 ? 'bottom' : 'top'); };
    sync();
    const ro = new ResizeObserver(() => { if (tile.isConnected) sync(); });
    ro.observe(tile);
    tile.querySelectorAll<HTMLElement>('.pinyin, .catalog-entry-meaning').forEach(el => ro.observe(el));
    document.fonts?.ready.then(sync).catch(() => undefined);
    tile.addEventListener('pointerenter', engage);
    tile.addEventListener('focus', engage);
    return () => { ro.disconnect(); tile.removeEventListener('pointerenter', engage); tile.removeEventListener('focus', engage); };
  }, [entry.id]);
  const label = `View ${entry.hanzi}${hasPinyin ? '' : `, ${info.readingFallback.toLowerCase()}`}${hasMeaning ? '' : ', no meaning recorded'}`;
  // Match the reference/Practice selector's presentation order without changing
  // the family record ID, reading, metadata or exact-form bookmark identity.
  const family = kind === 'Radicals' && !entry.radicalVariant && entry.kangxiIndex ? radicalFamily(entry.kangxiIndex) : undefined;
  // Characters/Components whose head glyph is itself a sourced Kangxi radical (白, 口, 刀)
  // wear the gold 部 stamp and ink too; exact source identities only, never shape.
  // A substitute card (radical-substitute.ts: 西 under 襾, its own sound and meaning) is an
  // associated glyph, not a radical form: olive identity ink and a "Substitute" pill, no gold stamp.
  const substitute = kind === 'Radicals' && isRadicalSubstitute(entry.kangxiIndex, entry.radicalVariant);
  const radicalTile = !substitute && isRadicalGlyph(entry, kind);
  // Characters cards also show their recorded traditional forms (Unihan script groups) beside the simplified head;
  // Components cards do the same but only with forms that exist as Components records.
  // Components cards also show their radical-family forms (刀 刂 ⺈, component-families.ts).
  // Only a card's head shows the group: a Saved card of 爺 or 刂 keeps just its exact form.
  const scriptForms = kind === 'Characters' && preferences.includeTraditional ? scriptGroup(entry.hanzi) : [entry.hanzi];
  const displayedForms = family ? radicalCardForms(family.id).map(form => form.glyph) : componentForms ?? (scriptForms[0] === entry.hanzi ? scriptForms : [entry.hanzi]);
  const primaryForm = displayedForms[0] ?? entry.hanzi;
  // Source-only etymology variants (爲 for 为/為): shown after the card's own forms as muted,
  // inert boxes (no hint, copy stamp, stroke count or record), only where Traditional is included.
  const sourceVariants = kind === 'Characters' && preferences.includeTraditional ? displayedForms.flatMap(sourceVariantForms).filter((form, index, list) => !displayedForms.includes(form.glyph) && list.findIndex(item => item.glyph === form.glyph) === index) : [];
  // One memory picture per grid card: the first displayed form (tile order) that has one, so a family
  // card showing 辶 offers 辶's picture. Hidden while the card hides its hanzi, since the picture
  // shows the form itself.
  const mnemonic = kind === 'Strokes' ? null : cardMnemonic(displayedForms);
  // Several tiles: one count per tile in tile order ("10 / 15 strokes"), traditional counts purple.
  const multiStrokes = displayedForms.length > 1 ? formStrokeCounts(displayedForms, entry, kind, family?.id) : null;
  // Characters cards grouping script forms (郁 / 鬱) show each form's own recorded translation when they
  // differ, joined by " / " in tile order, traditional ones purple; identical, already-covered or empty ones collapse
  // (预 / 預 keeps one line). Components and radical family cards keep their single family meaning.
  const formMeanings = kind === 'Characters' && multiStrokes && !matched && !matchedMeaning ? multiStrokes.reduce<{ text: string; recorded: string; traditional: boolean }[]>((list, form, index) => {
    // Verified 1-1 forms share the simplified head's primary-reading lead and meaning count.
    // Do not append the Traditional record's fuller gloss; its source text stays untouched.
    if (index > 0 && verifiedOneToOneRow(entry.hanzi, form.glyph)) return list;
    // Forms collapse by their own recorded translations: the head leads with its primary
    // reading's authored meaning (vocabulary-meaning.ts), which a traditional form sharing the
    // head's recorded translation (这 / 這) must not repeat. A further form adds only the terms the earlier forms
    // don't already give (会 / 會 → "… meeting / an organization"; uniqueFormSenses), and nothing
    // when all of them are covered.
    const recorded = index === 0 ? entry.meaning : libraryRecords('Characters').get(form.glyph)?.meaning ?? '';
    const text = index === 0 ? tileMeaning : uniqueFormSenses(list.map(item => item.text), recorded);
    return text && !list.some(item => item.text === text || item.recorded === recorded) ? [...list, { text, recorded, traditional: form.traditional }] : list;
  }, []) : [];
  // Reviewed sense pointers (干: "dried → 乾", gàn "trunk of tree… → 幹") also mark the grid tile, unlinked
  // because the tile face is one button; the detail card keeps the clickable links.
  // Radical cards keep the split meaning but no pointers: a radical has no related characters.
  // Related-character senses (发 → 發 / 髮): each reading sits on the line of its own sense and
  // replaces both the pinyin line and the translation; "→ 髮" stays unlinked inside the tile.
  const pairedReadings = !matched && !matchedMeaning && formMeanings.length <= 1 && !info.component && !info.componentName && !fallback && spoken && kind !== 'Strokes' ? pairedReadingRows(entry.hanzi, entry.pinyin, entry.meaning, kind !== 'Radicals') : null;
  const pointerLines = !matched && !matchedMeaning && formMeanings.length <= 1 && !info.component && !fallback && kind !== 'Strokes' && kind !== 'Radicals' ? cardMeaningPointers(entry.hanzi, entry.pinyin, entry.meaning) : null;
  const meaningText = pointerLines ? <>{pointerLines.map((line, index) => <Fragment key={index}>{index > 0 && ' / '}<PointedParts parts={line} plain notes={rowList}/></Fragment>)}</> : formMeanings.length > 1 ? <>{formMeanings.map((item, index) => <Fragment key={item.text}>{index > 0 && ' / '}<span className={item.traditional ? 'traditional-character' : undefined}><MeaningText text={item.text} qualifierPills="senses" notes={rowList}/></span></Fragment>)}</> : <MeaningText text={tileMeaning} qualifierPills="senses" notes={rowList}/>;
  // Every card body first tries the side layout: the form boxes in one row
  // on the left, pinyin+audio over the translation on the right. useSideFit marks it data-stacked
  // when the boxes, the one-line pinyin or the two-line translation would be cut there, and CSS then
  // stacks boxes / pinyin+audio / translation (styles.css "Library card body"). Same rules as the
  // Words/Phrases cards: pinyin and translation shrink a little before stacking, and once one card
  // of a grid row stacks, the whole row stacks so neighbours never mix layouts.
  // A plain translation that overflows the card's line limit (two lines clamped in the Compact
  // grid, three in Comfortable) drops its last semicolon senses on the card, keeping at least
  // the first; the popup, tooltip and detail card keep them all.
  const plainMeaning = !pointerLines && formMeanings.length <= 1;
  const trimmedMeaning = useSenseTrim(tileRef, plainMeaning && !rowList ? tileMeaning : '');
  // An expanded List lead reads like the readings form (stacked examples, bare pinyin, grey
  // notes); the closed two-line clamp keeps the plain inline text.
  const [rowOpen, setRowOpen] = useState(false);
  const cardMeaningText = plainMeaning ? <MeaningText text={rowList ? tileMeaning : trimmedMeaning} qualifierPills="senses" stackExamples={rowList && rowOpen} notes={rowList}/> : meaningText;
  // List rows: the lead keeps two lines; the fold-out lists the further meanings of this exact
  // reading, and repeats the lead only when the two-line limit cuts it (record-row.tsx).
  const rowClipped = useClampedMeaning(tileRef, rowList, [tileMeaning, preferences.font, preferences.meaning]);
  const rowMore = rowList && plainMeaning && hasMeaning && kind !== 'Strokes' ? rowSenses(tileMeaning, matchedLead?.full ?? (leadOnly ? ownMeaning.full : tileMeaning), matchedLead?.more ?? (leadOnly ? ownMeaning.more : 0), rowClipped) : [];
  // List has its own wrapping tracks; the grid's stacked attribute would move pinyin onto Hanzi.
  useSideFit(tileRef, !rowList && !pairedReadings, [tileMeaning, displayedForms.length, sourceVariants.length, preferences.font, preferences.pinyin, preferences.meaning, preferences.includeTraditional], { shrinkText: true, rowSync: true });
  // A row too narrow for its labels gets two attempts before it drops one onto a second line:
  // first the gold Radical pill's abbreviated "Rad. #N", then a smaller header font
  // (use-card-top-row-fit.ts).
  const rowRef = useRef<HTMLSpanElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  useCardTopRowFit(rowRef, entry.kangxiIndex !== undefined || (componentRadical.length === 1 && Boolean(componentRadical[0])), [entry.id, entry.kangxiIndex, componentRadical.length, displayedForms.length, preferences.font, preferences.pinyin, preferences.meaning, preferences.includeTraditional]);
  // The button row gets its own, independent attempt: a smaller button font before Recall and
  // the bookmark drop to a second line.
  useCardFooterFit(footerRef, [entry.id, entry.hanzi, Boolean(onDetails), preferences.font, preferences.pinyin, preferences.meaning]);
  const hanziHidden = !revealed && !revealToFaceView(preferences.cardReveal).hanzi;
  // Grid Glyph quick cards (gridHints, provider around the results): a form drawn as itself is a
  // quick-card target (not a tab stop inside the card button); a stand-in drawing (⺴ shown as 冗)
  // stays plain so the hint never names the stand-in instead of the exact form. Strokes never
  // show character hints.
  const gridHints = useLessonHints();
  const hintGlyph = (glyph: string, drawn: ReactNode) => kind !== 'Strokes' && gridHints?.enabled && drawn === glyph && /^\p{Script=Han}$/u.test(glyph) ? <HintChar glyph={glyph} currentReading={matched} currentMeaning={matchedMeaning} focusable={false}/> : drawn;
  // The popup repeats this card's pinyin, speaker and translation (MnemonicFacts).
  const mnemonicFacts = { pinyin: fallback ? fallback.pinyin : info.reading || undefined, meaning: hasMeaning ? meaningText : undefined, ...(audioAvailable && spoken ? { onListen: async () => setAudioError(await playCharacter(spoken, preferences.slow, reading)), listenLabel: `Listen to ${spoken}` } : {}) };
  const mnemonicButton = mnemonic && !hanziHidden ? <TileMnemonicButton mnemonic={mnemonic} facts={mnemonicFacts} family={family ? radicalMnemonicFamily(entry, preferences.slow, setAudioError, { glyph: entry.hanzi, facts: mnemonicFacts }) : undefined}/> : null;
  const hasStrokeDrawing = kind === 'Strokes' && Boolean(strokeExamples[primaryForm]);
  const strokesText = multiStrokes ? <>{multiStrokes.map((form, index) => <Fragment key={form.glyph}>{index > 0 && ' / '}<span className={form.traditional ? 'traditional-character' : undefined} title={form.strokes === undefined ? `Stroke count not recorded for ${form.glyph}` : `${form.glyph}: ${form.strokes} strokes`}>{form.strokes ?? '–'}</span></Fragment>)} {multiStrokes.every(form => form.strokes === 1) ? 'stroke' : 'strokes'}</> : <><span className={entry.script === 'Traditional' ? 'traditional-character' : undefined}>{entry.strokes}</span> {entry.strokes === 1 ? 'stroke' : 'strokes'}</>;
  const hasStrokes = multiStrokes ? multiStrokes.some(form => form.strokes !== undefined) : entry.strokes !== undefined;
  // The grid's one rank label; a List row with no room for every source rank keeps only this.
  const singleRank = <UsageLabel rank={kind === 'Components' ? componentCardRank(entry, displayedForms, preferences.includeTraditional) : usageRank(entry, kind, preferences.includeTraditional, rankSource)} kind={kind} source={kind === 'Characters' ? rankSource : undefined} glyph={entry.hanzi} includeTraditional={preferences.includeTraditional} compact/>;
  const metadata = kind !== 'Strokes' && usageOrder.loaded ? <>{rowList && kind === 'Characters' ? <><span className="row-ranks-all">{RANK_SOURCES.map((source, index) => <Fragment key={source.id}>{index > 0 && ' / '}<UsageLabel rank={characterFrequency(entry.hanzi, source.id, preferences.includeTraditional)?.rank ?? null} kind={kind} source={source.id} glyph={entry.hanzi} includeTraditional={preferences.includeTraditional} compact/></Fragment>)}</span><span className="row-rank-single">{singleRank}</span></> : singleRank}{hasStrokes && <span className="usage-strokes"> · {strokesText}</span>}</> : hasStrokes ? <span className="usage-strokes">{strokesText}</span> : info.component || kind === 'Components' ? 'Component form' : kind === 'Strokes' ? null : 'Stroke count not recorded';
  // Stroke cards carry no metadata (null), so they render no top row at all.
  // The clipped-translation hint is portaled outside the grid, so the grid's
  // `reveal-hide-*` CSS cannot reach it: mirror the active Hide mode here. A card
  // the learner has peeked (`revealed`) shows everything, matching the card itself.
  // Hiding the translation suppresses the hint entirely, since the hint is the translation.
  const shownFaces = revealToFaceView(revealed ? 'all' : preferences.cardReveal);
  const hideMeaning = !shownFaces.translations;
  const hideHanzi = !shownFaces.hanzi;
  const hidePinyin = !shownFaces.pinyin && !pinyinRevealed;
  // `is-traditional` marks traditional-script records so hover/selected/reveal frames tint purple (see styles.css `.word-card.is-traditional`).
  // Every other glyph card takes one identity ink (styles.css `.card-ink-*`) for its hanzi, hover/selected
  // frame and hovered translation: gold for sourced Kangxi radicals (record-ink.ts glyphRecordInk, so a Character or Component
  // that is itself a radical reads gold), green for Characters, foreground for Components. Traditional wins,
  // then radical; Strokes cards keep the default accent.
  // Shared with Start's random cards (src/lib/card-ink.ts); `is-traditional` itself is added below.
  const ink = glyphRecordInk(entry, kind);
  const cardInk = ink ? `card-ink${ink === 'is-traditional' ? '' : ` ${ink}`}` : '';
  const hasSideRail = header === undefined;
  // A grouped card advertises source notes owned by any exact form it displays (来 / 來),
  // while each form retains its own record ID, shard lookup and detail-card notes.
  const relatedEtymologyRecords = kind === 'Characters' ? displayedForms.slice(1).flatMap(glyph => {
    const record = libraryRecords('Characters').get(glyph);
    return record ? [{ recordId: record.id, glyph: record.hanzi }] : [];
  }) : [];
  const sourceDestination = { to: '/characters' as const, id: entry.id, tab: kind, ...(entry.radicalVariant ? { variant: entry.radicalVariant } : {}) };
  // Characters, Components and Radicals share the same section actions in both Grid and List
  // (no In a word / In a character usage shortcuts): Decomposition, Etymology, then Find similar.
  // Arrays, not nested fragments: CardSideRail flattens these controls and needs unique keys.
  const sectionIndicators = kind !== 'Strokes' ? [
    hasBreakdown ? <CardSourceAction key="decomposition" destination={{ ...sourceDestination, card: 'decomposition' }} label={`Open decomposition for ${entry.hanzi}`}><GitBranch className="catalog-source-icon" aria-hidden="true"/></CardSourceAction> : <CardSourceUnavailable key="decomposition" label={`No decomposition recorded for ${entry.hanzi}`} text="Decomposition"><GitBranch className="catalog-source-icon" aria-hidden="true"/></CardSourceUnavailable>,
    <EtymologyIndicator key="etymology" recordId={entry.id} hanzi={entry.hanzi} relatedRecords={relatedEtymologyRecords} familyId={entry.kangxiIndex} formKey={entry.radicalVariant} destination={{ ...sourceDestination, card: 'etymology' }} unavailableLabel={`No etymology recorded for ${entry.hanzi}`}/>,
    <GridFindSimilarAction key="similar" section="similar" hanzi={entry.hanzi} forms={displayedForms}/>,
  ] : [];
  const cardHeader = header !== undefined ? header : kind !== 'Strokes' && <div className="word-card-top"><span className="word-level-wrap" ref={rowRef}>{rowList ? usageOrder.loaded && <CardTopMeta lead>{singleRank}</CardTopMeta> : metadata !== null && <CardTopMeta lead>{metadata}</CardTopMeta>}{entry.kangxiIndex !== undefined && <RadicalPill number={entry.kangxiIndex} title="Official Kangxi radical index"/>}{componentRadical.length === 1 && componentRadical[0] && <RadicalPill number={componentRadical[0].number} title="Sourced Kangxi radical identity"/>}{!substitute && info.label === 'Component variant' && <HintPill className="word-hsk-id" title="Component variant form">Variant</HintPill>}{entry.script === 'Traditional' && <HintPill className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</HintPill>}{matchedMeaning && <span className="word-hsk-id phrase-style-pill secondary-meaning-pill">Secondary meaning</span>}{matched && <HintPill className="word-hsk-id phrase-style-pill sound-secondary-pill" title={`${matched} is a secondary reading of ${entry.hanzi}; its primary reading is ${primaryReading(entry.hanzi)}.`}>Secondary reading</HintPill>}</span></div>;
  // Reuse the exact form boxes in both layouts: wide List gives them their own column,
  // narrow List wraps them below, and Grid keeps its original strip. Source-only forms stay inert.
  // Main library cards and Start reuse the small cards' independent click-only stamp.
  // Family tiles keep their selected Kangxi identity (including duplicate variant forms);
  // ordinary Characters/Components resolve exact glyph identities, never dictionary shape.
  const formStamp = (glyph: string) => {
    if (hanziHidden || kind === 'Strokes') return null;
    const traditional = family ? radicalFormIsTraditional(glyph, family.id, glyph === primaryForm) : glyph === primaryForm ? entry.script === 'Traditional' : historicalRadicalHeading(glyph, entry.kangxiIndex) || glyphScript(glyph) === 'Traditional';
    const radicals = radicalTile ? kind === 'Radicals' && entry.kangxiIndex ? [entry.kangxiIndex] : glyphRadicalLinks(glyph).map(radical => radical.number) : [];
    return substitute ? <RadicalSubstituteHint familyId={entry.kangxiIndex}/> : <TileStampHint radicals={radicals} traditional={traditional} glyph={glyph} kind={kind}/>;
  };
  const additionalFormTiles = <>{displayedForms.slice(1).map(glyph => <span key={glyph} lang="zh-CN" className={`tile-form ${(family ? radicalFormIsTraditional(glyph, family.id, false) : historicalRadicalHeading(glyph, entry.kangxiIndex) || glyphScript(glyph) === 'Traditional') ? 'traditional-character' : ''}${radicalTile ? ' is-radical' : ''}`}>{hintGlyph(glyph, shownGlyph(glyph))}<CopyHanzi text={glyph}/>{formStamp(glyph)}</span>)}{sourceVariants.map(form => <span key={`source:${form.glyph}`} lang="zh-CN" className={`tile-form is-source-variant${form.link === 'traditional' ? ' traditional-character' : ''}`} title={`${form.glyph} · ${sourceVariantLabel(form.link)} · not in catalogue`} aria-disabled="true" onClick={event => { event.preventDefault(); event.stopPropagation(); }} onPointerDown={event => event.stopPropagation()}>{form.glyph}</span>)}</>;
  const hasAdditionalForms = displayedForms.length > 1 || sourceVariants.length > 0;
  // Match the first displayed speaker, including primary reductions and exact search matches.
  // Availability must be checked for that reading, not a combined multi-reading source field.
  const visibleReading = matched ?? (pairedReadings ? pairedReadings[0]?.readings[0] : spoken && reading && hasReadingOptions(spoken, reading) ? splitReadings(primaryReadings(spoken, reading).pinyin)[0] : reading);
  const revealRecording = spoken ? characterRecording(spoken, visibleReading) : null;
  const revealAvailable = usePronunciationAvailability(Boolean(revealRecording), visibleReading, spoken ?? undefined);
  const revealAudio = () => {
    if (revealAvailable && spoken && visibleReading) void playCharacter(spoken, preferences.slow, visibleReading).then(setAudioError);
  };
  const selectFace = () => onSelect(entry.id, revealAudio);
  const tile = <Button ref={tileRef} variant="ghost" className={`word-open catalog-entry${rowList ? ' glyph-usage-reference' : ''}`} aria-label={label} aria-pressed={selected} onPointerEnter={() => setEngaged(true)} onPointerLeave={() => setEngaged(false)} onFocus={() => setEngaged(true)} onBlur={() => setEngaged(false)} onClick={selectFace}>
      <span className="word-character"><RecordRowReading enabled={rowList} metadata={cardHeader}>{pairedReadings ? mnemonicButton && <span className={rowList ? 'pinyin example-pinyin-row' : 'pinyin'}>{mnemonicButton}</span> : matched && spoken ? <span className={rowList ? 'pinyin example-pinyin-row' : 'pinyin'}><span className="multi-reading" role="group" aria-label={`Reading ${matched} of ${spoken}`}><span className="multi-reading-part"><span className="pinyin-text">{matched}</span><AudioControlGroup><GlyphReadingSpeaker spoken={spoken} reading={matched} variant="tile" onError={setAudioError}/>{preferences.soundChartLinks !== false && <SoundChartLink reading={matched} from={entry.hanzi} variant="tile"/>}</AudioControlGroup></span><MoreReadingsBadge count={splitReadings(entry.pinyin).length - 1} spoken={spoken} reading={entry.pinyin} currentReading={matched} currentMeaning={matchedMeaning} chartFrom={preferences.soundChartLinks !== false ? entry.hanzi : undefined} onError={setAudioError}/></span>{mnemonicButton}</span> : hasPinyin && spoken && reading && kind !== 'Strokes' && hasReadingOptions(spoken, reading) ? <span className={rowList ? 'pinyin example-pinyin-row' : 'pinyin'}><MultiReadingSpeakers currentMeaning={matchedMeaning} spoken={spoken} reading={reading} variant="tile" textClassName="pinyin-text" prefix={!fallback && info.componentName ? 'Name · ' : undefined} onError={setAudioError} chartFrom={preferences.soundChartLinks !== false ? entry.hanzi : undefined}/>{mnemonicButton}</span> : hasPinyin ? <span className={rowList ? 'pinyin example-pinyin-row' : 'pinyin'}><span className="pinyin-text">{fallback ? fallback.pinyin : info.componentName ? `Name · ${info.reading}` : info.reading}</span><AudioControlGroup><TileSpeaker available={audioAvailable} hasRecording={Boolean(recording)} label={`Listen to ${spoken ?? entry.hanzi}`} unavailableLabel={`No audio available for ${spoken ?? entry.hanzi}`} title={recording ? 'Listen · Recording' : 'Mandarin speech · no recording'} onActivate={async () => setAudioError(spoken ? await playCharacter(spoken, preferences.slow, reading) : null)}/>{kind !== 'Strokes' && reading && preferences.soundChartLinks !== false && <SoundChartLink reading={reading} from={entry.hanzi} variant="tile"/>}</AudioControlGroup>{mnemonicButton}</span> : <span className={rowList ? 'pinyin example-pinyin-row' : 'pinyin'}><span className="tile-absent">{info.component ? 'name not recorded' : 'no pinyin'}</span><AudioControlGroup><TileSpeaker available={audioAvailable} hasRecording={Boolean(recording)} label={`Listen to ${spoken ?? entry.hanzi}`} unavailableLabel={`No audio available for ${spoken ?? entry.hanzi}`} title={recording ? 'Listen · Recording' : 'Mandarin speech · no recording'} onActivate={async () => setAudioError(spoken ? await playCharacter(spoken, preferences.slow, reading) : null)}/></AudioControlGroup>{mnemonicButton}</span>}</RecordRowReading><span className="tile-hanzi-row" style={{ '--forms-per-row': Math.min(6, displayedForms.length + sourceVariants.length + (hasStrokeDrawing ? 1 : 0)) } as CSSProperties}><strong lang="zh-CN" className={`tile-form ${kind === 'Strokes' ? 'stroke-glyph-tile ' : ''}${(family ? radicalFormIsTraditional(primaryForm, family.id, true) : entry.script === 'Traditional') ? 'traditional-character' : ''}${radicalTile ? ' is-radical' : ''}`}>{hintGlyph(primaryForm, primaryForm)}<CopyHanzi text={primaryForm}/>{formStamp(primaryForm)}</strong>{!rowList && additionalFormTiles}{!rowList && !hanziHidden && !sourceVariants.length && kind !== 'Strokes' && <GridPairMarker forms={displayedForms}/>}{hasStrokeDrawing && <StrokeDrawingTile glyph={primaryForm}/>}</span></span>
      {pairedReadings ? <PairedReadings rows={pairedReadings} plain className="catalog-entry-paired" speaker={each => <AudioControlGroup><GlyphReadingSpeaker spoken={spoken as string} reading={each} variant="tile" onError={setAudioError}/>{preferences.soundChartLinks !== false && <SoundChartLink reading={each} from={entry.hanzi} variant="tile"/>}</AudioControlGroup>}/> : hasMeaning ? <span className={`word-meaning catalog-entry-meaning${rowList ? ' glyph-usage-meaning' : ''}`}>{rowList ? <RecordRowPrimary open={rowOpen}>{cardMeaningText}</RecordRowPrimary> : cardMeaningText}{leadOnly && !rowList && <> <CharacterMeaningsBadge glyph={entry.hanzi} reading={entry.pinyin} meaning={entry.meaning} kind={kind} specificReading={matched ?? matchedMeaning?.reading} currentMeaning={matchedMeaning} onError={setAudioError} chartFrom={preferences.soundChartLinks !== false ? entry.hanzi : undefined}/></>}</span> : <span className="tile-absent catalog-entry-meaning">no meaning</span>}
    </Button>;
  // Strokes have no bookmark capability in either library layout or their detail card.
  // Other glyph kinds retain the shared exact-record collection control.
  const cardBookmark = kind === 'Strokes' ? null : <RailBookmark recordId={entry.id} hanzi={entry.hanzi} bookmarked={saved.includes(entry.id)} onBookmark={() => toggleSaved(entry.id)}/>;
  const hasGridSideRail = hasSideRail && kind !== 'Strokes';
  const rowTools = <RecordRowTools
        hanzi={entry.hanzi}
        onDetails={onDetails ? () => onDetails(entry.id, entry.matchedReading) : () => onSelect(entry.id)}
        bookmark={cardBookmark}
        pinned={<CardPracticeActions hanzi={entry.hanzi} practice={kind === 'Strokes' ? { stroke: entry.hanzi } : { character: entry.hanzi, ...(entry.radicalVariant ? { family: entry.kangxiIndex, variant: entry.radicalVariant } : {}) }}/>}
        rest={<>
          {sectionIndicators}
          {kind === 'Characters' && preferences.cardExamplesLinks === true && <DetailWebAction hanzi={entry.hanzi} internetSearch={externalExampleSources(entry.hanzi)[0]}/>}
        </>}
      />;
  return <article data-entry-id={entry.id} className={`word-card catalog-card ${rowList ? `record-row-card small-grid-content${rowOpen ? ' is-row-expanded' : ''}` : ''} ${(rowList ? hasSideRail : hasGridSideRail) ? 'has-side-rail' : ''} ${kind === 'Radicals' ? 'radical-family-card' : ''} ${kind === 'Strokes' ? 'stroke-card' : ''} ${displayedForms.length <= 2 ? 'few-forms' : ''} ${entry.script === 'Traditional' ? 'is-traditional' : ''} ${cardInk} ${selected ? 'is-selected' : ''} ${revealed ? 'is-revealed' : pinyinRevealed ? 'is-pinyin-revealed' : ''}`}>
    {/* The library tab already names the kind, so the top row carries no category word: it opens with
        rank · strokes, then pills (a gold "Variant" pill replaces the old COMPONENT VARIANT label).
        Stroke cards have no metadata, indicators or bookmark, so they drop the top row and Grid rail entirely. */}
    <RecordRowHeading enabled={rowList} header={cardHeader} tools={rowList && hasSideRail ? rowTools : null}/>
    <Tooltip open={clipped && engaged}><TooltipTrigger asChild>{tile}</TooltipTrigger>
    {clipped && !hideMeaning && <TooltipContent side={side} className="tile-tooltip"><span className="tile-tooltip-head">{!hideHanzi && <strong lang="zh-CN">{entry.hanzi}</strong>}{hidePinyin ? null : hasPinyin ? <span className={rowList ? 'pinyin example-pinyin-row' : 'pinyin'}>{matched ? matched : fallback ? fallback.pinyin : info.componentName ? `Name · ${info.reading}` : info.reading}</span> : <span className="tile-absent">{info.component ? 'name not recorded' : 'no pinyin'}</span>}</span><p className="tile-tooltip-meaning">{tileMeaning ? meaningText : <MeaningText text="No English meaning recorded in this source."/>}</p>{entry.script === 'Traditional' && <small className="traditional-label">Traditional</small>}</TooltipContent>}
  </Tooltip>
    {rowList && hasSideRail ? <>
      {/* List row: roomy rows use a right-hand action grid; narrower rows keep
          the bookmark outside and put every action, including Trace/Recall, in "⋯". */}
      <RecordRowToggle hanzi={entry.hanzi} open={rowOpen} onToggle={() => setRowOpen(value => !value)} senses={rowMore}/>
      {rowOpen && rowMore.length > 0 && <RecordRowSenses senses={rowMore}/>}
    </> : <>
    <RecordCardFooter internetSearch={kind === 'Characters' && preferences.cardExamplesLinks === true ? externalExampleSources(entry.hanzi)[0] : undefined} footerRef={footerRef} practice={kind === 'Strokes' ? { stroke: entry.hanzi } : { character: entry.hanzi, ...(entry.radicalVariant ? { family: entry.kangxiIndex, variant: entry.radicalVariant } : {}) }} metadata={metadata} hanzi={entry.hanzi} onDetails={onDetails ? () => onDetails(entry.id, entry.matchedReading) : () => onSelect(entry.id)}/>
    {hasGridSideRail && <CardSideRail recordId={entry.id} hanzi={entry.hanzi} bookmarked={saved.includes(entry.id)} onBookmark={() => toggleSaved(entry.id)} indicators={sectionIndicators}/>}
    </>}
    {rowList && hasAdditionalForms && <div className="record-row-forms">
      <span className="example-card-meta">Forms</span>
      {/* A group, not a button: form hints and copy stamps are independent controls.
          The primary tile remains the keyboard equivalent for this reveal action. */}
      <div className="record-row-forms-tiles" role="group" aria-label={`Forms of ${entry.hanzi}`} onClick={selectFace}>{additionalFormTiles}</div>
    </div>}
    {audioError && <p className="catalog-card-audio-error" role="status">{audioError}</p>}
  </article>;
}

const MemoCatalogTile = memo(CatalogTile, (a, b) => a.entry === b.entry && a.kind === b.kind && a.selected === b.selected && a.onSelect === b.onSelect && a.revealed === b.revealed && a.pinyinRevealed === b.pinyinRevealed && a.onDetails === b.onDetails && a.rankSource === b.rankSource && a.rowList === b.rowList);

/** Contextual filter help uses the same click-open keyboard icon as View. */
function GlyphFilterShortcutHint({ kind }: { kind: LibraryKind }) {
  if (kind === 'Strokes') return null;
  return <ClickHint side="bottom" className="tile-tooltip w-80" content={<>
    <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Keyboard className="size-4 text-muted-foreground" aria-hidden="true"/>Filter shortcuts</p>
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
      {(kind === 'Characters' || kind === 'Components') && <><dt><kbd className="keyboard-keycap keyboard-keycap-single">R</kbd></dt><dd>Toggle Show radicals</dd></>}
      <dt><kbd className="keyboard-keycap keyboard-keycap-single">T</kbd></dt><dd>Toggle Show Traditional</dd>
      {kind === 'Characters' && <><dt><kbd className="keyboard-keycap keyboard-keycap-single">S</kbd></dt><dd>Toggle Secondary readings</dd></>}
    </dl>
    <p className="mt-2 border-t border-border pt-2 text-xs text-muted-foreground">Changes apply immediately, including with Filters or View open. Shortcuts pause while you type or a detail or hint card is open.</p>
  </>}><Button asChild variant="ghost" size="icon" className="size-6" aria-label="Filter keyboard shortcuts"><span><Keyboard className="size-4" aria-hidden="true"/></span></Button></ClickHint>;
}

export type CharactersSearch = { /** Exact secondary reading selected from the filtered cards; scoped to the open record. */ matchReading?: string | undefined; exampleFreq?: RankSource | undefined; exampleWordFreq?: 'subtlex' | 'chipola' | undefined; exampleList?: string | undefined; /** Kind switch: the open card viewed as another entry of the same character (record-kind-switch.tsx). */ as?: string | undefined; /** Unified record card: 'practice' shows the writing face; `mode` is its Trace/Recall tab. */ card?: 'practice' | 'decomposition' | 'etymology' | undefined; mode?: 'recall' | undefined; examples?: ExampleTabSearch | undefined; sort?: Sort | undefined; seed?: number | undefined; character?: string; tab?: LibraryKind; view?: 'graphical' | undefined; unicode?: '1' | undefined; q?: string; strokes?: string; usage?: string | undefined; page?: number; /** Exact grid record to reveal without opening a detail card. */ show?: string; id?: string; status?: 'saved' | undefined; /** Collection filter: comma-separated bookmark collection IDs (legacy `status=saved` means Default). */ col?: string | undefined; py?: 'pinyin' | 'exact' | 'english' | undefined; variant?: string | undefined; /** '1' widens the rank group to rank 1..group end ("include lower ranks"). */ usageUpTo?: '1' | undefined; /** '1' widens the stroke count to 1..count ("include fewer strokes"). */ strokesUpTo?: '1' | undefined; /** '1' hides cards whose glyph is a Kangxi radical (Characters and Components tabs). */ hideRadicals?: '1' | undefined; /** Characters tab: the Rank filter's own frequency source (absent = follows `freq`). It only decides which cards pass the filter. */ rank?: 'written' | 'subtlex' | 'chipola' | undefined; /** Characters tab: frequency source of the Frequency order and the cards' rank label (absent = Preferences default). */ freq?: 'written' | 'subtlex' | 'chipola' | undefined };

/** All library state lives in the URL so browser back/forward restores tab, filters, page and selection. */
export function CharactersPage({ search, onSearch }: { search: CharactersSearch; onSearch: (next: CharactersSearch, replace?: boolean) => void }) {
  const { preferences, setPreferences, catalogVersion, bookmarkCollections } = useWorkspace();
  const gridMinimal = useLibraryMinimal(preferences.gridMinimal);
  const [listChoice, setListChoice] = useState(false);
  // List is a layout choice, not a wide-screen mode: once chosen it stays a list at every width.
  const rowList = listChoice;
  const rowClass = rowList ? ' record-row-grid' : '';
  const catalogReady = catalogVersion > 0;
  // Subscribe only the feedback boundary so the skeleton paints before expensive sorting.
  const sortLoading = useDetailLoading();
  const glyphHit = search.character && !search.id ? glyphIndex()[search.character] : undefined;
  const selectedKind = kinds.find(k => search.id?.startsWith(`${k}:`));
  const selectedBabelStoneId = parseBabelStoneId(search.id);
  const selectedUnicodeGlyph = parseUnicodeGraphicalId(search.id);
  const selectedGraphicalId = selectedBabelStoneId !== null ? babelStoneId(selectedBabelStoneId) : selectedUnicodeGlyph ? unicodeGraphicalId(selectedUnicodeGlyph) : null;
  const kind: LibraryKind = selectedGraphicalId !== null ? 'Components' : (selectedKind ?? search.tab ?? glyphHit?.kind ?? 'Characters');
  const isGraphical = kind === 'Components' && search.view === 'graphical';
  const showUnicode = isGraphical && search.unicode === '1';
  const query = search.q ?? '';
  const strokeCount = search.strokes ?? '';
  const pinyinOnly = search.py === 'pinyin' || search.py === 'exact';
  const searchMode: SearchMode = startSearchMode(query, search.py);
  // Remembered Secondary readings & Secondary meanings choices; read after mount so SSR agrees.
  const [hideSecondary, setHideSecondaryState] = useState(false);
  const [hideSecondaryMeanings, setHideSecondaryMeaningsState] = useState(false);
  useEffect(() => {
    try {
      setHideSecondaryState(localStorage.getItem(SECONDARY_RESULTS_KEY) === '1');
      setHideSecondaryMeaningsState(secondaryMeaningsHidden(SECONDARY_MEANINGS_KEY));
    } catch { /* storage unavailable */ }
  }, []);
  const setHideSecondary = (value: boolean) => { setHideSecondaryState(value); try { localStorage.setItem(SECONDARY_RESULTS_KEY, value ? '1' : '0'); } catch { /* ignore */ } };
  const setHideSecondaryMeanings = (value: boolean) => { setHideSecondaryMeaningsState(value); try { localStorage.setItem(SECONDARY_MEANINGS_KEY, value ? '1' : '0'); } catch { /* ignore */ } };
  const hasUsage = kind !== 'Strokes';
  const sort = hasUsage && (search.sort === 'pinyin' || search.sort === 'random') ? search.sort : 'rank';
  const seed = search.seed ?? 1;
  const usage = hasUsage ? parseGameUsageFilter(kind, search.usage) : undefined;
  const usageUpTo = search.usageUpTo === '1';
  const strokesUpTo = search.strokesUpTo === '1';
  // Radicals are ordinary records on the Characters and Components tabs, so hiding them is a
  // filter there only: the Radicals tab is nothing but radicals, and Strokes has none.
  const hideRadicals = search.hideRadicals === '1' && (kind === 'Characters' || kind === 'Components');
  // The URL field keeps the same '1' shape as the other switches: a bare '1' inside an
  // unannotated object literal widens to `string` and no longer matches CharactersSearch.
  const hideRadicalsField: CharactersSearch['hideRadicals'] = hideRadicals ? '1' : undefined;
  // Collection filter: the ticked bookmark collections (older links' `status=saved` mean
  // Default). A collection can mix words and glyphs; each tab keeps only its own kind, because
  // the IDs are matched against this tab's records.
  const collectionKey = search.col ?? (search.status === 'saved' ? DEFAULT_COLLECTION_ID : '');
  const collectionIds = useMemo(() => parseCollectionIds(collectionKey), [collectionKey]);
  const savedOnly = collectionIds.length > 0;
  const saved = useMemo(() => [...new Set(bookmarkCollections.filter(collection => collectionIds.includes(collection.id)).flatMap(collection => collection.itemIds))], [bookmarkCollections, collectionIds]);
  const page = search.page ?? 1;
  const selectedId = search.id ?? glyphHit?.id ?? '';
  // No first-row fallback: ordinary visits and tab changes must not open a modal.
  // Explicit record IDs take precedence over glyph-only links to preserve kind.
  const clean = (s: CharactersSearch): CharactersSearch => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined && v !== '' && !(v === 1))) as CharactersSearch;
  const base: CharactersSearch = { matchReading: search.matchReading, sort: search.sort, seed: search.seed, variant: search.variant, tab: kind, view: isGraphical ? 'graphical' : undefined, unicode: showUnicode ? '1' : undefined, q: query, strokes: strokeCount, usage, page, id: selectedId, status: search.status, col: search.col, py: search.py, usageUpTo: search.usageUpTo, strokesUpTo: search.strokesUpTo, hideRadicals: hideRadicalsField, card: search.card, mode: search.mode, rank: search.rank, freq: search.freq };
  // Only Characters have source choices; every other tab keeps its written exposure ranks.
  // No URL value means the learner's Preferences default; an explicit choice (Written included) wins.
  const defaultRankSource = parseRankSource(preferences.rankSource);
  // Two independent sources: `rankSource` (URL `freq`) orders the Frequency sort and names the
  // rank on every card; `filterRankSource` (URL `rank`) only decides which cards pass the Rank
  // filter, so a learner can show Written ranks while keeping, say, the Podcasts top 500.
  // Until the filter picks its own source it follows the shown one.
  const rankSource: RankSource = kind === 'Characters' ? search.freq ?? defaultRankSource : 'written';
  const filterRankSource: RankSource = kind === 'Characters' ? search.rank ?? rankSource : 'written';
  const set = (patch: CharactersSearch, replace = false) => onSearch(clean({ ...base, ...patch }), replace);
  // Direct filter shortcuts apply only their own choice, never pending search/form
  // drafts. Editors and open cards keep their keys; held keys do not flip repeatedly.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || selectedId) return;
      if (event.key !== 'r' && event.key !== 's' && event.key !== 't') return;
      if (libraryShortcutBlocked(event)) return;
      if (event.key === 'r' && (kind === 'Characters' || kind === 'Components')) {
        event.preventDefault();
        set({ hideRadicals: hideRadicals ? undefined : '1', page: 1, id: '', variant: undefined });
      } else if (event.key === 't' && kind !== 'Strokes' && !isGraphical) {
        event.preventDefault();
        setPreferences({ ...preferences, includeTraditional: !preferences.includeTraditional });
        set({ page: 1, id: '', variant: undefined });
      } else if (event.key === 's' && kind === 'Characters') {
        event.preventDefault();
        setHideSecondary(!hideSecondary);
        set({ page: 1, id: '', variant: undefined });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [kind, isGraphical, hideRadicals, hideSecondary, selectedId, set, setHideSecondary, preferences, setPreferences]);
  const babelStone = useBabelStoneItems(catalogVersion, preferences.includeTraditional);
  const graphicalPool = useMemo<GraphicalItem[]>(() => (
    sortGraphicalItems(showUnicode ? [...babelStone.items, ...babelStone.unicodeItems] : babelStone.items)
  ), [showUnicode, babelStone.items, babelStone.unicodeItems]);
  const graphicalItems = useMemo<GraphicalItem[]>(() => {
    const matches = filterBabelStoneItems(graphicalPool, query);
    const selected = selectedGraphicalId ? graphicalPool.find(item => item.detailId === selectedGraphicalId) : undefined;
    return selected && !matches.includes(selected) ? [...matches, selected] : matches;
  }, [graphicalPool, query, selectedGraphicalId]);
  const charByHanzi = useMemo(() => new Map(libraryEntries('Characters').map(e => [e.hanzi, e])), [catalogVersion]);
  const graphicalSheetIndex = selectedGraphicalId !== null && isGraphical ? graphicalItems.findIndex(item => item.detailId === selectedGraphicalId) : -1;
  // `rank` is the drafted filter source (Characters only; absent = the shown source). It rides
  // with the Rank filter's Apply but is not itself a filter, so it never lights X/Clear.
  const appliedFilters = { q: query, strokes: strokeCount, usage, py: search.py, usageUpTo: search.usageUpTo, strokesUpTo: search.strokesUpTo, hideRadicals: hideRadicalsField, hideSecondary, hideSecondaryMeanings, includeTraditional: preferences.includeTraditional, rank: kind === 'Characters' && search.rank !== rankSource ? search.rank : undefined, col: collectionKey || undefined };
  const activeFilters = Boolean(strokeCount || usage || savedOnly || hideRadicals || (kind === 'Characters' && (hideSecondary || hideSecondaryMeanings)) || (kind !== 'Strokes' && !preferences.includeTraditional));
  const clearFilters = () => { if (kind !== 'Strokes' && !preferences.includeTraditional) setPreferences({ ...preferences, includeTraditional: true }); if (kind === 'Characters') { setHideSecondary(false); setHideSecondaryMeanings(false); } set({ strokes: '', usage: undefined, status: undefined, col: undefined, page: 1, id: '', variant: undefined, usageUpTo: undefined, strokesUpTo: undefined, hideRadicals: undefined }); };
  const setPage = (p: number) => set({ page: p, id: '' });
  const detailLoading = useDetailLoading();
  const setSelectedId = (id: string, matchReading?: string) => { void detailLoading.run(id, () => { const entry = savedGlyphEntry(id); return set(entry ? { ...savedGlyphDestination(entry), variant: entry.radicalVariant, matchReading } : { id, variant: undefined, matchReading }); }); };
  const entries = useMemo(() => catalogReady ? libraryEntries(kind) : [], [kind, catalogVersion, catalogReady]);
  // The Radicals grid adds one card per substitute (radical-substitute.ts), placed by the family's
  // rank right after its family card; Saved browsing already lists saved forms by their own IDs.
  const browsable = useMemo(() => !catalogReady ? [] : kind === 'Radicals' ? [...entries, ...radicalSubstituteEntries()] : entries, [kind, entries, catalogVersion, catalogReady]);
  // Characters, Components and Radicals: rank and stroke lists narrow each other
  // (Strokes has no rank filter, so it lists every recorded count).
  const compatibleFilters = kind !== 'Strokes';
  // Only applied opposite filters drive availability. Draft edits stay inside
  // the form, keeping the scan independent of typing and detail selection.
  const availableOptions = useMemo(() => libraryFilterOptions(entries, kind, preferences.includeTraditional, usage, strokeCount, usageUpTo, strokesUpTo, hideRadicals, filterRankSource), [entries, kind, preferences.includeTraditional, usage, strokeCount, usageUpTo, strokesUpTo, hideRadicals, filterRankSource, catalogVersion]);
  const rankGroups = compatibleFilters ? availableOptions.ranks : usageGroups(kind);
  const maxRank = hasUsage ? usageRankMaximum(kind, preferences.includeTraditional, filterRankSource) : 0;
  // Recalculate stroke slider bounds from the pool matching all other applied filters
  // (rank, search, saved, hide-radicals, script preference) so min/max always reflect real records.
  const strokeBounds = useMemo(() => {
    if (kind === 'Strokes') return { min: undefined as number | undefined, max: undefined as number | undefined };
    const withoutStrokes = filterLibrary(savedOnly ? entries : browsable, query, '', false, preferences.includeTraditional, usage, savedOnly ? saved : undefined, pinyinOnly, search.py === 'exact', usageUpTo, false, filterRankSource, searchMode);
    const kept = hideRadicals ? withoutStrokes.filter(entry => !radicalCardRecord(entry, kind, entries, preferences.includeTraditional)) : withoutStrokes;
    let min = Infinity;
    let max = -Infinity;
    for (const entry of kept) {
      if (entry.strokes === undefined) continue;
      if (entry.strokes < min) min = entry.strokes;
      if (entry.strokes > max) max = entry.strokes;
    }
    return min <= max ? { min, max } : { min: undefined, max: undefined };
  }, [kind, savedOnly, entries, browsable, query, preferences.includeTraditional, usage, saved, pinyinOnly, search.py, searchMode, usageUpTo, hideRadicals, filterRankSource]);
  const targetId = selectedId || search.show || '';
  const requestedHeading = entries.find(entry => entry.id === targetId);
  const requestedForm = requestedHeading?.kangxiIndex ? radicalForm(requestedHeading.kangxiIndex, search.variant) : undefined;
  const requestedId = requestedHeading && requestedForm ? radicalVariantEntry(requestedHeading, requestedForm).id : targetId;
  // Form selection changes the sheet, not the applied browsing pool. Keep the expensive
  // catalogue scan cached until a real filter/source/catalogue change.
  const filteredRecords = useMemo(() => filterLibrary(savedOnly ? entries : browsable, query, strokeCount, false, preferences.includeTraditional, usage, savedOnly ? saved : undefined, pinyinOnly, search.py === 'exact', usageUpTo, strokesUpTo, filterRankSource, searchMode), [savedOnly, entries, browsable, query, strokeCount, preferences.includeTraditional, usage, saved, pinyinOnly, search.py, searchMode, usageUpTo, strokesUpTo, filterRankSource, catalogVersion]);
  // The filter picked the cards by its own source; their order is always the shown source's.
  const browsedRecords = useMemo(() => filterRankSource === rankSource ? filteredRecords : sortByUsage(filteredRecords, kind, preferences.includeTraditional, rankSource), [filterRankSource, rankSource, filteredRecords, kind, preferences.includeTraditional, catalogVersion]);
  // Grouped traditional records share their simplified card (a search hitting only 爺 shows 爷's card).
  // Saved browsing keeps exact bookmarked records, so a saved 爺 stays its own card there.
  // Applies to Characters and Components alike (each groups only within its own library).
  // Components additionally fold radical-family forms (刂, ⺈) into their main form's card,
  // independent of the Traditional preference (component-families.ts decides membership).
  const groupScripts = !savedOnly && ((kind === 'Characters' && preferences.includeTraditional) || kind === 'Components');
  const cardHead = (glyph: string) => kind === 'Components' ? componentCardHead(glyph, preferences.includeTraditional) : scriptHead(glyph);
  // "Hide radicals" removes whole cards, so it runs after the other filters and before grouping:
  // every form of a hidden card is dropped (radicalCardRecord looks at the card head, not just the
  // record), so collapsing cannot bring the card back through a head that is no longer listed.
  const keptRecords = useMemo(() => hideRadicals ? browsedRecords.filter(entry => !radicalCardRecord(entry, kind, entries, preferences.includeTraditional)) : browsedRecords, [hideRadicals, browsedRecords, kind, entries, preferences.includeTraditional, catalogVersion]);
  const browsed = useMemo(() => groupScripts ? collapseScriptForms(keptRecords, entries, glyph => kind === 'Components' ? componentCardHead(glyph, preferences.includeTraditional) : scriptHead(glyph)) : keptRecords, [groupScripts, keptRecords, entries, kind, preferences.includeTraditional, catalogVersion]);
  // A selected traditional form is shown in the sheet, but its card, paging and arrows are the head's
  // (when the head exists in this library; otherwise the form keeps its own card).
  // A selected substitute is its own card, so paging, highlight and arrows follow that card.
  const cardSelectedId = requestedHeading && requestedForm && isRadicalSubstitute(requestedHeading.kangxiIndex, requestedForm.key) ? requestedId : groupScripts && targetId.startsWith(`${kind}:`) && entries.some(entry => entry.id === `${kind}:${cardHead(targetId.slice(kind.length + 1))}`) ? `${kind}:${cardHead(targetId.slice(kind.length + 1))}` : targetId;
  const unordered = useMemo(() => includeSelectedRecord(requestedHeading && requestedForm ? [...entries, radicalVariantEntry(requestedHeading, requestedForm)] : entries, browsed, savedOnly ? requestedId : cardSelectedId), [entries, browsed, requestedHeading, requestedForm, savedOnly, requestedId, cardSelectedId]);
  // Secondary-reading & secondary-meaning results (Characters only): the remembered
  // "Secondary readings" and "Secondary meanings" switches control each independently.
  const ordered = useMemo(() => orderLibrary(unordered, sort, seed), [unordered, sort, seed]);
  const secondaryKeepId = savedOnly ? requestedId : cardSelectedId;
  const secondaryResults = useMemo(() => kind === 'Characters'
    ? expandSecondaryReadings(ordered, query, searchMode, hideSecondary, secondaryKeepId, hideSecondaryMeanings)
    : { entries: ordered, count: 0, meaningCount: 0 }, [kind, ordered, query, searchMode, hideSecondary, hideSecondaryMeanings, secondaryKeepId, catalogVersion]);
  const pronunciationSearch = useMemo(() => hanziPronunciationSearch(query, searchMode === 'pinyin' || searchMode === 'exact'), [query, searchMode, catalogVersion]);
  // Exact matches lead, and Auto lists reading matches before meaning matches; the chosen sort orders each group.
  const filtered = useMemo(() => orderBySearchMatch(orderPronunciationMatches(secondaryResults.entries, pronunciationSearch), query, entry => glyphMatchRank(searchMode, query, entry)), [secondaryResults.entries, pronunciationSearch, query, searchMode]);
  // Preserve explicitly selected records even when browsing filters exclude them;
  // density-aware paging then reveals their exact card, including saved variants.
  const density = useLibraryDensity(() => set({ page: 1, id: '', variant: undefined }));
  const paged = libraryPage(filtered, page, density.size, savedOnly ? requestedId : cardSelectedId);
  // Numeric BabelStone IDs use the same bounded paging and exact-selection rule.
  const graphicalPaged = libraryPage(graphicalItems, page, density.size, selectedGraphicalId ?? '');
  const graphicalPaginationProps = {
    filterKey: JSON.stringify(['graphical', query, showUnicode]),
    total: graphicalItems.length, current: graphicalPaged.current, pages: graphicalPaged.pages,
    range: graphicalItems.length ? `${(graphicalPaged.current - 1) * density.size + 1}–${Math.min(graphicalPaged.current * density.size, graphicalItems.length)}` : '0',
    perPage: density.size, onPerPageChange: density.onPerPageChange, onPageChange: setPage,
  };
  const capturePractice = usePracticeGrid(() => filtered.map(entry => ({ id: entry.id, hanzi: entry.hanzi,
    ...(kind === 'Strokes' ? { stroke: entry.hanzi } : { character: entry.hanzi }),
    ...(entry.radicalVariant && entry.kangxiIndex ? { family: entry.kangxiIndex, variant: entry.radicalVariant } : {}) })), density.size);
  // Fewer cards per row rather than wrapped Details/Trace/Recall buttons (use-footer-fit-columns.ts).
  const gridRef = useRef<HTMLDivElement>(null);
  // The returned callback goes on the grid's ref, so the column rule follows the mounted grid.
  // Blur preserves every reserved box; only content/font/layout changes need fitting.
  const gridFit = useFooterFitColumns(gridRef, [preferences.font, gridMinimal, kind, catalogReady, rowList]);
  // Hide modes use the shared peek cycle (pinyin first in modes 2 and 4);
  // reset on tab/page/filter change.
  const peek = useCardPeek(preferences.cardReveal, `${kind}|${paged.current}|${filtered.length}|${savedOnly}|${JSON.stringify(appliedFilters)}|${sort}|${seed}|${rankSource}`, preferences.rememberCardReveals, preferences.cardAudioOnReveal !== false);
  // Clicks only toggle the peek in a Hide mode; the detail panel opens solely via the card's details button.
  const selectTile = (id: string, onPinyinReveal?: () => void) => peek.reveal(id, onPinyinReveal);
  // Keep grid handlers stable without retaining old URL filters or reveal state.
  // Otherwise every form switch defeats MemoCatalogTile and remeasures all grid text.
  const gridActions = useRef({ selectTile, setSelectedId });
  useLayoutEffect(() => { gridActions.current = { selectTile, setSelectedId }; });
  const selectGridTile = useCallback((id: string, onPinyinReveal?: () => void) => gridActions.current.selectTile(id, onPinyinReveal), []);
  const openGridDetails = useCallback((id: string, matchReading?: string) => gridActions.current.setSelectedId(id, matchReading), []);
  const pagingFeedback = useKeyboardPaging({ current: isGraphical ? graphicalPaged.current : paged.current, pages: isGraphical ? graphicalPaged.pages : paged.pages, onPageChange: setPage, disabled: selectedId !== '' });
  // Sticky strip label: on ranked tabs, name the frequency ranks visible on
  // the current page against the kind's ranked total; otherwise the page number.
  // Tab counts follow the script preference: hiding Traditional removes those records from each tab.
  // Tab counts are card counts (what paging walks). When Traditional forms are
  // included, linked Simplified/Traditional pairs share one Characters card, so
  // `sharedTraditional` separately counts the forms folded into those cards
  // (unpaired Traditional records already have their own card and stay in the
  // card count). Shown as a purple "+N" on the Characters, Components and Radicals tabs.
  // Components also count `sharedFamily`: non-Traditional radical-family forms (刂, ⺈)
  // folded into their main form's card, shown as a separate "+N" beside the purple one.
  const { tabCounts, sharedTraditional, standaloneTraditional, sharedFamily } = useMemo(() => {
    if (!catalogReady) return { tabCounts: null, sharedTraditional: {} as Record<string, number>, standaloneTraditional: {} as Record<string, number>, sharedFamily: 0 };
    const shared: Record<string, number> = {};
    const standalone: Record<string, number> = {};
    let family = 0;
    const counts = Object.fromEntries(kinds.map(k => {
      const list = filterLibrary(k === 'Radicals' ? [...libraryEntries(k), ...radicalSubstituteEntries()] : libraryEntries(k), '', '', false, preferences.includeTraditional);
      if (k === 'Radicals') {
        // Radical family cards always show every recorded form (independent of the
        // script preference), so the purple count follows the cards themselves.
        shared[k] = list.reduce((sum, e) => sum + (!e.radicalVariant && e.kangxiIndex ? radicalCardForms(e.kangxiIndex).filter(form => form.traditional).length : 0), 0);
        return [k, list.length];
      }
      if (k === 'Components') {
        const head = (glyph: string) => componentCardHead(glyph, preferences.includeTraditional);
        const present = new Set(list.map(e => e.hanzi));
        const folded = list.filter(e => head(e.hanzi) !== e.hanzi && present.has(head(e.hanzi)));
        shared[k] = folded.filter(e => e.script === 'Traditional').length;
        family = folded.length - shared[k];
        standalone[k] = Math.max(0, list.filter(e => e.script === 'Traditional').length - shared[k]);
        return [k, collapseScriptForms(list, list, head).length];
      }
      if (k !== 'Characters' || !preferences.includeTraditional) return [k, list.length];
      const cards = collapseScriptForms(list, list).length;
      shared[k] = list.length - cards;
      // Traditional records with no linked Simplified form (e.g. 鱻) keep their own card;
      // the hint names them so "+N" is never read as covering every Traditional form.
      standalone[k] = Math.max(0, list.filter(e => e.script === 'Traditional').length - shared[k]);
      return [k, cards];
    })) as Record<string, number>;
    return { tabCounts: counts, sharedTraditional: shared, standaloneTraditional: standalone, sharedFamily: family };
  }, [catalogReady, preferences.includeTraditional, catalogVersion]);
  // Count only sourced ranks in the applied pool; gaps remain original ranks,
  // not renumbered result positions, so the jump bounds preserve source identity.
  // Grouped Components cards rank by their best form, the same rank the card shows.
  const rankOf = useCallback((entry: LibraryEntry) => kind === 'Components' && !savedOnly ? componentCardRank(entry, componentCardForms(entry, preferences.includeTraditional), preferences.includeTraditional) : usageRank(entry, kind, preferences.includeTraditional, rankSource), [kind, savedOnly, preferences.includeTraditional, rankSource]);
  const { rankSummary, rankedTotal } = useMemo(() => {
    if (!hasUsage || !usageOrder.loaded) return { rankSummary: undefined, rankedTotal: 0 };
    let count = 0;
    let min = Infinity;
    let max = -Infinity;
    for (const entry of filtered) {
      const rank = rankOf(entry);
      if (rank === null) continue;
      count += 1;
      if (rank < min) min = rank;
      if (rank > max) max = rank;
    }
    return { rankSummary: count ? { count, min, max } : undefined, rankedTotal: count };
  }, [filtered, hasUsage, rankOf, catalogVersion]);
  // The top page counter repeats the kind's purple "+N" after the card total. Only on the unfiltered All view, where the
  // total equals the tab's card count the hint describes.
  const sharedHere = sharedTraditional[kind] ?? 0;
  const traditionalTotalHint = sharedHere > 0 && !savedOnly && !query && !strokeCount && !usage && !hideRadicals && tabCounts?.[kind] === filtered.length
    ? (kind === 'Radicals' ? radicalTraditionalCountHint(sharedHere) : traditionalCountHint(sharedHere, standaloneTraditional[kind] ?? 0, filtered.length))
    : undefined;
  const unfilteredAll = !savedOnly && !query && !strokeCount && !usage && !hideRadicals && tabCounts?.[kind] === filtered.length;
  const familyTotalExtra = kind === 'Components' && sharedFamily > 0 && unfilteredAll ? <TraditionalTotalHint tone="family" count={sharedFamily} hint={familyCountHint(sharedFamily)}/> : null;
  const traditionalTotalExtra = traditionalTotalHint || familyTotalExtra ? <>{traditionalTotalHint ? <TraditionalTotalHint count={sharedHere} hint={traditionalTotalHint}/> : null}{familyTotalExtra}</> : undefined;
  const paginationProps = {
    filterKey: JSON.stringify([kind, appliedFilters, savedOnly, preferences.includeTraditional, sort, seed, rankSource, filterRankSource]),
    total: filtered.length, current: paged.current, pages: paged.pages,
    range: filtered.length ? `${(paged.current - 1) * density.size + 1}–${Math.min(paged.current * density.size, filtered.length)}` : '0',
    perPage: density.size, onPerPageChange: density.onPerPageChange, onPageChange: setPage,
    ranks: rankSummary,
    onUnrankedChange: hasUsage && usageOrder.loaded ? () => {
      const index = filtered.findIndex(entry => rankOf(entry) === null);
      if (index >= 0) setPage(Math.floor(index / density.size) + 1);
    } : undefined,
    currentRank: hasUsage && usageOrder.loaded ? paged.entries.map(entry => rankOf(entry)).find(rank => rank !== null) ?? undefined : undefined,
    onRankChange: hasUsage ? (rank: number) => {
      if (!usageOrder.loaded) return;
      const nearest = nearestRecordedRank(filtered.map(entry => rankOf(entry)), rank);
      if (!nearest) return;
      const destinationPage = Math.floor(nearest.index / density.size) + 1;
      setPage(destinationPage);
      return { rank: nearest.rank, page: destinationPage };
    } : undefined,
  };
  const stickyLabel = (() => {
    if (sort === 'rank' && rankedTotal > 0) {
      const ranks = paged.entries.map(e => rankOf(e)).filter((r): r is number => r !== null);
      if (ranks.length) return `Ranks ${Math.min(...ranks).toLocaleString('en-US')}–${Math.max(...ranks).toLocaleString('en-US')} of ${rankedTotal.toLocaleString('en-US')}`;
    }
    return `Page ${paged.current} / ${paged.pages}`;
  })();
  const originalSelected = entries.find(entry => entry.id === selectedId);
  const selectedMatch = filtered.find(entry => entry.id === selectedId && (!search.matchReading || entry.matchedReading === search.matchReading));
  // Derive from the applied query on reload; never change the catalogue's recorded fields.
  const selected = originalSelected && kind === 'Characters' ? selectedMatch ?? (() => {
    const matchedReading = search.matchReading && splitReadings(originalSelected.pinyin).includes(search.matchReading) ? search.matchReading : undefined;
    const matchedMeaning = secondaryMeaningMatch(originalSelected.hanzi, matchedReading ?? primaryReading(originalSelected.hanzi) ?? '', query, searchMode);
    return matchedReading || matchedMeaning ? { ...originalSelected, ...(matchedReading ? { matchedReading } : {}), ...(matchedMeaning ? { matchedMeaning } : {}) } : originalSelected;
  })() : originalSelected;
  const selectedForm = selected?.kangxiIndex ? radicalForm(selected.kangxiIndex, search.variant) : undefined;
  const selectedBookmarkId = selected && selectedForm ? radicalVariantEntry(selected, selectedForm).id : selected ? cardSelectedId : undefined;
  // The grid shortcut deliberately reuses Close's exact-record fallback, while Close itself
  // remains free to return through the detail trail to a component, lesson or other source.
  const showSelectedInGrid = () => {
    if (!selected) return;
    set({ id: '', variant: undefined, card: undefined, mode: undefined, page: paged.current }, true);
    focusRecordCard(selectedBookmarkId ?? selected.id);
  };
  // Every glyph record gets the shared grid shortcut beside Close: Characters, Components,
  // Radicals (family-qualified forms included) and Strokes each reveal their own card.
  const gridView = useGuestView(selected?.hanzi ?? '', { id: selected?.id ?? '', kind }, Boolean(selected));
  const gridShortcut = useRecordGridAction(guestGridTarget(gridView) ?? (selected ? { title: selectedForm?.character ?? selected.hanzi, library: kind, recordId: selectedBookmarkId ?? selected.id, reveal: showSelectedInGrid } : undefined));
  // Numbered BabelStone components live in the Components tab's graphical view; their card
  // id is the private-use code, so the shortcut reveals that exact tile.
  const selectedUnicodeItem = selectedUnicodeGlyph ? babelStone.unicodeByGlyph.get(selectedUnicodeGlyph) : undefined;
  const graphicalShortcut = useRecordGridAction(
    selectedBabelStoneId !== null
      ? { title: `#${selectedBabelStoneId}`, library: 'Graphical components', recordId: babelStoneId(selectedBabelStoneId), reveal: () => set({ view: 'graphical', id: '', ...(isGraphical ? { page: graphicalPaged.current } : {}) }, true) }
      : selectedUnicodeGlyph
        ? { title: unicodeCodePointLabel(selectedUnicodeGlyph), library: 'Graphical components', recordId: unicodeGraphicalId(selectedUnicodeGlyph), reveal: () => set({ view: 'graphical', unicode: '1', id: '', ...(isGraphical && showUnicode ? { page: graphicalPaged.current } : {}) }, true) }
        : undefined,
  );
  const graphicalItemLabel = (item: GraphicalItem | undefined) => !item ? undefined : item.kind === 'babelstone' ? `#${item.id}` : item.glyph;
  useRecordScroll(isGraphical && selectedBabelStoneId !== null ? babelStoneId(selectedBabelStoneId) : selected ? cardSelectedId : '', isGraphical ? babelStone.loaded : catalogReady);
  useEffect(() => {
    if (search.show && !selectedId && catalogReady && cardSelectedId) focusRecordCard(savedOnly ? requestedId : cardSelectedId);
  }, [search.show, selectedId, catalogReady, cardSelectedId, requestedId, savedOnly, paged.current]);
  const topPaginationRef = useRef<HTMLDivElement>(null);
  const lastPageRef = useRef<number | null>(null);
  useEffect(() => {
    const previous = lastPageRef.current;
    lastPageRef.current = page;
    if (previous === null || previous === page || selectedId) return;
    topPaginationRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [page, selectedId]);
  // The kind switch lives in the header (section-picker.tsx); hand it each kind's
  // card count. The coloured "+N" extras stay on the page's count line only.
  usePublishSections('glyphs', Object.fromEntries(kinds.map(k => [k, { count: tabCounts?.[k] ?? plannedCounts[k] }])), { active: kind });
  // The title must stay on one line at every width; the hook lowers its font size as needed.
  const titleRef = useRef<HTMLHeadingElement>(null);
  useOneLineTitle(titleRef, kind);
  void catalogVersion;
  // One URL-backed sort contract feeds the desktop dropdown, mobile View sheet and pager action.
  const reshuffle = () => { void sortLoading.run('', () => set({ sort: 'random', seed: newShuffleSeed(seed), page: 1, id: '', variant: undefined })); };
  const sortControl: LibrarySortControl | undefined = hasUsage ? {
    value: sort,
    onChange: next => { if (next === sort && next !== 'random') return; void sortLoading.run('', () => set({ sort: next, seed: next === 'random' ? newShuffleSeed(seed) : undefined, page: 1, id: '', variant: undefined })); },
    onReshuffle: reshuffle,
    onApply: (next, nextSource, shuffle) => {
      const source = parseRankSource(nextSource ?? rankSource);
      void sortLoading.run('', () => set({ sort: next, seed: next === 'random' ? (shuffle || next !== sort ? newShuffleSeed(seed) : seed) : undefined,
        ...(kind === 'Characters' && source !== rankSource ? { freq: source === defaultRankSource ? undefined : source, ...(usage && !search.rank ? { rank: rankSource } : {}) } : {}), page: 1, id: '', variant: undefined }));
    },
    // Characters only: the source that names each card's rank and orders the Frequency sort,
    // a URL value like Sort (absent = Preferences default). An applied rank filter that was
    // still following the shown source is pinned to it first, so changing what the cards show
    // never changes which cards the filter kept.
    ...(kind === 'Characters' ? { frequencySource: { value: rankSource, sources: RANK_SOURCES, onChange: (next: string, alsoSort: boolean) => {
      const source = parseRankSource(next);
      if (source === rankSource && (!alsoSort || sort === 'rank')) return;
      void sortLoading.run('', () => set({ freq: source === defaultRankSource ? undefined : source, ...(usage && !search.rank ? { rank: rankSource } : {}), ...(alsoSort ? { sort: 'rank' as const, seed: undefined } : {}), page: 1, id: '', variant: undefined }));
    } } } : {}),
  } : undefined;
  // Collection filter choices: every bookmark collection with the number of its cards on this tab.
  const collectionChoices: CollectionChoice[] = useMemo(() => bookmarkCollections.map(collection => ({ id: collection.id, name: collection.name, count: filterLibrary(libraryEntries(kind), '', '', false, preferences.includeTraditional, undefined, collection.itemIds).length })), [bookmarkCollections, kind, preferences.includeTraditional, catalogVersion]);
  // Games read one collection; only Default can be handed over as "saved".
  const playSaved = collectionIds.includes(DEFAULT_COLLECTION_ID) ? { saved: true } : {};
  const sheetIndex = selectedId ? filtered.findIndex(entry => entry.id === (savedOnly ? requestedId : cardSelectedId)) : -1;
  // Modal arrows traverse the full filtered order, not just the visible page.
  // Store the target page with the selection so closing reveals that record.
  // Secondary-reading cards repeat their record, so the arrows skip to the next different record.
  const sheetId = filtered[sheetIndex]?.id;
  let previousIndex = -1;
  for (let index = sheetIndex - 1; index >= 0; index--) if (filtered[index]?.id !== sheetId) { previousIndex = index; break; }
  const nextIndex = sheetIndex >= 0 ? filtered.findIndex((entry, index) => index > sheetIndex && entry.id !== sheetId) : -1;
  const stepTo = (index: number) => { const target = filtered[index]; if (target) void detailLoading.run(target.id, () => set({ ...savedGlyphDestination(target), variant: target.radicalVariant, matchReading: target.matchedReading, page: Math.floor(index / density.size) + 1 })); };
  return <div className={`page-enter library-page record-library-page${isGraphical ? ' graphical-components-page' : ''}`}>{pagingFeedback}<div className="page-heading library-heading"><div><div className="eyebrow library-eyebrow">{catalogReady ? (kind === 'Characters' && !preferences.includeTraditional ? 'Traditional forms hidden · enable them in Filters or Preferences.' : glyphsMotto) : `Loading ${plannedCounts[kind].toLocaleString('en-US')} records…`}</div><h1 ref={titleRef}>Get to know the {kind.toLowerCase()}.</h1></div><span className="heading-hanzi">汉字<span>hàn zì</span></span></div>
    <Tabs value={kind} className="catalog-tabs">
      {/* Keep the library container non-focusable without affecting its individual controls. */}
      {kinds.map(k => <TabsContent value={k} key={k} tabIndex={undefined}>
        {k === 'Components' && <div className="lesson-view-switch writer-speed-options components-view-switch" role="group" aria-label="Component type">
          <Button variant="ghost" size="sm" type="button" className={!isGraphical ? 'active' : ''} aria-pressed={!isGraphical} onClick={() => set({ view: undefined, unicode: undefined, page: 1, id: '', q: '' })}>Standard components{tabCounts?.['Components'] ? ` (${tabCounts['Components']})` : ''}</Button>
          <Button variant="ghost" size="sm" type="button" className={isGraphical ? 'active' : ''} aria-pressed={isGraphical} onClick={() => set({ view: 'graphical', page: 1, id: '', q: '', strokes: '', usage: undefined, status: undefined, col: undefined, hideRadicals: undefined })}>Graphical components{babelStone.loaded ? ` (${graphicalPool.length})` : ''}</Button>
        </div>}
        {k === 'Components' && isGraphical ? <>
          <p className="page-intro">{graphicalComponentsNote}</p>
          <DraftFilterForm historyScope="graphical-components" showCount={false} searchKey="q" applied={{ q: query }} active={Boolean(query)} count={graphicalItems.length} resetLabel="Reset" onApply={draft => set({ q: draft.q, page: 1, id: '' })} onClear={() => { set({ q: '', page: 1, id: '' }); return { q: '' }; }}>{({ draft, patch }) => <>
            <div className="search-field babelstone-search-field"><Search aria-hidden="true"/><input type="search" value={draft.q} onChange={e => patch({ q: e.target.value })} aria-label="Search graphical components" placeholder="Search #number, U+code, description or host character…"/></div>
            <FilterWideningToggle active={showUnicode} onToggle={() => set({ unicode: showUnicode ? undefined : '1', page: 1, id: '' })} label={`Unicode parts${babelStone.loaded ? ` (+${babelStone.unicodeItems.length})` : ''}`} title="Also show standard characters used as parts that have no card in Standard components"/>
          </>}</DraftFilterForm>
          <div className="catalog-workspace"><section className="catalog-results" aria-label="Graphical components results" aria-busy={!babelStone.loaded}>
            {graphicalItems.length > 0 && <CatalogPagination top innerRef={topPaginationRef} {...graphicalPaginationProps}/>}
            <div className={`catalog-entry-grid graphical-entry-grid library-list-view${babelStone.loaded ? '' : ' is-loading'}`}>
              {!babelStone.loaded && <GridCardPlaceholder/>}
              {graphicalPaged.entries.map(item => <BabelStoneCard key={item.detailId} item={item} selected={selectedGraphicalId === item.detailId} charMap={charByHanzi} onDetails={id => set({ id, page: graphicalPaged.current })} />)}
            </div>
            {!graphicalItems.length && babelStone.loaded && <div className="empty-state"><Search/><h3>No matching graphical components.</h3><Button variant="outline" onClick={() => set({ q: '', page: 1, id: '' })}>Clear filters</Button></div>}
            <CatalogPagination {...graphicalPaginationProps}/>
          </section></div>
        </> : <>
        <DraftFilterForm headingActions={<GlyphFilterShortcutHint kind={k}/>} historyScope={k} showCount={false} searchKey="q" searchModeKey="py" grouped applied={appliedFilters} active={activeFilters} count={filtered.length} resetLabel="Reset" onApply={({ hideSecondary: nextHideSecondary, hideSecondaryMeanings: nextHideSecondaryMeanings, includeTraditional, ...draft }) => { if (includeTraditional !== preferences.includeTraditional) setPreferences({ ...preferences, includeTraditional }); setHideSecondary(nextHideSecondary); setHideSecondaryMeanings(nextHideSecondaryMeanings); set({ ...draft, status: undefined, page: 1, id: '', variant: undefined }); }} onClear={() => { clearFilters(); return { q: query, strokes: '', usage: undefined, py: search.py, usageUpTo: undefined, strokesUpTo: undefined, hideRadicals: undefined, hideSecondary: kind === 'Characters' ? false : hideSecondary, hideSecondaryMeanings: kind === 'Characters' ? false : hideSecondaryMeanings, includeTraditional: kind !== 'Strokes' ? true : preferences.includeTraditional, rank: appliedFilters.rank, col: undefined }; }} chips={[...(savedOnly ? [{ label: `Collection: ${collectionFilterLabel(collectionChoices, collectionIds)}`, clear: { col: undefined } }] : []), ...(appliedFilters.usage ? [{ label: (() => { const custom = parseRankRange(appliedFilters.usage); if (custom) return `Rank ${rankRangeLabel(custom)}`; return usageUpTo ? `Rank 1–${(usageGroups(kind).find(group => group.value === appliedFilters.usage)?.max ?? 0).toLocaleString('en-US')}` : usageGroups(kind).find(group => group.value === appliedFilters.usage)?.label ?? appliedFilters.usage; })(), clear: { usage: undefined, usageUpTo: undefined } }] : []), ...(appliedFilters.strokes ? [{ label: formatStrokeRangeLabel(appliedFilters.strokes, strokesUpTo), clear: { strokes: '', strokesUpTo: undefined } }] : []), ...(hideRadicals ? [{ label: 'Radicals hidden', clear: { hideRadicals: undefined } }] : [])]} filterFields={({ draft, patch }) => { const draftRankSource: RankSource = k === 'Characters' ? draft.rank ?? rankSource : 'written'; return <>
          <CollectionFilter collections={collectionChoices} value={parseCollectionIds(draft.col)} onChange={ids => patch({ col: ids.join(',') || undefined })}/>
          {hasUsage && <span className="filter-field-row"><FrequencyRangeControl labelled={false} source={k === 'Characters' ? { value: draftRankSource, defaultValue: rankSource, onChange: next => patch({ rank: next === rankSource ? undefined : next }) } : undefined} value={parseGameUsageFilter(kind, draft.usage) ?? ''} upTo={draft.usageUpTo === '1'} groups={(draftRankSource === filterRankSource ? rankGroups : usageGroups(kind)).map(group => ({ ...group, label: group.value === 'unranked' && compatibleFilters && draftRankSource === filterRankSource ? `Unranked · ${availableOptions.unrankedCount.toLocaleString('en-US')}` : usageGroupLabel(group, kind, preferences.includeTraditional, draftRankSource) }))} maxRank={draftRankSource === filterRankSource ? maxRank : usageRankMaximum(kind, preferences.includeTraditional, draftRankSource)} onChange={(nextUsage, upTo) => patch({ usage: nextUsage || undefined, usageUpTo: upTo ? '1' : undefined })}/></span>}
          {k !== 'Strokes' && <span className="filter-field-row"><StrokeRangeControl labelled={false} value={draft.strokes ?? ''} strokesUpTo={draft.strokesUpTo === '1'} minStrokes={strokeBounds.min} maxStrokes={strokeBounds.max} onChange={strokes => patch({ strokes, strokesUpTo: undefined })}/></span>}
          {/* Radicals are records of their own here, so the tab can hide them; the switch is a
              drafted filter like the others, applied with Apply/Enter and cleared by the X. */}
          {(k === 'Characters' || k === 'Components') && <label className="library-remember-row" title="Include records whose card is a Kangxi radical, such as 刀 or 木"><span>Show radicals</span><Switch checked={draft.hideRadicals !== '1'} onCheckedChange={checked => patch({ hideRadicals: checked ? undefined : '1' })} aria-label="Show radicals"/></label>}
          {/* Share the global script preference, but keep manual edits in the filter draft. */}
          {k !== 'Strokes' && <label className="library-remember-row"><span>Show <span className="traditional-character">Traditional</span></span><Switch className="traditional-switch" checked={draft.includeTraditional} onCheckedChange={includeTraditional => patch({ includeTraditional })} aria-label="Show Traditional"/></label>}
          {/* Like the other filter switches, only Apply commits this remembered choice. */}
          {secondaryResults.count > 0 && <label className="library-remember-row"><span className="flex items-center gap-2">Secondary readings<ToggleHint label="Secondary readings" hint="Shows characters that match this search through a secondary reading — a pronunciation other than their primary one."/></span><Switch checked={!draft.hideSecondary} onCheckedChange={checked => patch({ hideSecondary: !checked })} aria-label="Secondary readings"/></label>}
          {secondaryResults.meaningCount > 0 && <label className="library-remember-row"><span className="flex items-center gap-2">Secondary meanings<ToggleHint label="Secondary meanings" hint="Shows characters that match this search through a secondary meaning — a sense other than the first meaning of the matched reading."/></span><Switch checked={!draft.hideSecondaryMeanings} onCheckedChange={checked => patch({ hideSecondaryMeanings: !checked })} aria-label="Secondary meanings"/></label>}
        </>; }}>{({ draft, patch }) => <>
          <PinyinSearchInput value={draft.q} onChange={q => patch({ q })} py={draft.py} onPyChange={py => patch({ py })} ariaLabel="Search character library" placeholder="Search Chinese, pinyin or English…"/>
        </>}</DraftFilterForm>
        <LibraryTools layout={{ list: listChoice, onChange: setListChoice }} sort={sortControl} flashcards={k !== 'Strokes' ? { category: `Ref:${k.slice(0, -1)}`, ...playSaved } : undefined} drawing={k !== 'Strokes' ? { kind: k, ...playSaved } : undefined}/>
        <PronunciationSearchNote search={pronunciationSearch}/>
        <div className={`catalog-workspace ${cardRevealClass(preferences.cardReveal, gridMinimal)}`}>{/* Grid character hints (own `gridHints` switch, apart from lessons and detail cards, which sit outside this provider; disabled on Strokes). */}<LessonHintsProvider enabled={k !== 'Strokes' && preferences.gridHints === true} backLabel={k}><section className="catalog-results" aria-label={`${k} results`} aria-busy={!catalogReady}>{filtered.length > 0 && <StickyPagination key={`sticky-${k}`} label={stickyLabel} current={paged.current} pages={paged.pages} onPageChange={setPage} watchRef={topPaginationRef}/>}{filtered.length > 0 && <CatalogPagination top innerRef={topPaginationRef} {...paginationProps} totalExtra={traditionalTotalExtra} mobileAction={sort === 'random' ? <ReshuffleButton onReshuffle={reshuffle}/> : undefined} />}<DetailLoading loading={sortLoading} variant="grid" gridClassName={`catalog-entry-grid library-list-view${rowClass}`}><div data-bookmark-scope ref={gridFit} onClickCapture={capturePractice} className={`catalog-entry-grid library-list-view${rowClass}${catalogReady ? '' : ' is-loading'}`}>{!catalogReady && <GridCardPlaceholder/>}{paged.entries.map((entry, index) => <Fragment key={entry.matchedReading ? `${entry.id}|${entry.matchedReading}` : entry.id}><PronunciationSearchLabel search={pronunciationSearch} record={entry} previous={paged.entries[index - 1]}/><MemoCatalogTile entry={entry} kind={k} rowList={rowList} selected={selectedBookmarkId === entry.id} onSelect={selectGridTile} revealed={peek.revealed.has(entry.id)} pinyinRevealed={peek.pinyinRevealed.has(entry.id)} onDetails={openGridDetails} rankSource={rankSource}/></Fragment>)}</div></DetailLoading>{!filtered.length && catalogReady && <div className="empty-state"><Search/><h3>No matching records.</h3>{activeFilters && <Button variant="outline" onClick={clearFilters}>Clear filters</Button>}</div>}
          <CatalogPagination {...paginationProps} />
        </section></LessonHintsProvider></div>
        </>}
      </TabsContent>)}
    </Tabs>{selected && <DetailSheet open originFromHistory title={`Details for ${selected.hanzi} ${search.variant ?? ''}`} label={/* Back shows the exact form glyph, never its internal form key (140-1). */ selectedForm?.character ?? selected.hanzi} position={sheetIndex} total={filtered.length} previousLabel={filtered[previousIndex]?.hanzi} nextLabel={filtered[nextIndex]?.hanzi} gridAction={gridShortcut} onClose={showSelectedInGrid} onPrevious={previousIndex >= 0 ? () => stepTo(previousIndex) : undefined} onNext={nextIndex >= 0 ? () => stepTo(nextIndex) : undefined}><DetailLoading loading={detailLoading}><MemoCharacterDetails key={`${selected.id}:${search.variant ?? ''}`} entry={selected} kind={kind} variant={search.variant} rankSource={rankSource} /></DetailLoading></DetailSheet>}
    {selectedBabelStoneId !== null && <DetailSheet open title={`BabelStone component #${selectedBabelStoneId}`} label={`#${selectedBabelStoneId}`} neighbourKind="text" gridAction={graphicalShortcut} position={graphicalSheetIndex} total={isGraphical ? graphicalItems.length : 0} previousLabel={graphicalSheetIndex > 0 ? graphicalItemLabel(graphicalItems[graphicalSheetIndex - 1]) : undefined} nextLabel={graphicalSheetIndex >= 0 && graphicalSheetIndex < graphicalItems.length - 1 ? graphicalItemLabel(graphicalItems[graphicalSheetIndex + 1]) : undefined} onClose={() => { set({ id: '', ...(isGraphical ? { page: graphicalPaged.current } : {}) }, true); focusRecordCard(babelStoneId(selectedBabelStoneId)); }} onPrevious={graphicalSheetIndex > 0 ? () => { const prev = graphicalItems[graphicalSheetIndex - 1]; if (prev) set({ id: prev.detailId }); } : undefined} onNext={graphicalSheetIndex >= 0 && graphicalSheetIndex < graphicalItems.length - 1 ? () => { const next = graphicalItems[graphicalSheetIndex + 1]; if (next) set({ id: next.detailId }); } : undefined}><BabelStoneDetail componentId={selectedBabelStoneId} definition={babelStone.allById[String(selectedBabelStoneId)]} parents={[...(babelStone.parentsById[String(selectedBabelStoneId)] ?? '')]} /></DetailSheet>}
    {selectedUnicodeGlyph && selectedUnicodeItem && <DetailSheet open title={`Unicode graphical component ${selectedUnicodeGlyph} (${selectedUnicodeItem.codePointLabel})`} label={selectedUnicodeGlyph} neighbourKind="text" gridAction={graphicalShortcut} position={graphicalSheetIndex} total={isGraphical ? graphicalItems.length : 0} previousLabel={graphicalSheetIndex > 0 ? graphicalItemLabel(graphicalItems[graphicalSheetIndex - 1]) : undefined} nextLabel={graphicalSheetIndex >= 0 && graphicalSheetIndex < graphicalItems.length - 1 ? graphicalItemLabel(graphicalItems[graphicalSheetIndex + 1]) : undefined} onClose={() => { set({ id: '', ...(isGraphical ? { page: graphicalPaged.current } : {}) }, true); focusRecordCard(selectedUnicodeItem.detailId); }} onPrevious={graphicalSheetIndex > 0 ? () => { const prev = graphicalItems[graphicalSheetIndex - 1]; if (prev) set({ id: prev.detailId }); } : undefined} onNext={graphicalSheetIndex >= 0 && graphicalSheetIndex < graphicalItems.length - 1 ? () => { const next = graphicalItems[graphicalSheetIndex + 1]; if (next) set({ id: next.detailId }); } : undefined}><UnicodeGraphicalDetail item={selectedUnicodeItem} /></DetailSheet>}
  </div>;
}

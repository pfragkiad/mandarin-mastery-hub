import { hanziPronunciationSearch, orderPronunciationMatches } from '@/lib/hanzi-pronunciation-search';
import { PronunciationSearchNote, PronunciationSearchLabel } from './pronunciation-search-label';
import { orderLibrary, orderVocabulary, newShuffleSeed, type LibrarySort as Sort } from '@/lib/library-order';
import { ReshuffleButton, type LibrarySortControl } from './library-sort';
import { DetailSheet } from './detail-sheet';
import { Fragment, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CatalogPagination, StickyPagination } from './catalog-pagination';
import { useLibraryDensity } from './use-library-density';
import { useFooterFitColumns } from './use-footer-fit-columns';
import { Search, Plus, BookOpen, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { FilterSelect } from './filter-select';
import { TopicSelect } from './topic-select';
import { topicSelectionFacets } from '@/lib/topic-selection';
import { FrequencyRangeControl } from './game-controls';
import { parseRankRange, rankRangeLabel } from '@/lib/rank-range';
import { useWorkspace } from './workspace';
import { useLibraryMinimal } from './library-minimal';
import { WordCard, WordDetailContent } from './word-card';
import { ALL_VOCABULARY_LEVELS, collections, filterWords, isSentencePhrasesLoaded, isVocabularyLoaded, loadVocabulary, loadVocabularyBrowseIndex, loadVocabularyRecords, vocabularyRecordsReady, parseSelectedLevels, vocabularyFacetOptions, vocabularyKind, type Word } from '@/lib/mandarin';
import { ALL_IDIOM_BANDS, filterIdioms, loadIdioms, type IdiomDataset } from '@/lib/idioms';
import { WORD_RANK_SOURCES, WORD_USAGE_GROUPS, defaultWordRankSource, filterWordsByRank, loadWordFrequency, parseWordUsageFilter, sortWordsByFrequency, wordFrequencyStore, wordRank, wordRankMaximum, wordUsageGroupLabel, type WordRankSource } from '@/lib/word-frequency';
import { ALL_SUBTOPICS, inSubtopic, subtopicById } from '@/lib/vocabulary-subtopics';
import { matchesPhraseStyle } from '@/lib/data-contract';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { vocabularyPage } from '@/lib/vocabulary-page';
import { guestGridTarget, useRecordGridAction } from './record-grid-action';
import { useGuestView } from './record-kind-switch';
import { useKeyboardPaging } from '@/lib/keyboard-paging';
import { useRecordScroll, focusRecordCard } from '@/lib/selection-scroll';
import { includeSelectedRecord } from '@/lib/record-selection';
import { DetailLoading, useDetailLoading } from './detail-loading';
import { DetailCardPlaceholder, GridCardPlaceholder } from './section-placeholder';
import { DraftFilterForm, PinyinSearchInput } from './filter-form';
import { recordedWordForms } from '@/lib/word-forms';
import { orderBySearchMatch, searchMatchRank, startSearchMode, type SearchMode } from '@/lib/site-search';
import { LibraryTools } from './library-tools';
import { CollectionFilter, collectionFilterLabel, parseCollectionIds, type CollectionChoice } from './saved-filter';
import { DEFAULT_COLLECTION_ID } from '@/lib/collections';
import { cardRevealClass } from './card-reveal-toggle';
import { LessonHintsProvider } from './lesson-hints';
import { useCardPeek } from './card-peek';
import { usePublishSections } from '@/lib/section-switch';
import { useOneLineTitle } from './one-line-title';
import { usePracticeGrid } from './use-practice-grid';
import { vocabularySort } from '@/lib/learning-preferences';
import { groupVocabularyWords, reviewedVocabularySourceCount, vocabularyPrimaryId } from '@/lib/vocabulary-groups';
// Motivational small-caps line shared by Words and Phrases; the per-kind
// provenance note stays in the (i) beside the title.
const vocabularyMotto = 'WORDS BUILT FROM THE CHARACTERS YOU KNOW';
type Filters = { /** Collection filter: comma-separated bookmark collection IDs. */ col?: string | undefined; sort?: Sort | undefined; seed?: number | undefined; q?: string; collection?: string; subtopic?: string; level?: string; status?: string | undefined; py?: 'pinyin' | 'exact' | 'english' | undefined; pos?: string; style?: string; band?: string; /** '1' widens the rank band to rank 1..band end ("include lower ranks"). */ bandUpTo?: '1' | undefined; /** Words tab: the Rank filter's own source (absent = follows `freq`). */ rank?: WordRankSource | undefined; /** Words tab: source of the Frequency order and the cards' rank label (absent = Preferences default). */ freq?: WordRankSource | undefined };
/** Route callbacks own applied filters and selection; local state only owns the add-entry dialog. */
// Adding words is hidden: without storage or accounts, additions would vanish on reload.
// The dialog and session-only addWord stay in place so it can return when storage exists.
const ADD_WORD_ENABLED = false;
const EMPTY_IDIOM_CLASSES: IdiomDataset['rankClasses'] = [];

/** Memoised grid card wrapper: keeps per-card callbacks stable so hide-mode switches
 * and unrelated page updates never re-render unchanged Vocabulary cards. */
const MemoWordCard = memo(function GridWordCard({ word, rowList, rankSource, initiallyOpen, open, revealed, pinyinRevealed, onReveal, onClose, onOpenDetails }: { word: Word; rowList: boolean; rankSource: WordRankSource | undefined; initiallyOpen: boolean; open: boolean | undefined; revealed: boolean; pinyinRevealed: boolean; onReveal: ((id: string, onPinyinReveal?: () => void) => void) | undefined; onClose: (() => void) | undefined; onOpenDetails: ((id: string) => void) | undefined }) {
  return <WordCard word={word} rowList={rowList} rankSource={rankSource} initiallyOpen={initiallyOpen} revealed={revealed} pinyinRevealed={pinyinRevealed} {...(onReveal && onClose && onOpenDetails ? { open: Boolean(open), onOpenChange: (next, onPinyinReveal) => { if (next) onReveal(word.id, onPinyinReveal); else onClose(); }, onDetails: () => onOpenDetails(word.id) } : {})}/>;
});

export function VocabularyPage({ initialQuery = '', initialWordId: requestedWordId = '', revealId: requestedRevealId = '', tab, page, sort, seed = 1, collection = 'All collections', subtopic = ALL_SUBTOPICS, level = 'All levels', status: legacyStatus = 'All words', col = undefined, py = undefined, pos = 'All types', style = 'All styles', band = ALL_IDIOM_BANDS, bandUpTo = undefined, rank = undefined, freq = undefined, onWordOpen, onPageChange, onFiltersChange }: { revealId?: string; initialQuery?: string; initialWordId?: string; sort?: Sort | undefined; seed?: number | undefined; tab?: 'word' | 'idiom' | 'phrase'; page?: number; collection?: string; subtopic?: string; level?: string; status?: string | undefined; col?: string | undefined; py?: 'pinyin' | 'exact' | 'english' | undefined; pos?: string; style?: string; band?: string; bandUpTo?: '1' | undefined; rank?: WordRankSource | undefined; freq?: WordRankSource | undefined; onWordOpen?: (id: string | null, page?: number) => void; onPageChange?: (page: number) => void; onFiltersChange?: (filters: Filters, replace?: boolean) => void } = {}) {
  const initialWordId = vocabularyPrimaryId(requestedWordId);
  const revealId = vocabularyPrimaryId(requestedRevealId);
  const [listChoice, setListChoice] = useState(false);
  // List is a layout choice, not a wide-screen mode: once chosen it stays a list at every width.
  const rowList = listChoice;
  const rowClass = rowList ? ' record-row-grid' : '';
  const wantedLevels = !initialWordId && tab !== 'phrase' && level !== 'All levels' ? parseSelectedLevels(level) : undefined;
  const wantedKey = wantedLevels?.join(',') ?? '';
  const compactBrowse = tab !== 'phrase' && tab !== 'idiom' && !initialWordId.startsWith('sentence-') && !initialWordId.startsWith('idiom-');
  const { items: rawItems, bookmarkCollections, addWord, preferences, ensureVocabulary, ensureVocabularyBrowse, ensureVocabularyRecords, ensureSentencePhrases, ensureWordFrequency, wordFrequencyVersion, vocabularySummary, catalogVersion } = useWorkspace();
  const items = useMemo(() => groupVocabularyWords(rawItems), [rawItems]);
  const gridMinimal = useLibraryMinimal(preferences.gridMinimal);
  // Wait for the requested level pool and frequency sidecar before mounting cards:
  // seed/partial records otherwise briefly display HSK order before frequency arrives.
  const [loadedPool, setLoadedPool] = useState<string | null>(null);
  const [gridError, setGridError] = useState(false);
  const [frequencyError, setFrequencyError] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setGridError(false);
    (compactBrowse ? loadVocabularyBrowseIndex() : loadVocabulary(wantedLevels)).then(() => { if (!cancelled) setLoadedPool(wantedKey); })
      .catch(() => { if (!cancelled) setGridError(true); });
    return () => { cancelled = true; };
  }, [wantedKey, compactBrowse]);
  useEffect(() => {
    if (compactBrowse) ensureVocabularyBrowse?.(); else ensureVocabulary?.(wantedLevels);
  }, [compactBrowse, ensureVocabularyBrowse, ensureVocabulary, wantedKey]);
  useEffect(() => {
    if (tab === 'phrase' || initialWordId.startsWith('sentence-')) ensureSentencePhrases?.();
  }, [tab, initialWordId, ensureSentencePhrases]);
  useEffect(() => {
    if (tab === 'phrase' || tab === 'idiom') return;
    let cancelled = false;
    ensureWordFrequency?.();
    loadWordFrequency().catch(() => { if (!cancelled) setFrequencyError(true); });
    return () => { cancelled = true; };
  }, [tab, ensureWordFrequency]);
  const detailLoading = useDetailLoading();
  // Keep sort feedback independent of the full vocabulary render until navigation settles.
  const sortLoading = useDetailLoading();
  const query = initialQuery;
  const [idiomsState, setIdiomsState] = useState<{ dataset: IdiomDataset; words: typeof items } | null>(null);
  const [idiomsError, setIdiomsError] = useState<string | null>(null);
  const isIdiomId = initialWordId.startsWith('idiom-');
  const defaultWordSource = defaultWordRankSource(preferences.wordRankSource);
  // Two independent sources: `wordRankSource` (URL `freq`) orders the Frequency sort and names
  // the rank on every card; `filterWordSource` (URL `rank`) only decides which words pass the
  // Rank filter. Until the filter picks its own source it follows the shown one.
  const wordRankSource: WordRankSource = freq ?? defaultWordSource;
  const filterWordSource: WordRankSource = rank ?? wordRankSource;
  // Collection filter: the ticked bookmark collections (older links' "Saved words" status
  // means Default). Collections can mix kinds; each tab keeps only its own records.
  const collectionKey = col ?? (legacyStatus === 'Saved words' ? DEFAULT_COLLECTION_ID : '');
  const collectionIds = useMemo(() => parseCollectionIds(collectionKey), [collectionKey]);
  const status = collectionIds.length ? 'Saved words' : 'All words';
  const saved = useMemo(() => [...new Set(bookmarkCollections.filter(c => collectionIds.includes(c.id)).flatMap(c => c.itemIds.map(vocabularyPrimaryId)))], [bookmarkCollections, collectionIds]);
  const appliedFilters = { q: query, collection, subtopic, level, pos, py, style, band, bandUpTo, rank: rank !== wordRankSource ? rank : undefined, col: collectionKey || undefined };
  const activeFilters = Boolean(collectionIds.length || collection !== 'All collections' || subtopic !== ALL_SUBTOPICS || level !== 'All levels' || pos !== 'All types' || style !== 'All styles' || band !== ALL_IDIOM_BANDS || status !== 'All words');
  const [adding, setAdding] = useState(false);
  // Keep the shared single-card skeleton through hydration and lazy data loading.
  const [gridReady, setGridReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setGridReady(true), 0);
    return () => clearTimeout(timer);
  }, []);
  const linkedWord = isIdiomId ? idiomsState?.words.find(w => w.id === initialWordId) : items.find(w => w.id === initialWordId);
  // Exact links determine their own Words/Idioms/Phrases tab via explicit entry metadata,
  // never by glyph count. With no link, leave the reference window closed.
  const kind = isIdiomId ? 'idiom' : linkedWord ? vocabularyKind(linkedWord) : tab === 'phrase' ? 'phrase' : tab === 'idiom' ? 'idiom' : 'word';
  // Lazily fetch public/data/idioms.json only when the Idioms tab or an idiom link is opened.
  useEffect(() => {
    if (kind !== 'idiom' || idiomsState) return;
    let cancelled = false;
    loadIdioms()
      .then(data => { if (!cancelled) { setIdiomsState(data); setIdiomsError(null); } })
      .catch(err => { if (!cancelled) setIdiomsError(err instanceof Error ? err.message : 'Could not load idioms'); });
    return () => { cancelled = true; };
  }, [kind, idiomsState]);
  const kindItems = useMemo(() => kind === 'idiom' ? (idiomsState?.words ?? []) : items.filter(w => vocabularyKind(w) === kind), [items, idiomsState, kind]);
  // Phrases only: the recorded sentence style (Conversational/Written/Unclassified) narrows the pool before every other filter.
  const categoryItems = useMemo(() => kind === 'phrase' && style !== 'All styles' ? kindItems.filter(w => matchesPhraseStyle(w.entry, style)) : kindItems, [kindItems, kind, style]);
  const facetStyle = kind === 'phrase' ? style : 'All styles';
  const label = kind === 'phrase' ? 'phrases' : kind === 'idiom' ? 'idioms' : 'words';
  // The Words/Idioms/Phrases switch lives in the header (section-picker.tsx); hand it the
  // shown tab (a linked phrase/idiom may open without `tab` in the URL) and all counts.
  const kindCounts = useMemo(() => ({
    word: { count: isVocabularyLoaded() ? items.filter(w => vocabularyKind(w) === 'word').length : (vocabularySummary ? vocabularySummary.wordCount - reviewedVocabularySourceCount : items.filter(w => vocabularyKind(w) === 'word').length) },
    idiom: { count: idiomsState?.dataset.total ?? 8519 },
    phrase: { count: isSentencePhrasesLoaded() ? items.filter(w => vocabularyKind(w) === 'phrase').length : (vocabularySummary?.phraseCount ?? items.filter(w => vocabularyKind(w) === 'phrase').length) },
  }), [items, idiomsState, vocabularySummary]);
  usePublishSections('vocabulary', kindCounts, { active: kind });
  // The title must stay on one line at every width; the hook lowers its font size as needed.
  const titleRef = useRef<HTMLHeadingElement>(null);
  useOneLineTitle(titleRef, label);
  // Facet base: this tab's records under the applied search and All/Saved
  // choice, before any dropdown (style included). The dropdowns then narrow
  // each other from the form's current (draft) picks, so e.g. choosing a level
  // leaves only the styles and types recorded at that level.
  const idiomRankClasses = idiomsState?.dataset.rankClasses ?? EMPTY_IDIOM_CLASSES;
  const idiomMaxRank = useMemo(() => kind === 'idiom' ? Math.max(0, ...kindItems.map(word => word.idiomMeta?.rank ?? 0)) : 0, [kind, kindItems]);
  const searchMode: SearchMode = startSearchMode(query, py);
  const facetBase = useMemo(() => kind === 'idiom' ? [] : filterWords(kindItems, query, 'All collections', 'All levels', status, saved, (py === 'pinyin' || py === 'exact'), 'All types', py === 'exact', searchMode), [kind, kindItems, query, status, saved, py, searchMode]);
  const appliedWordRank = kind === 'word' ? parseWordUsageFilter(band === ALL_IDIOM_BANDS ? '' : band) : undefined;
  // Memoised so display-only changes (hide/blur modes, per-card reveals) reuse the filtered
  // and sorted list without rescanning or re-sorting the vocabulary.
  const unordered = useMemo(() => kind === 'idiom'
    ? includeSelectedRecord(kindItems, filterIdioms(kindItems, idiomRankClasses, query, band, status, saved, (py === 'pinyin' || py === 'exact'), py === 'exact', bandUpTo === '1', collection, subtopic, searchMode), initialWordId)
    : includeSelectedRecord(categoryItems, filterWordsByRank(filterWords(categoryItems, query, collection, level, status, saved, (py === 'pinyin' || py === 'exact'), pos, py === 'exact', searchMode).filter(w => inSubtopic(w, subtopic)), filterWordSource, appliedWordRank, bandUpTo === '1'), initialWordId),
    [kind, kindItems, idiomRankClasses, query, band, status, saved, py, searchMode, bandUpTo, collection, subtopic, initialWordId, categoryItems, level, pos, filterWordSource, appliedWordRank, wordFrequencyVersion]);
  // Words: empirical word frequency is the default ('rank'), with HSK index ('hsk') beside it.
  // Phrases keep HSK index as 'rank' (no empirical phrase frequency); Idioms keep THUOCL rank.
  const wordSort = vocabularySort(sort, preferences.wordSort, kind);
  const pronunciationSearch = useMemo(() => hanziPronunciationSearch(query, searchMode === 'pinyin' || searchMode === 'exact', kindItems), [query, searchMode, kindItems, catalogVersion]);
  // Exact matches lead, and Auto lists reading matches before meaning matches; the chosen sort orders each group.
  const filtered = useMemo(() => {
    const byMatch = (list: Word[]) => orderBySearchMatch(list, query, word => { const sources = [word, ...(word.groupedSources ?? [])]; return searchMatchRank(searchMode, query, recordedWordForms(word), sources.map(source => source.pinyin), sources.map(source => source.meaning)); });
    if (kind === 'idiom') return byMatch(orderPronunciationMatches(orderLibrary(unordered, wordSort, seed), pronunciationSearch));
    if (kind === 'word' && wordSort === 'rank') return byMatch(orderPronunciationMatches(sortWordsByFrequency(orderVocabulary(unordered, 'rank', seed), wordRankSource), pronunciationSearch));
    return byMatch(orderPronunciationMatches(orderVocabulary(unordered, wordSort === 'hsk' ? 'rank' : wordSort, seed), pronunciationSearch));
  }, [kind, unordered, wordSort, seed, wordRankSource, wordFrequencyVersion, pronunciationSearch, query, searchMode]);
  // Subtopic dropdown wherever this tab's records carry subtopics (Words, Idioms, and derived Phrases).
  const appliedSubtopic = subtopicById(subtopic);
  // Keep a directly linked entry reachable even when old browsing filters would
  // exclude it; pagination uses that same pool for reference-window navigation.
  const density = useLibraryDensity(() => onPageChange?.(1));
  const paged = useMemo(() => vocabularyPage(filtered, kind, page, initialWordId || revealId, density.size), [filtered, kind, page, initialWordId, revealId, density.size]);
  const requiredRecordIds = [...new Set([...paged.entries.map(word => word.id), ...(linkedWord ? [linkedWord.id] : [])])];
  const requiredRecordKey = requiredRecordIds.join('|');
  const [, recordsArrived] = useState(0);
  const recordsReady = !compactBrowse || vocabularyRecordsReady(requiredRecordIds);
  useEffect(() => {
    if (!compactBrowse || loadedPool !== wantedKey || (!wordFrequencyStore.loaded && !frequencyError) || vocabularyRecordsReady(requiredRecordIds)) return;
    let cancelled = false;
    ensureVocabularyRecords?.(requiredRecordIds);
    loadVocabularyRecords(requiredRecordIds).then(() => { if (!cancelled) recordsArrived(version => version + 1); })
      .catch(() => { if (!cancelled) setGridError(true); });
    return () => { cancelled = true; };
  }, [compactBrowse, requiredRecordKey, ensureVocabularyRecords, loadedPool, wantedKey, wordFrequencyVersion, frequencyError]);
  // `show` (from another page's grid shortcut, e.g. Practice opened from Flashcards): page to
  // that exact card and focus it, then fold the request into a plain page so details never open.
  useEffect(() => {
    if (!revealId || !filtered.some(w => w.id === revealId)) return;
    focusRecordCard(revealId);
    onPageChange?.(paged.current);
  }, [revealId, filtered.length]);
  const capturePractice = usePracticeGrid(() => filtered.map(w => ({ id: w.id, hanzi: w.hanzi })), paged.size);
  const paginationProps = {
    total: filtered.length, current: paged.current, pages: paged.pages,
    range: filtered.length ? `${(paged.current - 1) * paged.size + 1}–${Math.min(paged.current * paged.size, filtered.length)}` : '0',
    perPage: density.size, onPerPageChange: density.onPerPageChange,
    onPageChange: onPageChange ?? (() => undefined),
  };
  // One URL-backed sort contract feeds the desktop dropdown, mobile View sheet and pager action.
  const reshuffle = () => { void sortLoading.run('', () => onFiltersChange?.({ sort: 'random', seed: newShuffleSeed(seed) })); };
  const sortControl: LibrarySortControl = {
    value: wordSort,
    words: kind !== 'idiom',
    wordFrequency: kind === 'word',
    onChange: next => { if (next === wordSort && next !== 'random') return; void sortLoading.run('', () => onFiltersChange?.({ sort: kind === 'word' ? next : next === 'rank' ? undefined : next, seed: next === 'random' ? newShuffleSeed(seed) : undefined })); },
    onReshuffle: reshuffle,
    onApply: (next, nextSource, shuffle) => {
      const source = defaultWordRankSource(nextSource ?? wordRankSource);
      void sortLoading.run('', () => onFiltersChange?.({ sort: kind === 'word' ? next : next === 'rank' ? undefined : next, seed: next === 'random' ? (shuffle || next !== wordSort ? newShuffleSeed(seed) : seed) : undefined,
        ...(kind === 'word' && source !== wordRankSource ? { freq: source === defaultWordSource ? undefined : source, ...(appliedWordRank && !rank ? { rank: wordRankSource } : {}) } : {}) }));
    },
    // Words only: the source that names each card's rank and orders the Frequency sort (absent
    // = Preferences default). An applied rank filter still following the shown source is pinned
    // to it first, so changing what the cards show never changes which words the filter kept.
    ...(kind === 'word' ? { frequencySource: { value: wordRankSource, sources: WORD_RANK_SOURCES, onChange: (next: string, alsoSort: boolean) => {
      const source = defaultWordRankSource(next);
      if (source === wordRankSource && (!alsoSort || wordSort === 'rank')) return;
      void sortLoading.run('', () => onFiltersChange?.({ freq: source === defaultWordSource ? undefined : source, ...(appliedWordRank && !rank ? { rank: wordRankSource } : {}), ...(alsoSort ? { sort: 'rank' as const, seed: undefined } : {}) }));
    } } } : {}),
  };
  // Shared hide-mode cycle, with pinyin first in modes 2/4; reset on tab/page/filter change.
  const peek = useCardPeek(preferences.cardReveal, `${kind}|${paged.current}|${filtered.length}|${status}|${JSON.stringify(appliedFilters)}|${wordSort}|${seed}|${wordRankSource}`, preferences.rememberCardReveals, preferences.cardAudioOnReveal !== false);
  // Stable grid card callbacks: hide-mode switches and per-card peeks must not defeat MemoWordCard.
  const gridActions = useRef({ reveal: peek.reveal, onWordOpen, detailLoading, currentPage: paged.current });
  useLayoutEffect(() => { gridActions.current = { reveal: peek.reveal, onWordOpen, detailLoading, currentPage: paged.current }; });
  const revealGridCard = useCallback((id: string, onPinyinReveal?: () => void) => gridActions.current.reveal(id, onPinyinReveal), []);
  const closeGridCard = useCallback(() => gridActions.current.onWordOpen?.(null, gridActions.current.currentPage), []);
  const openGridCardDetails = useCallback((id: string) => { const { detailLoading: loader, onWordOpen: openWord, currentPage } = gridActions.current; if (openWord) void loader.run(id, () => openWord(id, currentPage)); }, []);
  // An absent selection is an empty string, not undefined; block paging only
  // while the same conditions below actually render the floating reference.
  const detailOpen = Boolean(onWordOpen && linkedWord);
  const pagingFeedback = useKeyboardPaging({ current: paged.current, pages: paged.pages, onPageChange: onPageChange ?? (() => undefined), disabled: detailOpen });
  const selectedWord = linkedWord;
  useRecordScroll(selectedWord?.id ?? '', items.length > 0);
  // The shared grid shortcut reveals this exact word, phrase or idiom card in its own grid.
  const gridView = useGuestView(linkedWord?.hanzi ?? '', { word: linkedWord?.id ?? '' }, Boolean(onWordOpen && linkedWord));
  const gridShortcut = useRecordGridAction(guestGridTarget(gridView) ?? (onWordOpen && linkedWord ? { title: linkedWord.hanzi, library: kind === 'phrase' ? 'Phrases' : kind === 'idiom' ? 'Idioms' : 'Words', recordId: linkedWord.id, reveal: () => onWordOpen(null, paged.current) } : undefined));
  const topPaginationRef = useRef<HTMLDivElement>(null);
  // Fewer cards per row rather than wrapped Details/Trace/Recall buttons (use-footer-fit-columns.ts).
  const gridRef = useRef<HTMLDivElement>(null);
  const resultsReady = gridReady && (kind === 'idiom'
    ? Boolean(idiomsState) || Boolean(idiomsError)
    : gridError || (loadedPool === wantedKey && (kind !== 'phrase' || isSentencePhrasesLoaded())
      && recordsReady && (kind !== 'word' || wordFrequencyStore.loaded || frequencyError)));
  // The returned callback goes on the grid's ref, so the column rule follows the mounted grid.
  // Hide modes preserve card geometry, so they must not restart column fitting.
  const gridFit = useFooterFitColumns(gridRef, [preferences.font, gridMinimal, kind, resultsReady, filtered.length > 0, rowList]);
  const lastPageRef = useRef<number | null>(null);
  useEffect(() => {
    const previous = lastPageRef.current;
    lastPageRef.current = page ?? 1;
    if (previous === null || previous === (page ?? 1) || initialWordId) return;
    topPaginationRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [page, initialWordId]);
  // Collection filter choices: every bookmark collection with the number of its cards on this tab.
  const collectionChoices: CollectionChoice[] = useMemo(() => bookmarkCollections.map(c => {
    const ids = new Set(c.itemIds);
    return { id: c.id, name: c.name, count: categoryItems.filter(w => ids.has(w.id)).length };
  }), [bookmarkCollections, categoryItems]);
  const collectionField = (value: string | undefined, patch: (next: { col: string | undefined }) => void) => <CollectionFilter collections={collectionChoices} value={parseCollectionIds(value)} onChange={ids => patch({ col: ids.join(',') || undefined })}/>;
  // Games read one collection; only Default can be handed over as "saved".
  const playSaved = collectionIds.includes(DEFAULT_COLLECTION_ID) ? { saved: true } : {};
  const reset = () => { const empty = { q: query, collection: 'All collections', subtopic: ALL_SUBTOPICS, level: 'All levels', py, pos: 'All types', style: 'All styles', band: ALL_IDIOM_BANDS, bandUpTo: undefined, rank: appliedFilters.rank, col: undefined }; onFiltersChange?.({ ...empty, status: undefined }); return empty; };
  const appliedBand = idiomRankClasses.find(c => c.id === band);
  const appliedWordGroup = kind === 'word' && appliedWordRank ? WORD_USAGE_GROUPS.find(g => g.value === appliedWordRank) : undefined;
  const appliedCustomBand = parseRankRange(band);
  const bandRangeLabel = (c: { from: number; to: number }) => `Rank ${c.from.toLocaleString('en-US')}–${c.to.toLocaleString('en-US')}`;
  const gridKindClass = kind === 'idiom' ? 'vocab-phrase-grid' : `vocab-${kind}-grid`;
  return <div className="page-enter library-page record-library-page">{pagingFeedback}<div className="page-heading library-heading"><div><div className="eyebrow library-eyebrow">{vocabularyMotto}</div><h1 ref={titleRef}>Get to know the {label}.</h1></div>{/* Decorative title mark, as on Glyphs (汉字): each section's own name. */}<span className="heading-hanzi" lang="zh-CN" aria-hidden="true">{kind === 'phrase' ? <>句子<span>jù zi</span></> : kind === 'idiom' ? <>成语<span>chéng yǔ</span></> : <>词语<span>cí yǔ</span></>}</span>{ADD_WORD_ENABLED && <Button onClick={() => setAdding(true)}><Plus/>Add word</Button>}</div>
    <Tabs className="catalog-tabs vocabulary-tabs" value={kind}>
    {/* This is a layout container, not a focus target; controls inside retain their own focus. */}
    <TabsContent value={kind} tabIndex={undefined}>
    <DraftFilterForm historyScope={`vocabulary-${kind}`} showCount={false} searchKey="q" searchModeKey="py" grouped applied={appliedFilters} active={activeFilters} count={filtered.length} resetLabel="Reset" onApply={draft => onFiltersChange?.({ ...draft, status: undefined })} onClear={reset} chips={[...(collectionIds.length ? [{ label: `Collection: ${collectionFilterLabel(collectionChoices, collectionIds)}`, clear: { col: undefined } }] : []), ...(kind === 'idiom' && band !== ALL_IDIOM_BANDS ? [{ label: appliedCustomBand ? `Rank ${rankRangeLabel(appliedCustomBand)}` : appliedBand ? (bandUpTo === '1' ? bandRangeLabel({ from: 1, to: appliedBand.to }) : bandRangeLabel(appliedBand)) : band, clear: { band: ALL_IDIOM_BANDS, bandUpTo: undefined } }] : []), ...(kind === 'word' && appliedWordRank ? [{ label: appliedCustomBand ? `Rank ${rankRangeLabel(appliedCustomBand)}` : appliedWordGroup ? (bandUpTo === '1' && Number.isFinite(appliedWordGroup.max) ? `Rank 1–${appliedWordGroup.max.toLocaleString('en-US')}` : appliedWordGroup.label) : appliedWordRank, clear: { band: ALL_IDIOM_BANDS, bandUpTo: undefined } }] : []), ...(collection !== 'All collections' ? [{ label: collection, clear: { collection: 'All collections', subtopic: ALL_SUBTOPICS } }] : []), ...(subtopic !== ALL_SUBTOPICS ? [{ label: appliedSubtopic?.label ?? subtopic, clear: { subtopic: ALL_SUBTOPICS } }] : []), ...(kind !== 'idiom' && level !== 'All levels' ? [{ label: level, clear: { level: 'All levels' } }] : []), ...(kind !== 'idiom' && pos !== 'All types' ? [{ label: pos, clear: { pos: 'All types' } }] : []), ...(kind === 'phrase' && style !== 'All styles' ? [{ label: style, clear: { style: 'All styles' } }] : [])]} filterFields={({ draft, patch }) => {
      if (kind === 'idiom') {
        const draftTopic = draft.collection || 'All collections';
        const draftSubtopic = draft.subtopic || ALL_SUBTOPICS;
        const idiomPool = filterIdioms(kindItems, idiomRankClasses, query, draft.band || ALL_IDIOM_BANDS, status, saved, (py === 'pinyin' || py === 'exact'), py === 'exact', draft.bandUpTo === '1', 'All collections', ALL_SUBTOPICS, searchMode);
        const topicFacets = topicSelectionFacets(idiomPool, collection, subtopic);
        return <>
          {collectionField(draft.col, patch)}
          <span className="filter-field-row"><FrequencyRangeControl labelled={false} scale="idiom" value={draft.band === ALL_IDIOM_BANDS ? '' : (draft.band ?? '')} upTo={draft.bandUpTo === '1'} allowUnranked={false}
            groups={idiomRankClasses.map(c => ({ value: c.id, min: c.from, max: c.to, label: `${bandRangeLabel(c)} · ${c.cumulativePct.toFixed(1)}%` }))}
            maxRank={idiomMaxRank}
            onChange={(nextBand, upTo) => patch({ band: nextBand || ALL_IDIOM_BANDS, bandUpTo: upTo ? '1' : undefined })}/></span>
          <TopicSelect topics={topicFacets.collections} subtopics={topicFacets.subtopics} collection={draftTopic} subtopic={draftSubtopic} onChange={patch}/>
        </>;
      }
      // Other dropdowns retain their own-facet convention. The combined Topic menu
      // instead shows classifications on the applied topic/subtopic pool until Apply.
      const draftTopic = draft.collection || 'All collections';
      const draftSubtopic = draft.subtopic || ALL_SUBTOPICS;
      // Rank narrows every other dropdown using the same exact-source pool as results.
      // Each dropdown still excludes its own pick, preserving the shared facet convention.
      const draftRank = kind === 'word' ? parseWordUsageFilter(draft.band === ALL_IDIOM_BANDS ? '' : draft.band) : undefined;
      const rankedFacetBase = filterWordsByRank(facetBase, draft.rank ?? wordRankSource, draftRank, draft.bandUpTo === '1');
      const facets = vocabularyFacetOptions(rankedFacetBase.filter(w => inSubtopic(w, draftSubtopic)), { collection: draftTopic, level: draft.level || 'All levels', pos: draft.pos || 'All types', style: kind === 'phrase' ? draft.style || facetStyle : 'All styles' });
      const topicFacets = topicSelectionFacets(filterWords(rankedFacetBase, '', 'All collections', draft.level || 'All levels', 'All words', [], false, draft.pos || 'All types').filter(w => matchesPhraseStyle(w.entry, kind === 'phrase' ? draft.style || facetStyle : 'All styles')), collection, subtopic);
      return <>
      {collectionField(draft.col, patch)}
      {kind === 'word' && (() => {
        const draftWordSource: WordRankSource = draft.rank ?? wordRankSource;
        const wordUnrankedCount = wordFrequencyStore.loaded ? categoryItems.filter(w => wordRank(w, draftWordSource) === null).length : 0;
        return <span className="filter-field-row"><FrequencyRangeControl labelled={false}
          source={{ value: draftWordSource, defaultValue: wordRankSource, sources: WORD_RANK_SOURCES, onChange: next => patch({ rank: next === wordRankSource ? undefined : next }) }}
          value={parseWordUsageFilter(draft.band === ALL_IDIOM_BANDS ? '' : draft.band) ?? ''}
          upTo={draft.bandUpTo === '1'}
          groups={WORD_USAGE_GROUPS.map(group => ({ ...group, label: group.value === 'unranked' && wordFrequencyStore.loaded ? `Unranked · ${wordUnrankedCount.toLocaleString('en-US')}` : wordUsageGroupLabel(group, draftWordSource) }))}
          maxRank={wordRankMaximum(draftWordSource)}
          onChange={(nextBand, upTo) => patch({ band: nextBand || ALL_IDIOM_BANDS, bandUpTo: upTo ? '1' : undefined })}/></span>;
      })()}
      <TopicSelect topics={topicFacets.collections} subtopics={topicFacets.subtopics} collection={draftTopic} subtopic={draftSubtopic} onChange={patch}/>
      <FilterSelect ariaLabel="HSK level" value={draft.level || 'All levels'} onValueChange={level => patch({ level })} items={[{ value: 'All levels', label: 'All levels' }, ...(isVocabularyLoaded() || (draftRank && wordFrequencyStore.loaded) ? facets.levels : ALL_VOCABULARY_LEVELS).map(l => ({ value: l, label: l }))]} />
      <FilterSelect ariaLabel="Part of speech" value={draft.pos || 'All types'} onValueChange={pos => patch({ pos })} items={[{ value: 'All types', label: 'All types' }, ...facets.pos.map(p => ({ value: p, label: p }))]} />
      {kind === 'phrase' && <FilterSelect ariaLabel="Sentence style" value={draft.style || 'All styles'} onValueChange={style => patch({ style })} items={[{ value: 'All styles', label: 'All styles' }, ...facets.styles.map(s => ({ value: s, label: s }))]} />}
    </>; }}>{({ draft, patch }) => <>
      <PinyinSearchInput value={draft.q} onChange={q => patch({ q })} py={draft.py} onPyChange={py => patch({ py })} ariaLabel="Search vocabulary" placeholder="Search Chinese, pinyin, or meaning…"/>
    </>}</DraftFilterForm>
    <LibraryTools layout={{ list: listChoice, onChange: setListChoice }} sort={sortControl} flashcards={kind === 'idiom' ? { category: 'Idioms', ...playSaved, ...(collection !== 'All collections' ? { collection } : {}), ...(subtopic !== ALL_SUBTOPICS ? { subtopic } : {}), ...(band !== ALL_IDIOM_BANDS ? { usage: band } : {}), ...(band !== ALL_IDIOM_BANDS && bandUpTo === '1' ? { usageUpTo: '1' as const } : {}) } : { category: kind === 'phrase' ? 'Phrases' : 'Words', ...playSaved, ...(collection !== 'All collections' ? { collection } : {}), ...(subtopic !== ALL_SUBTOPICS ? { subtopic } : {}), ...(level !== 'All levels' ? { level } : {}), ...(pos !== 'All types' ? { pos } : {}), ...(kind === 'word' && appliedWordRank ? { usage: appliedWordRank, ...(bandUpTo === '1' ? { usageUpTo: '1' as const } : {}) } : {}), ...(kind === 'word' && appliedWordRank ? { rank: filterWordSource } : {}), ...(kind === 'phrase' && style && style !== 'All styles' ? { style } : {}) }} drawing={kind === 'word' ? { kind: 'Words', ...playSaved, ...(collection !== 'All collections' ? { collection } : {}), ...(level !== 'All levels' ? { level } : {}), ...(pos !== 'All types' ? { pos } : {}), ...(appliedWordRank ? { usage: appliedWordRank, ...(bandUpTo === '1' ? { usageUpTo: '1' as const, rank: filterWordSource } : { rank: filterWordSource }) } : {}) } : undefined}/>
    <PronunciationSearchNote search={pronunciationSearch}/>
    <div className={`vocabulary-workspace ${cardRevealClass(preferences.cardReveal, gridMinimal)}`}>{/* Grid character hints (own `gridHints` switch, apart from lessons and detail cards, which sit outside this provider). */}<LessonHintsProvider enabled={preferences.gridHints === true} backLabel={label}><section className="catalog-results" aria-label={`${label} results`} aria-busy={!resultsReady}>
      {!resultsReady ? <div ref={gridFit} className={`word-grid vocab-grid ${gridKindClass} list-view library-list-view${rowClass} is-loading`}><GridCardPlaceholder/></div>
      : kind !== 'idiom' && gridError ? <div className="empty-state"><BookOpen size={32}/><h3>Could not load {label}.</h3><p>Please try opening Vocabulary again.</p></div>
      : kind === 'idiom' && idiomsError ? <div className="empty-state"><BookOpen size={32}/><h3>Could not load idioms.</h3><p>{idiomsError}</p></div>
      : filtered.length ? <>
      <StickyPagination key={`sticky-${kind}`} label={`Page ${paged.current} / ${paged.pages}`} current={paged.current} pages={paged.pages} onPageChange={onPageChange ?? (() => undefined)} watchRef={topPaginationRef}/>
      <CatalogPagination top innerRef={topPaginationRef} {...paginationProps} mobileAction={wordSort === 'random' ? <ReshuffleButton onReshuffle={reshuffle}/> : undefined} />
      <DetailLoading loading={sortLoading} variant="grid" gridClassName={`word-grid vocab-grid ${gridKindClass} list-view library-list-view${rowClass}`}><div data-bookmark-scope ref={gridFit} onClickCapture={capturePractice} className={`word-grid vocab-grid ${gridKindClass} list-view library-list-view${rowClass}`}>{paged.entries.map((w, index) => <Fragment key={w.id}><PronunciationSearchLabel search={pronunciationSearch} record={w} previous={paged.entries[index - 1]}/><MemoWordCard word={w} rowList={rowList} key={w.id} rankSource={kind === 'word' ? wordRankSource : undefined} initiallyOpen={w.id === initialWordId} open={onWordOpen ? w.id === selectedWord?.id : undefined} revealed={peek.revealed.has(w.id)} pinyinRevealed={peek.pinyinRevealed.has(w.id)} onReveal={onWordOpen ? revealGridCard : undefined} onClose={onWordOpen ? closeGridCard : undefined} onOpenDetails={onWordOpen ? openGridCardDetails : undefined}/></Fragment>)}</div></DetailLoading>
      <CatalogPagination {...paginationProps} />
    </> : <div className="empty-state"><BookOpen size={32}/><h3>{status === 'Saved words' ? 'A place for your favorite words.' : `No ${label} found.`}</h3><p>{status === 'Saved words' ? 'Your bookmarked vocabulary will be right here.' : 'Try another meaning, Chinese character, or pinyin.'}</p>{activeFilters && <Button variant="outline" onClick={reset}>Clear filters</Button>}</div>}
    </section></LessonHintsProvider></div>{onWordOpen && linkedWord && (() => { const index = filtered.findIndex(w => w.id === linkedWord.id); const step = (i: number) => { const target = filtered[i]; if (target) void detailLoading.run(target.id, () => onWordOpen(target.id, Math.floor(i / paged.size) + 1)); }; return <DetailSheet open originFromHistory title={`Details for ${linkedWord.hanzi}`} label={linkedWord.hanzi} position={index} total={filtered.length} previousLabel={kind !== 'phrase' && index > 0 ? filtered[index - 1]?.hanzi : undefined} nextLabel={kind !== 'phrase' && index >= 0 ? filtered[index + 1]?.hanzi : undefined} gridAction={gridShortcut} onClose={() => { onWordOpen(null, paged.current); focusRecordCard(linkedWord.id); }} onPrevious={index > 0 ? () => step(index - 1) : undefined} onNext={index >= 0 && index < filtered.length - 1 ? () => step(index + 1) : undefined}><DetailLoading loading={detailLoading}><section className="catalog-detail word-detail-panel">{linkedWord.browseOnly ? <DetailCardPlaceholder/> : <WordDetailContent key={linkedWord.id} word={linkedWord} rankSource={kind === 'word' ? wordRankSource : undefined}/>}</section></DetailLoading></DetailSheet>; })()}
    </TabsContent></Tabs>
    <Dialog open={adding} onOpenChange={setAdding}><DialogContent><DialogTitle className="font-display text-2xl">A new word to know.</DialogTitle><DialogDescription>Add to your collection for this session.</DialogDescription><form onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); const hanzi = String(data.get('hanzi')).trim(); const meaning = String(data.get('meaning')).trim(); if (!hanzi || !meaning) return; addWord({ id: `custom-${Date.now()}`, hanzi, pinyin: String(data.get('pinyin')).trim(), meaning, type: String(data.get('kind')) === 'phrase' ? 'Personal phrase' : 'Personal word', entryKind: String(data.get('kind')) === 'phrase' ? 'phrase' : 'word', collection: String(data.get('collection')), level: 'Unclassified', sentence: '', translation: '' }); setAdding(false); }}><div className="form-grid"><label className="form-field full">Entry type<select name="kind" defaultValue={kind}><option value="word">Word</option><option value="phrase">Phrase / expression</option></select></label><label className="form-field">Chinese<input name="hanzi" lang="zh-CN" required maxLength={12} placeholder="学习"/></label><label className="form-field">Pinyin<input name="pinyin" placeholder="xué xí"/></label><label className="form-field full">Meaning<input name="meaning" required placeholder="To learn"/></label><label className="form-field full">Topic<select name="collection">{collections.map(c => <option key={c}>{c}</option>)}</select></label></div><Button type="submit" className="mt-6 w-full"><Check/>Add to collection</Button></form></DialogContent></Dialog>
  </div>;
}

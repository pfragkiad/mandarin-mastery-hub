import { useCallback, useContext, useEffect, useRef, useState, useMemo, type ReactNode, type Dispatch, type SetStateAction } from 'react';
import { stableContext } from '@/lib/stable-context';
import { LibraryMinimalContext } from './library-minimal';
import { getVocabularyBrowseWords, loadVocabularyBrowseIndex, loadVocabularyRecords, getVocabularySearchWords, getVocabularySummary, isSentencePhrasesLoaded, isVocabularyLoaded, loadSentencePhrases, loadVocabulary, loadVocabularySearchIndex, loadVocabularySummary, words, type VocabularySummary, type Word } from '@/lib/mandarin';
import { DrawingSessionProvider } from './drawing-session';
import { FlashcardSessionProvider } from './flashcard-session';
import { loadCatalog, loadCatalogMetadata, catalog } from '@/lib/catalog-store';
import type { CatalogDemand } from '@/lib/catalog-demand';
import { usageOrder } from '@/lib/usage-frequency';
import { loadWordFrequency, wordFrequencyStore } from '@/lib/word-frequency';
import { defaultPreferences, learningCardReveal, defaultTheme, restoredTheme, includeScript, handwrittenFontSource, type Preferences } from '@/lib/learning-preferences';
import { setTtsEngine } from '@/lib/audio';
import { useAdminAccess, webSearchLinksEnabled } from '@/lib/admin-access';
import { addOwnEntries, mergeOwnEntries, OWN_ENTRIES_STORAGE_KEY, ownEntryWord, removeOwnEntry, restoreOwnEntries, storedOwnEntries, updateOwnEntry, type OwnEntry, type OwnEntryDraft } from '@/lib/own-entries';
import { addCollectionItems, bookmarkRangeIds, clearCollection, COLLECTIONS_STORAGE_KEY, createCollection, DEFAULT_COLLECTION_ID, deleteCollection, duplicateCollection, importCollection, importWorkspace, mergeCollections, renameCollection, restoreCollections, storedCollections, toggleCollectionItem, type BookmarkCollection, type CollectionFileItem, type ImportMode, type MergeTarget, type WorkspaceImportMode } from '@/lib/collections';
import { groupVocabularyWords, vocabularyGroupIds, vocabularyPrimaryId } from '@/lib/vocabulary-groups';
/** Collection management for the Collections page and the bookmark menu. Every action keeps
 * the built-in Default collection first; `create` and `importFile` return the collection's ID. */
export type CollectionActions = { /** Apply an entire validated workspace in one state update. */ importWorkspace: (collections: readonly { name: string; items: readonly CollectionFileItem[] }[], mode: WorkspaceImportMode, ownEntries?: readonly OwnEntry[]) => void; newWorkspace: () => void; create: (name: string) => string; rename: (id: string, name: string) => void; remove: (id: string) => void; clear: (id: string) => void; /** `copyName` names the new collection when mode is 'copy'. */ importFile: (file: { name: string; items: readonly CollectionFileItem[] }, mode: ImportMode, copyName?: string) => { id: string; added: number }; /** Copies a collection under a new name; returns the copy's ID. */ duplicate: (id: string, name: string) => string; /** Combines the named collections into an existing or a new one; sources stay as they are. */ merge: (sourceIds: readonly string[], target: MergeTarget) => { id: string; added: number } };
/** The learner's own words (lib/own-entries.ts). `add` returns each draft's card ID; `remove` also takes the card out of every collection. */
export type OwnEntryActions = { add: (drafts: readonly OwnEntryDraft[]) => string[]; update: (id: string, draft: OwnEntryDraft) => void; remove: (id: string) => void };
export type BookmarkRangeSelection = { scope: object; order: readonly string[]; shift: boolean };
type Workspace = { /** Words the learner added themselves, kept in this browser with the collections. */ ownEntries: OwnEntry[]; ownEntryActions: OwnEntryActions; bookmarkLastRange: (id: string, selection: BookmarkRangeSelection | null) => void; bookmarkCard: (id: string, collectionId: string, selection: BookmarkRangeSelection | null) => void; items: Word[]; addWord: (word: Word) => void; /** The Default collection's record IDs: what every "saved" filter and count means. */ saved: string[]; /** Adds or removes a record in one collection (Default when none is named). */ toggleSaved: (id: string, collectionId?: string) => void; /** Every bookmark collection, Default first; remembered in this browser. */ bookmarkCollections: BookmarkCollection[]; collectionActions: CollectionActions; preferences: Preferences; setPreferences: (value: Preferences) => void; theme: 'light' | 'dark'; setTheme: (value: 'light' | 'dark') => void; catalogVersion: number; vocabularyVersion: number; wordFrequencyVersion: number; vocabularyReady: boolean; sentencePhrasesReady: boolean; vocabularySummary: VocabularySummary | null; ensureCatalog: (ranked?: boolean) => void; ensureVocabularyBrowse: () => void; ensureVocabularyRecords: (ids: readonly string[]) => void; ensureVocabulary: (levels?: readonly string[]) => void; ensureSentencePhrases: () => void; ensureWordFrequency: () => void; vocabularySearchWords: Word[] | null; ensureVocabularySearch: () => void };
/** Independently subscribed, session-only reveals survive route unmounts without
 * rerendering the entire workspace or persisting record IDs in browser storage. */
const CardRevealsContext = stableContext<{ stages: ReadonlyMap<string, 1 | 2>; setStages: Dispatch<SetStateAction<ReadonlyMap<string, 1 | 2>>> } | null>('workspace.cardReveals', null);
export function useSessionCardReveals() { return useContext(CardRevealsContext); }
// Shared session records, browser-remembered bookmark collections and display preferences live here;
// page selections and applied filters belong to route search, not this context.
const WorkspaceContext = stableContext<Workspace | null>('workspace', null);
export function WorkspaceProvider({ children, catalogDemand = 'none', catalogPath = '' }: { children: ReactNode; catalogDemand?: CatalogDemand; catalogPath?: string }) {
  // Imported records must stay live when corrected; only session additions belong in state.
  const [sessionOnly, setSessionItems] = useState<Word[]>([]);
  // The learner's own words are part of the workspace: restored from this browser after
  // hydration (writes wait for that restore) and shown as ordinary word cards everywhere.
  const [ownEntries, setOwnEntries] = useState<OwnEntry[]>([]);
  const ownRef = useRef(ownEntries);
  const [ownLoaded, setOwnLoaded] = useState(false);
  const updateOwn = useCallback((next: OwnEntry[]) => { ownRef.current = next; setOwnEntries(next); }, []);
  useEffect(() => {
    let raw: unknown = null;
    try { const text = localStorage.getItem(OWN_ENTRIES_STORAGE_KEY); if (text) raw = JSON.parse(text); } catch { /* unavailable or invalid storage starts without own words */ }
    updateOwn(mergeOwnEntries(restoreOwnEntries(raw), ownRef.current));
    setOwnLoaded(true);
  }, [updateOwn]);
  useEffect(() => { if (ownLoaded) { try { localStorage.setItem(OWN_ENTRIES_STORAGE_KEY, JSON.stringify(storedOwnEntries(ownEntries))); } catch { /* storage full or unavailable: keep for this visit */ } } }, [ownEntries, ownLoaded]);
  const sessionItems = useMemo(() => [...ownEntries.map(ownEntryWord), ...sessionOnly], [ownEntries, sessionOnly]);
  const [vocabularySummary, setVocabularySummary] = useState<VocabularySummary | null>(() => getVocabularySummary());
  // Any loaded part supersedes the Start seed, not just a complete all-level load.
  const baseWords = getVocabularyBrowseWords() ?? (words.length > 0 ? words : (vocabularySummary?.seedWords ?? words));
  // `words` is filled and corrected in place, so the source is compared record by record on
  // every render (cheap identity checks) and a corrected import is never left captured. While
  // nothing changed, the same list is handed out again, so every consumer can reuse lookups
  // built from it instead of rescanning the whole vocabulary on each navigation.
  const itemsCache = useRef<Word[]>([]);
  const cachedItems = itemsCache.current;
  let itemsCurrent = cachedItems.length === baseWords.length + sessionItems.length;
  for (let i = 0; itemsCurrent && i < cachedItems.length; i += 1) {
    itemsCurrent = cachedItems[i] === (i < baseWords.length ? baseWords[i] : sessionItems[i - baseWords.length]);
  }
  if (!itemsCurrent) itemsCache.current = [...baseWords, ...sessionItems];
  const items = itemsCache.current;
  // Bookmark collections (lib/collections.ts): Default first, restored from this browser
  // after hydration; writes wait for that restore so the empty first render never
  // overwrites what was saved. A ref mirrors the list so create/import can return the
  // new collection's ID synchronously to the page that asked for it.
  const [bookmarkCollections, setBookmarkCollections] = useState<BookmarkCollection[]>(() => restoreCollections(null));
  const collectionsRef = useRef(bookmarkCollections);
  const [collectionsLoaded, setCollectionsLoaded] = useState(false);
  const updateCollections = useCallback((next: BookmarkCollection[]) => { collectionsRef.current = next; setBookmarkCollections(next); }, []);
  useEffect(() => {
    let raw: unknown = null;
    try { const text = localStorage.getItem(COLLECTIONS_STORAGE_KEY); if (text) raw = JSON.parse(text); } catch { /* unavailable or invalid storage starts with an empty Default */ }
    // Bookmarks made before the restore finished (first moments of a visit) are kept.
    const early = collectionsRef.current[0]?.itemIds ?? [];
    let restored = restoreCollections(raw);
    for (const id of early) if (!restored[0]!.itemIds.includes(id)) restored = toggleCollectionItem(restored, DEFAULT_COLLECTION_ID, id);
    updateCollections(restored);
    setCollectionsLoaded(true);
  }, [updateCollections]);
  useEffect(() => { if (collectionsLoaded) { try { localStorage.setItem(COLLECTIONS_STORAGE_KEY, JSON.stringify(storedCollections(bookmarkCollections))); } catch { /* storage full or unavailable: keep for this visit */ } } }, [bookmarkCollections, collectionsLoaded]);
  const saved = useMemo(() => [...new Set((bookmarkCollections[0]?.itemIds ?? []).flatMap(id => [id, vocabularyPrimaryId(id)]))], [bookmarkCollections]);
  const toggleSaved = useCallback((id: string, collectionId: string = DEFAULT_COLLECTION_ID) => {
    const ids = vocabularyGroupIds(id);
    const target = collectionsRef.current.find(collection => collection.id === collectionId);
    if (!target) return;
    const existing = ids.filter(candidate => target.itemIds.includes(candidate));
    let next = collectionsRef.current;
    if (existing.length) for (const candidate of existing) next = toggleCollectionItem(next, collectionId, candidate);
    else next = toggleCollectionItem(next, collectionId, ids[0]!);
    updateCollections(next);
  }, [updateCollections]);
  // Per-list and per-collection anchors never leak across pages or detail lists.
  // An order change (filter, sort, paging) invalidates a prior range anchor.
  const bookmarkAnchors = useRef(new WeakMap<object, Map<string, { id: string; order: string }>>());
  const lastBookmarkTarget = useRef(DEFAULT_COLLECTION_ID);
  const bookmarkCard = useCallback((id: string, collectionId: string, selection: BookmarkRangeSelection | null) => {
    const target = collectionsRef.current.find(c => c.id === collectionId);
    if (!target) return;
    const adding = selection?.shift || !target.itemIds.some(item => vocabularyPrimaryId(item) === vocabularyPrimaryId(id));
    if (adding) lastBookmarkTarget.current = collectionId;
    if (!selection) { toggleSaved(id, collectionId); return; }
    const anchors = bookmarkAnchors.current.get(selection.scope) ?? new Map<string, { id: string; order: string }>();
    bookmarkAnchors.current.set(selection.scope, anchors);
    const orderKey = JSON.stringify(selection.order);
    const previous = anchors.get(collectionId);
    if (selection.shift) {
      const anchor = previous?.order === orderKey ? previous.id : undefined;
      updateCollections(addCollectionItems(collectionsRef.current, collectionId, bookmarkRangeIds(selection.order, anchor, id)));
    } else toggleSaved(id, collectionId);
    if (adding) anchors.set(collectionId, { id, order: orderKey });
  }, [toggleSaved, updateCollections]);
  const bookmarkLastRange = useCallback((id: string, selection: BookmarkRangeSelection | null) => {
    const targetId = collectionsRef.current.some(c => c.id === lastBookmarkTarget.current) ? lastBookmarkTarget.current : DEFAULT_COLLECTION_ID;
    if (selection) bookmarkCard(id, targetId, { ...selection, shift: true });
    else updateCollections(addCollectionItems(collectionsRef.current, targetId, [id]));
  }, [bookmarkCard, updateCollections]);
  const collectionActions = useMemo<CollectionActions>(() => ({
    importWorkspace: (incoming, mode, own = []) => {
      // Replace starts the whole workspace again, own words included; Merge keeps local ones.
      updateOwn(mode === 'replace' ? [...own] : mergeOwnEntries(ownRef.current, own));
      updateCollections(importWorkspace(collectionsRef.current, incoming, mode, () => crypto.randomUUID()));
      if (mode === 'replace') { bookmarkAnchors.current = new WeakMap(); lastBookmarkTarget.current = DEFAULT_COLLECTION_ID; }
    },
    newWorkspace: () => { updateOwn([]); updateCollections(restoreCollections(null)); bookmarkAnchors.current = new WeakMap(); lastBookmarkTarget.current = DEFAULT_COLLECTION_ID; },
    create: name => { const id = crypto.randomUUID(); updateCollections(createCollection(collectionsRef.current, id, name)); return id; },
    rename: (id, name) => updateCollections(renameCollection(collectionsRef.current, id, name)),
    remove: id => updateCollections(deleteCollection(collectionsRef.current, id)),
    clear: id => updateCollections(clearCollection(collectionsRef.current, id)),
    importFile: (file, mode, copyName) => { const result = importCollection(collectionsRef.current, file, mode, crypto.randomUUID(), undefined, copyName); updateCollections(result.collections); return { id: result.id, added: result.added }; },
    duplicate: (id, name) => { const newId = crypto.randomUUID(); updateCollections(duplicateCollection(collectionsRef.current, id, newId, name)); return newId; },
    merge: (sourceIds, target) => { const result = mergeCollections(collectionsRef.current, sourceIds, target, crypto.randomUUID()); updateCollections(result.collections); return { id: result.id, added: result.added }; },
  }), [updateCollections, updateOwn]);
  const ownEntryActions = useMemo<OwnEntryActions>(() => ({
    add: drafts => { const result = addOwnEntries(ownRef.current, drafts, () => crypto.randomUUID()); updateOwn(result.entries); return result.ids; },
    update: (id, draft) => updateOwn(updateOwnEntry(ownRef.current, id, draft)),
    remove: id => {
      updateOwn(removeOwnEntry(ownRef.current, id));
      let next = collectionsRef.current;
      for (const collection of next) if (collection.itemIds.includes(id)) next = toggleCollectionItem(next, collection.id, id);
      if (next !== collectionsRef.current) updateCollections(next);
    },
  }), [updateOwn, updateCollections]);
  const [stages, setStages] = useState<ReadonlyMap<string, 1 | 2>>(() => new Map());
  const [preferences, setPreferencesState] = useState<Preferences>(defaultPreferences);
  // Read-only card consumers do not receive Minimal. Preserve it when another
  // preference control spreads those shared preferences to update its own setting.
  const setPreferences = useCallback((value: SetStateAction<Preferences>) => {
    setPreferencesState(previous => {
      const next = typeof value === 'function' ? value(previous) : value;
      return next !== defaultPreferences && !Object.prototype.hasOwnProperty.call(next, 'gridMinimal') && previous.gridMinimal !== undefined
        ? { ...next, gridMinimal: previous.gridMinimal } : next;
    });
  }, []);
  const adminAccess = useAdminAccess();
  // Minimal is CSS-only for cards: keep their context identity stable when it changes.
  const { gridMinimal, ...sharedPreferences } = preferences;
  const sharedPreferenceKey = JSON.stringify(sharedPreferences);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const effectivePreferences = useMemo(() => ({ ...sharedPreferences, cardReveal: learningCardReveal(sharedPreferences.cardReveal), cardExamplesLinks: webSearchLinksEnabled(sharedPreferences.cardExamplesLinks, adminAccess) }), [sharedPreferenceKey, adminAccess]);
  const [loaded, setLoaded] = useState(false);
  // Restore browser preferences after hydration. Gate writes until restoration
  // finishes so first-render defaults cannot overwrite a saved preference.
  const [theme, setTheme] = useState<'light' | 'dark'>(defaultTheme);
  const [catalogVersion, setCatalogVersion] = useState(0);
  const [vocabularyVersion, setVocabularyVersion] = useState(0);
  const [wordFrequencyVersion, setWordFrequencyVersion] = useState(() => wordFrequencyStore.version);
  const [searchWords, setSearchWords] = useState<Word[] | null>(() => getVocabularySearchWords());
  const ensureVocabulary = useCallback((levels?: readonly string[]) => {
    if (isVocabularyLoaded()) return;
    loadVocabulary(levels).then(() => setVocabularyVersion(v => v + 1)).catch(() => { /* vocabulary unavailable; screens show loading/empty states */ });
  }, []);
  const ensureVocabularyBrowse = useCallback(() => {
    loadVocabularyBrowseIndex().then(() => setVocabularyVersion(version => version + 1)).catch(() => { /* the page owns retry/error feedback */ });
  }, []);
  const ensureVocabularyRecords = useCallback((ids: readonly string[]) => {
    loadVocabularyRecords(ids).then(() => setVocabularyVersion(version => version + 1)).catch(() => { /* the page owns retry/error feedback */ });
  }, []);
  const ensureSentencePhrases = useCallback(() => {
    if (isSentencePhrasesLoaded()) return;
    loadSentencePhrases().then(() => setVocabularyVersion(v => v + 1)).catch(() => { /* phrases unavailable; screens show loading/empty states */ });
  }, []);
  const ensureWordFrequency = useCallback(() => {
    if (wordFrequencyStore.loaded) return;
    loadWordFrequency().then(() => setWordFrequencyVersion(wordFrequencyStore.version)).catch(() => { /* word frequency unavailable; cards omit rank */ });
  }, []);
  const ensureVocabularySearch = useCallback(() => {
    // The compact index already contains sentence phrases. Keep using it until the
    // separately loaded live phrases are ready; full Words alone would make every
    // sentence disappear from Search after visiting Vocabulary. If that index is
    // unavailable (or Words arrived first), load the real phrases rather than
    // falling back to a Words-only result set.
    if ((isVocabularyLoaded() && isSentencePhrasesLoaded()) || searchWords) return;
    if (isVocabularyLoaded()) { ensureSentencePhrases(); return; }
    loadVocabularySearchIndex().then(loaded => setSearchWords(loaded)).catch(() => { ensureSentencePhrases(); });
  }, [searchWords, ensureSentencePhrases]);
  const ensureCatalog = useCallback((ranked = true) => {
    const request = ranked ? loadCatalog() : loadCatalogMetadata();
    // Rank arrival invalidates consumers independently of metadata. Never expose a
    // reduced rank pool while a ranked route is still waiting for its source tables.
    request.then(() => setCatalogVersion(catalog.version + Number(usageOrder.loaded))).catch(() => { /* a later route visit or interaction retries */ });
  }, []);
  useEffect(() => {
    if (catalogDemand !== 'none') ensureCatalog(catalogDemand === 'ranked');
  }, [catalogDemand, catalogPath, ensureCatalog]);
  const readyCatalogVersion = catalogDemand === 'ranked' && !usageOrder.loaded ? 0 : catalogVersion;
  useEffect(() => {
    if (isVocabularyLoaded()) return;
    loadVocabularySummary().then(summary => setVocabularySummary(summary)).catch(() => { /* fallback to full load if needed */ });
  }, []);
  useEffect(() => { try { setTheme(restoredTheme(localStorage.getItem('tutor-theme'))); } catch { /* storage may be unavailable */ } }, []);
  useEffect(() => { document.documentElement.classList.toggle('dark', theme === 'dark'); if (loaded) { try { localStorage.setItem('tutor-theme', theme); } catch { /* storage may be unavailable */ } } }, [theme, loaded]);
  useEffect(() => {
    let stored: Partial<Preferences> = {};
    try { const raw = localStorage.getItem('tutor-preferences'); if (raw) stored = JSON.parse(raw) ?? {}; } catch { /* unavailable or invalid storage uses device defaults */ }
    // Show pinyin / Show word meanings were removed from Preferences (the card Hide
    // modes replace them), so an old saved "off" must not leave them hidden for good.
    setPreferences(p => ({ ...p, ...stored, pinyin: true, meaning: true }));
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem('tutor-preferences', JSON.stringify(preferences)); }, [preferences, loaded]);
  useEffect(() => { setTtsEngine(preferences.ttsEngine !== 'browser' ? 'fish' : 'browser'); }, [preferences.ttsEngine]);
  useEffect(() => { document.documentElement.dataset['hanziFont'] = preferences.font.toLowerCase(); }, [preferences.font]);
  useEffect(() => { document.documentElement.dataset['hanziKai'] = handwrittenFontSource(preferences.handwrittenFontSource); }, [preferences.handwrittenFontSource]);
  // Changing the hidden-face mode or switching off "Remember revealed cards"
  // hides every card again: remembered reveals belong only to the mode and
  // remember-setting they were made under.
  const revealResetRef = useRef({ mode: preferences.cardReveal, remember: Boolean(preferences.rememberCardReveals) });
  useEffect(() => {
    const prev = revealResetRef.current;
    const mode = preferences.cardReveal;
    const remember = Boolean(preferences.rememberCardReveals);
    if (prev.mode !== mode || (prev.remember && !remember)) setStages(map => map.size ? new Map() : map);
    revealResetRef.current = { mode, remember };
  }, [preferences.cardReveal, preferences.rememberCardReveals]);
  const vocabularyReady = isVocabularyLoaded();
  const sentencePhrasesReady = isSentencePhrasesLoaded();
  const includeTraditional = preferences.includeTraditional;
  const visibleItems = useMemo(() => items.filter(w => includeScript(w.script, includeTraditional)), [items, includeTraditional]);
  const vocabularySearchWords = useMemo(() => vocabularyReady && sentencePhrasesReady ? groupVocabularyWords(items) : searchWords ? groupVocabularyWords([...searchWords, ...sessionItems].filter(w => includeScript(w.script, includeTraditional))) : null, [vocabularyReady, sentencePhrasesReady, items, searchWords, sessionItems, includeTraditional]);
  const addWord = useCallback((w: Word) => setSessionItems(prev => [...prev, w]), []);
  // One stable value between real changes: the root rerenders on every navigation, and a fresh
  // object here would rerender every card, tile and menu that reads the workspace.
  const value = useMemo<Workspace>(() => ({ ownEntries, ownEntryActions, items: visibleItems, addWord, saved, toggleSaved, bookmarkCard, bookmarkLastRange, bookmarkCollections, collectionActions, preferences: effectivePreferences, setPreferences, theme, setTheme, catalogVersion: readyCatalogVersion, vocabularyVersion, wordFrequencyVersion, vocabularyReady, sentencePhrasesReady, vocabularySummary, ensureCatalog, ensureVocabularyBrowse, ensureVocabularyRecords, ensureVocabulary, ensureSentencePhrases, ensureWordFrequency, vocabularySearchWords, ensureVocabularySearch }),
    [ownEntries, ownEntryActions, visibleItems, addWord, saved, toggleSaved, bookmarkCard, bookmarkLastRange, bookmarkCollections, collectionActions, effectivePreferences, theme, readyCatalogVersion, vocabularyVersion, wordFrequencyVersion, vocabularyReady, sentencePhrasesReady, vocabularySummary, ensureCatalog, ensureVocabularyBrowse, ensureVocabularyRecords, ensureVocabulary, ensureSentencePhrases, ensureWordFrequency, vocabularySearchWords, ensureVocabularySearch]);
  const reveals = useMemo(() => ({ stages, setStages }), [stages]);
  return <LibraryMinimalContext.Provider value={gridMinimal === true}><WorkspaceContext.Provider value={value}><CardRevealsContext.Provider value={reveals}><DrawingSessionProvider><FlashcardSessionProvider>{children}</FlashcardSessionProvider></DrawingSessionProvider></CardRevealsContext.Provider></WorkspaceContext.Provider></LibraryMinimalContext.Provider>;
}
export function useWorkspace() { const value = useContext(WorkspaceContext); if (!value) throw new Error('WorkspaceProvider is required'); return value; }
export function useOptionalWorkspace() { return useContext(WorkspaceContext); }
export function useEnsureVocabulary(levels?: readonly string[]) {
  const { ensureVocabulary } = useWorkspace();
  const key = levels?.join(',') ?? '';
  useEffect(() => { ensureVocabulary(levels); }, [ensureVocabulary, key]);
}

import { useCallback, useContext, useEffect, useRef, useState, useMemo, type ReactNode, type Dispatch, type SetStateAction } from 'react';
import { stableContext } from '@/lib/stable-context';
import { getVocabularySearchWords, getVocabularySummary, isSentencePhrasesLoaded, isVocabularyLoaded, loadSentencePhrases, loadVocabulary, loadVocabularySearchIndex, loadVocabularySummary, words, type VocabularySummary, type Word } from '@/lib/mandarin';
import { DrawingSessionProvider } from './drawing-session';
import { FlashcardSessionProvider } from './flashcard-session';
import { loadCatalog, catalog } from '@/lib/catalog-store';
import { loadWordFrequency, wordFrequencyStore } from '@/lib/word-frequency';
import { defaultPreferences, learningCardReveal, defaultTheme, restoredTheme, includeScript, type Preferences } from '@/lib/learning-preferences';
import { setTtsEngine } from '@/lib/audio';
import { useAdminAccess, webSearchLinksEnabled } from '@/lib/admin-access';
type Workspace = { items: Word[]; addWord: (word: Word) => void; saved: string[]; toggleSaved: (id: string) => void; preferences: Preferences; setPreferences: (value: Preferences) => void; theme: 'light' | 'dark'; setTheme: (value: 'light' | 'dark') => void; catalogVersion: number; vocabularyVersion: number; wordFrequencyVersion: number; vocabularyReady: boolean; sentencePhrasesReady: boolean; vocabularySummary: VocabularySummary | null; ensureVocabulary: (levels?: readonly string[]) => void; ensureSentencePhrases: () => void; ensureWordFrequency: () => void; vocabularySearchWords: Word[] | null; ensureVocabularySearch: () => void };
/** Independently subscribed, session-only reveals survive route unmounts without
 * rerendering the entire workspace or persisting record IDs in browser storage. */
const CardRevealsContext = stableContext<{ revealed: ReadonlySet<string>; setRevealed: Dispatch<SetStateAction<ReadonlySet<string>>> } | null>('workspace.cardReveals', null);
export function useSessionCardReveals() { return useContext(CardRevealsContext); }
// Shared session records/bookmarks and persisted display preferences live here;
// page selections and applied filters belong to route search, not this context.
const WorkspaceContext = stableContext<Workspace | null>('workspace', null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  // Imported records must stay live when corrected; only session additions belong in state.
  const [sessionItems, setSessionItems] = useState<Word[]>([]);
  const [vocabularySummary, setVocabularySummary] = useState<VocabularySummary | null>(() => getVocabularySummary());
  // Any loaded part supersedes the Start seed, not just a complete all-level load.
  const baseWords = words.length > 0 ? words : (vocabularySummary?.seedWords ?? words);
  const items = [...baseWords, ...sessionItems];
  const [saved, setSaved] = useState<string[]>([]);
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(() => new Set());
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const adminAccess = useAdminAccess();
  // All cards, hints, games and detail views receive the same effective preference.
  const effectivePreferences = useMemo(() => ({ ...preferences, cardReveal: learningCardReveal(preferences.cardReveal), cardExamplesLinks: webSearchLinksEnabled(preferences.cardExamplesLinks, adminAccess) }), [preferences, adminAccess]);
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
  useEffect(() => { loadCatalog().then(() => setCatalogVersion(catalog.version)).catch(() => { /* catalogue unavailable; screens show loading/empty states */ }); }, []);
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
  // Changing the hidden-face mode or switching off "Remember revealed cards"
  // hides every card again: remembered reveals belong only to the mode and
  // remember-setting they were made under.
  const revealResetRef = useRef({ mode: preferences.cardReveal, remember: Boolean(preferences.rememberCardReveals) });
  useEffect(() => {
    const prev = revealResetRef.current;
    const mode = preferences.cardReveal;
    const remember = Boolean(preferences.rememberCardReveals);
    if (prev.mode !== mode || (prev.remember && !remember)) setRevealed(set => set.size ? new Set() : set);
    revealResetRef.current = { mode, remember };
  }, [preferences.cardReveal, preferences.rememberCardReveals]);
  const vocabularyReady = isVocabularyLoaded();
  const sentencePhrasesReady = isSentencePhrasesLoaded();
  const vocabularySearchWords = vocabularyReady && sentencePhrasesReady ? items : searchWords ? [...searchWords, ...sessionItems].filter(w => includeScript(w.script, preferences.includeTraditional)) : null;
  return <WorkspaceContext.Provider value={{ items: items.filter(w => includeScript(w.script, preferences.includeTraditional)), addWord: w => setSessionItems(prev => [...prev, w]), saved, toggleSaved: id => setSaved(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]), preferences: effectivePreferences, setPreferences, theme, setTheme, catalogVersion, vocabularyVersion, wordFrequencyVersion, vocabularyReady, sentencePhrasesReady, vocabularySummary, ensureVocabulary, ensureSentencePhrases, ensureWordFrequency, vocabularySearchWords, ensureVocabularySearch }}><CardRevealsContext.Provider value={{ revealed, setRevealed }}><DrawingSessionProvider><FlashcardSessionProvider>{children}</FlashcardSessionProvider></DrawingSessionProvider></CardRevealsContext.Provider></WorkspaceContext.Provider>;
}
export function useWorkspace() { const value = useContext(WorkspaceContext); if (!value) throw new Error('WorkspaceProvider is required'); return value; }
export function useEnsureVocabulary(levels?: readonly string[]) {
  const { ensureVocabulary } = useWorkspace();
  const key = levels?.join(',') ?? '';
  useEffect(() => { ensureVocabulary(levels); }, [ensureVocabulary, key]);
}

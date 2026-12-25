import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Bookmark, Copy, Download, FolderPlus, Layers, Pencil, Printer, Trash2, Upload, Eraser, CircleHelp, ListPlus, Library, PenLine, MoreHorizontal, Search, FileText, ChevronDown, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { FilterSelect } from './filter-select';
import { DetailSheetResizeHandle, useDetailSheetResize } from './detail-sheet';
import { RecordLayoutToggle } from './library-tools';
import { exampleSearchMatches } from '@/lib/example-search';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { CollectionFilter } from './saved-filter';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { collectionExclusionNames, collectionImportPreview, collectionSelectionCounts, COLLECTION_FILE_MAX_BYTES, DEFAULT_COLLECTION_ID, uniqueCollectionName, type BookmarkCollection, type CollectionFileItem, type CollectionItemInfo, type WorkspaceImportMode } from '@/lib/collections';
import { deliverFile } from '@/lib/download-file';
import { collectionArchive, compilationFilename, compilationText, readCompilation } from '@/lib/collection-archive';
import { libraryEntries, savedGlyphEntry, type LibraryEntry, type LibraryKind } from '@/lib/character-library';
import { HANZI_LIST_MODES, hanziListCell, parseHanziList, replaceHanziListLine, resolveHanziList, type HanziListKind, type HanziListMode } from '@/lib/hanzi-list';
import { ownEntryDraft, PINYIN_NUMBER_HELP, type OwnEntry, type OwnEntryDraft } from '@/lib/own-entries';
import { MissingEntryRow, OwnEntriesDialog, type MissingEntryValue } from './own-entries-form';
import { loadIdioms } from '@/lib/idioms';
import { vocabularyKind, type Word } from '@/lib/mandarin';
import { sectionIcons } from '@/lib/section-icons';
import { FlashcardsIcon } from './game-catalog';
import { useWorkspace } from './workspace';
import { WordSmallCard } from './word-small-card';
import { CharacterSmallCard } from './character-small-card';
import { ExpandableCharacterGrid } from './expandable-character-grid';
import { SentenceHints } from './sentence-section';
import { CollectionPrint } from './collection-print';
import { FlashcardsPage } from './flashcards';
import type { FlashCard } from './flashcard-session';
import { trimTranslationPeriod } from './meaning-text';
import { glyphLead, wordLead } from '@/lib/vocabulary-meaning';
import { primaryReading } from '@/lib/catalog-store';
import { SearchHitContent } from './search-hit-content';
import type { SearchHit } from '@/lib/site-search';
import type { SheetGroup } from '@/lib/collection-sheet';

/**
 * Collections: the manager for bookmark collections (lib/collections.ts).
 *
 * Left: every collection, Default always first, with its item count, creation/loading and backup actions.
 * Right: the selected collection's actions (duplicate, rename, export, clear/delete, play)
 * and two tabs: Cards previews its cards grouped by record type, using the same small
 * cards as the "In a …" sections; Add and New collection open the same checklist to copy
 * exact cards from selected collections without changing the sources; Print lays the
 * cards out as a paper practice sheet with its solution (collection-print.tsx).
 * Sidebar: New collection from library (the Flashcards "what" filters in a window; every card they
 * match becomes a new collection), Load characters/words (a plain Hanzi list, one entry per line, pasted or from a
 * .txt/.csv file; each line becomes its most advanced card — lib/hanzi-list.ts), Import JSON
 * (workspace/compilation JSON or a ZIP containing that single JSON) and Export workspace.
 *
 * Cards use one shared Grid/List choice; submitted search matches recorded Hanzi, pinyin and meaning.
 * Inputs: `selected` is the collection ID from the URL (unknown or absent = Default) and
 * `tab` the open tab; `onSelect` writes both back, so Back/Forward restore them.
 * State kept here: the open dialog, a validated file waiting for a workspace Merge/Replace decision, the
 * unapplied collection-copy choices, and the last status line. Collections themselves live in the workspace (browser storage).
 *
 * A collection may hold any record, so each ID is resolved against its own library: words
 * and phrases from Vocabulary, idioms from their separate lazy dataset, glyphs and exact
 * radical variants from the catalogue. IDs are matched exactly; an ID nothing matches is
 * listed under "Not in this app" instead of being dropped or guessed at.
 */
type GroupName = 'Words' | 'Idioms' | 'Phrases' | 'Characters' | 'Components' | 'Radicals' | 'Strokes';
const GROUPS: readonly GroupName[] = ['Words', 'Idioms', 'Phrases', 'Characters', 'Components', 'Radicals', 'Strokes'];
const VOCABULARY_GROUP = { word: 'Words', idiom: 'Idioms', phrase: 'Phrases' } as const;
const VOCABULARY_TAB = { Words: 'word', Idioms: 'idiom', Phrases: 'phrase' } as const;
type Resolved = { id: string; group: GroupName; hanzi: string; word?: Word; entry?: LibraryEntry };
type NameDialog = { mode: 'create' } | { mode: 'rename' | 'duplicate'; id: string; name: string };
export type CollectionsTab = 'cards' | 'print';
type Confirm = { action: 'delete' | 'clear'; id: string; name: string; count: number };
type PendingImport = { fileName: string; collections: { name: string; items: CollectionFileItem[] }[]; ownEntries: OwnEntry[] };

/** Rows listed in the library selection preview before the remainder is summarised. */
const LIBRARY_PREVIEW_ROWS = 200;
const glyphKind = (id: string): LibraryKind | undefined => (['Characters', 'Components', 'Radicals', 'Strokes'] as const).find(kind => id.startsWith(`${kind}:`));
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

export function CollectionsPage({ selected, tab = 'cards', query = '', onQuery, onSelect }: { query?: string; onQuery?: (query: string) => void; selected?: string | undefined; tab?: CollectionsTab; onSelect: (id: string | undefined, options?: { replace?: boolean; tab?: CollectionsTab; clearQuery?: boolean }) => void }) {
  const { ownEntries, ownEntryActions, bookmarkCollections, collectionActions, toggleSaved, items, catalogVersion, vocabularyReady, sentencePhrasesReady, ensureVocabulary, ensureSentencePhrases } = useWorkspace();
  const [listView, setListView] = useState(false);
  const [searchDraft, setSearchDraft] = useState(query);
  useEffect(() => { setSearchDraft(query); }, [query]);
  const [idioms, setIdioms] = useState<Word[] | null>(null);
  const [nameDialog, setNameDialog] = useState<NameDialog | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const [importMode, setImportMode] = useState<WorkspaceImportMode>('merge');
  const [workspaceConfirm, setWorkspaceConfirm] = useState<'new' | 'replace' | null>(null);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; lines: string[] } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportIds, setExportIds] = useState<string[]>([]);
  const [exportZip, setExportZip] = useState(false);
  const [exportFilter, setExportFilter] = useState('');
  const [collectionFilter, setCollectionFilter] = useState('');
  const [exportDate, setExportDate] = useState<Date | null>(null);
  // One shared paste/file form: the sidebar entry fixes creation versus adding; only adding chooses a destination.
  const listInput = useRef<HTMLInputElement>(null);
  const [listOpen, setListOpen] = useState(false);
  const [listText, setListText] = useState('');
  const [listInto, setListInto] = useState<'new' | 'current'>('new');
  const [listTarget, setListTarget] = useState('');
  const [listName, setListName] = useState('');
  const [listMode, setListMode] = useState<HanziListMode>('auto');
  // Shared by both add paths: selection is a workspace union, never a form/glyph match.
  const [excludeSaved, setExcludeSaved] = useState(false);
  const [excludeCollections, setExcludeCollections] = useState<string[]>([]);
  const excludedNames = useMemo(() => collectionExclusionNames(bookmarkCollections, excludeSaved ? excludeCollections : []), [bookmarkCollections, excludeSaved, excludeCollections]);
  const exclusionControls = <fieldset className="collections-merge-group"><label className="library-remember-row">Exclude entries already in collections<Switch aria-label="Exclude entries already in collections" checked={excludeSaved} onCheckedChange={setExcludeSaved}/></label>
    {excludeSaved && <CollectionFilter collections={bookmarkCollections.map(collection => ({ id: collection.id, name: collection.name, count: collection.itemIds.length }))} value={excludeCollections} onChange={setExcludeCollections}/>}
    <p className="collections-load-help">{excludeSaved ? 'Choose one or more collections. Matching entries stay in the preview, but will not be added.' : 'Optionally skip entries held by other collections in this workspace.'}</p>
  </fieldset>;
  // The independent own-words form (own-entries-form.tsx), opened from either Add menu.
  const [ownOpen, setOwnOpen] = useState(false);
  // Shared library picker fixes creation versus adding, without changing the Flashcards session.
  // Both "add cards" windows share one remembered width; only one is ever open.
  const addResize = useDetailSheetResize('tutor-collections-add-width');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryName, setLibraryName] = useState('');
  const [libraryInto, setLibraryInto] = useState<'new' | 'current'>('new');
  const [libraryTarget, setLibraryTarget] = useState('');
  // Both collection-copy paths share one checklist; nothing changes until its action is pressed.
  const [combineOpen, setCombineOpen] = useState(false);
  const [combineFilter, setCombineFilter] = useState('');
  const [mergeSources, setMergeSources] = useState<readonly string[]>([]);
  const [mergeInto, setMergeInto] = useState<'current' | 'new'>('current');
  const [mergeName, setMergeName] = useState('');

  // A collection can hold any record, so every library it may point into is loaded here.
  useEffect(() => { ensureVocabulary(); ensureSentencePhrases(); }, [ensureVocabulary, ensureSentencePhrases]);
  useEffect(() => { let alive = true; void loadIdioms().then(({ words }) => { if (alive) setIdioms(words); }).catch(() => { if (alive) setIdioms([]); }); return () => { alive = false; }; }, []);
  const librariesReady = vocabularyReady && sentencePhrasesReady && idioms !== null && catalogVersion > 0;

  const vocabulary = useMemo(() => new Map([...items, ...(idioms ?? [])].map(word => [word.id, word] as const)), [items, idioms]);
  // Exact-ID lookup only. `catalogVersion` is read so a late catalogue load re-resolves glyphs.
  const resolve = useMemo(() => (id: string): Resolved | undefined => {
    const kind = glyphKind(id);
    if (kind) { const entry = catalogVersion >= 0 ? savedGlyphEntry(id) : undefined; return entry ? { id, group: kind, hanzi: entry.hanzi, entry } : undefined; }
    const word = vocabulary.get(id);
    return word ? { id, group: VOCABULARY_GROUP[vocabularyKind(word)], hanzi: word.hanzi, word } : undefined;
  }, [vocabulary, catalogVersion]);
  // Preview the exact selected record through the same contents as Search everything.
  // Completed own-word lines are not persisted until submission; their temporary record
  // supplies only the learner's fields, never borrowed library metadata.
  const previewRow = (text: string, id: string | undefined, kind: string | undefined, fallback?: { pinyin: string; meaning: string }, own?: OwnEntryDraft, existing: ReadonlySet<string> = new Set()) => {
    const record = id ? resolve(id) : undefined;
    const word: Word | undefined = record?.word ?? (own ? { id: `preview:${text}`, hanzi: text, pinyin: own.pinyin, meaning: own.meaning, type: 'Unspecified', collection: '', level: '', sentence: '', translation: '', entryKind: 'word' } : undefined);
    const referenceKind = kind === 'Characters' ? 'Character' : kind === 'Components' ? 'Component' : kind === 'Radicals' ? 'Radical' : undefined;
    const hit: SearchHit | undefined = word ? { kind: 'Word', word } : referenceKind && (record?.entry || fallback) ? { kind: referenceKind, hanzi: text, pinyin: record?.entry?.pinyin ?? fallback?.pinyin ?? '', meaning: record?.entry?.meaning ?? fallback?.meaning ?? '', note: record?.entry?.note ?? '', ...(record?.entry?.script ? { script: record.entry.script } : {}) } : undefined;
    const excluded = id ? excludedNames.get(id) : undefined;
    const already = Boolean(id && existing.has(id));
    const destinationId = listOpen ? listTarget : libraryTarget;
    const membership = excluded ?? (already ? [(bookmarkCollections.find(collection => collection.id === destinationId) ?? current).name] : []);
    return <div className={`hero-search-hit search-hit collections-load-row${id || own ? '' : ' is-left-out'}${already || excluded ? ' is-already-added' : ''}`} key={id ?? text}>{hit ? <SearchHitContent hit={hit} interactive/> : <><span className="search-hit-badges"><span className="word-hsk-id hit-kind">{id ? (kind ?? 'Card').replace(/s$/, '') : 'Left out'}</span></span><strong lang="zh-CN">{text}</strong><span className="pinyin">{id ? fallback?.pinyin : null}</span><span className="hit-meaning">{id ? fallback?.meaning : 'Not in the library, left out'}</span></>}{(already || excluded) && <span className="collections-load-existing"><Bookmark aria-hidden="true"/>{excluded ? 'Excluded — ' : ''}Already in collection{membership.length ? ` ${membership.map(name => `“${name}”`).join(', ')}` : ''}</span>}</div>;
  };
  const describe = (id: string): CollectionItemInfo | undefined => { const found = resolve(id); return found ? { kind: found.group, hanzi: found.hanzi } : undefined; };

  const current = bookmarkCollections.find(collection => collection.id === selected) ?? bookmarkCollections[0]!;
  const isDefault = current.id === DEFAULT_COLLECTION_ID;
  // Membership always follows the chosen destination, never the currently viewed collection.
  const listExisting = useMemo(() => new Set(listInto === 'current' ? (bookmarkCollections.find(collection => collection.id === listTarget) ?? current).itemIds : []), [bookmarkCollections, current, listInto, listTarget]);
  const libraryExisting = useMemo(() => new Set(libraryInto === 'current' ? (bookmarkCollections.find(collection => collection.id === libraryTarget) ?? current).itemIds : []), [bookmarkCollections, current, libraryInto, libraryTarget]);
  const { groups, missing } = useMemo(() => {
    const byGroup = new Map<GroupName, Resolved[]>();
    const unmatched: string[] = [];
    for (const id of current.itemIds) { const found = resolve(id); if (found) byGroup.set(found.group, [...(byGroup.get(found.group) ?? []), found]); else unmatched.push(id); }
    return { groups: GROUPS.flatMap(group => byGroup.has(group) ? [{ group, records: byGroup.get(group)! }] : []), missing: unmatched };
  }, [current.itemIds, resolve]);

  // Paper rows: one reading and one meaning per card, as on the small cards and the
  // handwriting sheet — a character's primary reading with that reading's first meaning, a
  // word's own first meaning, a component's or radical's own text. Built only for the Print tab.
  const sheetGroups = useMemo<SheetGroup[]>(() => tab !== 'print' ? [] : groups.map(({ group, records }) => ({ label: group, entries: records.map(record => record.word
    ? { hanzi: record.word.hanzi, pinyin: record.word.pinyin, meaning: trimTranslationPeriod(wordLead(record.word).lead) }
    : { hanzi: record.entry!.hanzi, pinyin: (group === 'Characters' ? primaryReading(record.entry!.hanzi) : undefined) ?? record.entry!.pinyin.split('/')[0]!.trim(), meaning: trimTranslationPeriod(glyphLead(group, record.entry!.hanzi, record.entry!.pinyin, record.entry!.meaning).lead) }) })), [tab, groups]);

  // Written form → record ID per library, first recorded record first. Built only while the
  // list dialog is open; glyph libraries are read whole, so a typed form is never converted.
  const listLookup = useMemo(() => {
    if (!listOpen || !librariesReady) return null;
    const maps = new Map<HanziListKind, Map<string, string>>();
    const add = (kind: HanziListKind, hanzi: string, id: string) => { const map = maps.get(kind) ?? new Map<string, string>(); if (!map.has(hanzi)) map.set(hanzi, id); maps.set(kind, map); };
    for (const word of vocabulary.values()) add(VOCABULARY_GROUP[vocabularyKind(word)], word.hanzi, word.id);
    for (const kind of ['Characters', 'Components', 'Radicals', 'Strokes'] as const) for (const entry of libraryEntries(kind)) add(kind, entry.hanzi, entry.id);
    return (kind: HanziListKind, hanzi: string) => maps.get(kind)?.get(hanzi);
  }, [listOpen, librariesReady, vocabulary]);
  const listParsed = useMemo(() => parseHanziList(listText), [listText]);
  const listResolved = useMemo(() => listLookup ? resolveHanziList(listParsed.entries, listLookup, HANZI_LIST_MODES[listMode]) : null, [listParsed, listLookup, listMode]);
  // Lines no library holds, each with what the learner wrote for it. A line with a valid
  // numbered pinyin and a translation becomes an own word instead of being left out; the
  // "Characters only" reading never makes one, since an own entry is always a word card.
  const listOwn = useMemo(() => {
    const allowOwn = listMode !== 'characters';
    const byHanzi = new Map(listParsed.rows.map(row => [row.hanzi, row] as const));
    const rows = (listResolved?.missing ?? []).flatMap(hanzi => {
      const row = byHanzi.get(hanzi);
      if (!row) return [];
      const offered = allowOwn && Boolean(row.pinyin || row.meaning);
      const result = offered ? ownEntryDraft(row.hanzi, row.pinyin, row.meaning) : undefined;
      return [{ row, draft: result?.ok ? result.draft : undefined, error: result && !result.ok ? result.error : undefined }];
    });
    return { allowOwn, rows, drafts: new Map(rows.flatMap(({ row, draft }) => draft ? [[row.hanzi, draft] as const] : [])) };
  }, [listParsed, listResolved, listMode]);
  const listCardCount = (listResolved?.items.length ?? 0) + listOwn.drafts.size;
  const listPreview = collectionImportPreview(listResolved?.items.map(item => item.id) ?? [], listExisting, excludedNames);
  const listNewCount = listPreview.added + listOwn.drafts.size;
  const editListLine = (line: number, next: MissingEntryValue) => setListText(text => replaceHanziListLine(text, line, next));
  const openList = (into: 'new' | 'current') => { setListText(''); setListName(''); setListInto(into); setListTarget(current.id); setListMode('auto'); setExcludeSaved(false); setExcludeCollections([]); setListOpen(true); };
  const readListFile = async (file: File | undefined) => {
    if (listInput.current) listInput.current.value = '';
    if (!file) return;
    if (file.size > COLLECTION_FILE_MAX_BYTES) { setStatus({ tone: 'error', lines: [`${file.name}: too large to be a list.`] }); return; }
    setListText(await file.text());
    if (!listName.trim()) setListName(file.name.replace(/\.[^.]+$/, ''));
  };
  const loadList = () => {
    if (!listResolved || !listNewCount) return;
    const destination = bookmarkCollections.find(collection => collection.id === listTarget) ?? current;
    const name = listInto === 'current' ? destination.name : listName.trim() || 'Loaded list';
    // Own words are created first so the collection receives their card IDs with the rest.
    const ownDrafts = [...listOwn.drafts.values()];
    const ownIds = ownDrafts.length ? ownEntryActions.add(ownDrafts) : [];
    const items = [...listResolved.items.filter(item => !excludedNames.has(item.id)), ...ownIds.map((id, index) => ({ id, kind: 'Words', hanzi: ownDrafts[index]!.hanzi }))];
    const result = collectionActions.importFile({ name, items }, listInto === 'current' ? 'merge' : 'copy', name);
    const notFound = listResolved.missing.filter(hanzi => !listOwn.drafts.has(hanzi));
    const target = listInto === 'current' ? destination.name : uniqueCollectionName(bookmarkCollections, name);
    setStatus({ tone: 'ok', lines: [`Added ${plural(result.added, 'new card')} to “${target}”${listPreview.excluded ? ` · ${plural(listPreview.excluded, 'card')} excluded` : ''}.`,
      ...(notFound.length ? [`Not found, so not added (${notFound.length.toLocaleString('en-US')}): ${notFound.slice(0, 40).join('、')}${notFound.length > 40 ? '…' : ''}`] : [])] });
    setListOpen(false);
    onSelect(result.id === DEFAULT_COLLECTION_ID ? undefined : result.id, { tab: 'cards' });
  };

  const addOwnWords = (drafts: OwnEntryDraft[], collectionId: string | undefined) => {
    const ids = ownEntryActions.add(drafts);
    const destination = bookmarkCollections.find(collection => collection.id === collectionId);
    if (destination) collectionActions.importFile({ name: destination.name, items: ids.map((id, index) => ({ id, kind: 'Words', hanzi: drafts[index]!.hanzi })) }, 'merge');
    setStatus({ tone: 'ok', lines: [`Added ${plural(ids.length, 'own word')}${destination ? ` to “${destination.name}”` : ' to Vocabulary'}.`] });
    setOwnOpen(false);
    if (destination) onSelect(destination.id === DEFAULT_COLLECTION_ID ? undefined : destination.id, { tab: 'cards' });
  };
  // The Flashcards filters hand over their whole matching pool; card IDs are the exact record
  // IDs bookmarks use, so the new collection behaves like any hand-made one.
  const openLibrary = (into: 'new' | 'current') => { setLibraryInto(into); setLibraryTarget(current.id); setLibraryName(''); setExcludeSaved(false); setExcludeCollections([]); setLibraryOpen(true); };
  const createFromLibrary = (cards: FlashCard[], selection: string) => {
    cards = cards.filter(card => !excludedNames.has(card.id));
    if (!collectionImportPreview(cards.map(card => card.id), libraryExisting, excludedNames).added) return;
    const destination = bookmarkCollections.find(collection => collection.id === libraryTarget) ?? current;
    const name = libraryInto === 'current' ? destination.name : libraryName.trim() || selection || 'From library';
    const shown = libraryInto === 'current' ? name : uniqueCollectionName(bookmarkCollections, name);
    const result = collectionActions.importFile({ name, items: cards.map(card => ({ id: card.id, kind: card.libraryKind ?? '', hanzi: card.hanzi })) }, libraryInto === 'current' ? 'merge' : 'copy', name);
    setStatus({ tone: 'ok', lines: [libraryInto === 'current' ? `Added ${plural(result.added, 'new card')} from the library to “${shown}”.` : `Created “${shown}” with ${plural(result.added, 'card')} from the library.`] });
    setLibraryOpen(false);
    onSelect(result.id, { tab: 'cards' });
  };

  // Every download is the same workspace contract, including a one-collection export.
  const exportCollections = (collections: BookmarkCollection[], zipped: boolean) => {
    if (!collections.length) return;
    try {
      const text = compilationText(collections, describe, undefined, ownEntries);
      const date = exportOpen && exportDate ? exportDate : new Date();
      const blob = new Blob([zipped ? collectionArchive(text, compilationFilename(false, date)) : text], { type: zipped ? 'application/zip' : 'application/json' });
      void deliverFile(blob, compilationFilename(zipped, date)).then(() => {
        setStatus({ tone: 'ok', lines: [`Exported ${plural(collections.length, 'collection')} in one workspace${zipped ? ' ZIP' : ' JSON'} file.`] });
        setExportOpen(false);
      }).catch(() => setStatus({ tone: 'error', lines: ['Could not export collections. Please try again.'] }));
    } catch { setStatus({ tone: 'error', lines: ['Could not export collections. Please try again.'] }); }
  };
  const exportOne = (collection: BookmarkCollection) => exportCollections([collection], false);
  const exportAll = () => { setExportDate(new Date()); setExportIds(bookmarkCollections.map(collection => collection.id)); setExportZip(false); setExportFilter(''); setExportOpen(true); };
  const exportSelected = bookmarkCollections.filter(collection => exportIds.includes(collection.id));
  const exportItemCount = exportSelected.reduce((count, collection) => count + collection.itemIds.length, 0);
  // Name filtering only narrows the checklist; hidden selections remain in the workspace.
  const exportVisible = bookmarkCollections.filter(collection => collection.name.toLocaleLowerCase().includes(exportFilter.trim().toLocaleLowerCase()));
  const exportAllChecked = exportSelected.length === bookmarkCollections.length;


  // Validate the entire document before showing a preview or changing any collection.
  // A single workspace-level decision applies atomically; Cancel never imports anything.
  const readFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (fileInput.current) fileInput.current.value = '';
    try {
      if (file.size > COLLECTION_FILE_MAX_BYTES) { setStatus({ tone: 'error', lines: [`${file.name}: too large (maximum 5 MB).`] }); return; }
      const parsed = readCompilation(new Uint8Array(await file.arrayBuffer()), file.name.toLowerCase().endsWith('.zip'));
      if (!parsed.ok) { setStatus({ tone: 'error', lines: [`${file.name}: ${parsed.error}`] }); return; }
      setStatus(null);
      setImportMode('merge');
      setPending({ fileName: file.name, collections: parsed.collections, ownEntries: parsed.ownEntries });
    } catch { setStatus({ tone: 'error', lines: [`${file.name}: could not read this workspace file.`] }); }
  };
  const applyWorkspaceImport = () => {
    if (!pending) return;
    collectionActions.importWorkspace(pending.collections, importMode, pending.ownEntries);
    const unmatched = librariesReady ? pending.collections.reduce((count, collection) => count + collection.items.filter(item => !resolve(item.id) && !pending.ownEntries.some(entry => entry.id === item.id)).length, 0) : 0;
    setStatus({ tone: 'ok', lines: [`${importMode === 'replace' ? 'Replaced the workspace' : 'Merged into the workspace'} from ${pending.fileName} · ${plural(pending.collections.length, 'collection')}${unmatched ? ` · ${plural(unmatched, 'unmatched item')} kept` : ''}.`] });
    setPending(null);
    setWorkspaceConfirm(null);
    setCollectionFilter('');
    onSelect(undefined, { tab: 'cards', clearQuery: true });
  };
  const confirmWorkspace = () => {
    if (workspaceConfirm === 'replace') { applyWorkspaceImport(); return; }
    collectionActions.newWorkspace();
    setWorkspaceConfirm(null);
    setCollectionFilter('');
    onSelect(undefined, { tab: 'cards', clearQuery: true });
    setStatus({ tone: 'ok', lines: ['Started a new workspace with an empty Default collection.'] });
  };

  const openCreate = () => { setDraftName(''); setNameDialog({ mode: 'create' }); };
  const openDuplicate = () => { setDraftName(uniqueCollectionName(bookmarkCollections, `${current.name} copy`)); setNameDialog({ mode: 'duplicate', id: current.id, name: current.name }); };
  const openRename = () => { setDraftName(current.name); setNameDialog({ mode: 'rename', id: current.id, name: current.name }); };
  const submitName = (event: FormEvent) => {
    event.preventDefault();
    if (!nameDialog || !draftName.trim()) return;
    if (nameDialog.mode === 'create') onSelect(collectionActions.create(draftName), { tab: 'cards' });
    else if (nameDialog.mode === 'duplicate') { onSelect(collectionActions.duplicate(nameDialog.id, draftName), { tab: 'cards' }); setStatus({ tone: 'ok', lines: [`Duplicated “${nameDialog.name}” (${plural(current.itemIds.length, 'item')}).`] }); }
    else collectionActions.rename(nameDialog.id, draftName);
    setNameDialog(null);
  };
  const runConfirm = () => {
    if (!confirm) return;
    if (confirm.action === 'delete') { collectionActions.remove(confirm.id); onSelect(undefined, { replace: true }); }
    else collectionActions.clear(confirm.id);
    setConfirm(null);
  };

  // Merge: the open collection always takes part; the ticked ones are added to it, or all
  // of them go into a new collection. Ticks for collections that no longer exist are ignored.
  const combineOptions = bookmarkCollections.filter(collection => mergeInto === 'new' || collection.id !== current.id);
  const ticked = combineOptions.filter(collection => mergeSources.includes(collection.id));
  const combineVisible = combineOptions.filter(collection => collection.name.toLocaleLowerCase().includes(combineFilter.trim().toLocaleLowerCase()));
  const counts = collectionSelectionCounts(ticked, mergeInto === 'new' ? [] : current.itemIds);
  const combineAllChecked = combineOptions.length > 0 && ticked.length === combineOptions.length;
  const suggestedName = ticked.map(collection => collection.name).join(' + ') || 'From collections';
  const openCombine = (into: 'current' | 'new') => { setMergeInto(into); setMergeSources([]); setMergeName(''); setCombineFilter(''); setCombineOpen(true); };
  const runMerge = () => {
    if (!ticked.length) return;
    const result = collectionActions.merge(ticked.map(collection => collection.id), mergeInto === 'new' ? { name: mergeName.trim() || suggestedName } : { id: current.id });
    setStatus({ tone: 'ok', lines: [mergeInto === 'new' ? `Created a collection with ${plural(result.added, 'card')}. The selected collections are unchanged.` : `Added ${plural(result.added, 'card')} to “${current.name}”. The selected collections are unchanged.`] });
    setCombineOpen(false); setMergeSources([]); setMergeName('');
    onSelect(result.id === DEFAULT_COLLECTION_ID ? undefined : result.id, { tab: 'cards' });
  };
  const section = (label: string, count: number, icon: ReactNode, children: ReactNode) => <section key={label} className="glyph-usage-section collections-section" aria-label={label}>
    <h3 className="eyebrow">{icon}{`${label} (${count.toLocaleString('en-US')})`.toUpperCase()}</h3>{children}
  </section>;

  return <div className="page-enter library-page collections-page">
    <div className="page-heading library-heading has-heading-mark"><div><div className="eyebrow">SAVE · GROUP · SHARE</div><h1>Collections</h1><p>Organise your saved cards into collections. Together, they form your workspace—import, merge or export it as one file.</p></div>{/* Decorative title mark, as on Glyphs (汉字). */}<span className="heading-hanzi" lang="zh-CN" aria-hidden="true">收藏<span>shōu cáng</span></span></div>
      <input ref={fileInput} type="file" accept="application/json,application/zip,.json,.zip" hidden aria-label="Workspace file to import" onChange={event => { void readFiles(event.target.files); }}/>

    {status && <div className={`collections-status${status.tone === 'error' ? ' is-error' : ''}`} role={status.tone === 'error' ? 'alert' : 'status'}>{status.lines.map((line, index) => <p key={index}>{line}</p>)}</div>}

    <div className="collections-layout">
      <aside className="collections-sidebar">
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" className="collections-new"><FolderPlus aria-hidden="true"/>New collection<ChevronDown aria-hidden="true" className="collections-new-chevron"/></Button></DropdownMenuTrigger><DropdownMenuContent align="start" className="collections-new-menu">
          <DropdownMenuItem onSelect={() => openCombine('new')}><Layers aria-hidden="true"/><span className="collections-menu-copy"><strong>From existing collections</strong><small>Combine selected collections into a new one</small></span></DropdownMenuItem>
          <DropdownMenuItem onSelect={openCreate}><FolderPlus aria-hidden="true"/><span className="collections-menu-copy"><strong>Empty collection</strong><small>Start blank, add words later</small></span></DropdownMenuItem>
          <DropdownMenuItem onSelect={() => openLibrary('new')}><Library aria-hidden="true"/><span className="collections-menu-copy"><strong>From library</strong><small>Pick entries by course or filters</small></span></DropdownMenuItem>
          <DropdownMenuItem onSelect={() => openList('new')}><ListPlus aria-hidden="true"/><span className="collections-menu-copy"><strong>From list of characters or words</strong><small>Paste a list or choose a file</small></span></DropdownMenuItem>
        </DropdownMenuContent></DropdownMenu>
        {bookmarkCollections.length > 8 && <div className="search-field collections-sidebar-search"><Search aria-hidden="true"/><Input aria-label="Filter collections" placeholder={`Filter ${bookmarkCollections.length} collections`} value={collectionFilter} onChange={event => setCollectionFilter(event.target.value)}/></div>}
        <nav className="collections-list" aria-label="Collections">
        {bookmarkCollections.filter(collection => bookmarkCollections.length <= 8 || collection.name.toLocaleLowerCase().includes(collectionFilter.trim().toLocaleLowerCase())).map(collection => <Button key={collection.id} variant="ghost" className={`collections-list-item${collection.id === current.id ? ' is-current' : ''}`} aria-current={collection.id === current.id ? 'true' : undefined} onClick={() => onSelect(collection.id === DEFAULT_COLLECTION_ID ? undefined : collection.id)}>
          <Bookmark aria-hidden="true" className={collection.id === current.id ? 'bookmark-saved' : ''}/><span className="collections-list-name">{collection.name}</span><span className="collections-list-count">{collection.itemIds.length.toLocaleString('en-US')}</span>
        </Button>)}
        </nav>
        <div className="collections-sidebar-footer"><div className="collections-sidebar-backup">
          <Button variant="outline" onClick={() => setWorkspaceConfirm('new')}><FolderPlus aria-hidden="true"/>New workspace</Button>
          <Button variant="outline" onClick={() => fileInput.current?.click()} title="Import workspace or compilation JSON / ZIP"><Upload aria-hidden="true"/>Import workspace</Button>
          <Button variant="outline" onClick={exportAll}><Download aria-hidden="true"/>Export workspace</Button>
        </div>
        <p className="collections-storage-note">Stored in this browser only. Export to back up or move devices.</p></div>
      </aside>

      <div className="collections-preview">
        <div className="collections-preview-head">
          <div><h2>{current.name}</h2><p>{plural(current.itemIds.length, 'item')}</p></div>
          <div className="collections-preview-actions">
            <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm"><Plus aria-hidden="true"/>Add<ChevronDown aria-hidden="true"/></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="collections-add-menu">
                <DropdownMenuLabel className="collections-add-caption">Add to <strong>{current.name}</strong></DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => openCombine('current')}><Layers aria-hidden="true"/><span className="collections-menu-copy"><strong>From other collections</strong><small>Add their cards; keep the originals unchanged</small></span></DropdownMenuItem>
                <DropdownMenuItem onSelect={() => openLibrary('current')}><Library aria-hidden="true"/><span className="collections-menu-copy"><strong>From library</strong><small>Pick entries by course or filters</small></span></DropdownMenuItem>
                <DropdownMenuItem onSelect={() => openList('current')}><ListPlus aria-hidden="true"/><span className="collections-menu-copy"><strong>From list of characters or words</strong><small>Paste a list or choose a file</small></span></DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setOwnOpen(true)}><PenLine aria-hidden="true"/><span className="collections-menu-copy"><strong>Your own words</strong><small>Type words the library does not have</small></span></DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {current.itemIds.length > 0 && <Button asChild size="sm"><Link to="/flashcards" search={{ category: 'Saved', ...(isDefault ? {} : { savedCollection: current.id }) }} title={`Practise “${current.name}” with flashcards`}><FlashcardsIcon/>Play Flashcards</Link></Button>}
            <Button variant="outline" size="sm" onClick={() => exportOne(current)}><Download aria-hidden="true"/>Export JSON</Button>
            <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label="Collection actions"><MoreHorizontal aria-hidden="true"/></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={openDuplicate}><Copy aria-hidden="true"/>Duplicate</DropdownMenuItem>
                {!isDefault && <DropdownMenuItem onSelect={openRename}><Pencil aria-hidden="true"/>Rename</DropdownMenuItem>}
                {isDefault ? <DropdownMenuItem disabled={!current.itemIds.length} onSelect={() => setConfirm({ action: 'clear', id: current.id, name: current.name, count: current.itemIds.length })}><Eraser aria-hidden="true"/>Clear</DropdownMenuItem>
                  : <DropdownMenuItem onSelect={() => setConfirm({ action: 'delete', id: current.id, name: current.name, count: current.itemIds.length })}><Trash2 aria-hidden="true"/>Delete</DropdownMenuItem>}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* The shared non-collapsible tab row (Trace | Recall, In a …). */}
        <div className="collections-browse-bar"><div className="stroke-guide collections-tabs"><div className="stroke-tabs"><div className="stroke-tab-list" role="tablist" aria-label="Collection view">
          <span className="stroke-tab-item"><Button type="button" variant="ghost" role="tab" className="stroke-tab" aria-selected={tab === 'cards'} onClick={() => { if (tab !== 'cards') onSelect(isDefault ? undefined : current.id, { replace: true, tab: 'cards' }); }}><Layers size={13} aria-hidden="true"/>Cards</Button></span>
          <span className="stroke-tab-item"><Button type="button" variant="ghost" role="tab" className="stroke-tab" aria-selected={tab === 'print'} onClick={() => { if (tab !== 'print') onSelect(isDefault ? undefined : current.id, { replace: true, tab: 'print' }); }}><Printer size={13} aria-hidden="true"/>Print</Button></span>
        </div></div></div>
          {tab === 'cards' && <div className="collections-card-tools"><form className="search-field" onSubmit={event => { event.preventDefault(); onQuery?.(searchDraft.trim()); }}><Search aria-hidden="true"/><input type="search" aria-label="Search collection items" placeholder={`Search ${current.itemIds.length} items`} value={searchDraft} onChange={event => { setSearchDraft(event.target.value); if (!event.target.value) onQuery?.(''); }}/></form><RecordLayoutToggle list={listView} onChange={setListView}/></div>}
        </div>

        {tab === 'print' ? <CollectionPrint key={current.id} name={current.name} groups={sheetGroups} loading={!librariesReady} unmatched={librariesReady ? missing.length : 0}/> : <>
        {!current.itemIds.length && <section className="glyph-usage-section collections-section" aria-label="Cards"><h3 className="eyebrow"><Bookmark size={13} aria-hidden="true"/>CARDS (0)</h3><p className="library-note">Nothing in this collection yet. Use the bookmark on any card to add it{bookmarkCollections.length > 1 ? ' and pick this collection' : ''}, or load a list of characters/words.</p></section>}
        {/* Reuse the small reference cards and their complete shared styling boundary:
            tiles, text, bookmarks, tile-centred arrows and available-width grid tracks.
            Collection groups change only the heading, never the cards' presentation. */}
        <SentenceHints backLabel="Collections"><div className="pinyin-characters detail-examples collections-cards">
          {groups.map(({ group, records: allRecords }) => { const records = allRecords.filter(record => exampleSearchMatches([record.hanzi, record.word?.pinyin ?? record.entry?.pinyin, record.word?.meaning ?? record.entry?.meaning].join(' '), query)); if (!records.length) return null; const Icon = sectionIcons[group]; return section(group, records.length, <Icon size={13} aria-hidden="true"/>,
            <ExpandableCharacterGrid key={`${current.id}:${group}`} initialCount={12} controlledList={listView} label={`All ${group.toLowerCase()} in ${current.name}`} cards={records.map(record => record.word
              ? <WordSmallCard key={record.id} word={record.word} tab={VOCABULARY_TAB[group as keyof typeof VOCABULARY_TAB]}/>
              : <CharacterSmallCard key={record.id} entry={record.entry!} kind={group as LibraryKind}/>)}/>); })}
          {query && !groups.some(({ records }) => records.some(record => exampleSearchMatches([record.hanzi, record.word?.pinyin ?? record.entry?.pinyin, record.word?.meaning ?? record.entry?.meaning].join(' '), query))) && <p className="library-note">No matching items in this collection.</p>}
        </div></SentenceHints>
        {/* Unmatched IDs: while libraries load they may still resolve, so say that instead. */}
        {missing.length > 0 && section(librariesReady ? 'Not in this app' : 'Loading', missing.length, <CircleHelp size={13} aria-hidden="true"/>, librariesReady
          ? <><p className="library-note">These saved items have no matching card here (for example hidden Traditional forms, or records from another version). They stay in the collection and in its exported file.</p>
            <ul className="collections-missing">{missing.map(id => { const info = current.info?.[id]; return <li key={id}><span lang="zh-CN">{info?.hanzi || '—'}</span><span>{info?.kind || 'Unknown type'}</span><code>{id}</code><Button variant="ghost" size="sm" onClick={() => toggleSaved(id, current.id)} aria-label={`Remove ${info?.hanzi || id} from ${current.name}`}>Remove</Button></li>; })}</ul></>
          : <p className="library-note">Loading the cards for {plural(missing.length, 'item')}…</p>)}
        </>}
      </div>
    </div>

    {/* Shared export checklist styling, with one exact-ID summary for Add and Create. */}
    <Dialog open={combineOpen} onOpenChange={setCombineOpen}><DialogContent className="collections-dialog collections-export-dialog collections-combine-dialog">
      <div className="collections-export-heading"><DialogTitle>{mergeInto === 'new' ? 'New collection from existing collections' : 'Add from other collections'}</DialogTitle>
        <DialogDescription>{mergeInto === 'new' ? 'Combine collections into a new one. A card that appears more than once is kept once, and every collection you tick stays as it is.' : `Their cards are added to “${current.name}”. A card that appears more than once is kept once, and the collections you tick are never changed.`}</DialogDescription></div>
      {mergeInto === 'new' && <div className="collections-dialog-form"><label htmlFor="combine-name">Collection name</label><Input id="combine-name" maxLength={60} value={mergeName} onChange={event => setMergeName(event.target.value)} placeholder="Named after your selection if left empty"/></div>}
      <section className="collections-export-section" aria-label="Collections to include">
        <div className="collections-export-caption">Collections</div>
        {combineOptions.length > 8 && <div className="search-field collections-export-search"><Search size={14} aria-hidden="true"/><Input aria-label="Filter source collections" placeholder="Filter by name" value={combineFilter} onChange={event => setCombineFilter(event.target.value)}/></div>}
        <div className="collections-export-box">
          <div className="collections-export-row collections-export-select-all"><Checkbox id="combine-select-all" checked={combineAllChecked ? true : ticked.length ? 'indeterminate' : false} onCheckedChange={() => setMergeSources(combineAllChecked ? [] : combineOptions.map(collection => collection.id))}/><label htmlFor="combine-select-all">Select all</label><span className="collections-list-count" aria-live="polite">{ticked.length} of {combineOptions.length} selected</span></div>
          <div className="collections-export-list">{combineVisible.map(collection => { const id = `combine-${collection.id}`; const checked = mergeSources.includes(collection.id); return <div key={id} className={`collections-export-row${checked ? ' is-selected' : ''}`}><Checkbox id={id} checked={checked} onCheckedChange={value => setMergeSources(previous => value === true ? [...previous.filter(other => other !== collection.id), collection.id] : previous.filter(other => other !== collection.id))}/><label htmlFor={id} className="collections-list-name">{collection.name}</label><span className="collections-list-count">{plural(collection.itemIds.length, 'item')}</span></div>; })}
            {!combineVisible.length && <p className="collections-export-empty">{combineOptions.length ? 'No collections match this name.' : 'Create or import another collection to add its cards.'}</p>}</div>
        </div>
      </section>
      <div className="collections-combine-summary" role="status" aria-label="Selection summary">
        {(mergeInto === 'new' ? [[counts.total, 'cards in the new collection'], [counts.selected, 'cards ticked'], [counts.duplicates, 'duplicates kept once'], [0, 'collections changed']] : [[counts.total, `cards in “${current.name}” after`], [counts.existing, 'already there'], [`+${counts.added}`, 'added'], [counts.duplicates, 'duplicates kept once']]).map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}
      </div>
      <div className="collections-dialog-actions collections-export-actions"><Button variant="outline" onClick={() => setCombineOpen(false)}>Cancel</Button><Button disabled={!ticked.length} onClick={runMerge}>{mergeInto === 'new' ? `Create collection · ${plural(counts.total, 'card')}` : `Add ${plural(counts.added, 'card')} to “${current.name}”`}</Button></div>
    </DialogContent></Dialog>

    <Dialog open={exportOpen} onOpenChange={setExportOpen}><DialogContent className="collections-dialog collections-export-dialog">
      <div className="collections-export-heading"><DialogTitle>Export workspace</DialogTitle>
        <DialogDescription>Save your collections as a backup, or move them to another device.</DialogDescription></div>
      <section className="collections-export-section" aria-label="Collections to export">
        <div className="collections-export-caption"><span>Collections</span>{bookmarkCollections.length > 8 && <span>{bookmarkCollections.length} total</span>}</div>
        {bookmarkCollections.length > 8 && <div className="search-field collections-export-search"><Search size={14} aria-hidden="true"/><Input aria-label="Filter collections by name" placeholder="Filter by name" value={exportFilter} onChange={event => setExportFilter(event.target.value)}/></div>}
        <div className="collections-export-box">
          <div className="collections-export-row collections-export-select-all">
            <Checkbox id="export-select-all" checked={exportAllChecked ? true : exportSelected.length ? 'indeterminate' : false} onCheckedChange={() => setExportIds(exportAllChecked ? [] : bookmarkCollections.map(collection => collection.id))}/>
            <label htmlFor="export-select-all">{bookmarkCollections.length > 8 ? `Select all ${bookmarkCollections.length}` : 'Select all'}</label>
            <span className="collections-list-count" aria-live="polite">{bookmarkCollections.length > 8 ? `${exportSelected.length} selected · ${plural(exportItemCount, 'item')}` : `${exportSelected.length} of ${bookmarkCollections.length} selected`}</span>
          </div>
          <div className="collections-export-list">
            {exportVisible.map(collection => { const id = `export-collection-${collection.id}`; const checked = exportIds.includes(collection.id); return <div key={collection.id} className={`collections-export-row${checked ? ' is-selected' : ''}`}>
              <Checkbox id={id} checked={checked} onCheckedChange={value => setExportIds(previous => value === true ? [...previous.filter(other => other !== collection.id), collection.id] : previous.filter(other => other !== collection.id))}/>
              <label htmlFor={id} className="collections-list-name">{collection.name}</label>
              <span className="collections-list-count">{collection.itemIds.length ? plural(collection.itemIds.length, 'item') : 'Empty'}</span>
            </div>; })}
            {!exportVisible.length && <p className="collections-export-empty">No collections match this name.</p>}
          </div>
        </div>
      </section>
      <section className="collections-export-section" aria-label="File format">
        <div className="collections-export-caption">File</div>
        <RadioGroup className="collections-export-formats" value={exportZip ? 'zip' : 'json'} onValueChange={value => setExportZip(value === 'zip')} aria-label="Export file format">
          <label className={`collections-export-format${!exportZip ? ' is-selected' : ''}`} htmlFor="export-json"><RadioGroupItem id="export-json" value="json"/><span><strong>JSON</strong><small>One .json file you can open or edit</small></span></label>
          <label className={`collections-export-format${exportZip ? ' is-selected' : ''}`} htmlFor="export-zip"><RadioGroupItem id="export-zip" value="zip"/><span><strong>ZIP</strong><small>The same .json, compressed to share</small></span></label>
        </RadioGroup>
        <div className="collections-export-filename"><FileText size={13} aria-hidden="true"/><code>{exportDate ? compilationFilename(exportZip, exportDate) : ''}</code></div>
      </section>
      <div className="collections-dialog-actions collections-export-actions"><Button variant="outline" onClick={() => setExportOpen(false)}>Cancel</Button><Button disabled={!exportSelected.length} onClick={() => exportCollections(exportSelected, exportZip)}><Download aria-hidden="true"/>Export {plural(exportSelected.length, 'collection')} · {plural(exportItemCount, 'item')}</Button></div>
    </DialogContent></Dialog>

    <Dialog open={nameDialog !== null} onOpenChange={open => { if (!open) setNameDialog(null); }}><DialogContent className="collections-dialog">
      <DialogTitle>{nameDialog?.mode === 'rename' ? 'Rename collection' : nameDialog?.mode === 'duplicate' ? 'Duplicate collection' : 'New collection'}</DialogTitle>
      <DialogDescription>{nameDialog?.mode === 'rename' ? `Give “${nameDialog.name}” a new name.` : nameDialog?.mode === 'duplicate' ? `Name the copy of “${nameDialog.name}”. It starts with the same cards and changes separately.` : 'Name the collection; then add cards to it from any bookmark.'}</DialogDescription>
      <form onSubmit={submitName} className="collections-dialog-form"><label htmlFor="collection-name">Collection name</label><Input id="collection-name" autoFocus maxLength={60} value={draftName} onChange={event => setDraftName(event.target.value)} placeholder="e.g. Travel words"/>
        <div className="collections-dialog-actions"><Button type="button" variant="outline" onClick={() => setNameDialog(null)}>Cancel</Button><Button type="submit" disabled={!draftName.trim()}>{nameDialog?.mode === 'rename' ? 'Rename' : nameDialog?.mode === 'duplicate' ? 'Duplicate' : 'Create'}</Button></div></form>
    </DialogContent></Dialog>

    <Dialog open={libraryOpen} onOpenChange={setLibraryOpen}><DialogContent ref={addResize.sheet} style={addResize.style} className="collections-dialog collections-list-dialog collections-library-dialog"><div className="collections-list-scroll">
      <DialogTitle>{libraryInto === 'new' ? 'New collection from library' : 'Add from library'}</DialogTitle>
      <DialogDescription>Choose what to include with the same filters as Flashcards. Every card that matches {libraryInto === 'new' ? 'goes into a new collection' : 'is added to the collection you choose'}; the library itself is not changed.</DialogDescription>
      {/* Same closing block as the pasted-list form: name or "Add them to" destination, then Cancel and the counted action. */}
      {libraryOpen && <FlashcardsPage picker={{ footer: (cards, selection, ready) => {
        const preview = collectionImportPreview(cards.map(card => card.id), libraryExisting, excludedNames);
        return <form className="collections-dialog-form collections-load-form collections-library-footer" onSubmit={event => { event.preventDefault(); createFromLibrary(cards, selection); }}>
        {exclusionControls}
        <section className="collections-load-preview" aria-label="Selection preview">
          <div className="collections-export-caption"><span>Preview</span><span role="status">{!ready && !cards.length ? 'No cards match' : !ready ? 'Loading cards…' : `${plural(preview.added, 'card')} will be added${preview.already ? ` · ${preview.already} already in collection` : ''}${preview.excluded ? ` · ${preview.excluded} excluded` : ''}`}</span></div>
          {/* Same rows as the pasted-list preview; a large selection lists its first cards only. */}
          {cards.length > 0 && <div className="collections-load-rows">{cards.slice(0, LIBRARY_PREVIEW_ROWS).map(card => previewRow(card.hanzi, card.id, card.libraryKind, card, undefined, libraryExisting))}
            {cards.length > LIBRARY_PREVIEW_ROWS && <div className="collections-load-row collections-load-more"><span/><span>and {plural(cards.length - LIBRARY_PREVIEW_ROWS, 'more card')}</span><span/></div>}</div>}
        </section>
        {libraryInto === 'new' && <div><label htmlFor="library-collection-name">Collection name</label><Input id="library-collection-name" maxLength={60} value={libraryName} onChange={event => setLibraryName(event.target.value)} placeholder={uniqueCollectionName(bookmarkCollections, selection || 'From library')}/></div>}
        {libraryInto === 'current' && <fieldset className="collections-merge-group"><legend>Add them to</legend>
          <FilterSelect value={libraryTarget} onValueChange={setLibraryTarget} label="Collection" ariaLabel="Destination collection" items={bookmarkCollections.map(collection => ({ value: collection.id, label: collection.name }))}/>
        </fieldset>}
        <div className="collections-dialog-actions"><Button type="button" variant="outline" onClick={() => setLibraryOpen(false)}>Cancel</Button><Button type="submit" disabled={!ready || !preview.added}>{libraryInto === 'new' ? 'Create collection' : 'Add to collection'}{ready ? ` · ${plural(preview.added, 'card')}` : ''}</Button></div>
      </form>; } }}/>}
    </div><DetailSheetResizeHandle resize={addResize} label="Resize form width"/>
    </DialogContent></Dialog>

    <OwnEntriesDialog open={ownOpen} onOpenChange={setOwnOpen} entries={ownEntries} collections={bookmarkCollections} target={current.id} known={hanzi => [...vocabulary.values()].some(word => word.hanzi === hanzi && !ownEntries.some(entry => entry.id === word.id))} onAdd={addOwnWords} onUpdate={ownEntryActions.update} onRemove={ownEntryActions.remove}/>

    <Dialog open={listOpen} onOpenChange={setListOpen}><DialogContent ref={addResize.sheet} style={addResize.style} className="collections-dialog collections-list-dialog"><div className="collections-list-scroll">
      <DialogTitle>{listInto === 'new' ? 'New collection from characters/words' : 'Load characters/words'}</DialogTitle>
      <DialogDescription>Type or paste Hanzi, one entry per line, or choose a .txt or .csv file (only its first column is read). Each line becomes a card with exactly that written form{listInto === 'new' ? ', in a new collection.' : ', added to the collection you choose.'} For a word the library does not have, write the line as Hanzi | pinyin | translation to add it as your own word.</DialogDescription>
      <form className="collections-dialog-form collections-load-form" onSubmit={event => { event.preventDefault(); loadList(); }}>
        <div><label htmlFor="hanzi-list-text">Hanzi list</label><Textarea id="hanzi-list-text" lang="zh-CN" rows={4} autoFocus value={listText} onChange={event => setListText(event.target.value)} placeholder={'他们\n其他\n打卡 | da3 ka3 | to clock in'}/></div>
        <div className="collections-load-file"><Button type="button" variant="outline" size="sm" onClick={() => listInput.current?.click()}><Upload aria-hidden="true"/>Choose a file</Button><span>{plural(listText.split(/\r\n|\r|\n/).filter(line => line.trim()).length, 'line')}</span></div>
        <input ref={listInput} type="file" accept=".txt,.csv,.tsv,text/plain,text/csv" hidden aria-label="Hanzi list file to load" onChange={event => { void readListFile(event.target.files?.[0]); }}/>
        <fieldset className="collections-merge-group"><legend>Read each line as</legend>
          <div className="collections-load-segments" role="group" aria-label="Read each line as">{([['auto', 'Best match'], ['words', 'Words only'], ['characters', 'Characters only']] as const).map(([mode, label]) => <Button type="button" variant="ghost" key={mode} aria-pressed={listMode === mode} onClick={() => setListMode(mode)}>{label}</Button>)}</div>
          <p className="collections-load-help">{listMode === 'auto' ? 'Tries a word first, then a character, component, then radical.' : listMode === 'words' ? 'Matches words, idioms and phrases only.' : 'Matches exact character cards only.'}</p>
        </fieldset>
        {/* Every line no library holds, gathered here so it can be fixed without hunting through the list. */}
        {listOwn.rows.length > 0 && <section className="collections-load-preview missing-entries" aria-label="Not in the library">
          <div className="collections-export-caption"><span>Not in the library</span><span role="status">{plural(listOwn.rows.length, 'line')}{listOwn.drafts.size ? ` · ${plural(listOwn.drafts.size, 'own word')}` : ''}</span></div>
          <p className="collections-load-help">{listOwn.allowOwn ? `Correct the Hanzi, or give its pinyin and a translation to add it as your own word. ${PINYIN_NUMBER_HELP}` : 'Correct the Hanzi. Own words can be added with Best match or Words only.'}</p>
          <div className="collections-load-rows missing-entry-rows">{listOwn.rows.map(({ row, draft, error }) => <MissingEntryRow key={row.line} value={row} allowOwn={listOwn.allowOwn} ready={Boolean(draft)} error={error} onCommit={next => editListLine(row.line, next)}/>)}</div>
        </section>}
        {exclusionControls}
        <section className="collections-load-preview" aria-label="List preview">
          <div className="collections-export-caption"><span>Preview</span><span role="status">{!listText.trim() ? 'Nothing entered yet' : !listResolved ? 'Loading cards…' : `${plural(listNewCount, 'card')} will be added${listPreview.already ? ` · ${listPreview.already} already in collection` : ''}${listPreview.excluded ? ` · ${listPreview.excluded} excluded` : ''} · ${listResolved.missing.length - listOwn.drafts.size + listParsed.skipped} left out`}</span></div>
          {listResolved && listText.trim() && <div className="collections-load-rows">{[...new Set(listText.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).map(hanziListCell).filter(Boolean))].slice(0, 5000).map(text => {
            // Preview uses the resolver's exact ID, never a second independently chosen match.
            const item = listResolved.items.find(item => item.hanzi === text);
            return previewRow(text, item?.id, item?.kind, undefined, listOwn.drafts.get(text), listExisting);
          })}</div>}
        </section>
        {listInto === 'new' && <div><label htmlFor="hanzi-list-name">Collection name</label><Input id="hanzi-list-name" maxLength={60} value={listName} onChange={event => setListName(event.target.value)} placeholder={uniqueCollectionName(bookmarkCollections, 'Loaded list')}/></div>}
        {listInto === 'current' && <fieldset className="collections-merge-group"><legend>Add them to</legend>
          <FilterSelect value={listTarget} onValueChange={setListTarget} label="Collection" ariaLabel="Destination collection" items={bookmarkCollections.map(collection => ({ value: collection.id, label: collection.name }))}/>
        </fieldset>}
        <div className="collections-dialog-actions"><Button type="button" variant="outline" onClick={() => setListOpen(false)}>Cancel</Button><Button type="submit" disabled={!listNewCount}>{listInto === 'new' ? 'Create collection' : 'Add to collection'}{listCardCount ? ` · ${plural(listNewCount, 'card')}` : ''}</Button></div>
      </form>
    </div><DetailSheetResizeHandle resize={addResize} label="Resize form width"/>
    </DialogContent></Dialog>

    <Dialog open={pending !== null && workspaceConfirm === null && !exportOpen} onOpenChange={open => { if (!open) setPending(null); }}><DialogContent className="collections-dialog collections-export-dialog">
      <DialogTitle>Import workspace</DialogTitle>
      <DialogDescription>Import a workspace or compilation file. Choose one action for all its collections.</DialogDescription>
      {pending && <>
        <section className="collections-export-section" aria-label="Import preview">
          <div className="collections-export-caption"><span>Preview</span><span>{plural(pending.collections.length, 'collection')} · {plural(pending.collections.reduce((count, collection) => count + collection.items.length, 0), 'item')}</span></div>
          <p className="library-note">{pending.fileName}</p>
          <div className="collections-export-box"><div className="collections-export-list">{pending.collections.map((collection, index) => <div className="collections-export-row" key={index}><Bookmark size={14} aria-hidden="true"/><span className="collections-list-name">{collection.name}</span><span className="collections-list-count">{plural(collection.items.length, 'item')}</span></div>)}</div></div>
        </section>
        <fieldset className="collections-merge-group"><legend className="eyebrow">IMPORT MODE</legend>
          <RadioGroup value={importMode} onValueChange={value => setImportMode(value === 'replace' ? 'replace' : 'merge')} aria-label="Import mode">
            <label className={`collections-export-format${importMode === 'merge' ? ' is-selected' : ''}`} htmlFor="workspace-import-merge"><RadioGroupItem id="workspace-import-merge" value="merge"/><span><strong>Merge into this workspace</strong><small>Keep existing collections; combine cards in collections with the same name, without duplicates.</small></span></label>
            <label className={`collections-export-format${importMode === 'replace' ? ' is-selected' : ''}`} htmlFor="workspace-import-replace"><RadioGroupItem id="workspace-import-replace" value="replace"/><span><strong>Replace this workspace</strong><small>Remove current collections and restore only those in the file. Default is always kept.</small></span></label>
          </RadioGroup>
        </fieldset>
        <div className="collections-dialog-actions"><Button variant="outline" onClick={() => setPending(null)}>Cancel</Button><Button onClick={() => importMode === 'replace' ? setWorkspaceConfirm('replace') : applyWorkspaceImport()}><Upload aria-hidden="true"/>{importMode === 'replace' ? 'Replace workspace' : 'Merge workspace'}</Button></div>
      </>}
    </DialogContent></Dialog>

    <AlertDialog open={workspaceConfirm !== null} onOpenChange={open => { if (!open) setWorkspaceConfirm(null); }}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{workspaceConfirm === 'replace' ? 'Replace this workspace?' : 'Start a new workspace?'}</AlertDialogTitle>
        <AlertDialogDescription>{workspaceConfirm === 'replace' ? 'All current collections and their bookmarks will be replaced by the file’s collections.' : 'All current collections and their bookmarks will be removed. A fresh, empty Default collection will remain.'} Export your current workspace first if you want to keep a copy. Library cards and preferences are not affected.</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><Button variant="outline" onClick={() => { setWorkspaceConfirm(null); exportAll(); }}><Download aria-hidden="true"/>Export first</Button><AlertDialogAction onClick={confirmWorkspace}>{workspaceConfirm === 'replace' ? 'Replace workspace' : 'Start fresh'}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>

    <AlertDialog open={confirm !== null} onOpenChange={open => { if (!open) setConfirm(null); }}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{confirm?.action === 'delete' ? `Delete “${confirm.name}”?` : `Clear “${confirm?.name}”?`}</AlertDialogTitle>
        <AlertDialogDescription>{confirm?.action === 'delete' ? `The collection and its ${plural(confirm.count, 'bookmark')} will be removed from this browser.` : `All ${plural(confirm?.count ?? 0, 'bookmark')} will be removed from this collection.`} The cards themselves are not affected. Export it first if you want a copy.</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={runConfirm}>{confirm?.action === 'delete' ? 'Delete' : 'Clear'}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </div>;
}

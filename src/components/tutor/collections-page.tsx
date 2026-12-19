import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Bookmark, Copy, Download, FolderPlus, Layers, Merge, Pencil, Printer, Trash2, Upload, Eraser, CircleHelp, ListPlus, Library, MoreHorizontal, Search, FileText, ChevronDown, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { FilterSelect } from './filter-select';
import { DetailSheetResizeHandle, useDetailSheetResize } from './detail-sheet';
import { RecordLayoutToggle } from './library-tools';
import { exampleSearchMatches } from '@/lib/example-search';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { COLLECTION_FILE_MAX_BYTES, DEFAULT_COLLECTION_ID, importTarget, uniqueCollectionName, type BookmarkCollection, type CollectionFileItem, type CollectionItemInfo, type ImportMode } from '@/lib/collections';
import { deliverFile } from '@/lib/download-file';
import { collectionArchive, compilationFilename, compilationText, readCompilation } from '@/lib/collection-archive';
import { libraryEntries, savedGlyphEntry, type LibraryEntry, type LibraryKind } from '@/lib/character-library';
import { HANZI_LIST_MODES, parseHanziList, resolveHanziList, type HanziListKind, type HanziListMode } from '@/lib/hanzi-list';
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
import type { SheetGroup } from '@/lib/collection-sheet';

/**
 * Collections: the manager for bookmark collections (lib/collections.ts).
 *
 * Left: every collection, Default always first, with its item count, creation/loading and backup actions.
 * Right: the selected collection's actions (duplicate, rename, export, clear/delete, play)
 * and three tabs: Cards previews its cards grouped by record type, using the same small
 * cards as the "In a …" sections; Merge combines it with other collections, into itself or
 * into a new collection, without changing the collections it reads from; Print lays the
 * cards out as a paper practice sheet with its solution (collection-print.tsx).
 * Sidebar: New collection from library (the Flashcards "what" filters in a window; every card they
 * match becomes a new collection), Load characters/words (a plain Hanzi list, one entry per line, pasted or from a
 * .txt/.csv file; each line becomes its most advanced card — lib/hanzi-list.ts), Import JSON
 * (compilation JSON or a ZIP containing that single JSON) and Export all.
 *
 * Cards use one shared Grid/List choice; submitted search matches recorded Hanzi, pinyin and meaning.
 * Inputs: `selected` is the collection ID from the URL (unknown or absent = Default) and
 * `tab` the open tab; `onSelect` writes both back, so Back/Forward restore them.
 * State kept here: the open dialog, files waiting for a merge/replace/new-name decision, the
 * unapplied Merge choices, and the last status line. Collections themselves live in the workspace (browser storage).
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
export type CollectionsTab = 'cards' | 'merge' | 'print';
type Confirm = { action: 'delete' | 'clear'; id: string; name: string; count: number };
type PendingImport = { fileName: string; name: string; items: CollectionFileItem[] };

/** Rows listed in the library selection preview before the remainder is summarised. */
const LIBRARY_PREVIEW_ROWS = 200;
const glyphKind = (id: string): LibraryKind | undefined => (['Characters', 'Components', 'Radicals', 'Strokes'] as const).find(kind => id.startsWith(`${kind}:`));
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

export function CollectionsPage({ selected, tab = 'cards', query = '', onQuery, onSelect }: { query?: string; onQuery?: (query: string) => void; selected?: string | undefined; tab?: CollectionsTab; onSelect: (id: string | undefined, options?: { replace?: boolean; tab?: CollectionsTab }) => void }) {
  const { bookmarkCollections, collectionActions, toggleSaved, items, catalogVersion, vocabularyReady, sentencePhrasesReady, ensureVocabulary, ensureSentencePhrases } = useWorkspace();
  const [listView, setListView] = useState(false);
  const [searchDraft, setSearchDraft] = useState(query);
  useEffect(() => { setSearchDraft(query); }, [query]);
  const [idioms, setIdioms] = useState<Word[] | null>(null);
  const [nameDialog, setNameDialog] = useState<NameDialog | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [pending, setPending] = useState<PendingImport[]>([]);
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
  // Shared library picker fixes creation versus adding, without changing the Flashcards session.
  // Both "add cards" windows share one remembered width; only one is ever open.
  const addResize = useDetailSheetResize('tutor-collections-add-width');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryName, setLibraryName] = useState('');
  const [libraryInto, setLibraryInto] = useState<'new' | 'current'>('new');
  const [libraryTarget, setLibraryTarget] = useState('');
  // Merge tab drafts: nothing changes until Merge is pressed.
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
  // One preview row for every "add cards" form (pasted list and library selection): written form,
  // primary reading + lead meaning from the exact record, and its kind; unmatched lines read "Left out".
  const previewRow = (text: string, id: string | undefined, kind: string | undefined, fallback?: { pinyin: string; meaning: string }) => {
    const record = id ? resolve(id) : undefined;
    const reading = record?.word?.pinyin ?? record?.entry?.pinyin ?? fallback?.pinyin;
    const meaning = record?.word ? wordLead(record.word).lead : record?.entry ? glyphLead(record.group, record.hanzi, record.entry.pinyin, record.entry.meaning).lead : fallback?.meaning ?? '';
    return <div className={`collections-load-row${id ? '' : ' is-left-out'}`} key={id ?? text}><span lang={id ? 'zh-CN' : undefined}>{text}</span><span>{id ? <><span className="pinyin">{reading}</span> {meaning}</> : 'Not in the library, left out'}</span><span className="collections-load-kind">{id ? (kind ?? record?.group ?? 'Card').replace(/s$/, '') : 'Left out'}</span></div>;
  };
  const describe = (id: string): CollectionItemInfo | undefined => { const found = resolve(id); return found ? { kind: found.group, hanzi: found.hanzi } : undefined; };

  const current = bookmarkCollections.find(collection => collection.id === selected) ?? bookmarkCollections[0]!;
  const isDefault = current.id === DEFAULT_COLLECTION_ID;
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
  const openList = (into: 'new' | 'current') => { setListText(''); setListName(''); setListInto(into); setListTarget(current.id); setListMode('auto'); setListOpen(true); };
  const readListFile = async (file: File | undefined) => {
    if (listInput.current) listInput.current.value = '';
    if (!file) return;
    if (file.size > COLLECTION_FILE_MAX_BYTES) { setStatus({ tone: 'error', lines: [`${file.name}: too large to be a list.`] }); return; }
    setListText(await file.text());
    if (!listName.trim()) setListName(file.name.replace(/\.[^.]+$/, ''));
  };
  const loadList = () => {
    if (!listResolved?.items.length) return;
    const destination = bookmarkCollections.find(collection => collection.id === listTarget) ?? current;
    const name = listInto === 'current' ? destination.name : listName.trim() || 'Loaded list';
    const result = collectionActions.importFile({ name, items: listResolved.items }, listInto === 'current' ? 'merge' : 'copy', name);
    const { missing: notFound } = listResolved;
    const target = listInto === 'current' ? destination.name : uniqueCollectionName(bookmarkCollections, name);
    setStatus({ tone: 'ok', lines: [`Loaded ${listResolved.counts.map(({ kind, count }) => `${count.toLocaleString('en-US')} ${count === 1 ? kind.slice(0, -1).toLowerCase() : kind.toLowerCase()}`).join(', ')} into “${target}”${result.added < listResolved.items.length ? ` (${plural(result.added, 'new item')}, the rest were already there)` : ''}.`,
      ...(notFound.length ? [`Not found, so not added (${notFound.length.toLocaleString('en-US')}): ${notFound.slice(0, 40).join('、')}${notFound.length > 40 ? '…' : ''}`] : [])] });
    setListOpen(false);
    onSelect(result.id === DEFAULT_COLLECTION_ID ? undefined : result.id, { tab: 'cards' });
  };

  // The Flashcards filters hand over their whole matching pool; card IDs are the exact record
  // IDs bookmarks use, so the new collection behaves like any hand-made one.
  const openLibrary = (into: 'new' | 'current') => { setLibraryInto(into); setLibraryTarget(current.id); setLibraryName(''); setLibraryOpen(true); };
  const createFromLibrary = (cards: FlashCard[], selection: string) => {
    if (!cards.length) return;
    const destination = bookmarkCollections.find(collection => collection.id === libraryTarget) ?? current;
    const name = libraryInto === 'current' ? destination.name : libraryName.trim() || selection || 'From library';
    const shown = libraryInto === 'current' ? name : uniqueCollectionName(bookmarkCollections, name);
    const result = collectionActions.importFile({ name, items: cards.map(card => ({ id: card.id, kind: card.libraryKind ?? '', hanzi: card.hanzi })) }, libraryInto === 'current' ? 'merge' : 'copy', name);
    setStatus({ tone: 'ok', lines: [libraryInto === 'current' ? `Added ${plural(result.added, 'new card')} from the library to “${shown}”.` : `Created “${shown}” with ${plural(result.added, 'card')} from the library.`] });
    setLibraryOpen(false);
    onSelect(result.id, { tab: 'cards' });
  };

  // Every download is the same compilation contract, including a one-collection export.
  const exportCollections = (collections: BookmarkCollection[], zipped: boolean) => {
    if (!collections.length) return;
    try {
      const text = compilationText(collections, describe);
      const date = exportOpen && exportDate ? exportDate : new Date();
      const blob = new Blob([zipped ? collectionArchive(text, compilationFilename(false, date)) : text], { type: zipped ? 'application/zip' : 'application/json' });
      void deliverFile(blob, compilationFilename(zipped, date)).then(() => {
        setStatus({ tone: 'ok', lines: [`Exported ${plural(collections.length, 'collection')} in one compilation${zipped ? ' ZIP' : ' JSON'} file.`] });
        setExportOpen(false);
      }).catch(() => setStatus({ tone: 'error', lines: ['Could not export collections. Please try again.'] }));
    } catch { setStatus({ tone: 'error', lines: ['Could not export collections. Please try again.'] }); }
  };
  const exportOne = (collection: BookmarkCollection) => exportCollections([collection], false);
  const exportAll = () => { setExportDate(new Date()); setExportIds(bookmarkCollections.map(collection => collection.id)); setExportZip(false); setExportFilter(''); setExportOpen(true); };
  const exportSelected = bookmarkCollections.filter(collection => exportIds.includes(collection.id));
  const exportItemCount = exportSelected.reduce((count, collection) => count + collection.itemIds.length, 0);
  // Name filtering only narrows the checklist; hidden selections remain in the compilation.
  const exportVisible = bookmarkCollections.filter(collection => collection.name.toLocaleLowerCase().includes(exportFilter.trim().toLocaleLowerCase()));
  const exportAllChecked = exportSelected.length === bookmarkCollections.length;


  const applyImport = (file: PendingImport, mode: ImportMode, copyName?: string): string => {
    const result = collectionActions.importFile(file, mode, copyName);
    const unmatched = librariesReady ? file.items.filter(item => !resolve(item.id)).length : 0;
    onSelect(result.id === DEFAULT_COLLECTION_ID ? undefined : result.id);
    return `${file.fileName}: ${plural(result.added, 'item')} added${mode === 'replace' ? ' (replaced the old list)' : ''}${unmatched ? `, ${unmatched.toLocaleString('en-US')} not found in this app (kept)` : ''}.`;
  };
  const readFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const lines: string[] = [];
    const conflicts: PendingImport[] = [];
    let failed = false;
    for (const file of Array.from(files)) {
      if (file.size > COLLECTION_FILE_MAX_BYTES) { lines.push(`${file.name}: too large to be a collection file.`); failed = true; continue; }
      const parsed = readCompilation(new Uint8Array(await file.arrayBuffer()), file.name.toLowerCase().endsWith('.zip'));
      if (!parsed.ok) { lines.push(`${file.name}: ${parsed.error}`); failed = true; continue; }
      for (const collection of parsed.collections) {
        const next = { fileName: file.name, name: collection.name, items: collection.items };
        // Queue all collections, not only conflicts: later decisions must not be overwritten
        // by a stale render or by duplicate names inside the same compilation.
        conflicts.push(next);
      }
    }
    if (fileInput.current) fileInput.current.value = '';
    setPending(conflicts);
    setStatus(lines.length ? { tone: failed ? 'error' : 'ok', lines } : null);
  };
  const decide = (mode: ImportMode, copyName?: string) => {
    const [file, ...rest] = pending;
    if (!file) return;
    const line = applyImport(file, mode, copyName);
    setPending(rest);
    setStatus(previous => ({ tone: previous?.tone ?? 'ok', lines: [...(previous?.lines ?? []), line] }));
  };

  // Import non-conflicting collections in order; same-name collections use the existing
  // Merge / Replace / Import as new dialog. Each workspace update precedes the next item.
  useEffect(() => {
    const file = pending[0];
    if (!file || importTarget(bookmarkCollections, file.name)) return;
    const line = applyImport(file, 'copy');
    setPending(rest => rest.slice(1));
    setStatus(previous => ({ tone: previous?.tone ?? 'ok', lines: [...(previous?.lines ?? []), line] }));
  }, [pending, bookmarkCollections]);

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
  const others = bookmarkCollections.filter(collection => collection.id !== current.id);
  const ticked = others.filter(collection => mergeSources.includes(collection.id));
  const mergedCount = new Set([...current.itemIds, ...ticked.flatMap(collection => collection.itemIds)]).size;
  const mergeGain = mergedCount - current.itemIds.length;
  const runMerge = () => {
    if (!ticked.length) return;
    const ids = ticked.map(collection => collection.id);
    const names = ticked.map(collection => `“${collection.name}”`).join(', ');
    const result = mergeInto === 'new' ? collectionActions.merge([current.id, ...ids], { name: mergeName.trim() || `${current.name} merged` }) : collectionActions.merge(ids, { id: current.id });
    setStatus({ tone: 'ok', lines: [mergeInto === 'new' ? `Merged “${current.name}” and ${names} into a new collection (${plural(result.added, 'item')}).` : `Merged ${names} into “${current.name}”: ${plural(result.added, 'new item')} added.`] });
    setMergeSources([]); setMergeName(''); setMergeInto('current');
    onSelect(result.id === DEFAULT_COLLECTION_ID ? undefined : result.id, { tab: 'cards' });
  };
  const conflict = pending[0];
  const section = (label: string, count: number, icon: ReactNode, children: ReactNode) => <section key={label} className="glyph-usage-section collections-section" aria-label={label}>
    <h3 className="eyebrow">{icon}{`${label} (${count.toLocaleString('en-US')})`.toUpperCase()}</h3>{children}
  </section>;

  return <div className="page-enter library-page collections-page">
    <div className="page-heading library-heading has-heading-mark"><div><div className="eyebrow">SAVE · GROUP · SHARE</div><h1>Collections</h1></div>{/* Decorative title mark, as on Glyphs (汉字). */}<span className="heading-hanzi" lang="zh-CN" aria-hidden="true">收藏<span>shōu cáng</span></span></div>
      <input ref={fileInput} type="file" accept="application/json,application/zip,.json,.zip" multiple hidden aria-label="Compilation files to import" onChange={event => { void readFiles(event.target.files); }}/>

    {status && <div className={`collections-status${status.tone === 'error' ? ' is-error' : ''}`} role={status.tone === 'error' ? 'alert' : 'status'}>{status.lines.map((line, index) => <p key={index}>{line}</p>)}</div>}

    <div className="collections-layout">
      <aside className="collections-sidebar">
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" className="collections-new"><FolderPlus aria-hidden="true"/>New collection<ChevronDown aria-hidden="true" className="collections-new-chevron"/></Button></DropdownMenuTrigger><DropdownMenuContent align="start" className="collections-new-menu">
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
          <Button variant="outline" onClick={() => fileInput.current?.click()} title="Import JSON / ZIP"><Upload aria-hidden="true"/>Import</Button>
          <Button variant="outline" onClick={exportAll}><Download aria-hidden="true"/>Export all</Button>
        </div>
        <p className="collections-storage-note">Stored in this browser only. Export to back up or move devices.</p></div>
      </aside>

      <div className="collections-preview">
        <div className="collections-preview-head">
          <div><h2>{current.name}</h2><p>{plural(current.itemIds.length, 'item')}</p></div>
          <div className="collections-preview-actions">
            <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm"><Plus aria-hidden="true"/>Add words<ChevronDown aria-hidden="true"/></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="collections-add-menu">
                <DropdownMenuLabel className="collections-add-caption">Add to <strong>{current.name}</strong></DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => openLibrary('current')}><Library aria-hidden="true"/><span className="collections-menu-copy"><strong>From library</strong><small>Pick entries by course or filters</small></span></DropdownMenuItem>
                <DropdownMenuItem onSelect={() => openList('current')}><ListPlus aria-hidden="true"/><span className="collections-menu-copy"><strong>From list of characters or words</strong><small>Paste a list or choose a file</small></span></DropdownMenuItem>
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
          <span className="stroke-tab-item"><Button type="button" variant="ghost" role="tab" className="stroke-tab" aria-selected={tab === 'merge'} onClick={() => { if (tab !== 'merge') onSelect(isDefault ? undefined : current.id, { replace: true, tab: 'merge' }); }}><Merge size={13} aria-hidden="true"/>Merge</Button></span>
          <span className="stroke-tab-item"><Button type="button" variant="ghost" role="tab" className="stroke-tab" aria-selected={tab === 'print'} onClick={() => { if (tab !== 'print') onSelect(isDefault ? undefined : current.id, { replace: true, tab: 'print' }); }}><Printer size={13} aria-hidden="true"/>Print</Button></span>
        </div></div></div>
          {tab === 'cards' && <div className="collections-card-tools"><form className="search-field" onSubmit={event => { event.preventDefault(); onQuery?.(searchDraft.trim()); }}><Search aria-hidden="true"/><input type="search" aria-label="Search collection items" placeholder={`Search ${current.itemIds.length} items`} value={searchDraft} onChange={event => { setSearchDraft(event.target.value); if (!event.target.value) onQuery?.(''); }}/></form><RecordLayoutToggle list={listView} onChange={setListView}/></div>}
        </div>

        {tab === 'print' ? <CollectionPrint key={current.id} name={current.name} groups={sheetGroups} loading={!librariesReady} unmatched={librariesReady ? missing.length : 0}/> : tab === 'merge' ? <section className="collections-merge" aria-label={`Merge collections with ${current.name}`}>
          {others.length === 0
            ? <p className="library-note">There is only one collection so far. Create, duplicate or import another one to merge it with “{current.name}”.</p>
            : <>
              <p className="library-note">Combine “{current.name}” with other collections. A card saved in more than one is kept once, and the collections you tick stay as they are.</p>
              <fieldset className="collections-merge-group"><legend className="eyebrow">COLLECTIONS TO MERGE WITH “{current.name.toUpperCase()}”</legend>
                {others.map(collection => { const id = `merge-source-${collection.id}`; const on = mergeSources.includes(collection.id); return <div key={collection.id} className="collections-merge-row">
                  <Checkbox id={id} checked={on} onCheckedChange={checked => setMergeSources(previous => checked === true ? [...previous.filter(other => other !== collection.id), collection.id] : previous.filter(other => other !== collection.id))}/>
                  <label htmlFor={id}><span className="collections-list-name">{collection.name}</span><span className="collections-list-count">{plural(collection.itemIds.length, 'item')}</span></label>
                </div>; })}
              </fieldset>
              <fieldset className="collections-merge-group"><legend className="eyebrow">SAVE THE RESULT IN</legend>
                <RadioGroup value={mergeInto} onValueChange={value => setMergeInto(value === 'new' ? 'new' : 'current')} aria-label="Save the result in">
                  <div className="collections-merge-row"><RadioGroupItem id="merge-into-current" value="current"/><label htmlFor="merge-into-current"><span className="collections-list-name">“{current.name}”</span><span className="collections-list-count">add the other cards to this collection</span></label></div>
                  <div className="collections-merge-row"><RadioGroupItem id="merge-into-new" value="new"/><label htmlFor="merge-into-new"><span className="collections-list-name">A new collection</span><span className="collections-list-count">keep every collection unchanged</span></label></div>
                </RadioGroup>
                {mergeInto === 'new' && <div className="collections-dialog-form collections-merge-name"><label htmlFor="merge-new-name">New collection name</label><Input id="merge-new-name" maxLength={60} value={mergeName} onChange={event => setMergeName(event.target.value)} placeholder={uniqueCollectionName(bookmarkCollections, `${current.name} merged`)}/></div>}
              </fieldset>
              <p className="collections-merge-summary" role="status">{!ticked.length ? 'Tick at least one collection to merge.' : mergeInto === 'new' ? `The new collection will hold ${plural(mergedCount, 'item')}.` : `“${current.name}” will gain ${plural(mergeGain, 'new item')} and hold ${plural(mergedCount, 'item')}.`}</p>
              <div className="collections-merge-actions"><Button disabled={!ticked.length} onClick={runMerge}><Merge aria-hidden="true"/>Merge</Button></div>
            </>}
        </section> : <>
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

    <Dialog open={exportOpen} onOpenChange={setExportOpen}><DialogContent className="collections-dialog collections-export-dialog">
      <div className="collections-export-heading"><DialogTitle>Export collections</DialogTitle>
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
      {libraryOpen && <FlashcardsPage picker={{ footer: (cards, selection, ready) => <form className="collections-dialog-form collections-load-form collections-library-footer" onSubmit={event => { event.preventDefault(); createFromLibrary(cards, selection); }}>
        <section className="collections-load-preview" aria-label="Selection preview">
          <div className="collections-export-caption"><span>Preview</span><span role="status">{!ready && !cards.length ? 'No cards match' : !ready ? 'Loading cards…' : `${plural(cards.length, 'card')} will be added`}</span></div>
          {/* Same rows as the pasted-list preview; a large selection lists its first cards only. */}
          {cards.length > 0 && <div className="collections-load-rows">{cards.slice(0, LIBRARY_PREVIEW_ROWS).map(card => previewRow(card.hanzi, card.id, card.libraryKind, card))}
            {cards.length > LIBRARY_PREVIEW_ROWS && <div className="collections-load-row collections-load-more"><span/><span>and {plural(cards.length - LIBRARY_PREVIEW_ROWS, 'more card')}</span><span/></div>}</div>}
        </section>
        {libraryInto === 'new' && <div><label htmlFor="library-collection-name">Collection name</label><Input id="library-collection-name" maxLength={60} value={libraryName} onChange={event => setLibraryName(event.target.value)} placeholder={uniqueCollectionName(bookmarkCollections, selection || 'From library')}/></div>}
        {libraryInto === 'current' && <fieldset className="collections-merge-group"><legend>Add them to</legend>
          <FilterSelect value={libraryTarget} onValueChange={setLibraryTarget} label="Collection" ariaLabel="Destination collection" items={bookmarkCollections.map(collection => ({ value: collection.id, label: collection.name }))}/>
        </fieldset>}
        <div className="collections-dialog-actions"><Button type="button" variant="outline" onClick={() => setLibraryOpen(false)}>Cancel</Button><Button type="submit" disabled={!ready}>{libraryInto === 'new' ? 'Create collection' : 'Add to collection'}{ready ? ` · ${plural(cards.length, 'card')}` : ''}</Button></div>
      </form> }}/>}
    </div><DetailSheetResizeHandle resize={addResize} label="Resize form width"/>
    </DialogContent></Dialog>

    <Dialog open={listOpen} onOpenChange={setListOpen}><DialogContent ref={addResize.sheet} style={addResize.style} className="collections-dialog collections-list-dialog"><div className="collections-list-scroll">
      <DialogTitle>{listInto === 'new' ? 'New collection from characters/words' : 'Load characters/words'}</DialogTitle>
      <DialogDescription>Type or paste Hanzi, one entry per line, or choose a .txt or .csv file (only its first column is read). Each line becomes a card with exactly that written form{listInto === 'new' ? ', in a new collection.' : ', added to the collection you choose.'}</DialogDescription>
      <form className="collections-dialog-form collections-load-form" onSubmit={event => { event.preventDefault(); loadList(); }}>
        <div><label htmlFor="hanzi-list-text">Hanzi list</label><Textarea id="hanzi-list-text" lang="zh-CN" rows={4} autoFocus value={listText} onChange={event => setListText(event.target.value)} placeholder={'他们\n其他\n木'}/></div>
        <div className="collections-load-file"><Button type="button" variant="outline" size="sm" onClick={() => listInput.current?.click()}><Upload aria-hidden="true"/>Choose a file</Button><span>{plural(listText.split(/\r\n|\r|\n/).filter(line => line.trim()).length, 'line')}</span></div>
        <input ref={listInput} type="file" accept=".txt,.csv,.tsv,text/plain,text/csv" hidden aria-label="Hanzi list file to load" onChange={event => { void readListFile(event.target.files?.[0]); }}/>
        <fieldset className="collections-merge-group"><legend>Read each line as</legend>
          <div className="collections-load-segments" role="group" aria-label="Read each line as">{([['auto', 'Best match'], ['words', 'Words only'], ['characters', 'Characters only']] as const).map(([mode, label]) => <Button type="button" variant="ghost" key={mode} aria-pressed={listMode === mode} onClick={() => setListMode(mode)}>{label}</Button>)}</div>
          <p className="collections-load-help">{listMode === 'auto' ? 'Tries a word first, then a character, component, then radical.' : listMode === 'words' ? 'Matches words, idioms and phrases only.' : 'Matches exact character cards only.'}</p>
        </fieldset>
        <section className="collections-load-preview" aria-label="List preview">
          <div className="collections-export-caption"><span>Preview</span><span role="status">{!listText.trim() ? 'Nothing entered yet' : !listResolved ? 'Loading cards…' : `${plural(listResolved.items.length, 'card')} will be added · ${listResolved.missing.length + listParsed.skipped} left out`}</span></div>
          {listResolved && listText.trim() && <div className="collections-load-rows">{[...new Set(listText.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).map(line => (line.split(/[,;\t]/)[0] ?? '').trim().replace(/^["']+|["']+$/g, '').trim()).filter(Boolean))].slice(0, 5000).map(text => {
            // Preview uses the resolver's exact ID, never a second independently chosen match.
            const item = listResolved.items.find(item => item.hanzi === text);
            return previewRow(text, item?.id, item?.kind);
          })}</div>}
        </section>
        {listInto === 'new' && <div><label htmlFor="hanzi-list-name">Collection name</label><Input id="hanzi-list-name" maxLength={60} value={listName} onChange={event => setListName(event.target.value)} placeholder={uniqueCollectionName(bookmarkCollections, 'Loaded list')}/></div>}
        {listInto === 'current' && <fieldset className="collections-merge-group"><legend>Add them to</legend>
          <FilterSelect value={listTarget} onValueChange={setListTarget} label="Collection" ariaLabel="Destination collection" items={bookmarkCollections.map(collection => ({ value: collection.id, label: collection.name }))}/>
        </fieldset>}
        <div className="collections-dialog-actions"><Button type="button" variant="outline" onClick={() => setListOpen(false)}>Cancel</Button><Button type="submit" disabled={!listResolved?.items.length}>{listInto === 'new' ? 'Create collection' : 'Add to collection'}{listResolved?.items.length ? ` · ${plural(listResolved.items.length, 'card')}` : ''}</Button></div>
      </form>
    </div><DetailSheetResizeHandle resize={addResize} label="Resize form width"/>
    </DialogContent></Dialog>

    <Dialog open={Boolean(conflict && importTarget(bookmarkCollections, conflict.name))} onOpenChange={open => { if (!open) setPending(rest => rest.slice(1)); }}><DialogContent className="collections-dialog">
      <DialogTitle>“{conflict?.name}” already exists</DialogTitle>
      <DialogDescription>{conflict?.fileName} holds {plural(conflict?.items.length ?? 0, 'item')}. Merge it into the collection you already have, replace that collection, or import the file under a new name.</DialogDescription>
      {conflict && <ImportConflictChoices key={`${conflict.fileName}:${pending.length}`} suggestedName={uniqueCollectionName(bookmarkCollections, conflict.name)} onDecide={decide} onSkip={() => setPending(rest => rest.slice(1))}/>}
    </DialogContent></Dialog>

    <AlertDialog open={confirm !== null} onOpenChange={open => { if (!open) setConfirm(null); }}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{confirm?.action === 'delete' ? `Delete “${confirm.name}”?` : `Clear “${confirm?.name}”?`}</AlertDialogTitle>
        <AlertDialogDescription>{confirm?.action === 'delete' ? `The collection and its ${plural(confirm.count, 'bookmark')} will be removed from this browser.` : `All ${plural(confirm?.count ?? 0, 'bookmark')} will be removed from this collection.`} The cards themselves are not affected. Export it first if you want a copy.</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={runConfirm}>{confirm?.action === 'delete' ? 'Delete' : 'Clear'}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </div>;
}

/** The three answers for a file whose collection name already exists (Default included):
 * merge into it, replace it, or import the file as a new collection under a name typed here.
 * Kept as its own component so each waiting file starts with its own suggested name. */
function ImportConflictChoices({ suggestedName, onDecide, onSkip }: { suggestedName: string; onDecide: (mode: ImportMode, copyName?: string) => void; onSkip: () => void }) {
  const [name, setName] = useState(suggestedName);
  return <div className="collections-dialog-choices">
    <Button onClick={() => onDecide('merge')}>Merge<small>Add the new items, keep the old ones</small></Button>
    <Button variant="outline" onClick={() => onDecide('replace')}>Replace<small>Keep only the file's items</small></Button>
    <form className="collections-dialog-form collections-import-new" onSubmit={event => { event.preventDefault(); if (name.trim()) onDecide('copy', name); }}>
      <label htmlFor="import-new-name">Or import it as a new collection named</label>
      <div className="collections-import-new-row"><Input id="import-new-name" maxLength={60} value={name} onChange={event => setName(event.target.value)}/><Button type="submit" variant="outline" disabled={!name.trim()}>Import as new</Button></div>
    </form>
    <Button variant="ghost" onClick={onSkip}>Skip this file</Button>
  </div>;
}

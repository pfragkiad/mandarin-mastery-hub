import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { FilterSelect } from './filter-select';
import { numberedPinyin, ownEntryDraft, parseOwnEntryList, PINYIN_NUMBER_HELP, type OwnEntry, type OwnEntryDraft } from '@/lib/own-entries';

/**
 * Forms for the learner's own words (lib/own-entries.ts): entries the library does not hold.
 *
 * OwnEntriesDialog — the independent form. "One word" has the three fields (Hanzi, pinyin
 * with tone numbers, translation); "Paste a list" takes `Hanzi | pinyin | translation`
 * lines. Both preview the tone-marked reading before anything is added, and the dialog lists
 * the existing own words for editing or deleting.
 *   Inputs: `entries` (existing own words), `collections` + `target` (where new words are
 *   bookmarked; "none" keeps them in Vocabulary only), `known` (written forms the library
 *   already has, for a note — never a block), and the add/update/remove callbacks.
 *   State: the open mode, the field drafts, the entry being edited and the destination.
 *
 * MissingEntryRow — one line of a pasted list that no library holds, editable in place: fix
 * the Hanzi, or give a pinyin and translation so it is added as an own word. Fields are
 * drafts committed only by the checkmark; leaving a field never changes the pasted list.
 */
const NONE = 'none';
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

export function OwnEntriesDialog({ open, onOpenChange, entries, collections, target, known, onAdd, onUpdate, onRemove }: {
  open: boolean; onOpenChange: (open: boolean) => void; entries: readonly OwnEntry[];
  collections: readonly { id: string; name: string }[]; target: string; known: (hanzi: string) => boolean;
  onAdd: (drafts: OwnEntryDraft[], collectionId: string | undefined) => void; onUpdate: (id: string, draft: OwnEntryDraft) => void; onRemove: (id: string) => void;
}) {
  const [mode, setMode] = useState<'one' | 'list'>('one');
  const [hanzi, setHanzi] = useState('');
  const [pinyin, setPinyin] = useState('');
  const [meaning, setMeaning] = useState('');
  const [listText, setListText] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [destination, setDestination] = useState(target);
  // Every opening starts clean and aimed at the collection that was open.
  useEffect(() => { if (open) { setMode('one'); setHanzi(''); setPinyin(''); setMeaning(''); setListText(''); setEditing(null); setDestination(target); } }, [open, target]);

  const one = useMemo(() => ownEntryDraft(hanzi, pinyin, meaning), [hanzi, pinyin, meaning]);
  const reading = useMemo(() => pinyin.trim() ? numberedPinyin(pinyin) : null, [pinyin]);
  const rows = useMemo(() => parseOwnEntryList(listText), [listText]);
  const drafts = mode === 'one' ? (one.ok ? [one.draft] : []) : rows.flatMap(row => row.result.ok ? [row.result.draft] : []);
  const touched = Boolean(hanzi.trim() || pinyin.trim() || meaning.trim());
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!drafts.length) return;
    if (editing) { onUpdate(editing, drafts[0]!); setEditing(null); setHanzi(''); setPinyin(''); setMeaning(''); return; }
    onAdd(drafts, destination === NONE ? undefined : destination);
  };
  const edit = (entry: OwnEntry) => { setMode('one'); setEditing(entry.id); setHanzi(entry.hanzi); setPinyin(entry.numbered); setMeaning(entry.meaning); };

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="collections-dialog collections-list-dialog"><div className="collections-list-scroll">
    <DialogTitle>{editing ? 'Edit your own word' : 'Add your own words'}</DialogTitle>
    <DialogDescription>For words the library does not have. Each needs its Hanzi, its pinyin written with tone numbers and a translation. They become word cards, kept in this browser with your collections.</DialogDescription>
    <form className="collections-dialog-form collections-load-form" onSubmit={submit}>
      {!editing && <div className="collections-load-segments" role="group" aria-label="How to enter">{([['one', 'One word'], ['list', 'Paste a list']] as const).map(([value, label]) => <Button type="button" variant="ghost" key={value} aria-pressed={mode === value} onClick={() => setMode(value)}>{label}</Button>)}</div>}
      {mode === 'one' ? <>
        <div className="own-entry-fields">
          <div><label htmlFor="own-entry-hanzi">Hanzi</label><Input id="own-entry-hanzi" lang="zh-CN" autoFocus maxLength={40} value={hanzi} onChange={event => setHanzi(event.target.value)} placeholder="打卡"/></div>
          <div><label htmlFor="own-entry-pinyin">Pinyin with tone numbers</label><Input id="own-entry-pinyin" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={200} value={pinyin} onChange={event => setPinyin(event.target.value)} placeholder="da3 ka3" aria-describedby="own-entry-pinyin-help"/></div>
          <div className="own-entry-meaning"><label htmlFor="own-entry-meaning">Translation</label><Input id="own-entry-meaning" maxLength={300} value={meaning} onChange={event => setMeaning(event.target.value)} placeholder="to clock in"/></div>
        </div>
        <p className="collections-load-help" id="own-entry-pinyin-help">{PINYIN_NUMBER_HELP}</p>
        <section className="collections-load-preview" aria-label="Entry preview">
          <div className="collections-export-caption"><span>Preview</span><span role="status">{!touched ? 'Nothing entered yet' : one.ok ? 'Ready to add' : one.error}</span></div>
          {touched && <div className="collections-load-rows"><div className={`collections-load-row${one.ok ? '' : ' is-left-out'}`}><span lang="zh-CN">{hanzi.trim() || '—'}</span><span>{reading?.ok ? <span className="pinyin">{reading.pinyin}</span> : null} {meaning.trim()}</span><span className="collections-load-kind">{one.ok ? 'Own word' : 'Incomplete'}</span></div></div>}
          {one.ok && !editing && known(one.draft.hanzi) && <p className="collections-load-help">The library already has a card written {one.draft.hanzi}; yours will be a separate card.</p>}
        </section>
      </> : <>
        <div><label htmlFor="own-entry-list">One word per line: Hanzi | pinyin | translation</label><Textarea id="own-entry-list" lang="zh-CN" rows={5} autoFocus value={listText} onChange={event => setListText(event.target.value)} placeholder={'打卡 | da3 ka3 | to clock in\n唛 | mai4 | mark; label'}/></div>
        <p className="collections-load-help">{PINYIN_NUMBER_HELP}</p>
        <section className="collections-load-preview" aria-label="List preview">
          <div className="collections-export-caption"><span>Preview</span><span role="status">{!rows.length ? 'Nothing entered yet' : `${plural(drafts.length, 'word')} will be added${rows.length > drafts.length ? ` · ${rows.length - drafts.length} to fix` : ''}`}</span></div>
          {rows.length > 0 && <div className="collections-load-rows">{rows.map(row => row.result.ok
            ? <div className="collections-load-row" key={row.line}><span lang="zh-CN">{row.result.draft.hanzi}</span><span><span className="pinyin">{row.result.draft.pinyin}</span> {row.result.draft.meaning}</span><span className="collections-load-kind">Own word</span></div>
            : <div className="collections-load-row is-left-out" key={row.line}><span>{row.text.split(/[|｜]/)[0]?.trim() || '—'}</span><span>{row.result.error}</span><span className="collections-load-kind">Line {row.line + 1}</span></div>)}</div>}
        </section>
      </>}
      {!editing && <fieldset className="collections-merge-group"><legend>Add them to</legend>
        <FilterSelect value={destination} onValueChange={setDestination} label="Collection" ariaLabel="Destination collection" items={[...collections.map(collection => ({ value: collection.id, label: collection.name })), { value: NONE, label: 'None, Vocabulary only' }]}/>
      </fieldset>}
      <div className="collections-dialog-actions">
        <Button type="button" variant="outline" onClick={() => { if (editing) { setEditing(null); setHanzi(''); setPinyin(''); setMeaning(''); } else onOpenChange(false); }}>Cancel</Button>
        <Button type="submit" disabled={!drafts.length}>{editing ? 'Save changes' : `Add${drafts.length ? ` · ${plural(drafts.length, 'word')}` : ''}`}</Button>
      </div>
      {entries.length > 0 && !editing && <section className="collections-load-preview" aria-label="Your own words">
        <div className="collections-export-caption"><span>Your own words</span><span>{plural(entries.length, 'word')}</span></div>
        <div className="collections-load-rows own-entry-list">{entries.map(entry => <div className="collections-load-row" key={entry.id}>
          <span lang="zh-CN">{entry.hanzi}</span><span><span className="pinyin">{entry.pinyin}</span> {entry.meaning}</span>
          <span className="own-entry-row-actions"><Button type="button" variant="ghost" size="icon" aria-label={`Edit ${entry.hanzi}`} onClick={() => edit(entry)}><Pencil aria-hidden="true"/></Button><Button type="button" variant="ghost" size="icon" aria-label={`Delete ${entry.hanzi}`} onClick={() => onRemove(entry.id)}><Trash2 aria-hidden="true"/></Button></span>
        </div>)}</div>
        <p className="collections-load-help">Deleting a word also takes it out of every collection.</p>
      </section>}
    </form>
  </div></DialogContent></Dialog>;
}

export type MissingEntryValue = { hanzi: string; pinyin: string; meaning: string };
export function MissingEntryRow({ value, allowOwn, error, ready, onCommit }: {
  /** What the list line currently says. */ value: MissingEntryValue;
  /** False when the chosen reading mode can only take library cards (Characters only). */ allowOwn: boolean;
  /** Why the typed pinyin/translation cannot be used yet. */ error?: string | undefined;
  /** True once the line will be added as an own word. */ ready: boolean;
  onCommit: (next: MissingEntryValue) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => { setDraft(value); }, [value.hanzi, value.pinyin, value.meaning]);
  const changed = draft.hanzi !== value.hanzi || draft.pinyin !== value.pinyin || draft.meaning !== value.meaning;
  const commit = () => { if (changed) onCommit(draft); };
  // Neither Enter nor leaving a field may accidentally submit the containing import form.
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') event.preventDefault(); };
  const field = (key: keyof MissingEntryValue, label: string, placeholder: string, extra: Record<string, unknown> = {}) =>
    <Input aria-label={`${label} for ${value.hanzi}`} placeholder={placeholder} value={draft[key]} onChange={event => setDraft({ ...draft, [key]: event.target.value })} onKeyDown={onKeyDown} {...extra}/>;
  return <div className={`missing-entry-row${ready ? ' is-ready' : ''}`}>
    <div className="missing-entry-fields">
      {field('hanzi', 'Hanzi', 'Hanzi', { lang: 'zh-CN', className: 'missing-entry-hanzi' })}
      {allowOwn && field('pinyin', 'Pinyin with tone numbers', 'pinyin: da3 ka3', { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, className: 'missing-entry-pinyin' })}
      {allowOwn && field('meaning', 'Translation', 'translation', { className: 'missing-entry-meaning' })}
      {changed && <span className="own-entry-row-actions" role="group" aria-label={`Edit actions for ${value.hanzi}`}>
        <Button type="button" variant="ghost" size="icon" aria-label={`Confirm edit for ${value.hanzi}`} onClick={commit}><Check aria-hidden="true"/></Button>
        <Button type="button" variant="ghost" size="icon" aria-label={`Discard edit for ${value.hanzi}`} onClick={() => setDraft(value)}><X aria-hidden="true"/></Button>
      </span>}
      <span className="collections-load-kind">{ready ? 'Own word' : 'Left out'}</span>
    </div>
    {error && <p className="missing-entry-error">{error}</p>}
  </div>;
}

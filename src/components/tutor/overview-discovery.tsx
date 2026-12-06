import { bookmarkHint, bookmarkLabel, CardDetailsAction, CardPracticeActions } from './record-card-footer';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { CatalogTile } from './characters-page';
import { WordCard } from './word-card';
import { LessonHintsProvider } from './lesson-hints';
import { openDetailsHint } from '@/lib/tile-hints';
import { Bookmark, ChevronDown, ChevronRight, Shuffle, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWorkspace } from './workspace';
import { isSentencePhrasesLoaded, isVocabularyLoaded, vocabularyKind, type Word } from '@/lib/mandarin';
import { randomOverviewWord, randomOverviewIdiom, overviewWordDestination, randomOverviewCharacter, overviewCharacterDestination } from '@/lib/overview';
import { loadIdioms, type IdiomRankClass } from '@/lib/idioms';
import { catalog, characterAudioRequest, characterRecording, playCharacter } from '@/lib/catalog-store';
import { MultiReadingSpeakers, isMultiReading } from './reading-speakers';
import { libraryEntries, filterLibrary, type LibraryEntry, type LibraryKind } from '@/lib/character-library';
import { audioCandidates, playPronunciation, audioMessage } from '@/lib/audio';
import { usePronunciationAvailability } from './use-pronunciation-availability';
import { SoundChartLink } from './sound-chart-link';
import { InlineReadingMeanings, ReadingMeanings } from './reading-meanings';
import { cardMeaning, cardReadingSplit } from '@/lib/glyph-presentation';
import { historyEntry, rememberStartDetails } from '@/lib/detail-trail';
import { glyphCardInk, isRadicalGlyph } from '@/lib/card-ink';
import { sectionIcons } from '@/lib/section-icons';
import type { GameIcon } from './game-catalog';

export type DiscoveryCategory = 'word' | 'idiom' | 'phrase' | 'Characters' | 'Components' | 'Radicals';

// Each tile wears the same icon as its sidebar section (src/lib/section-icons.ts),
// so the menu and the Start cards never show a section with two different icons.
const CATEGORY_META: Record<DiscoveryCategory, { icon: GameIcon; label: string; note: string }> = {
  word: { icon: sectionIcons.Words, label: 'Words', note: 'HSK & everyday vocabulary' },
  idiom: { icon: sectionIcons.Idioms, label: 'Idioms', note: 'Top 3 frequency rank groups' },
  phrase: { icon: sectionIcons.Phrases, label: 'Phrases', note: 'Including unofficial practice phrases' },
  Characters: { icon: sectionIcons.Characters, label: 'Characters', note: 'Full imported catalogue' },
  Components: { icon: sectionIcons.Components, label: 'Components', note: 'Structural building blocks' },
  Radicals: { icon: sectionIcons.Radicals, label: 'Radicals', note: 'Dictionary reference library' },
};

// Random pick shown in each tile, remembered per browser history entry (URL + router key) and
// category. A new visit to Start is a new entry and gets a fresh random record; returning to the
// same entry (browser Back from the Sound chart link's "← 了") shows the record it was left on,
// so the Back label never points at a card that has since been reshuffled. Session memory only.
const picksByEntry = new Map<string, string>();
const pickKey = (category: DiscoveryCategory) => `${historyEntry()}|${category}`;

function isVocabulary(category: DiscoveryCategory): category is 'word' | 'idiom' | 'phrase' {
  return category === 'word' || category === 'idiom' || category === 'phrase';
}

/**
 * Phone row toggle (≤700px, CSS only — wider screens keep the full cards and never show it).
 * Inputs: `open` and `onToggle` from the shared row list (DiscoveryRowList) plus the row's
 * content: `pick` (the main hanzi or syllable), an optional secondary `line` (translation,
 * pinyin or tone count) and `lineAction` (the pinyin line's listen button). On phones each card
 * collapses to one row like the Start games: section icon, name + count, then the pick line;
 * the round shuffle button and a drop-down arrow sit on the right. The whole row toggles: the
 * toggle button (the name line) has an ::after that stretches over the row (see styles.css
 * "Start random rows"), and the icon and pick line let clicks fall through to it
 * (pointer-events: none), while the shuffle button sits above it, so the separate drop-down arrow shares the same toggle. The listen button lives outside the toggle button because buttons cannot nest.
 *
 * Fit rule (no ellipsis): the pick is always shown whole — CSS shrinks a long hanzi to the
 * line width via `--pick-chars` (set by the caller) — while `line` + `lineAction` form one
 * unbreakable unit that wraps onto a clipped second flex line when it does not fit beside the
 * pick, so it is hidden entirely rather than cut off. Both stay in the accessible description.
 */
export function DiscoveryRowToggle({ open, onToggle, controls, icon, label, count, pick, line, lineAction }: { open: boolean; onToggle: () => void; controls: string; icon: React.ReactNode; label: string; count: number | null; pick: React.ReactNode; line?: React.ReactNode; lineAction?: React.ReactNode }) {
  const pickId = `${controls}-pick`;
  const lineId = `${controls}-line`;
  const hasLine = line !== undefined && line !== null && line !== false;
  return <div className="discovery-row-main">
    <span className="stat-icon" aria-hidden="true">{icon}</span>
    <span className="discovery-row-text">
      <button type="button" className="discovery-row-toggle" aria-expanded={open} aria-controls={controls} aria-describedby={hasLine ? `${pickId} ${lineId}` : pickId} onClick={onToggle}>
        <span className="discovery-row-name"><strong>{label}</strong><span>{count === null ? '—' : count.toLocaleString('en-US')}</span></span>
      </button>
      <span className="discovery-row-pick">
        <span id={pickId} className="discovery-row-pick-text">{pick}</span>
        {(hasLine || lineAction) && <span className="discovery-row-line">{hasLine && <span id={lineId}>{line}</span>}{lineAction}</span>}
      </span>
    </span>
  </div>;
}

/**
 * Explicit phone-row expansion action: a drop-down arrow at the row's right edge that flips when
 * the row opens, sharing the name toggle's state and controlled body. It only expands the row —
 * opening a record stays on the row's Details button.
 */
export const DiscoveryRowChevron = ({ open, onToggle, controls }: { open: boolean; onToggle: () => void; controls: string }) => <Button variant="ghost" size="icon" className="discovery-row-chevron" aria-expanded={open} aria-controls={controls} aria-label={open ? 'Hide this row' : 'Show this row'} title={open ? 'Hide' : 'Show'} onClick={onToggle}><ChevronDown aria-hidden="true"/></Button>;

/** Shared expansion identities for library records, syllables and tone pairs. */
export type DiscoveryRowKey = DiscoveryCategory | 'sound' | 'tone-pair';

// Which phone row is open, remembered per history entry like the picks, so Back from
// Details returns to the row that was open. Session memory only; new visits start collapsed.
const openByEntry = new Map<string, DiscoveryRowKey | null>();

/**
 * Library group of the Start random rows; on phones it gets a small uppercase label like the
 * Start games groups ("Hanzi games"), named and iconed after its side-menu item.
 */
export interface DiscoveryGroup { title: string; icon: React.ReactNode; categories: DiscoveryCategory[]; sound?: boolean; tonePair?: boolean }

/**
 * Start random cards. State: which phone row is expanded (one at a time, all
 * collapsed by default, across every group). Wider screens ignore it — every card is shown in
 * full there, and the group wrappers are display: contents with their labels hidden, so the
 * available-width grid is unchanged; only the compact list shows group labels.
 * Inputs: `groups` (order of labels and rows) and renderers for syllables/tone pairs;
 * both sound rows share the same expansion/history state as the library rows.
 */
export function DiscoveryRowList({ groups, renderSound, renderTonePair }: { groups: DiscoveryGroup[]; renderSound: (open: boolean, onToggle: () => void) => React.ReactNode; renderTonePair?: (open: boolean, onToggle: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState<DiscoveryRowKey | null>(null);
  useEffect(() => { setOpen(openByEntry.get(historyEntry()) ?? null); }, []);
  const toggle = (key: DiscoveryRowKey) => () => setOpen(current => {
    const next = current === key ? null : key;
    openByEntry.set(historyEntry(), next);
    return next;
  });
  return <>
    {groups.map(group => <div key={group.title} className="discovery-row-group" role="group" aria-label={group.title}>
      <h2 className="discovery-row-group-title"><span className="overview-game-group-icon" aria-hidden="true">{group.icon}</span>{group.title}</h2>
      {group.categories.map(category => <DiscoveryTile key={category} category={category} open={open === category} onToggle={toggle(category)}/>)}
      {group.sound && renderSound(open === 'sound', toggle('sound'))}
      {group.tonePair && renderTonePair?.(open === 'tone-pair', toggle('tone-pair'))}
    </div>)}
  </>;
}

/** One tile per category: the total count plus a live random record from that category. */
export function DiscoveryTile({ category, open = false, onToggle = () => {} }: { category: DiscoveryCategory; open?: boolean; onToggle?: () => void }) {
  const meta = CATEGORY_META[category];
  const { items, preferences, catalogVersion, vocabularyVersion, vocabularySummary, saved, toggleSaved } = useWorkspace();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string>();
  const [audioError, setAudioError] = useState<string | null>(null);
  const [idioms, setIdioms] = useState<{ words: Word[]; rankClasses: IdiomRankClass[]; total: number } | null>(null);

  useEffect(() => {
    if (category !== 'idiom') return;
    let active = true;
    loadIdioms().then(({ dataset, words }) => {
      if (active) setIdioms({ words, rankClasses: dataset.rankClasses, total: dataset.total });
    }).catch(() => {});
    return () => { active = false; };
  }, [category]);

  const vocabularyPool = useMemo(
    () => (category === 'idiom' ? (idioms?.words ?? []) : isVocabulary(category) ? items.filter(word => vocabularyKind(word) === category && word.script !== 'Traditional') : []),
    [items, category, idioms],
  );
  const entries = useMemo(() => (isVocabulary(category) ? [] : libraryEntries(category as LibraryKind)), [category, catalogVersion]);
  const visible = useMemo(() => (entries.length ? filterLibrary(entries, '', '', false, false) : []), [entries]);

  useEffect(() => {
    if (category === 'idiom' && !idioms) return;
    const kept = picksByEntry.get(pickKey(category));
    const keptValid = kept && (isVocabulary(category) ? vocabularyPool.some(word => word.id === kept) : entries.some(candidate => candidate.id === kept));
    if (keptValid) setSelectedId(kept);
    else if (category === 'idiom' && idioms) setSelectedId(randomOverviewIdiom(idioms.words, idioms.rankClasses)?.id);
    else if (isVocabulary(category)) setSelectedId(randomOverviewWord(items, undefined, Math.random, category)?.id);
    else setSelectedId(randomOverviewCharacter(entries)?.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, catalogVersion, vocabularyVersion, vocabularySummary, idioms]);
  // Remember the current pick (including shuffles) for this history entry; see picksByEntry.
  useEffect(() => { if (selectedId) picksByEntry.set(pickKey(category), selectedId); }, [category, selectedId]);

  const word = isVocabulary(category) ? vocabularyPool.find(candidate => candidate.id === selectedId) ?? vocabularyPool[0] : undefined;
  const entry = !isVocabulary(category) ? entries.find(candidate => candidate.id === selectedId) ?? visible[0] : undefined;

  // The summary owns whole-collection totals. Never replace them with the seed, a
  // level-only cache, or base words loaded without their derived sentence phrases.
  const count = category === 'idiom'
    ? (idioms?.total ?? null)
    : category === 'word'
      ? (vocabularySummary?.wordCount ?? (isVocabularyLoaded() ? vocabularyPool.length : null))
      : category === 'phrase'
        ? (vocabularySummary?.phraseCount ?? (isSentencePhrasesLoaded() ? vocabularyPool.length : null))
    : catalogVersion
      ? category === 'Characters'
        ? catalog.characters.length
        : category === 'Components'
          ? catalog.components.length
          : catalog.radicals.length
      : null;

  const shuffle = () => {
    setAudioError(null);
    if (category === 'idiom' && idioms) setSelectedId(randomOverviewIdiom(idioms.words, idioms.rankClasses, word?.id)?.id);
    else if (isVocabulary(category)) setSelectedId(randomOverviewWord(items, word?.id, Math.random, category)?.id);
    else setSelectedId(randomOverviewCharacter(entries, entry?.id)?.id);
  };

  const browseSearch = isVocabulary(category) ? { tab: category } : { tab: category };
  const browseTo = isVocabulary(category) ? '/vocabulary' : '/characters';

  const recordLink = word
    ? { to: '/vocabulary' as const, search: overviewWordDestination(word) }
    : entry
      ? { to: '/characters' as const, search: overviewCharacterDestination(entry, entries, preferences.includeTraditional, category as LibraryKind) }
      : null;

  const record = word ?? entry;
  // Bookmark toggle at the far right of the pinyin line, same session bookmark as the library cards
  // (exact Vocabulary word id or exact Glyphs record id), so the pick appears in that section's Saved view.
  const bookmarkId = record?.id;
  const bookmarked = bookmarkId ? saved.includes(bookmarkId) : false;
  const bookmarkButton = bookmarkId && <Button variant="ghost" size="icon" className="discovery-bookmark" title={bookmarkHint(bookmarked)} aria-label={bookmarkLabel(bookmarked, word ? word.hanzi : entry?.hanzi ?? '')} aria-pressed={bookmarked} onClick={() => toggleSaved(bookmarkId)}><Bookmark className={bookmarked ? 'bookmark-saved' : ''}/></Button>;
  const chartLinks = preferences.soundChartLinks !== false;
  const hanzi = word ? word.hanzi : entry?.hanzi;
  const pinyin = word ? word.pinyin : entry?.pinyin || '—';
  const readingSplit = !word && entry ? cardReadingSplit(entry.hanzi, entry.pinyin, entry.meaning) : null;
  const meaning = word ? word.meaning : entry ? (cardMeaning(entry.hanzi, entry.pinyin, entry.meaning) || '—') : '—';
  // Glyph picks wear the same identity ink as their library cards (purple traditional,
  // gold radical, green character, text-colour component); Words/Phrases keep the accent.
  const bodyId = `discovery-body-${category}`;
  const ink = entry ? glyphCardInk(category as LibraryKind, entry.script, isRadicalGlyph(entry, category as LibraryKind)) : '';
  // Phones: the closed row's second line shows the translation or the pinyin (Preferences →
  // Start random rows). With pinyin chosen, a small listen button sits right after the pinyin
  // (CSS shows it only on closed phone rows); the opened detail is unchanged either way.
  const rowLine = preferences.discoveryRowLine ?? 'meaning';
  const rowPinyin = rowLine === 'pinyin' && preferences.pinyin && pinyin !== '—';

  // Wider screens: the exact Glyphs/Vocabulary grid card (body, footer, fit rules) inside the same
  // library wrappers the grids use, with this row (section link + shuffle on the left, shared
  // open-details arrow on the right) as its header instead of the rank/pill row. Phones (≤700px)
  // flatten the card to just this row and show .discovery-tile-body as the open row's detail
  // (styles.css "Start random rows").
  const comfortable = preferences.libraryView === 'list';
  const openRecord = () => {
    if (!record) return;
    rememberStartDetails();
    if (word) void navigate({ to: '/vocabulary', search: overviewWordDestination(word) });
    else if (entry) void navigate({ to: '/characters', search: overviewCharacterDestination(entry, entries, preferences.includeTraditional, category as LibraryKind) });
  };
  const header = (
  <div className="discovery-tile-top discovery-card-top">
    <Link to={browseTo} search={browseSearch} className="discovery-tile-heading" title={`Browse ${meta.label.toLowerCase()}`} aria-label={`Browse ${meta.label.toLowerCase()}`}>
      <span className="stat-icon" aria-hidden="true"><meta.icon/></span>
      <span className="discovery-tile-count">
        <strong>{meta.label}<ChevronRight aria-hidden="true"/></strong>
        <span>{count === null ? '—' : count.toLocaleString('en-US')}</span>
      </span>
    </Link>
    {/* The shuffle leads the row beside its section link, which keeps the card's top-right
        corner free for the shared open-details arrow. */}
    <Button variant="ghost" size="icon" className="discovery-shuffle" title={`Show another random ${meta.label.toLowerCase().replace(/s$/, '')}`} aria-label={`Show another random ${meta.label.toLowerCase().replace(/s$/, '')}`} onClick={shuffle} disabled={!record}>
      <Shuffle />
    </Button>
    <DiscoveryRowToggle open={open} onToggle={onToggle} controls={bodyId} icon={<meta.icon/>} label={meta.label} count={count}
      pick={record ? <span lang="zh-CN" className={`discovery-row-hanzi${ink ? ` ${ink}` : ''}`} style={{ '--pick-chars': Array.from(hanzi ?? '').length || 1 } as React.CSSProperties}>{hanzi}</span> : `Loading ${meta.label.toLowerCase()}…`}
      line={record ? (rowPinyin ? <span className="discovery-row-meaning discovery-row-pinyin">{pinyin}</span> : preferences.meaning && <span className="discovery-row-meaning">{readingSplit ? <InlineReadingMeanings items={readingSplit}/> : meaning}</span>) : undefined}
      lineAction={rowPinyin && record ? <span className="discovery-row-audio"><DiscoveryAudio word={word} entry={entry} slow={preferences.slow} onError={setAudioError}/></span> : undefined}/>
    {record && hanzi ? <Button variant="ghost" size="icon" className="card-bookmark-action card-rail-bookmark discovery-record-bookmark" title={bookmarkHint(saved.includes(record.id))} aria-label={bookmarkLabel(saved.includes(record.id), hanzi)} aria-pressed={saved.includes(record.id)} onClick={() => toggleSaved(record.id)}><Bookmark aria-hidden="true" className={saved.includes(record.id) ? 'bookmark-saved' : ''}/></Button> : null}
    <DiscoveryRowChevron open={open} onToggle={onToggle} controls={bodyId}/>
  </div>
  );

  return (
    <section className={`discovery-tile${open ? ' is-open' : ''}`} aria-label={`${meta.label}: ${count ?? '…'} records`}>
      {/* Start grid cards always offer the shared quick cards, independently of the
          library/lesson switches; their existing hint targets keep clicks in place. */}
      <LessonHintsProvider enabled backLabel="Start">
      <div className="library-page discovery-card-host">
        {word ? <div className={`word-grid vocab-grid vocab-${category}-grid${comfortable ? ' list-view library-list-view' : ''}`}>
          <WordCard word={word} panel open={false} onOpenChange={next => { if (next) openRecord(); }} onDetails={openRecord} header={header}/>
        </div> : entry ? <div className={`catalog-entry-grid${comfortable ? ' library-list-view' : ''}`}>
          <CatalogTile entry={entry} kind={category as LibraryKind} selected={false} onSelect={openRecord} onDetails={openRecord} header={header}/>
        </div> : <div className={`catalog-entry-grid${comfortable ? ' library-list-view' : ''}`}>
          <article className="word-card discovery-card-loading">{header}<p className="library-note">Loading {meta.label.toLowerCase()}…</p></article>
        </div>}
      </div>
      </LessonHintsProvider>
      {/* Phones only: the open row's detail (hidden on wider screens, where the card above shows it). */}
      <div className="discovery-tile-body" id={bodyId}>
      {record && recordLink ? (
        <div className="discovery-tile-record" aria-live="polite">
          <div className="discovery-record-pinyin">
            {/* Glyph tiles (never Words/Phrases) add the Sound chart link beside each reading's speaker,
                following the same "Sound chart links on cards" setting as the Glyphs grid cards. */}
            {!word && entry && isMultiReading(entry.pinyin) ? <MultiReadingSpeakers spoken={entry.hanzi} reading={entry.pinyin} variant="header" textClassName={preferences.pinyin ? 'pinyin' : 'sr-only'} onError={setAudioError} chartFrom={chartLinks ? entry.hanzi : undefined}/> : <>
            {preferences.pinyin && <span className="pinyin">{pinyin}</span>}
            <DiscoveryAudio word={word} entry={entry} slow={preferences.slow} onError={setAudioError} />
            {!word && entry?.pinyin && chartLinks && <SoundChartLink reading={entry.pinyin} from={entry.hanzi} variant="header"/>}</>}
            {bookmarkButton}
          </div>
          <Link to={recordLink.to} search={recordLink.search} onClick={() => rememberStartDetails()} className={`overview-record-link${ink ? ` ${ink}` : ''}`} title={openDetailsHint(hanzi ?? '', word ? vocabularyKind(word) : category)} aria-label={openDetailsHint(hanzi ?? '', word ? vocabularyKind(word) : category)}>
            <strong lang="zh-CN" className={hanzi && hanzi.length > 2 ? 'is-long' : undefined}>{hanzi}</strong>
            {preferences.meaning && (readingSplit ? <ReadingMeanings items={readingSplit}/> : <h2 title={meaning}>{meaning}</h2>)}
          </Link>
        </div>
      ) : (
        <p className="library-note">Loading {meta.label.toLowerCase()}…</p>
      )}
      {/* Narrow expanded rows share the same actions as full cards, with Details last. */}
      {record && recordLink && hanzi && <div className="daily-hero-actions discovery-tile-actions">
        <CardPracticeActions hanzi={hanzi}/>
        <CardDetailsAction hanzi={hanzi} onDetails={openRecord}/>
      </div>}
      {audioError && <p className="library-note" role="status">{audioError}</p>}
      </div>
    </section>
  );
}

function DiscoveryAudio({ word, entry, slow, onError }: { word?: Word | undefined; entry?: LibraryEntry | undefined; slow: boolean; onError: (message: string | null) => void }) {
  const request = word ? { ...characterAudioRequest(word.hanzi, word.pinyin), audio: word.audio ?? null } : null;
  const recording = entry ? characterRecording(entry.hanzi, entry.pinyin) : null;
  const hasRecording = word ? audioCandidates(request!).some(candidate => candidate.kind === 'recording') : Boolean(recording);
  const reading = word ? word.pinyin : entry?.pinyin;
  const available = usePronunciationAvailability(hasRecording, reading);
  const hanzi = word ? word.hanzi : entry?.hanzi;
  const label = word
    ? audioCandidates(request!).find(candidate => candidate.kind === 'recording')?.label ?? 'Browser speech'
    : recording
      ? 'Recording'
      : 'Browser speech';
  const listen = async () => {
    if (word) onError(audioMessage(await playPronunciation(request!, slow)));
    else if (entry) onError(await playCharacter(entry.hanzi, slow, entry.pinyin));
  };
  return (
    <Button variant="ghost" size="icon" disabled={!available} className={hasRecording ? '' : 'audio-tts-only'} aria-label={available ? `Listen to ${hanzi}` : `No audio available for ${hanzi}`} title={available ? `Listen · ${label}` : undefined} onClick={listen}>
      <Volume2 />
    </Button>
  );
}

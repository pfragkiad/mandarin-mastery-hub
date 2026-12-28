import { useExampleFrequency } from './example-frequency';
import { GridPairMarker } from './verified-pair-badge';
import { HintPill } from './click-hint';
// "In a character" section of the Sound chart's Selected sound card: the characters
// whose recorded reading is exactly this syllable in the chosen tone, most used first.
// Inputs: the syllable base, the chosen tone (null = none chosen yet, so nothing is
// listed), the label the details window's Back button shows, and onLeave (called just
// before a character opens so the chart keeps its own Back trail). State: whether the
// full list is expanded; it collapses again for every new syllable or tone.
// The catalogue loads lazily in the workspace; catalogVersion re-runs the lookup once
// it arrives. Matching is exact (src/lib/syllable-characters.ts) — never inferred.
// Three tabs, one per library, each ordered by that library's own supplied rank so the
// ranks on a tab are comparable: In a character (character rank — a radical character
// sits where its character rank puts it), In a component, In a radical (family rank).
// The "Secondary entries" pill in the tab bar is one remembered switch shared by all three tabs.
// Simplified + traditional forms of an ordinary script pair that both read this sound
// with the same recorded meaning share one row (groupScriptForms); each box still opens
// its own record and different ranks are listed per box.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { Puzzle, type LucideIcon } from 'lucide-react';
import { openDetailsHint } from '@/lib/tile-hints';
import { Link, useSearch } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { libraryEntries, type LibraryKind } from '@/lib/character-library';
import { sectionIcons } from '@/lib/section-icons';
import type { ExampleTab } from '@/lib/detail-example-tabs';
import { rememberSoundDetail } from '@/lib/detail-trail';
import { characterAudioRequest, isPrimaryReading, primaryReading } from '@/lib/catalog-store';
import { exactReadingLead } from '@/lib/vocabulary-meaning';
import { toneMark, type Tone } from '@/lib/pinyin-guide';
import { groupScriptForms, groupSoundForms, libraryDestinations, radicalDestinations, syllableCharacters } from '@/lib/syllable-characters';
import { secondaryEntriesHidden } from '@/lib/secondary-reading-results';
import { kindRankSource, usageOrder, usageRank } from '@/lib/usage-frequency';
import { UsageLabel } from './usage-label';
import { ExampleCardMeta, SentenceHints } from './sentence-section';
import { ExamplePronunciation } from './example-pronunciation';
import { CharacterMeaningsBadge, MoreReadingsBadge, splitReadings } from './reading-speakers';
import { SoundExampleGlyph } from './sound-example-glyph';
import { CopyHanzi } from './copy-hanzi';
import { TileStampHint } from './tile-stamp-hint';
import { useWorkspace } from './workspace';
import { ExpandableCharacterGrid } from './expandable-character-grid';
import { DetailExampleReference } from './detail-example-reference';
import { RailBookmark, CardDetailsAction } from './record-card-footer';
import { SmallGridMeaning } from './small-grid-meaning';
import { ExampleSection, ExampleTabs, SecondaryEntriesToggle, useExampleTab } from './example-tabs';

/** Characters shown before "Show all". */
export const SYLLABLE_CHARACTERS_SHOWN = 5;

/** Remembered choice of the "Secondary readings" switch (stored as primary-only: '1' = off, '0' = on; nothing stored = off). */
const PRIMARY_ONLY_KEY = 'tutor.sound.primaryReadingsOnly';

/** A character listed under a sound that is not its designated primary reading (泡 under pāo).
 *  Classifies the exact displayed reading; a record without a designated primary (unreviewed
 *  polyphone) is never called secondary. */
export const isSecondarySoundReading = (glyph: string, reading: string) => primaryReading(glyph) !== undefined && !isPrimaryReading(glyph, reading);

/** Exact originating sound-example row. Focus only after the modal and expanded
 * grid settle; nearest scrolling leaves already-visible rows in place. */
function SoundCharacterCard({ selected, children }: { selected: boolean; children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!selected) return;
    const timer = window.setTimeout(() => {
      const element = card.current;
      if (!element) return;
      element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      element.focus({ preventScroll: true });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [selected]);
  return <div ref={card} tabIndex={selected ? -1 : undefined} className={`glyph-usage-example glyph-parent-card${selected ? ' is-selected' : ''}`}>{children}</div>;
}

type SoundKind = 'Characters' | 'Components' | 'Radicals';
const SOUND_TABS: { kind: SoundKind; id: ExampleTab; label: string; noun: string; icon: LucideIcon }[] = [
  { kind: 'Characters', id: 'character', label: 'In a character', noun: 'character', icon: Puzzle },
  { kind: 'Components', id: 'component', label: 'In a component', noun: 'component', icon: sectionIcons.Components },
  { kind: 'Radicals', id: 'radical', label: 'In a radical', noun: 'radical', icon: sectionIcons.Radicals },
];

export function SyllableCharacters({ base, tone, backLabel, onLeave }: { base: string; tone: Tone | null; backLabel: string; onLeave: () => void }) {
  // Learner switch shared by all three tabs: hide glyphs that read this sound only as a
  // secondary reading. Read after mount so the server and first client render agree;
  // remembered across sounds.
  const [primaryOnly, setPrimaryOnlyState] = useState(true);
  useEffect(() => { try { setPrimaryOnlyState(secondaryEntriesHidden(PRIMARY_ONLY_KEY)); } catch { /* storage unavailable */ } }, []);
  const setPrimaryOnly = (value: boolean) => { setPrimaryOnlyState(value); try { localStorage.setItem(PRIMARY_ONLY_KEY, value ? '1' : '0'); } catch { /* ignore */ } };
  // Each tab reports how many of its rows are secondary readings; the switch shows when any has one.
  const [secondaryCounts, setSecondaryCounts] = useState<Partial<Record<SoundKind, number>>>({});
  const report = useMemo(() => (kind: SoundKind, count: number) => setSecondaryCounts(current => (current[kind] === count ? current : { ...current, [kind]: count })), []);
  const anySecondary = tone !== null && Object.values(secondaryCounts).some(count => (count ?? 0) > 0);
  // "Secondary readings" switch at the left of the Frequency row under the tabs, off by default: on lists secondary readings, off
  // keeps only glyphs whose main reading is this sound (stored as the primary-only choice).
  const secondaryPill = anySecondary ? <SecondaryEntriesToggle checked={!primaryOnly} onCheckedChange={checked => setPrimaryOnly(!checked)} title={primaryOnly ? 'Secondary readings are hidden. Click to also list characters, components and radicals that read this sound only as a secondary reading.' : 'Click to hide characters, components and radicals that read this sound only as a secondary reading.'}/> : null;
  // Keep tab + panel in one block, as in record details: the player's flex gap must
  // not add another boundary gap. The shared example scope also styles docked cards.
  return <SentenceHints backLabel={backLabel}><div className="pinyin-characters detail-examples"><ExampleTabs key={`${base}:${tone}`}>
    {SOUND_TABS.map(tab => <SoundKindSection key={tab.kind} {...tab} base={base} tone={tone} backLabel={backLabel} onLeave={onLeave} primaryOnly={primaryOnly} onSecondaryCount={report} secondaryPill={secondaryPill}/>)}
  </ExampleTabs></div></SentenceHints>;
}

/** One tab of the sound card: the records of one library reading exactly this sound, in that
 *  library's own rank order. Inputs: the library kind and its tab identity, the sound, the
 *  shared primary-only choice, and a callback reporting its secondary-reading row count. */
function SoundKindSection({ kind, id, label, noun, icon, base, tone, backLabel, onLeave, primaryOnly, onSecondaryCount, secondaryPill }: { /** Shared Secondary entries pill, shown at the left start of the Frequency row. */ secondaryPill?: ReactNode; kind: SoundKind; id: ExampleTab; label: string; noun: string; icon: LucideIcon; base: string; tone: Tone | null; backLabel: string; onLeave: () => void; primaryOnly: boolean; onSecondaryCount: (kind: SoundKind, count: number) => void }) {
  const active = useExampleTab() === id;
  const search = useSearch({ strict: false });
  const { preferences, catalogVersion, saved, toggleSaved } = useWorkspace();
  const includeTraditional = preferences.includeTraditional;
  // catalogVersion is 0 until the lazily fetched catalogue is installed.
  const entries = useMemo(() => (catalogVersion ? libraryEntries(kind as LibraryKind) : []), [catalogVersion, kind]);
  const destinations = useMemo(() => libraryDestinations(entries, kind, includeTraditional), [entries, kind, includeTraditional]);
  // On the character tab a character that is itself a Kangxi radical (exact sourced identity)
  // still opens its radical card; the other tabs open their own library's record.
  const radicalCard = useMemo(() => (catalogVersion && kind === 'Characters' ? radicalDestinations(libraryEntries('Radicals'), includeTraditional) : () => undefined), [catalogVersion, kind, includeTraditional]);
  const destinationFor = (entry: (typeof entries)[number]) => radicalCard(entry.hanzi)?.search ?? destinations.get(entry.id) ?? { tab: kind, id: entry.id };
  // Which card a tile opens and how it is inked.
  const tileKind = (glyph: string): SoundKind => (kind === 'Characters' && radicalCard(glyph) ? 'Radicals' : kind);
  // Every row's rank comes from this tab's own library scope, so the ranks on one tab are
  // comparable: a radical character on the character tab shows its character rank.
  const frequency = useExampleFrequency();
  const rankSource = kindRankSource(kind, frequency.characterSource);
  const rankFor = (entry: (typeof entries)[number]) => ({ kind, rank: usageRank(entry, kind, includeTraditional, rankSource) });
  const usageLoaded = usageOrder.loaded;
  const matches = useMemo(() => {
    if (tone === null || !entries.length) return [];
    return syllableCharacters(entries, base, tone, includeTraditional, rankSource);
  }, [entries, base, tone, includeTraditional, rankSource, usageLoaded]);
  const shownReading = tone !== null ? toneMark(base, tone).normalize('NFC') : '';
  // Keep the exact sound being browsed, but lead with that reading's own first/main sense in
  // the readings form's order. Thus secondary 乐 yuè shows "music" (+1 meaning), not lè's
  // "happy" or yuè's trailing surname. Grouping still compares each form's complete text.
  const shownMeaning = (entry: (typeof entries)[number]) => exactReadingLead(entry.hanzi, shownReading, entry.meaning).full;
  // Verified 1-to-1 character pairs use the simplified definition for this sound.
  // Other script pairs and radical-family forms still require identical meanings.
  const allRows = useMemo(() => (kind === 'Characters' ? groupSoundForms(matches, shownMeaning, glyph => radicalCard(glyph)?.entry.id) : groupScriptForms(matches, shownMeaning)), [matches, base, tone, radicalCard, kind]);
  const secondaryRow = (row: (typeof allRows)[number]) => { const first = row.forms[0]; return Boolean(first && isSecondarySoundReading(first.hanzi, shownReading)); };
  const secondaryCount = useMemo(() => allRows.filter(secondaryRow).length, [allRows, shownReading]);
  useEffect(() => { onSecondaryCount(kind, secondaryCount); }, [kind, secondaryCount, onSecondaryCount]);
  // The character the learner arrived from always stays listed, even as a secondary reading.
  const rows = useMemo(() => (primaryOnly ? allRows.filter(row => !secondaryRow(row) || row.forms.some(form => form.hanzi === search.focus)) : allRows), [allRows, primaryOnly, shownReading, search.focus]);
  // Resolve the actual form inside a grouped row, never a similar glyph or its
  // primary form. Lazy catalogue arrival re-evaluates expansion automatically.
  const selectedIndex = rows.findIndex(row => row.forms.some(form => form.hanzi === search.focus));
  const selectedKey = rows[selectedIndex]?.key;
  const rankOf = (entry: (typeof entries)[number]) => rankFor(entry);

  return <ExampleSection id={id} label={label} icon={icon} count={tone === null || !catalogVersion ? undefined : rows.length}>
    {!active ? null : tone === null ? <p className="library-note">Click a tone to see its {noun}s.</p>
      : !catalogVersion ? <p className="library-note">Loading {noun}s…</p>
      : !matches.length ? <p className="library-note">No {noun} in the dictionary reads <span lang="zh-Latn-pinyin">{toneMark(base, tone)}</span>.</p>
      : <>
        {!rows.length && <p className="library-note">No {noun} has <span lang="zh-Latn-pinyin">{shownReading}</span> as its primary reading.</p>}
        <ExpandableCharacterGrid toolbarLead={secondaryPill} toolbar={kind === 'Characters' ? frequency.control() : undefined} key={`${kind}:${base}:${tone}:${includeTraditional}:${primaryOnly}:${search.focus ?? ''}`} initialCount={SYLLABLE_CHARACTERS_SHOWN} totalCount={rows.length} defaultExpanded={selectedIndex >= SYLLABLE_CHARACTERS_SHOWN} {...(selectedKey ? { selectedKey } : {})} cards={rows.map(({ key, forms }) => {
          // Script-group order puts the simplified form first: its exact-reading
          // definition, meaning count and speaker serve verified pairs without rewriting either record.
          const first = forms[0];
          if (!first) return null;
          const meaning = shownMeaning(first);
          const lead = exactReadingLead(first.hanzi, shownReading, first.meaning);
          // One rank per card: a simplified/traditional pair shows the simplified form's only
          // (owner rule — the traditional rank stays reachable in its details).
          const ranked = forms.find(form => form.script !== 'Traditional') ?? first;
          const rankInfo = usageOrder.loaded ? rankOf(ranked) : null;
          // Reuse the parent-example header and tile/facts layout exactly, reading line and
          // speaker included: the sound card supplies the same reading, but the cards keep
          // the shared look (owner choice, for consistency with the other "In a…" cards).
          const reading = toneMark(base, tone).normalize('NFC');
          // Prefer the primary form's own recorded spelling of this reading, so the speaker
          // requests the exact character-reading recording instead of a re-marked syllable.
          const spokenReading = splitReadings(first.pinyin).find(part => part.normalize('NFC') === reading) ?? reading;
          // No Radical/Traditional pills here: each tile's corner stamp carries them as a hint.
          const metadata = rankInfo ? <UsageLabel rank={rankInfo.rank} kind={rankInfo.kind} source={rankSource} glyph={ranked.hanzi} includeTraditional={includeTraditional} compact/> : <UsageLabel rank={null} compact/>;
          // The card-wide link and centred arrow open the primary form (whose rank heads
          // the card), so the hint names exactly that glyph. It records the same return trail
          // as the tile links, so the details window's Back comes back to this sound.
          // Secondary reading of this character: the card keeps this sound's own pinyin, audio
          // and meaning, and the shared readings form shows its primary reading and the rest.
          const secondary = isSecondarySoundReading(first.hanzi, reading);
          const otherReadings = splitReadings(first.pinyin).length - 1;
          const primaryKind = tileKind(first.hanzi);
          const primaryHint = openDetailsHint(first.hanzi, primaryKind);
          const arrow = <CardDetailsAction hanzi={first.hanzi} className="small-card-target" renderLink={content => <Link to="/characters" search={destinationFor(first)} resetScroll={false} title={primaryHint} aria-label={primaryHint}
            onClick={() => { onLeave(); rememberSoundDetail(backLabel); }}>{content}</Link>}/>;
          return <SoundCharacterCard key={key} selected={key === selectedKey}>
          {/* The shared bookmark sits in the card's header band, above the round chevron, and
              writes the exact record the card's own arrow opens (its primary form). */}
          <RailBookmark className="small-card-bookmark" hanzi={first.hanzi} recordId={first.id} bookmarked={saved.includes(first.id)} onBookmark={() => toggleSaved(first.id)}/>
          <ExampleCardMeta identity={<>{metadata}{secondary && <HintPill className="word-hsk-id phrase-style-pill sound-secondary-pill" title={`${reading} is a secondary reading of ${first.hanzi}; its primary reading is ${primaryReading(first.hanzi)}.`}>Secondary reading</HintPill>}</>} link={arrow}/>
          <DetailExampleReference>
          {/* Hanzi hints and grouped-form links stay above the card-wide destination,
              so each form can still open its own exact record independently. */}
          <span className="pinyin-character-glyphs">{forms.map(entry => {
            const traditional = entry.script === 'Traditional';
            // The hint always states the action, never the meaning (already printed to the
            // right of the boxes) or the script alone (the purple box / Traditional pill
            // already show it). A Kangxi radical character opens its radical card, every
            // other form opens its own character details — the same rule as destinationFor.
            const opens = tileKind(entry.hanzi);
            const target = opens === 'Radicals' ? 'radical details' : opens === 'Components' ? 'component details' : 'character details';
            const className = `${traditional ? 'traditional-character' : ''}${opens === 'Radicals' ? ' is-radical' : ''}`;
            const stamp = <TileStampHint radicals={glyphRadicalLinks(entry.hanzi).map(radical => radical.number)} traditional={traditional} glyph={entry.hanzi} kind={opens}/>;
            const fallback = <Button asChild variant="ghost" className={`decomposition-glyph ${className}`}><Link to="/characters" search={destinationFor(entry)} resetScroll={false} lang={traditional ? 'zh-TW' : 'zh-CN'}
              title={openDetailsHint(entry.hanzi, opens)}
              aria-label={`${entry.hanzi}${traditional && forms.length > 1 ? ' (traditional form)' : ''}${meaning ? `, ${meaning}` : ''} · open its ${target}`}
              // The details window's Back returns to this exact sound (syllable + tone in the URL).
              onClick={() => { onLeave(); rememberSoundDetail(backLabel); }}>
              <strong>{entry.hanzi}</strong><CopyHanzi text={entry.hanzi}/>{stamp}
            </Link></Button>;
            return <SoundExampleGlyph key={entry.id} currentReading={secondary ? reading : undefined} glyph={entry.hanzi} className={className} copy stamp={stamp} fallback={fallback}/>;
          })}<GridPairMarker forms={forms.map(form => form.hanzi)}/></span>
          <span className="glyph-usage-facts">
            {/* The reading count stays with pinyin/audio; Secondary reading follows the header rank. */}
            <span className="glyph-usage-facts-row">
              <span className="example-pinyin-row"><span className="pinyin">{reading}</span><ExamplePronunciation request={characterAudioRequest(first.hanzi, spokenReading)} label={`character ${first.hanzi}`}/></span>
              {secondary && <MoreReadingsBadge count={otherReadings} spoken={first.hanzi} reading={first.pinyin} currentReading={shownReading}/>}
            </span>
            {meaning && <SmallGridMeaning text={lead.lead} after={<CharacterMeaningsBadge glyph={first.hanzi} reading={first.pinyin} meaning={first.meaning} kind={kind} specificReading={shownReading}/>}/>}
          </span>
          </DetailExampleReference>
        </SoundCharacterCard>; })}/>
      </>}
  </ExampleSection>;
}

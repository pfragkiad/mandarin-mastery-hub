// "In a character" section of the Sound chart's Selected sound card: the characters
// whose recorded reading is exactly this syllable in the chosen tone, most used first.
// Inputs: the syllable base, the chosen tone (null = none chosen yet, so nothing is
// listed), the label the details window's Back button shows, and onLeave (called just
// before a character opens so the chart keeps its own Back trail). State: whether the
// full list is expanded; it collapses again for every new syllable or tone.
// The catalogue loads lazily in the workspace; catalogVersion re-runs the lookup once
// it arrives. Matching is exact (src/lib/syllable-characters.ts) — never inferred.
// Simplified + traditional forms of an ordinary script pair that both read this sound
// with the same recorded meaning share one row (groupScriptForms); each box still opens
// its own record and different ranks are listed per box.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { ChevronRight, Puzzle } from 'lucide-react';
import { openDetailsHint } from '@/lib/tile-hints';
import { Link, useSearch } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { libraryEntries } from '@/lib/character-library';
import { rememberSoundDetail } from '@/lib/detail-trail';
import { characterAudioRequest, isPrimaryReading, primaryReading, readingMeaning } from '@/lib/catalog-store';
import { toneMark, type Tone } from '@/lib/pinyin-guide';
import { characterDestinations, groupSoundForms, radicalDestinations, radicalsFirst, syllableCharacters } from '@/lib/syllable-characters';
import { kindRankSource, usageOrder, usageRank } from '@/lib/usage-frequency';
import { UsageLabel } from './usage-label';
import { ExampleCardMeta, SentenceHints } from './sentence-section';
import { ExamplePronunciation } from './example-pronunciation';
import { MoreReadingsBadge, splitReadings } from './reading-speakers';
import { FilterWideningToggle } from './filter-form';
import { SoundExampleGlyph } from './sound-example-glyph';
import { CopyHanzi } from './copy-hanzi';
import { TileStampHint } from './tile-stamp-hint';
import { useWorkspace } from './workspace';
import { ExpandableCharacterGrid } from './expandable-character-grid';
import { DetailExampleReference } from './detail-example-reference';
import { SmallGridMeaning } from './small-grid-meaning';
import { ExampleSection, ExampleTabs } from './example-tabs';

/** Characters shown before "Show all". */
export const SYLLABLE_CHARACTERS_SHOWN = 5;

/** Remembered "Primary readings only" choice for every sound's character list. */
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

export function SyllableCharacters({ base, tone, backLabel, onLeave }: { base: string; tone: Tone | null; backLabel: string; onLeave: () => void }) {
  const search = useSearch({ strict: false });
  const { preferences, catalogVersion } = useWorkspace();
  const includeTraditional = preferences.includeTraditional;
  // catalogVersion is 0 until the lazily fetched catalogue is installed.
  const entries = useMemo(() => (catalogVersion ? libraryEntries('Characters') : []), [catalogVersion]);
  const destinations = useMemo(() => characterDestinations(entries, includeTraditional), [entries, includeTraditional]);
  // A character that is itself a Kangxi radical (exact sourced identity) opens its radical card.
  const radicalCard = useMemo(() => (catalogVersion ? radicalDestinations(libraryEntries('Radicals'), includeTraditional) : () => undefined), [catalogVersion, includeTraditional]);
  const destinationFor = (entry: (typeof entries)[number]) => radicalCard(entry.hanzi)?.search ?? destinations.get(entry.id) ?? { tab: 'Characters' as const, id: entry.id };
  // A radical row's rank is its radical family's supplied rank (Radicals scope), never the
  // character-corpus rank; radical rows come first, then ordinary characters by their rank.
  const rankFor = (entry: (typeof entries)[number]) => {
    const radical = radicalCard(entry.hanzi);
    return radical ? { kind: 'Radicals' as const, rank: usageRank(radical.entry, 'Radicals', includeTraditional) } : { kind: 'Characters' as const, rank: usageRank(entry, 'Characters', includeTraditional, kindRankSource('Characters', preferences.rankSource)) };
  };
  const usageLoaded = usageOrder.loaded;
  const matches = useMemo(() => {
    if (tone === null || !entries.length) return [];
    const found = syllableCharacters(entries, base, tone, includeTraditional);
    return radicalsFirst(found, entry => { const radical = radicalCard(entry.hanzi); return radical ? usageRank(radical.entry, 'Radicals', includeTraditional) : undefined; });
  }, [entries, base, tone, includeTraditional, radicalCard, usageLoaded]);
  // A multi-reading character (了 le / liǎo) shows the reviewed meaning of the reading this
  // sound card is about; without a reviewed split it keeps its combined dictionary meaning.
  const shownMeaning = (entry: (typeof entries)[number]) => (tone !== null ? readingMeaning(entry.hanzi, toneMark(base, tone)) : undefined) ?? entry.meaning;
  // Ordinary script pairs and exact radical-family forms share one sound entry only
  // with identical recorded meanings. Keep both form hints and count the shared entries.
  const allRows = useMemo(() => groupSoundForms(matches, shownMeaning, glyph => radicalCard(glyph)?.entry.id), [matches, base, tone, radicalCard]);
  // Learner switch: hide characters that read this sound only as a secondary reading. Read
  // after mount so the server and first client render agree; remembered across sounds.
  const [primaryOnly, setPrimaryOnlyState] = useState(false);
  useEffect(() => { try { setPrimaryOnlyState(localStorage.getItem(PRIMARY_ONLY_KEY) === '1'); } catch { /* storage unavailable */ } }, []);
  const setPrimaryOnly = (value: boolean) => { setPrimaryOnlyState(value); try { localStorage.setItem(PRIMARY_ONLY_KEY, value ? '1' : '0'); } catch { /* ignore */ } };
  const shownReading = tone !== null ? toneMark(base, tone).normalize('NFC') : '';
  const secondaryRow = (row: (typeof allRows)[number]) => { const first = row.forms[0]; return Boolean(first && isSecondarySoundReading(first.hanzi, shownReading)); };
  const secondaryCount = useMemo(() => allRows.filter(secondaryRow).length, [allRows, shownReading]);
  // The character the learner arrived from always stays listed, even as a secondary reading.
  const rows = useMemo(() => (primaryOnly ? allRows.filter(row => !secondaryRow(row) || row.forms.some(form => form.hanzi === search.focus)) : allRows), [allRows, primaryOnly, shownReading, search.focus]);
  // Resolve the actual form inside a grouped row, never a similar glyph or its
  // primary form. Lazy catalogue arrival re-evaluates expansion automatically.
  const selectedIndex = rows.findIndex(row => row.forms.some(form => form.hanzi === search.focus));
  const selectedKey = rows[selectedIndex]?.key;
  const rankOf = (entry: (typeof entries)[number]) => rankFor(entry);

  // Keep tab + panel in one block, as in record details: the player's flex gap must
  // not add another boundary gap. The shared example scope also styles docked cards.
  return <SentenceHints backLabel={backLabel}><div className="pinyin-characters detail-examples"><ExampleTabs key={`${base}:${tone}`}><ExampleSection id="character" label="In a character" icon={Puzzle} count={tone === null || !catalogVersion ? undefined : rows.length}>
    {tone === null ? <p className="library-note">Click a tone to see its characters.</p>
      : !catalogVersion ? <p className="library-note">Loading characters…</p>
      : !matches.length ? <p className="library-note">No character in the dictionary reads <span lang="zh-Latn-pinyin">{toneMark(base, tone)}</span>.</p>
      : <>
        {secondaryCount > 0 && <div className="sound-reading-filter"><FilterWideningToggle active={primaryOnly} onToggle={() => setPrimaryOnly(!primaryOnly)} label="Primary readings only" title={primaryOnly ? 'Showing only characters whose main reading is this sound. Click to include secondary readings.' : 'Hide characters that read this sound only as a secondary reading.'}/></div>}
        {!rows.length && <p className="library-note">No character has <span lang="zh-Latn-pinyin">{shownReading}</span> as its primary reading.</p>}
        <ExpandableCharacterGrid key={`${base}:${tone}:${includeTraditional}:${primaryOnly}:${search.focus ?? ''}`} initialCount={SYLLABLE_CHARACTERS_SHOWN} totalCount={rows.length} defaultExpanded={selectedIndex >= SYLLABLE_CHARACTERS_SHOWN} {...(selectedKey ? { selectedKey } : {})} cards={rows.map(({ key, forms }) => {
          // All forms in a row record the same meaning (groupScriptForms), so one line serves them.
          const first = forms[0];
          if (!first) return null;
          const meaning = shownMeaning(first);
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
          const metadata = rankInfo ? <UsageLabel rank={rankInfo.rank} kind={rankInfo.kind} source={kindRankSource(rankInfo.kind, preferences.rankSource)} glyph={ranked.hanzi} includeTraditional={includeTraditional} compact/> : <UsageLabel rank={null} compact/>;
          // The card-wide link and centred arrow open the primary form (whose rank heads
          // the card), so the hint names exactly that glyph. It records the same return trail
          // as the tile links, so the details window's Back comes back to this sound.
          // Secondary reading of this character: the card keeps this sound's own pinyin, audio
          // and meaning, and the shared readings form shows its primary reading and the rest.
          const secondary = isSecondarySoundReading(first.hanzi, reading);
          const otherReadings = splitReadings(first.pinyin).length - 1;
          const primaryKind = radicalCard(first.hanzi) ? 'Radicals' : 'Characters';
          const primaryHint = openDetailsHint(first.hanzi, primaryKind);
          const arrow = <Link to="/characters" search={destinationFor(first)} resetScroll={false} className="detail-arrow-link small-card-target" title={primaryHint} aria-label={primaryHint}
            onClick={() => { onLeave(); rememberSoundDetail(backLabel); }}>
            <ChevronRight aria-hidden="true"/>
          </Link>;
          return <SoundCharacterCard key={key} selected={key === selectedKey}>
          <ExampleCardMeta identity={metadata} link={arrow}/>
          <DetailExampleReference>
          {/* Hanzi hints and grouped-form links stay above the card-wide destination,
              so each form can still open its own exact record independently. */}
          <span className="pinyin-character-glyphs">{forms.map(entry => {
            const traditional = entry.script === 'Traditional';
            // The hint always states the action, never the meaning (already printed to the
            // right of the boxes) or the script alone (the purple box / Traditional pill
            // already show it). A Kangxi radical character opens its radical card, every
            // other form opens its own character details — the same rule as destinationFor.
            const kind = radicalCard(entry.hanzi) ? 'Radicals' : 'Characters';
            const target = kind === 'Radicals' ? 'radical details' : 'character details';
            const className = `${traditional ? 'traditional-character' : ''}${kind === 'Radicals' ? ' is-radical' : ''}`;
            const stamp = <TileStampHint radicals={glyphRadicalLinks(entry.hanzi).map(radical => radical.number)} traditional={traditional} glyph={entry.hanzi} kind={kind}/>;
            const fallback = <Button asChild variant="ghost" className={`decomposition-glyph ${className}`}><Link to="/characters" search={destinationFor(entry)} resetScroll={false} lang={traditional ? 'zh-TW' : 'zh-CN'}
              title={openDetailsHint(entry.hanzi, kind)}
              aria-label={`${entry.hanzi}${traditional && forms.length > 1 ? ' (traditional form)' : ''}${meaning ? `, ${meaning}` : ''} · open its ${target}`}
              // The details window's Back returns to this exact sound (syllable + tone in the URL).
              onClick={() => { onLeave(); rememberSoundDetail(backLabel); }}>
              <strong>{entry.hanzi}</strong><CopyHanzi text={entry.hanzi}/>{stamp}
            </Link></Button>;
            return <SoundExampleGlyph key={entry.id} glyph={entry.hanzi} className={className} copy stamp={stamp} fallback={fallback}/>;
          })}</span>
          <span className="glyph-usage-facts">
            {/* Reading + speaker above the meaning, the same row the parent-character cards use. */}
            <span className="glyph-usage-facts-row">
              <span className="example-pinyin-row"><span className="pinyin">{reading}</span><ExamplePronunciation request={characterAudioRequest(first.hanzi, spokenReading)} label={`character ${first.hanzi}`}/></span>
            </span>
            {meaning && <SmallGridMeaning text={meaning}/>}
            {secondary && <span className="sound-secondary-reading">
              <span className="word-hsk-id phrase-style-pill sound-secondary-pill" title={`${reading} is a secondary reading of ${first.hanzi}; its primary reading is ${primaryReading(first.hanzi)}.`}>Secondary reading</span>
              <MoreReadingsBadge count={otherReadings} spoken={first.hanzi} reading={first.pinyin}/>
            </span>}
          </span>
          </DetailExampleReference>
        </SoundCharacterCard>; })}/>
      </>}
  </ExampleSection></ExampleTabs></div></SentenceHints>;
}

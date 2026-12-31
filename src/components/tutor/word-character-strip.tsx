/** Distinct-character practice selector and progress cards. The host supplies exact
 * characters/mode/progress and focus callbacks; only popover-open state is local. */
import { ResultText, resultLabel, TilePosition, StrokeChunks, RepeatBadge, TileMeaning } from './stroke-progress-tile';
import type { TileFact, TileRepeat, ProgressTileWord, PracticeProgress } from './writing-practice-types';
import { HintPill } from './click-hint';
import { MeaningText, maskMeaningHanzi, useMeaningHanziHidden } from './meaning-text';
import { finishedResult, resultHasSuccessTick } from '@/lib/stroke-score';
import { Fragment, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { PracticeMode } from '@/lib/practice-mode';
import { glyphLead } from '@/lib/vocabulary-meaning';
import { libraryEntries } from '@/lib/character-library';
import { primaryReadings } from '@/lib/catalog-store';
import { useWorkspace } from './workspace';
import { UsageLabel } from './usage-label';
import { RadicalPill } from './radical-pill';
import { kindRankSource, usageOrder, usageRank } from '@/lib/usage-frequency';
import { glyphCardInk, isRadicalGlyph } from '@/lib/card-ink';
import { glyphPresentation } from '@/lib/glyph-presentation';
import { GlyphReadingSpeaker, isMultiReading } from './reading-speakers';
import { charFacts } from './practice-character-facts';

// Word practice's character strip, inside the writing card under the mode tabs.
// Inputs: the word's characters, the focused position, the live mode and each position's
// reported progress. A tile shows the character's shared primary reading, exact-reading
// audio and primary meaning (a word reading is never split onto its characters), and a
// bar for the strokes drawn in the current mode, with a tick once the character is done.
// Every tile shows the stroke you are on after its reading ("1 / 5") and no count once
// the character is finished: Recall blanks
// the hanzi (pinyin and progress stay): the total is the character's own recorded stroke count — the same
// number the Simplified/Traditional form tiles show — so nothing new about the answer leaks.
// Once the writer is ready, the focused character's tile is the live stroke progress tile
// (`focusTile`: next stroke picture, its reading and count on the title line), so a word never
// shows a separate progress tile; while loading the focused tile keeps the plain look.
// `onError` routes a failed reading to the header's audio note (the same place the word's own
// speaker reports), so a tile never grows with an inline message.
export function WordCharacterStrip({ characters, repeats, focus, hideGlyphs, mode, progress, onSelect, focusTile, onError }: { characters: string[]; repeats: (TileRepeat | undefined)[]; focus: number; hideGlyphs: boolean; mode: PracticeMode; progress: Record<number, PracticeProgress>; onSelect: (index: number) => void; focusTile: ((word: ProgressTileWord) => ReactNode) | null; onError: (message: string | null) => void }) {
  const hideMeaningHanzi = useMeaningHanziHidden();
  const facts = charFacts();
  const { preferences } = useWorkspace();
  const records = new Map(libraryEntries('Characters').map(entry => [entry.hanzi, entry]));
  // Character selector (owner's choice: at every width, never a row of tiles). The closed
  // control IS the practised character's unified card: live stroke progress plus that
  // character's own record (reading, rank, translation), spanning the whole row. The menu
  // lists the same cards, smaller, for every distinct character. The choice drives the writer
  // and its Strokes | Decomposition | Etymology drawer alike.
  // The card keeps one height for the whole word: the other characters' translations are
  // stacked hidden in its translation cell (TileFact.sizers), never measured by script.
  const meaningOf = (c: string) => { const record = records.get(c); return record ? glyphLead('Characters', record.hanzi, record.pinyin, record.meaning).lead : undefined; };
  const [open, setOpen] = useState(false);
  const count = characters.length;
  // `menu` renders a tile for the dropdown list: never the live/loading tile, the practised
  // one is marked selected, and choosing closes the menu.
  const tile = (c: string, i: number, menu: boolean) => {
      const reading = facts[c]?.pinyin;
      // Match every other character card: multi-reading records lead with their validated
      // primary reading, whose own recording/TTS control and primary meaning stay paired.
      const primary = reading ? primaryReadings(c, reading).pinyin : null;
      const single = primary && !isMultiReading(primary) ? primary : null;
      const repeat = repeats[i];
      const record = records.get(c);
      const ink = record ? glyphCardInk('Characters', record.script, isRadicalGlyph(record, 'Characters')) : 'card-ink-character';
      // Exact record pills follow the reading/speaker, like decomposition; Recall withholds them until completion.
      const radical = record ? glyphPresentation(c, 'Characters').characterRadical : undefined;
      const identity = (record?.script === 'Traditional' || radical) ? <span className="identity-pill-group">{record?.script === 'Traditional' && <HintPill className="word-hsk-id traditional-pill" title="Traditional-form record">Traditional</HintPill>}{radical && <RadicalPill number={radical.number} title="Sourced Kangxi radical identity"/>}</span> : null;
      const rank = record && usageOrder.loaded ? usageRank(record, 'Characters', preferences.includeTraditional, kindRankSource('Characters', preferences.rankSource)) : null;
      const cardFact: TileFact = { identity, meaning: meaningOf(c), rank: rank != null ? <UsageLabel rank={rank} kind="Characters" source={kindRankSource('Characters', preferences.rankSource)} glyph={c} includeTraditional={preferences.includeTraditional} compact/> : undefined, position: `Character ${i + 1} of ${characters.length}`, sizers: characters.filter((other, j) => j !== i).map(meaningOf).filter((text): text is string => Boolean(text)) };
      if (!menu && i === focus && focusTile) return <Fragment key={`${c}-${i}`}>{focusTile({ repeat, fact: cardFact, reading: single, label: `Character ${i + 1}`, glyph: c, ink, hidden: hideGlyphs, onError })}</Fragment>;
      const p = progress[i]?.mode === mode && progress[i]?.character === c ? progress[i] : undefined;
      const done = Boolean(p && p.total && p.start >= p.total);
      // Strokes drawn out of the total: the live writer's count once this character has
      // reported, otherwise its recorded count, so an untouched tile still reads "1 / 8".
      const total = p?.total ?? record?.strokes;
      const drawn = Math.min(p?.start ?? 0, total ?? 0);
      const drawnNote = total ? `${drawn} of ${total} strokes drawn` : '';
      // The focused tile while its writer loads keeps the same frame with an empty picture
      // (no hanzi), so switching characters never flashes the glyph or changes the height.
      const loading = !menu && i === focus;
      // Recall hides the hanzi until that character is finished, then shows what was written.
      const revealed = !hideGlyphs || done;
      const hidden = !revealed || loading;
      const shownInk = revealed ? ink : '';
      // Every tile shares the progress tile's frame (picture left; reading, speaker and count on
      // the title line; a status line; bar), so the row keeps one height and one look.
      // A finished character keeps its accuracy here, so a word's characters can be compared.
      const result = done && p ? finishedResult(p.scores, p.mistakes) : null;
      // Dropdowns report completed strokes here, not the live writer's next-stroke count
      // in the header. Finished cards still show their accuracy instead.
      const status = result ? <ResultText result={result}/> : loading ? '' : drawn > 0 ? `${drawn} of ${total} drawn` : 'not started';
      // The frame is a plain box: the whole tile stays the select target through an invisible
      // button laid under the head (styles.css .word-strip-select), and the reading's speaker is
      // a real control above it, so hearing one character never selects another.
      return <div key={`${c}-${i}`} className={`word-strip-tile stroke-progress-tile is-word${shownInk ? ` ${shownInk}` : ''}${loading || (menu && i === focus) ? ' is-selected' : ''}${revealed ? '' : ' is-blank'}${done ? ' is-done' : ''}`}>
        <span className="stroke-progress-picture" aria-hidden="true">{hidden ? !revealed && !loading ? <span className="stroke-progress-unknown">?</span> : null : <span lang="zh-CN" className="word-strip-glyph">{c}</span>}<RepeatBadge repeat={repeat}/></span>
        <span className="stroke-progress-head">
          {single && <span className="word-strip-reading">
            <span className="pinyin word-strip-pinyin" aria-hidden="true">{single}</span>
            <GlyphReadingSpeaker spoken={c} reading={single} variant="tile" onError={onError}/>
          </span>}
          {revealed && identity}{!menu && <TilePosition fact={cardFact}/>}
        </span>
        {resultHasSuccessTick(result) && <Check className="word-strip-done" aria-hidden="true"/>}
        {/* The menu lists a short one-line translation; the closed card keeps the whole one. */}
        {menu ? cardFact.meaning && <span className="stroke-progress-meaning is-brief" title={hideMeaningHanzi ? maskMeaningHanzi(cardFact.meaning) : cardFact.meaning}><span className="glyph-usage-meaning"><MeaningText text={cardFact.meaning}/></span></span> : <TileMeaning fact={cardFact}/>}
        {!menu && <span className="stroke-progress-position-row"><TilePosition fact={cardFact}/></span>}
        <span className="stroke-pinyin" aria-hidden="true">{status}</span>
        <StrokeChunks done={drawn} total={total} scores={p?.scores ?? []}/>
        <button type="button" className="word-strip-select" aria-pressed={i === focus} aria-label={`Practice character ${i + 1}${revealed ? ` ${c}` : ''}${single ? ` (${single})` : ''}${result ? `, ${resultLabel(result)}` : ''}${drawnNote ? `, ${drawnNote}` : ''}${repeat ? `, ${repeat.note}` : ''}`} title={(!revealed ? `Practise character ${i + 1}${drawnNote ? ` · ${drawnNote}` : ''}` : `Practise ${c}`) + (repeat ? ` · ${repeat.note}` : '')} onClick={() => { setOpen(false); if (i !== focus) onSelect(i); }}/>
      </div>;
  };
  return <div className="word-strip is-picker" role="group" aria-label="Characters in this word">
    <Popover open={open} onOpenChange={setOpen}>
      <div className={`word-strip-picker${open ? ' is-open' : ''}`}>
        {/* The trigger lies under the card (which lets clicks through), so the card's own
            speaker and quick-card target stay separate controls and no button is nested. */}
        <PopoverTrigger asChild>
          <button type="button" className="word-strip-picker-trigger" aria-haspopup="listbox" aria-label={`Character ${focus + 1} of ${count} is selected. Choose another character`} title={`Choose another character${repeats[focus] ? ` · ${repeats[focus].note}` : ''}`}/>
        </PopoverTrigger>
        {tile(characters[focus] ?? '', focus, false)}
        <span className="word-strip-picker-arrow" aria-hidden="true"><ChevronDown size={18}/></span>
      </div>
      <PopoverContent align="start" sideOffset={6} className="word-strip-picker-menu practice-progress-row">
        <div className="word-strip" role="listbox" aria-label="Characters in this word">{characters.map((c, i) => tile(c, i, true))}</div>
      </PopoverContent>
    </Popover>
  </div>;
}

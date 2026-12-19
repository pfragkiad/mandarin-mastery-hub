import { TileStampHint } from './tile-stamp-hint';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { glyphIndex } from '@/lib/character-library';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { characterAudioRequest, primaryReadings } from '@/lib/catalog-store';
import { exactReadingLead, glyphLead } from '@/lib/vocabulary-meaning';
import { ExamplePronunciation } from './example-pronunciation';
import { MultiReadingSpeakers, isMultiReading } from './reading-speakers';

/** One character of a word: its exact glyph and the reading it carries inside that word. */
export type WordCharacterOption = { glyph: string; pinyin?: string | undefined };

/** The small character card shared by the picker's closed state and its menu: the boxed
 * glyph (radical gold when it is one), the reading and the catalogue meaning. The reading
 * is the word's own reading for that position, falling back to the catalogue reading. */
function CharacterCardBody({ option, speaker }: { option: WordCharacterOption; speaker: boolean }) {
  const facts = glyphIndex()[option.glyph];
  // An explicit word-position reading stays exact. Otherwise match the character cards:
  // one validated primary reading with its own primary meaning, never every reading over
  // the combined dictionary definition.
  const reading = option.pinyin || (facts ? primaryReadings(option.glyph, facts.pinyin).pinyin : '');
  const meaning = facts
    ? option.pinyin
      ? exactReadingLead(option.glyph, option.pinyin, facts.meaning).lead
      : glyphLead('Characters', option.glyph, facts.pinyin, facts.meaning).lead
    : 'Meaning not recorded';
  return <>
    <span className={`decomposition-glyph decomposition-glyph-static${glyphRadicalLinks(option.glyph).length ? ' is-radical' : ''}`}><strong lang="zh-CN">{option.glyph}</strong><TileStampHint glyph={option.glyph} radicals={glyphRadicalLinks(option.glyph).map(radical => radical.number)}/></span>
    <span className="vocabulary-part-facts">
      <span className="example-pinyin-row">
        {speaker && isMultiReading(reading)
          ? <MultiReadingSpeakers spoken={option.glyph} reading={reading} variant="example"/>
          : <><span className="pinyin">{reading || '—'}</span>{speaker && reading && <span className="word-character-picker-audio"><ExamplePronunciation request={characterAudioRequest(option.glyph, reading)} label={`character ${option.glyph}`}/></span>}</>}
      </span>
      <small>{meaning}</small>
    </span>
  </>;
}

/**
 * Character picker of a multi-character record's Decomposition and Etymology tabs (card-faces.tsx).
 * The closed control IS the chosen character's card (glyph, reading with its speaker,
 * meaning) with a drop-down arrow, so the character is never shown twice; opening it lists
 * every character of the word as the same small card.
 *
 * Inputs: `options` in word order, `value` = the chosen position, `onChange(position)`.
 * A one-character word renders the plain card with no arrow or menu.
 * Tricky part: the whole card opens the menu through a full-size button laid under the
 * content, while the speaker stays its own control above it — listening never opens the menu
 * and no button is nested inside another.
 */
export function WordCharacterPicker({ options, value, onChange }: { options: WordCharacterOption[]; value: number; onChange: (position: number) => void }) {
  const [open, setOpen] = useState(false);
  const [fixedSize, setFixedSize] = useState<{ width: number; height: number } | null>(null);
  const layoutRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const current = options[value];

  // The closed card must not resize the whole Decomposition / Etymology panel when another
  // character is chosen. Hidden copies provide every option's real rendered size (including
  // fonts, audio controls and wrapping); the largest width and height then remain fixed.
  useLayoutEffect(() => {
    const layout = layoutRef.current;
    const measurement = measureRef.current;
    const available = layout?.parentElement;
    if (!layout || !measurement || !available || options.length < 2) return;
    const measure = () => {
      const cards = Array.from(measurement.querySelectorAll<HTMLElement>('.word-character-picker-measure'));
      if (!cards.length) return;
      // First find the widest natural card, then measure every height at the width actually
      // available. This also keeps the height fixed when a narrow panel wraps translations.
      cards.forEach(card => { card.style.width = ''; });
      const naturalWidth = Math.max(...cards.map(card => card.getBoundingClientRect().width));
      const width = Math.ceil(Math.min(naturalWidth, available.clientWidth || naturalWidth));
      cards.forEach(card => { card.style.width = `${width}px`; });
      const height = Math.ceil(Math.max(...cards.map(card => card.getBoundingClientRect().height)));
      setFixedSize(previous => previous?.width === width && previous.height === height ? previous : { width, height });
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(available);
    document.fonts?.addEventListener('loadingdone', measure);
    return () => {
      observer?.disconnect();
      document.fonts?.removeEventListener('loadingdone', measure);
    };
  }, [options]);

  if (!current) return null;
  if (options.length < 2) return <div className="word-character-picker is-single"><CharacterCardBody option={current} speaker/></div>;
  const layoutStyle: CSSProperties | undefined = fixedSize ? { width: `min(${fixedSize.width}px, 100%)` } : undefined;
  return <Popover open={open} onOpenChange={setOpen}>
    <div ref={layoutRef} className="word-character-picker-layout" style={layoutStyle}>
      <div ref={measureRef} className="word-character-picker-measure-list" aria-hidden="true">
        {options.map((option, position) => <div key={`${option.glyph}-${position}`} className="word-character-picker word-character-picker-measure">
          <CharacterCardBody option={option} speaker/>
          <ChevronDown className="word-character-picker-arrow" size={16}/>
        </div>)}
      </div>
      <div className={`word-character-picker${open ? ' is-open' : ''}`} style={fixedSize ? { height: fixedSize.height } : undefined}>
        <PopoverTrigger asChild>
          <button type="button" className="word-character-picker-trigger" aria-haspopup="listbox" aria-label={`Character shown: ${current.glyph}. Choose another character`}/>
        </PopoverTrigger>
        <CharacterCardBody option={current} speaker/>
        <ChevronDown className="word-character-picker-arrow" size={16} aria-hidden="true"/>
      </div>
    </div>
    <PopoverContent align="start" sideOffset={6} className="word-character-picker-menu">
      <div role="listbox" aria-label="Characters in this word">
        {options.map((option, position) => <button type="button" role="option" key={`${option.glyph}-${position}`} aria-selected={position === value}
          className={`word-character-picker-option${position === value ? ' is-selected' : ''}`}
          onClick={() => { setOpen(false); if (position !== value) onChange(position); }}>
          <CharacterCardBody option={option} speaker={false}/>
          {position === value && <Check className="word-character-picker-check" size={16} aria-hidden="true"/>}
        </button>)}
      </div>
    </PopoverContent>
  </Popover>;
}

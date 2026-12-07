import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { glyphIndex } from '@/lib/character-library';
import { glyphRadicalLinks } from '@/lib/glyph-presentation';
import { characterAudioRequest } from '@/lib/catalog-store';
import { ExamplePronunciation } from './example-pronunciation';
import { MultiReadingSpeakers, isMultiReading } from './reading-speakers';

/** One character of a word: its exact glyph and the reading it carries inside that word. */
export type WordCharacterOption = { glyph: string; pinyin?: string | undefined };

/** The small character card shared by the picker's closed state and its menu: the boxed
 * glyph (radical gold when it is one), the reading and the catalogue meaning. The reading
 * is the word's own reading for that position, falling back to the catalogue reading. */
function CharacterCardBody({ option, speaker }: { option: WordCharacterOption; speaker: boolean }) {
  const facts = glyphIndex()[option.glyph];
  const reading = option.pinyin || facts?.pinyin || '';
  return <>
    <span className={`decomposition-glyph decomposition-glyph-static${glyphRadicalLinks(option.glyph).length ? ' is-radical' : ''}`}><strong lang="zh-CN">{option.glyph}</strong></span>
    <span className="vocabulary-part-facts">
      <span className="example-pinyin-row">
        {speaker && isMultiReading(reading)
          ? <MultiReadingSpeakers spoken={option.glyph} reading={reading} variant="example"/>
          : <><span className="pinyin">{reading || '—'}</span>{speaker && reading && <span className="word-character-picker-audio"><ExamplePronunciation request={characterAudioRequest(option.glyph, reading)} label={`character ${option.glyph}`}/></span>}</>}
      </span>
      <small>{facts?.meaning || 'Meaning not recorded'}</small>
    </span>
  </>;
}

/**
 * Character picker for a word's shared Strokes | Decomposition | Etymology drawer.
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
  const current = options[value];
  if (!current) return null;
  if (options.length < 2) return <div className="word-character-picker is-single"><CharacterCardBody option={current} speaker/></div>;
  return <Popover open={open} onOpenChange={setOpen}>
    <div className={`word-character-picker${open ? ' is-open' : ''}`}>
      <PopoverTrigger asChild>
        <button type="button" className="word-character-picker-trigger" aria-haspopup="listbox" aria-label={`Character shown in Strokes, Decomposition and Etymology: ${current.glyph}. Choose another character`}/>
      </PopoverTrigger>
      <CharacterCardBody option={current} speaker/>
      <ChevronDown className="word-character-picker-arrow" size={16} aria-hidden="true"/>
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

import { AudioPlaybackIcon } from './audio-playback-icon';
import { useEffect, useRef, useState } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { glyphIndex, radicalVariantFallback } from '@/lib/character-library';
import { glyphPresentation } from '@/lib/glyph-presentation';
import { characterRecording, playCharacter } from '@/lib/catalog-store';
import { useWorkspace } from './workspace';
import { contextualRadical } from '@/lib/radical-context';
import { sharedFormPresentation } from './decomposition-tree';
import { usePronunciationAvailability } from './use-pronunciation-availability';
import { MultiReadingSpeakers, hasReadingOptions } from './reading-speakers';
import { MeaningText } from './meaning-text';

/** Keep the recorded gloss intact; offer the shared full-text hint only when the
 * two-line presentation actually clips, including after the group is resized. */
function StrokeGroupMeaning({ meaning }: { meaning: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [clipped, setClipped] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      if (element.isConnected) setClipped(element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => observer?.disconnect();
  }, [meaning, clipped]);
  const text = <span ref={ref} className="stroke-component-meaning" tabIndex={clipped ? 0 : undefined} onClick={() => { if (clipped) setOpen(value => !value); }}><MeaningText text={meaning}/></span>;
  if (!clipped) return text;
  return <Tooltip open={open} onOpenChange={setOpen}>
    <TooltipTrigger asChild>{text}</TooltipTrigger>
    {clipped && <TooltipContent side="top" className="tile-tooltip"><p className="tile-tooltip-meaning"><MeaningText text={meaning}/></p></TooltipContent>}
  </Tooltip>;
}

/** Exact component readings only; optional stroke-heading meanings use the same resolved
 * identity as speech. Other callers retain their own existing meaning presentation. */
export function ComponentPronunciation({ glyph, position, owner, showMeaning = false }: { glyph: string; position?: string | undefined; owner?: string | undefined; showMeaning?: boolean }) {
  const { preferences } = useWorkspace();
  // With its breakdown occurrence, a look-alike follows the owner's declared radical exactly
  // as its breakdown row does (王 in 理 reads 玉 yù, never the character 王 wáng).
  const context = position && owner ? contextualRadical(glyph, position, owner) : null;
  const shared = context?.form ? sharedFormPresentation(context.form, context.radicals[0]?.glyph ?? '', preferences.includeTraditional) : null;
  const card = glyphIndex()[glyph];
  const exact = card?.id.split(':').slice(1).join(':') === glyph;
  const presentation = card ? glyphPresentation(glyph, card.kind, card.pinyin, card.meaning) : null;
  const fallback = !shared && presentation?.component ? radicalVariantFallback(glyph, card?.pinyin ?? '') : null;
  const spoken = shared ? shared.spoken : fallback?.spoken ?? (exact ? presentation?.speech ?? null : null);
  const reading = shared ? shared.reading : fallback?.reading ?? (exact ? presentation?.reading || null : null);
  const pinyin = shared ? shared.pinyin : fallback?.pinyin ?? (exact ? presentation?.reading || '' : '');
  const recording = spoken ? characterRecording(spoken, reading) : null;
  const available = usePronunciationAvailability(Boolean(recording), reading, spoken ?? undefined);
  const meaning = shared?.meaning ?? fallback?.meaning ?? (exact ? presentation?.meaning : null);
  const translation = showMeaning && pinyin && meaning
    ? <StrokeGroupMeaning meaning={meaning}/>
    : null;
  const withMeaning = (pronunciation: React.ReactNode) => translation
    ? <span className="stroke-component-reading-meaning">{pronunciation}{translation}</span>
    : pronunciation;
  // Several recorded readings (" / ") each get their own speaker for that exact reading.
  if (spoken && reading && pinyin === reading && hasReadingOptions(spoken, reading)) return withMeaning(<span className="component-pronunciation"><MultiReadingSpeakers spoken={spoken} reading={reading} variant="inline"/></span>);
  return withMeaning(<span className="component-pronunciation">{pinyin && <span className="pinyin">{pinyin}</span>}<Button variant="ghost" size="icon" className={`decomposition-listen${recording ? '' : ' audio-tts-only'}`} disabled={!available} aria-label={available ? `Listen to ${spoken ?? glyph}` : `No audio available for ${glyph}`} title={available ? 'Listen to component pronunciation' : 'No recorded component pronunciation'} onClick={() => { if (spoken) void playCharacter(spoken, preferences.slow, reading); }}><AudioPlaybackIcon text={spoken} reading={reading} size={13}/></Button></span>);
}

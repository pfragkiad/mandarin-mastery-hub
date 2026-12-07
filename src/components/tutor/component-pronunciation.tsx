import { Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { glyphIndex, radicalVariantFallback } from '@/lib/character-library';
import { glyphPresentation } from '@/lib/glyph-presentation';
import { characterRecording, playCharacter } from '@/lib/catalog-store';
import { useWorkspace } from './workspace';
import { contextualRadical } from '@/lib/radical-context';
import { sharedFormPresentation } from './decomposition-tree';
import { usePronunciationAvailability } from './use-pronunciation-availability';
import { MultiReadingSpeakers, isMultiReading } from './reading-speakers';

/** Exact component readings only; family speech is used only for recorded variant fallback. */
export function ComponentPronunciation({ glyph, position, owner }: { glyph: string; position?: string | undefined; owner?: string | undefined }) {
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
  const available = usePronunciationAvailability(Boolean(recording), reading);
  // Several recorded readings (" / ") each get their own speaker for that exact reading.
  if (spoken && reading && pinyin === reading && isMultiReading(reading)) return <span className="component-pronunciation"><MultiReadingSpeakers spoken={spoken} reading={reading} variant="inline"/></span>;
  return <span className="component-pronunciation">{pinyin && <span className="pinyin">{pinyin}</span>}<Button variant="ghost" size="icon" className={`decomposition-listen${recording ? '' : ' audio-tts-only'}`} disabled={!available} aria-label={available ? `Listen to ${spoken ?? glyph}` : `No audio available for ${glyph}`} title={available ? 'Listen to component pronunciation' : 'No recorded component pronunciation'} onClick={() => { if (spoken) void playCharacter(spoken, preferences.slow, reading); }}><Volume2 size={13}/></Button></span>;
}
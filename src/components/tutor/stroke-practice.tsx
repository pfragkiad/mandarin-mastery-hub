import { AudioPlaybackIcon } from './audio-playback-icon';
import { useTracePlaybackShortcut } from './card-view';
import { useEffect, useRef, useState } from 'react';
import { Check, MoveUpRight, Pause, Play, RotateCcw } from 'lucide-react';
import { PracticeHeader } from './practice-header';
import type HanziWriter from 'hanzi-writer';
import { Button } from '@/components/ui/button';
import { PracticeModeTabs, PracticeRowActions } from './practice-mode-tabs';
import { practiceModeOptions, type PracticeMode } from '@/lib/practice-mode';
import { libraryEntries } from '@/lib/character-library';
import { strokeExamples } from '@/lib/stroke-examples';
import { loadStrokeGeometry } from '@/lib/character-enrichment';
import { strokeSpeech } from '@/lib/stroke-names';
import { characterRecording, playCharacter } from '@/lib/catalog-store';
import { usePronunciationAvailability } from './use-pronunciation-availability';
import { useWorkspace } from './workspace';
import { PracticeFooterRow, PracticePrintButton, PracticeSheet } from './practice-sheet';
import { AnimationSpeedControl } from './animation-speed-control';
import { strokeSpeed } from '@/lib/practice-speed';
import { StrokeDirectionHints } from './stroke-direction-hints';
import type { MedianPoint } from '@/lib/stroke-directions';
import { Link } from '@tanstack/react-router';
import { CardDetailsAction } from './record-card-footer';

const toHex = (value: string) => {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return undefined;
  ctx.fillStyle = value; ctx.fillRect(0, 0, 1, 1);
  return `#${Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3).map(c => c.toString(16).padStart(2, '0')).join('')}`;
};

/** Watch and trace the real Hanzi Writer outline of one stroke, taken from an explicit representative character.
 * `embedded`: the Learn & Practice face of the stroke's own record card (characters-page.tsx), like
 * StrokesPage `embedded` for characters — no heading of its own (the card's title is shared) and
 * Print sheet ends the Trace | Recall row, with no Usage/Trace/Recall buttons. */
export function StrokePractice({ glyph, mode: selectedMode, onModeChange, embedded = false }: { glyph: string; mode?: PracticeMode | undefined; onModeChange?: (mode: PracticeMode) => void; embedded?: boolean }) {
  const [localMode, setLocalMode] = useState<PracticeMode>('trace');
  const practiceMode = selectedMode ?? localMode;
  const changeMode = (next: PracticeMode) => { setLocalMode(next); onModeChange?.(next); };
  const { catalogVersion, theme, preferences } = useWorkspace();
  const entry = libraryEntries('Strokes').find(item => item.hanzi === glyph);
  // A stroke glyph (㇐) has no sound of its own — the stroke's Chinese name (横) is what a voice can say.
  const { name: strokeName, reading } = strokeSpeech(entry);
  const recording = strokeName ? characterRecording(strokeName, reading) : null;
  const audioAvailable = usePronunciationAvailability(Boolean(recording), reading);
  const [audioError, setAudioError] = useState(false);
  const listen = async () => setAudioError(strokeName ? Boolean(await playCharacter(strokeName, preferences.slow, reading)) : true);
  const example = strokeExamples[glyph];
  const target = useRef<HTMLDivElement>(null);
  const practiceRoot = useRef<HTMLElement>(null);
  useTracePlaybackShortcut(practiceRoot, practiceMode === 'trace');
  const writer = useRef<HanziWriter | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<'idle' | 'watch' | 'paused' | 'trace' | 'memory'>('idle');
  const animationRun = useRef(0);
  const [message, setMessage] = useState('Loading stroke…');
  const [sheet, setSheet] = useState(false);
  const [outline, setOutline] = useState<string | null>(null);
  const [arrows, setArrows] = useState(false);
  const [median, setMedian] = useState<MedianPoint[]>([]);
  const [speed, setSpeedValue] = useState<number>(() => strokeSpeed(preferences.animationSpeed));
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    // Clear the previous exact stroke even when the replacement has no verified
    // example; otherwise printing or overlays could retain another glyph's path.
    setOutline(null); setMedian([]); setReady(false); setMode('idle');
    if (!example || !target.current) return;
    let active = true;
    animationRun.current += 1;
    const node = target.current;
    node.innerHTML = ''; setMedian([]); setReady(false); setMode('idle'); setMessage('Loading stroke…');
    import('hanzi-writer').then(({ default: Writer }) => {
      // The writer depends on browser DOM APIs; import it only after mounting.
      if (!active) return;
      const style = getComputedStyle(document.documentElement);
      const ink = toHex(style.getPropertyValue('--primary').trim());
      const outline = toHex(style.getPropertyValue('--writer-outline').trim());
      const accent = toHex(style.getPropertyValue('--terracotta').trim());
      writer.current = Writer.create(node, example.character, {
        width: 300, height: 300, padding: 22, showOutline: practiceModeOptions(practiceMode).showOutline, strokeAnimationSpeed: speedRef.current, drawingWidth: 6,
        ...(ink ? { strokeColor: ink } : {}), ...(outline ? { outlineColor: outline } : {}), ...(accent ? { drawingColor: accent, highlightColor: accent } : {}),
        charDataLoader: (char, onLoad, onError) => {
          loadStrokeGeometry(char)
            .then(({ data }) => {
              const path = data.strokes[example.strokeIndex]; const median = data.medians[example.strokeIndex];
              // Extract the recorded occurrence from the representative character;
              // missing geometry is an error, not permission to draw a substitute.
              if (data.strokes.length !== data.medians.length || !path || !median || median.length < 2) throw new Error('missing stroke');
              if (!active) return;
              if (active) { setOutline(path); setMedian(median); }
              onLoad({ strokes: [path], medians: [median] } as never);
            })
            .catch(err => onError(err));
        },
        // The writer draws at a fixed 300px; a viewBox lets the SVG scale with a narrower square
        // (phones) instead of clipping the stroke at the right edge.
        onLoadCharDataSuccess: () => { node.querySelector('svg')?.setAttribute('viewBox', '0 0 300 300'); if (active) { setReady(true); setMessage(''); } },
        onLoadCharDataError: () => { if (active) setMessage('Stroke data couldn’t load. Please try again.'); },
      });
    }).catch(() => { if (active) setMessage('Writing practice couldn’t load.'); });
    return () => { active = false; animationRun.current += 1; writer.current?.cancelQuiz(); void writer.current?.pauseAnimation(); writer.current = null; node.innerHTML = ''; };
  }, [example, theme, Boolean(entry)]);

  const setSpeed = (instance: HanziWriter) => { (instance as unknown as { _options: { strokeAnimationSpeed: number } })._options.strokeAnimationSpeed = speedRef.current; };
  const watch = () => {
    const w = writer.current; if (!w) return;
    if (mode === 'paused') {
      // Resume the native in-progress animation rather than constructing a new
      // run, preserving the point at which this stroke was paused.
      setSpeed(w); setMode('watch'); setMessage('Watch the direction and where the stroke starts…');
      void w.resumeAnimation(); return;
    }
    const run = ++animationRun.current;
    w.cancelQuiz(); setSpeed(w); setMode('watch'); setMessage('Watch the direction and where the stroke starts…');
    void w.animateCharacter({ onComplete: () => { if (animationRun.current !== run) return; setMode('idle'); if (practiceMode === 'trace') { void w.hideCharacter({ duration: 0 }); practice(); } setMessage('Now trace it yourself, or play again.'); } });
  };
  const practice = () => {
    const w = writer.current; if (!w) return;
    const run = ++animationRun.current;
    setMode('trace'); setMessage(practiceModeOptions(practiceMode).showOutline ? 'Trace the stroke over the guide.' : 'Write the stroke from memory.');
    let completed = false;
    void w.quiz({
      ...practiceModeOptions(practiceMode),
      onMistake: () => setMessage('Try again — check the starting point, direction and shape.'),
      onComplete: () => { if (animationRun.current !== run || completed) return; completed = true; setMode('idle'); setMessage('Stroke complete! Practice again when you’re ready.'); },
    });
  };
  const reset = () => { const w = writer.current; if (!w) return; animationRun.current += 1; w.cancelQuiz(); if (practiceModeOptions(practiceMode).showOutline) void w.showOutline({ duration: 0 }); if (practiceMode === 'watch') void w.showCharacter({ duration: 0 }); else void w.hideCharacter({ duration: 0 }); setMode('idle'); setMessage('Ready. Watch the stroke or start another attempt.'); if (practiceMode !== 'watch') practice(); };

  useEffect(() => {
    if (!ready || !writer.current) return;
    animationRun.current += 1; writer.current.cancelQuiz(); setMode('idle');
    const outline = practiceModeOptions(practiceMode).showOutline;
    setArrows(false);
    if (outline) void writer.current.showOutline({ duration: 0 }); else void writer.current.hideOutline({ duration: 0 });
    if (practiceMode === 'watch') { void writer.current.showCharacter({ duration: 0 }); setMessage(''); }
    else practice();
  }, [practiceMode, ready, glyph]);

  if (!entry) return <p className="library-note">{catalogVersion ? 'This stroke is not in the library.' : 'Loading stroke data…'}</p>;
  const readingLine = <>{entry.pinyin ? <span className="pinyin">{entry.pinyin}</span> : <span className="pinyin">Pinyin not recorded</span>}<Button variant="ghost" size="icon" className={`practice-listen${audioAvailable ? '' : ' audio-tts-only'}`} disabled={!audioAvailable} aria-label={audioAvailable ? `Listen to ${strokeName ?? glyph}` : `No audio available for ${strokeName ?? glyph}`} title={audioAvailable ? recording ? 'Listen to pronunciation' : 'Mandarin speech · no recording for this stroke name' : undefined} onClick={listen}><AudioPlaybackIcon text={strokeName} reading={reading}/></Button></>;
  const writing = <>
  {/* One centred column like character Practice: the writing card holds the canvas and the
      Play/Reset row with the Arrows switch beside them, and nothing below that row. */}
  <section ref={practiceRoot} className="writing-tool writing-tool-tabbed"><PracticeModeTabs mode={practiceMode} onChange={changeMode}/>
    {example ? <>
      <div className="writer-board"><div className="writing-grid"><div ref={target} className="hanzi-target" aria-label={`Stroke ${glyph} writing area`}/>{ready && arrows && <StrokeDirectionHints medians={[median]}/>}</div></div>
      <p className="writer-status" role="status">{message}</p>
      <div className="writer-controls writer-controls-arranged"><div className="writer-playback">
        {practiceMode !== 'recall' && <Button data-trace-playback aria-keyshortcuts={practiceMode === 'trace' ? 'Space' : undefined} title={practiceMode === 'trace' ? 'Play / Pause / Resume (Space)' : undefined} disabled={!ready} onClick={mode === 'watch' ? () => { void writer.current?.pauseAnimation(); setMode('paused'); setMessage('Paused. Resume to continue this stroke.'); } : watch}>{mode === 'watch' ? <Pause/> : <Play/>}<span className="writer-play-label">{mode === 'watch' ? 'Pause' : mode === 'paused' ? 'Resume' : 'Play'}</span>{practiceMode === 'trace' && <kbd className="keyboard-keycap detail-playback-key" aria-hidden="true">Space</kbd>}</Button>}
        <Button disabled={!ready} variant="outline" title="Reset stroke" aria-label="Reset stroke" onClick={reset}><RotateCcw/>Reset</Button>
        {practiceMode === 'watch' && <AnimationSpeedControl speed={speed} onChange={setSpeedValue}/>}</div>
        {/* Arrows is the only switch that applies to one stroke: Next stroke and Names describe
            a sequence of strokes. Recall keeps it off so the direction stays the learner's. */}
        {practiceMode !== 'recall' && <div className="writer-toggles"><Button variant="ghost" size="sm" className={`stroke-pill canvas-switch${arrows ? ' is-on' : ''}`} aria-pressed={arrows} title={arrows ? 'Hide direction arrows' : 'Show direction arrows'} disabled={!ready || median.length < 2} onClick={() => setArrows(!arrows)}>{arrows ? <Check size={16} aria-hidden="true"/> : <MoveUpRight size={16} aria-hidden="true"/>}Arrows</Button></div>}
      </div>
    </> : <div className="record-gap"><p>No representative brush outline is recorded for this stroke yet, so it can’t be animated. None is inferred.</p></div>}
  </section>
  </>;
  const printSheet = sheet && outline && <PracticeSheet text={glyph} pinyin={entry.pinyin || undefined} meaning={entry.meaning || undefined} kind="Strokes" outlines={{ [glyph]: { strokes: [outline] } }} onClose={() => setSheet(false)}/>;
  // Record card: same wrappers as StrokesPage `embedded`, so the frame, tabs and footer match every other card.
  // Print sheet ends the Trace | Recall row; a stroke with no recorded outline keeps it disabled.
  const rowActions = <PracticePrintButton onPrint={() => setSheet(true)} disabled={!outline}/>;
  if (embedded) return <PracticeRowActions.Provider value={rowActions}>
    <div className="practice-page-content practice-embedded">
      {audioError && <p role="status" className="meaning-missing">Audio isn’t available in this browser.</p>}
      <div className="practice-layout practice-layout-single">{writing}</div>
    </div>
    {printSheet}
  </PracticeRowActions.Provider>;
  return <PracticeRowActions.Provider value={rowActions}><div className="page-enter practice-page-content"><PracticeHeader glyph={glyph} hideGlyph={practiceMode === 'recall'} reading={readingLine} meaning={entry.meaning || <span className="meaning-missing">No English meaning recorded yet</span>} pills={<span className="practice-pills"><span className="practice-kind">Stroke</span></span>} after={audioError ? <p role="status" className="meaning-missing">Audio isn’t available in this browser.</p> : undefined}/><div className="practice-layout practice-layout-single">
    {writing}
    {/* Footer action row: the link back to the stroke's details. */}
    <PracticeFooterRow>
      <CardDetailsAction hanzi={glyph} renderLink={content => <Link to="/characters" search={{ tab: 'Strokes', id: entry.id }}>{content}</Link>}/>
    </PracticeFooterRow>
    {printSheet}
  </div></div></PracticeRowActions.Provider>;
}

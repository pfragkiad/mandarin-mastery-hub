import { TileStampHint } from './tile-stamp-hint';
import { SourceInfo } from '@/components/tutor/source-info';
import { practiceHint, switchFormHint } from '@/lib/tile-hints';
import { formSwitchColumns } from '@/lib/form-switch-columns';
import type { CSSProperties } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { historicalRadicalHeading, orderedRadicalForms, radicalFamily, type RadicalForm } from '@/lib/radical-strokes';
import { glyphScript } from '@/lib/character-library';
import { radicalFormLabel } from '@/lib/radical-form-label';
import { isRadicalSubstitute } from '@/lib/radical-substitute';
import { radicalDisplayGlyph, shownGlyph, standInFormLabel } from '@/lib/radical-display-glyph';
import { StandInHint } from './stand-in-hint';
import { FormSwitchGlyph } from './script-forms';
import { FormSwitchThumb } from './form-switch-thumb';
import type { PracticeMode } from '@/lib/practice-mode';
import { RadicalSubstituteHint } from './radical-substitute-hint';

// Variant picker for a Kangxi radical family. The family meaning is not shown
// here: every page that renders this section (reference detail card, Practice)
// already shows the same reading + meaning in its own heading above. Keep the
// family heading to its Kangxi ID and the information note generic across families.
// Practice passes its active mode so changing the exact form does not reset to Watch.
// `layout="switch"` / `hideGlyph` match ScriptForms: Practice's header form switch, with the
// hanzi blurred past reading in Recall.
// Reviewed abstract radical symbols get a formatted StandInHint card instead of the plain title
// hint: font relics (⺴) also draw their stand-in shape (冗) with a "Unicode variant" label, while
// borrowed-outline symbols (⺪ ⺷ ⻊) keep their own glyph and usual label; links, keys and aria
// labels always keep the exact symbol.
// `onPick` + `onlyKeys` (memory-picture popup): the same switch, limited to the listed form keys,
// whose tiles are plain buttons calling onPick instead of links, so picking a form changes only
// the owner's local state (the popup's picture) and never the URL or the card behind it.
export function RadicalForms({ familyId, selectedKey, destination = 'reference', mode, hideLabel = false, layout = 'tiles', hideGlyph = false, onPick, onlyKeys }: { familyId: number; selectedKey?: string | undefined; destination?: 'reference' | 'practice'; mode?: PracticeMode; hideLabel?: boolean; layout?: 'tiles' | 'switch'; hideGlyph?: boolean; onPick?: ((form: RadicalForm) => void) | undefined; onlyKeys?: ReadonlySet<string> | undefined }) {
  const family = radicalFamily(familyId);
  if (!family) return null;
  const forms = orderedRadicalForms(family).filter(form => !onlyKeys || onlyKeys.has(form.key));
  return <div className={`radical-family-section${layout === 'switch' ? ' form-switch' : ''}`}>
    {/* Practice renders the tiles inside its reading panel, where the Kangxi ID
        already appears as a pill — hideLabel drops the redundant heading there. */}
    {!hideLabel && <h3 className="eyebrow flex-wrap"><span>RADICAL FAMILY · KANGXI #{family.id}</span><SourceInfo inline className="detail-footnote">Family meaning · Unicode Unihan 17.0.0<br/>Forms · cjklib C-locale · cnchar-order 3.2.6<br/>Family readings are shared with variant forms that lack their own recorded name.</SourceInfo></h3>}
    {/* Switch trays carry --form-switch-cols (formSwitchColumns: five forms wrap 3+2, never
        4+1) so the tray's CSS cap — one maximum width per tile — matches its own widest row:
        the picker stops growing there instead of stretching every form into a banner across a
        wide (resized) detail window. Groups larger than two use an available-width grid so narrow trays wrap
        before labels collide. Existing one/two-form layouts stay unchanged. */}
    <div className={`radical-form-list${layout === 'switch' && forms.length > 2 ? ' is-multiple' : ''}`} role="group" aria-label={`Forms of Kangxi radical ${family.id}`} style={layout === 'switch' ? { '--form-switch-cols': formSwitchColumns(forms.length) } as CSSProperties : undefined}>
      {/* Practice's tray: one frame that slides to the chosen form instead of a border appearing. */}
      {layout === 'switch' && <FormSwitchThumb/>}
      {/* Purple marks exact recorded Traditional forms: historical Kangxi headings
          and any variant whose own script metadata says Traditional (e.g. 訁). A substitute
          (radical-substitute.ts, 西 under 襾) is an associated glyph rather than a radical form,
          so it drops the gold radical identity for its own brown one and reads "Substitute". */}
      {forms.map(form => {
        const substitute = isRadicalSubstitute(family.id, form.key);
        const label = standInFormLabel(form.character) ?? radicalFormLabel(form, family, glyphScript(form.character), substitute);
        const className = `radical-form-choice ${substitute ? 'is-substitute w-full' : 'is-radical'} ${historicalRadicalHeading(form.character, family.id) || glyphScript(form.character) === 'Traditional' ? 'is-traditional' : ''} ${selectedKey === form.key ? 'is-selected' : ''}`;
        const strokes = `${form.strokeCount} ${form.strokeCount === 1 ? 'stroke' : 'strokes'}`;
        const content = <>{!hideGlyph && !substitute && <TileStampHint glyph={form.character} radicals={[family.id]} traditional={historicalRadicalHeading(form.character, family.id) || glyphScript(form.character) === 'Traditional'} kind="Radicals"/>}{layout === 'switch'
            ? <><FormSwitchGlyph glyph={shownGlyph(form.character)} hidden={hideGlyph}/><span className="form-switch-text"><b>{label}</b><small className={substitute ? 'pr-6' : undefined}>{form.strokeCount} {form.strokeCount === 1 ? 'stroke' : 'strokes'}{family.forms.filter(other => other.character === form.character).length > 1 && <span lang="zh-CN"> · {form.aliases.join(' ')}</span>}</small></span></>
            : <><strong lang="zh-CN">{shownGlyph(form.character)}</strong><span>{form.strokeCount} {form.strokeCount === 1 ? 'stroke' : 'strokes'}</span><small>{label}{family.forms.filter(other => other.character === form.character).length > 1 && <span lang="zh-CN"> · {form.aliases.join(' ')}</span>}</small></>}</>;
        // Tiles replace the history entry (never push): switching forms keeps the same card or
        // practice page, so browser Back leaves it rather than walking back through forms.
        const choice = <StandInHint key={form.key} glyph={form.character}>{onPick
          ? <Button type="button" variant="ghost" className={className} title={radicalDisplayGlyph(form.character) ? undefined : selectedKey === form.key ? `Showing the picture for ${form.character}` : `Show the picture for ${form.character}`} aria-label={`Memory picture for radical form ${form.character}, ${strokes}`} aria-pressed={selectedKey === form.key} onClick={() => onPick(form)}>{content}</Button>
          : <Button asChild variant="ghost" className={className}><Link to={destination === 'practice' ? '/strokes' : '/characters'} search={destination === 'practice' ? (prev => { const { focus: _focus, ...rest } = prev as Record<string, unknown>; return { ...rest, character: form.character, family: family.id, variant: form.key, ...(mode ? { mode } : {}) }; }) : (prev => { /* A form switch keeps the card's face (Details / Practice) and mode. */ const { card, mode: cardMode } = prev as Record<string, unknown>; return { tab: 'Radicals', id: `Radicals:${family.kangxiHeading}`, variant: form.key, ...(card === 'practice' ? { card: 'practice', ...(cardMode === 'recall' ? { mode: 'recall' } : {}) } : {}) }; })} replace resetScroll={false} data-replace="true" title={radicalDisplayGlyph(form.character) ? undefined : destination === 'practice' ? practiceHint(form.character, selectedKey === form.key) : switchFormHint(form.character, selectedKey === form.key)} aria-label={`${destination === 'practice' ? 'Practice' : 'View'} radical form ${form.character}, ${form.strokeCount} ${form.strokeCount === 1 ? 'stroke' : 'strokes'}${family.forms.filter(other => other.character === form.character).length > 1 ? `, ${form.aliases.join(' ')}` : ''}`} aria-current={selectedKey === form.key ? 'true' : undefined}>{content}</Link></Button>}</StandInHint>;
        // The hint is a sibling, not a button nested in the form's link: opening it never selects a form.
        return substitute ? <div key={form.key} className="relative flex min-w-0 flex-1">{choice}<span className="absolute bottom-2 right-2 z-10 flex items-center"><RadicalSubstituteHint/></span></div> : choice;
      })}
    </div>
  </div>;
}
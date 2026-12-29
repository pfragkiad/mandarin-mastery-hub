import { Button } from '@/components/ui/button';
import { useWorkspace } from './workspace';
import { handwrittenFontSource } from '@/lib/learning-preferences';

export const DEFAULT_FONT_PREVIEW = '学无止境，一步一步。';

/**
 * Character style picker: four selectable preview choices (Device Kai, App web Kai, Clean sans,
 * Print), merging character style and handwritten Kai source into one preference. Each option
 * renders the active preview text (default sentence or custom pasted hanzi) in its own exact face
 * via .font-toggle [data-font] CSS.
 */
const STYLES = [
  { key: 'handwritten-device', font: 'Handwritten', source: 'device', data: 'handwritten-device', label: 'Device Kai', accessibleLabel: 'Device Kai handwritten characters' },
  { key: 'handwritten-web', font: 'Handwritten', source: 'web', data: 'handwritten-web', label: 'App web Kai', accessibleLabel: 'App web Kai handwritten characters' },
  { key: 'sans', font: 'Sans', source: null, data: 'sans', label: 'Clean sans', accessibleLabel: 'Clean sans characters' },
  { key: 'print', font: 'Print', source: null, data: 'print', label: 'Print', accessibleLabel: 'Print (song) characters' },
] as const;

export function CharacterStyleToggle({ id, previewText }: { id?: string; previewText?: string }) {
  const { preferences, setPreferences } = useWorkspace();
  const activeSource = handwrittenFontSource(preferences.handwrittenFontSource);
  const sample = previewText?.trim() ? previewText : DEFAULT_FONT_PREVIEW;
  return <div id={id} className="font-toggle" role="group" aria-label="Character style">{STYLES.map(s =>
    {
      const active = s.source ? preferences.font === s.font && activeSource === s.source : preferences.font === s.font;
      return <Button key={s.key} variant="ghost" type="button" className={active ? 'active' : ''} data-font={s.data} aria-pressed={active} aria-label={s.accessibleLabel} title={s.accessibleLabel} onClick={() => setPreferences(s.source ? { ...preferences, font: s.font, handwrittenFontSource: s.source } : { ...preferences, font: s.font })}><span className="font-toggle-label">{s.label}</span><span className="font-toggle-sample" lang="zh-CN">{sample}</span></Button>;
    })}
  </div>;
}

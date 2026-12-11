import { Button } from '@/components/ui/button';
import type { PronunciationSpeed } from '@/lib/audio';

/** One three-pace picker for Preferences and sound pages. The caller supplies
 * the shared saved value; legacy booleans retain Normal/Slower unchanged. */
export function PronunciationSpeedControl({ value, onChange, id }: { value: PronunciationSpeed; onChange: (value: PronunciationSpeed) => void; id?: string }) {
  return <span id={id} className="writer-speed-options" role="group" aria-label="Pronunciation speed">
    {([{ value: false, label: 'Normal' }, { value: true, label: 'Slower' }, { value: 'slowest', label: 'Slowest' }] as const).map(option =>
      <Button key={option.label} type="button" variant="ghost" size="sm" className={value === option.value ? 'active' : ''} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</Button>)}
  </span>;
}

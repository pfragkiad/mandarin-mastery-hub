import { FINAL_GROUPS, INITIAL_GROUPS, type PinyinSyllable } from './pinyin-guide';

export type SoundGrouping = 'initials' | 'finals';

/** Presentation-only groups over the filtered inventory. Exact recorded fields
 * determine membership, including underlying finals such as iou/uei and ü. */
export function soundChartGroups(syllables: readonly PinyinSyllable[], mode: SoundGrouping) {
  const sections = mode === 'finals'
    ? FINAL_GROUPS.map(group => ({ label: `Finals with ${group.label}`, parts: group.finals as readonly (string | null)[], summary: '' }))
    : INITIAL_GROUPS.map(group => ({ label: group.label, parts: group.initials as readonly (string | null)[], summary: group.initials[0] === null ? '' : group.initials.join(' ') }));
  return sections.map(section => ({ label: section.label, summary: section.summary,
    subgroups: section.parts.map(part => ({ label: part ?? 'No initial', items: syllables.filter(s => (mode === 'finals' ? s.final : s.initial) === part) })).filter(group => group.items.length),
  })).filter(section => section.subgroups.length);
}
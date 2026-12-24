import type { CharacterEnrichment } from './character-enrichment';

/** `path` is the validated mapping's child-index path into the character's breakdown tree. */
export type PracticeStrokeGroup = { id: string; glyph: string | null; strokeIndices: number[]; palette: number; path?: number[]; position?: string; owner?: string | undefined };
export const DEFAULT_GROUPING_SOURCE = 'make-me-a-hanzi';

/** Receives only checksum-validated mappings; never interprets an IDS as stroke assignments. */
export function practiceStrokeGroups(character: string, count: number, record: CharacterEnrichment | null | undefined,
  radical = false, source = DEFAULT_GROUPING_SOURCE): PracticeStrokeGroup[] {
  const all = Array.from({ length: count }, (_, i) => i);
  const whole = () => [{ id: 'whole', glyph: character, strokeIndices: all, palette: 0 }];
  if (radical || !record || record.bindings.strokeCount !== count || source !== DEFAULT_GROUPING_SOURCE || record.mapping.status === 'unavailable') return whole();
  const groups: PracticeStrokeGroup[] = record.mapping.groups.map((group, palette) => ({
    id: JSON.stringify(group.path), glyph: group.glyph, strokeIndices: [...group.strokeIndices], palette, path: [...group.path],
  }));
  if (!groups.length) return whole();
  if (record.mapping.unknownStrokeIndices.length) groups.push({ id: 'unassigned', glyph: null,
    strokeIndices: [...record.mapping.unknownStrokeIndices], palette: groups.length });
  const indices = groups.flatMap(group => group.strokeIndices);
  if (indices.length !== count || new Set(indices).size !== count || indices.some(i => i < 0 || i >= count)) return whole();
  return groups;
}

export function strokeGroupAt(groups: PracticeStrokeGroup[], index: number) {
  return groups.find(group => group.strokeIndices.includes(index));
}
export function componentInk(palette = 0): string { return `var(--component-ink-${palette % 8})`; }

/** Reveal only the exact writing-order run containing the current stroke, and only
 * while its panel is visible. Unrelated folds and the source grouping stay intact. */
export function revealStrokeGroup(collapsed: Set<string>, groups: PracticeStrokeGroup[], count: number, index: number | null, visible: boolean): Set<string> {
  if (!visible || index === null) return collapsed;
  const runs = strokeGroupRuns(groups, count);
  const runIndex = runs.findIndex(run => run.indices.includes(index));
  const run = runs[runIndex];
  if (!run) return collapsed;
  const key = `${run.group.id}-${runIndex}`;
  if (!collapsed.has(key)) return collapsed;
  const next = new Set(collapsed); next.delete(key); return next;
}

/** Split only at writing-order boundaries; noncontiguous occurrences retain the same identity/color. */
export function strokeGroupRuns(groups: PracticeStrokeGroup[], count: number) {
  const runs: { group: PracticeStrokeGroup; indices: number[] }[] = [];
  for (let i = 0; i < count; i++) {
    const group = strokeGroupAt(groups, i);
    if (!group) continue;
    const last = runs[runs.length - 1];
    if (last?.group.id === group.id) last.indices.push(i);
    else runs.push({ group, indices: [i] });
  }
  return runs;
}
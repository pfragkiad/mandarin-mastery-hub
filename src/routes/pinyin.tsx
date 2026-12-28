import { createFileRoute } from '@tanstack/react-router';
import { PinyinChartPage } from '@/components/tutor/pinyin-guide';
import { pageHead } from '@/lib/mandarin';
import type { Tone } from '@/lib/pinyin-guide';
import { exampleTabSearch, type ExampleTabSearch } from '@/lib/detail-example-tabs';

// The Sound chart's own page. URL search keeps the selected syllable (s), its
// chosen tone (t) and the applied chart filters, so history and shared links
// restore exactly. The three quiz games live on their own routes under /pinyin.
export type PinyinSearch = { view?: 'expanded' | undefined; exampleFreq?: 'written' | 'subtlex' | 'chipola' | undefined; group?: 'finals' | undefined; examples?: ExampleTabSearch | undefined; focus?: string | undefined; s?: string | undefined; t?: Tone | undefined; q?: string | undefined; initial?: string | undefined; final?: string | undefined };
const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v : undefined);
export const Route = createFileRoute('/pinyin')({
  validateSearch: (search: Record<string, unknown>): PinyinSearch => {
    const out: PinyinSearch = {};
    if (search['view'] === 'expanded') out.view = 'expanded';
    if (search['exampleFreq'] === 'written' || search['exampleFreq'] === 'subtlex' || search['exampleFreq'] === 'chipola') out.exampleFreq = search['exampleFreq'];
    if (search['group'] === 'finals') out.group = 'finals';
    const examples = exampleTabSearch(search['examples']); if (examples) out.examples = examples;
    for (const key of ['s', 'focus', 'q', 'initial', 'final'] as const) { const v = text(search[key]); if (v) out[key] = v; }
    // The router may parse ?t=3 as a number; accept either form, tones 1–5 only, and only with a syllable.
    const tone = Number(search['t']);
    if (out.s && Number.isInteger(tone) && tone >= 1 && tone <= 5) out.t = tone as Tone;
    return out;
  },
  head: () => pageHead('Pinyin sound chart', 'Hear every Mandarin syllable in all four tones, with recordings and example characters.'),
  component: PinyinRoute,
});

function PinyinRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <PinyinChartPage
    expanded={search.view === 'expanded'}
    onExpanded={expanded => navigate({ search: prev => ({ ...prev, view: expanded ? 'expanded' : undefined }), resetScroll: false })}
    grouping={search.group === 'finals' ? 'finals' : 'initials'}
    onGrouping={mode => navigate({ search: prev => ({ ...prev, group: mode === 'finals' ? 'finals' : undefined }), resetScroll: false })}
    selected={search.s}
    tone={search.t ?? null}
    filters={{ q: search.q ?? '', initial: search.initial ?? '', final: search.final ?? '' }}
    // Opening a syllable pushes history (so Back returns to the previous one); choosing a
    // tone only replaces the current entry, so tone clicks never pile up history steps.
    onSelect={(s, t) => navigate({ search: prev => ({ ...prev, s, t: s ? t : undefined, focus: undefined }), resetScroll: false, replace: !s })}
    onTone={t => navigate({ search: prev => ({ ...prev, t, focus: undefined }), resetScroll: false, replace: true })}
    // Chart edits apply immediately and push history so Back restores prior filters.
    // A toned search naming one exact sound (ma1) also selects it in the same step.
    onFilters={(f, pick) => navigate({ search: prev => ({ ...prev, q: f.q || undefined, initial: f.initial || undefined, final: f.final || undefined, ...(pick ? { s: pick.base, t: pick.tone } : {}) }), resetScroll: false })}
  />;
}

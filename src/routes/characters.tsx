import { shuffleSeed } from '@/lib/library-order';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { CharactersPage, type CharactersSearch } from '@/components/tutor/characters-page';
import { pageHead } from '@/lib/mandarin';
import { usageGroups } from '@/lib/usage-frequency';
import { parseRankRange } from '@/lib/rank-range';
import { exampleTabSearch } from '@/lib/detail-example-tabs';

const kindValues = ['Characters', 'Radicals', 'Components', 'Strokes'] as const;
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);

export const Route = createFileRoute('/characters')({
  validateSearch: (search: Record<string, unknown>): CharactersSearch => {
    const out: CharactersSearch = {};
    if (search['exampleFreq'] === 'written' || search['exampleFreq'] === 'subtlex' || search['exampleFreq'] === 'chipola') out.exampleFreq = search['exampleFreq'];
    if (search['exampleWordFreq'] === 'subtlex' || search['exampleWordFreq'] === 'chipola') out.exampleWordFreq = search['exampleWordFreq'];
    const exampleList = str(search['exampleList']); if (exampleList && str(search['id'])) out.exampleList = exampleList;
    const examples = exampleTabSearch(search['examples']); if (examples) out.examples = examples;
    if (search['sort'] === 'pinyin' || search['sort'] === 'random') out.sort = search['sort'];
    const seed = shuffleSeed(search['seed']); if (seed) out.seed = seed;
    const character = str(search['character']); if (character) out.character = character;
    // A card view only exists while a card is open; closing the card drops it.
    const viewAs = str(search['as']); if (viewAs && str(search['id'])) out.as = viewAs;
    const tab = kindValues.find(k => k === search['tab']); if (tab) out.tab = tab;
    if (search['view'] === 'graphical') out.view = 'graphical';
    const rawUsage = str(search['usage']);
    const usage = rawUsage && (parseRankRange(rawUsage) || (['Characters', 'Radicals', 'Components'] as const).flatMap(k => usageGroups(k)).some(group => group.value === rawUsage)) ? rawUsage : undefined;
    if (usage) out.usage = usage;
    if (search['rank'] === 'written' || search['rank'] === 'subtlex' || search['rank'] === 'chipola') out.rank = search['rank'];
    if (search['freq'] === 'written' || search['freq'] === 'subtlex' || search['freq'] === 'chipola') out.freq = search['freq'];
    if (search['status'] === 'saved') out.status = 'saved';
    const col = str(search['col']); if (col) out.col = col;
    if (search['py'] === 'pinyin' || search['py'] === 'exact' || search['py'] === 'english') out.py = search['py'];
    if (search['usageUpTo'] === '1' || search['usageUpTo'] === true) out.usageUpTo = '1';
    if (search['strokesUpTo'] === '1' || search['strokesUpTo'] === true) out.strokesUpTo = '1';
    if (search['hideRadicals'] === '1' || search['hideRadicals'] === true) out.hideRadicals = '1';
    if (search['unicode'] === '1' || search['unicode'] === true) out.unicode = '1';
    const q = str(search['q']); if (q) out.q = q;
    const strokes = str(typeof search['strokes'] === 'number' ? String(search['strokes']) : search['strokes']); if (strokes) out.strokes = strokes;
    const page = Number(search['page']); if (Number.isInteger(page) && page > 1) out.page = page;
    const variant = str(search['variant']); if (variant) out.variant = variant;
    const id = str(search['id']); if (id) out.id = id;
    const matchReading = str(search['matchReading']); if (matchReading && id) out.matchReading = matchReading;
    const show = str(search['show']); if (show) out.show = show;
    // Unified record card: Practice face and its Recall tab (Trace is the default).
    if (search['card'] === 'practice' || search['card'] === 'decomposition' || search['card'] === 'etymology') out.card = search['card'];
    if (search['mode'] === 'recall') out.mode = 'recall';
    return out;
  },
  head: () => pageHead('Characters', 'Browse characters, radicals, components and strokes, then open one to practise writing it stroke by stroke.'),
  component: CharactersRoute,
});

function CharactersRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: '/characters' });
  return <CharactersPage search={search} onSearch={(next, replace) => {
    // `as` (the open card viewed as another entry) belongs to one open card: any other record, or none, drops it.
    const { as: viewAs, ...rest } = next;
    void navigate({ search: viewAs && next.id && next.id === search.id && next.variant === search.variant ? next : rest, replace: Boolean(replace), resetScroll: false });
  }} />;
}

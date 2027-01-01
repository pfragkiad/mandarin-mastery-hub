import { shuffleSeed, type LibrarySort } from '@/lib/library-order';
import { createFileRoute } from '@tanstack/react-router';
import { VocabularyPage } from '@/components/tutor/vocabulary';
import { pageHead } from '@/lib/mandarin';
import { exampleTabSearch, type ExampleTabSearch } from '@/lib/detail-example-tabs';
export type VocabularySearch = { col?: string | undefined; exampleList?: string | undefined; /** Kind switch: the open card viewed as another entry of the same character (record-kind-switch.tsx). */ as?: string | undefined; /** Unified record card: Practice face, its Recall tab and the practised character's position in the word. */ card?: 'practice' | 'decomposition' | 'etymology'; mode?: 'recall'; focus?: number; /** Open card: first Traditional form or an exact additional recorded form. */ form?: string; examples?: ExampleTabSearch | undefined; sort?: LibrarySort | undefined; seed?: number | undefined; q?: string; word?: string; tab?: 'word' | 'idiom' | 'phrase'; page?: number; /** Exact word whose grid card to show (paging to it) without opening its details. */ show?: string; collection?: string; subtopic?: string; level?: string; status?: string | undefined; py?: 'pinyin' | 'exact' | 'english' | undefined; pos?: string; style?: string; band?: string; /** '1' widens the rank band to rank 1..band end ("include lower ranks"). */ bandUpTo?: '1' | undefined; /** Words tab: the Rank filter's own frequency source (absent = follows `freq`); it only decides which words pass the filter. */ rank?: 'subtlex' | 'chipola' | undefined; /** Words tab: frequency source of the Frequency order and the cards' rank label (absent = Preferences default). */ freq?: 'subtlex' | 'chipola' | undefined };
export const Route = createFileRoute('/vocabulary')({ validateSearch: (search: Record<string, unknown>): VocabularySearch => ({
  ...(typeof search['exampleList'] === 'string' && search['word'] ? { exampleList: search['exampleList'] } : {}),
  ...(exampleTabSearch(search['examples']) ? { examples: exampleTabSearch(search['examples']) } : {}),
  ...(search['sort'] === 'rank' || search['sort'] === 'pinyin' || search['sort'] === 'hsk' || search['sort'] === 'random' ? { sort: search['sort'] } : {}),
  ...(shuffleSeed(search['seed']) ? { seed: shuffleSeed(search['seed']) } : {}),
  ...(search['tab'] === 'word' || search['tab'] === 'idiom' || search['tab'] === 'phrase' ? { tab: search['tab'] } : {}),
  ...(search['py'] === 'pinyin' || search['py'] === 'exact' || search['py'] === 'english' ? { py: search['py'] } : {}),
  ...(typeof search['q'] === 'string' && search['q'] ? { q: search['q'] } : {}),
  ...(typeof search['word'] === 'string' && search['word'] ? { word: search['word'] } : {}),
  // A card view only exists while a card is open; closing the card drops it.
  ...(typeof search['as'] === 'string' && search['as'] && typeof search['word'] === 'string' && search['word'] ? { as: search['as'] } : {}),
  ...(typeof search['page'] === 'number' ? { page: search['page'] } : {}),
  ...(typeof search['show'] === 'string' && search['show'] ? { show: search['show'] } : {}),
  ...(search['card'] === 'practice' || search['card'] === 'decomposition' || search['card'] === 'etymology' ? { card: search['card'] } : {}),
  ...(search['mode'] === 'recall' ? { mode: 'recall' as const } : {}),
  ...(typeof search['form'] === 'string' && search['form'] && typeof search['word'] === 'string' && search['word'] ? { form: search['form'] } : {}),
  ...(Number.isInteger(search['focus']) && (search['focus'] as number) > 0 ? { focus: search['focus'] as number } : {}),
  ...(typeof search['collection'] === 'string' && search['collection'] ? { collection: search['collection'] } : {}),
  // Subtopic: the stable registry ID (e.g. digital-technology); unknown IDs simply match nothing.
  ...(typeof search['subtopic'] === 'string' && search['subtopic'] ? { subtopic: search['subtopic'] } : {}),
  ...(typeof search['level'] === 'string' && search['level'] ? { level: search['level'] } : {}),
  ...(typeof search['status'] === 'string' && search['status'] ? { status: search['status'] } : {}),
  // Collection filter: comma-separated bookmark collection IDs.
  ...(typeof search['col'] === 'string' && search['col'] ? { col: search['col'] } : {}),
  ...(typeof search['pos'] === 'string' && search['pos'] ? { pos: search['pos'] } : {}),
  ...(typeof search['style'] === 'string' && search['style'] ? { style: search['style'] } : {}),
  ...(typeof search['band'] === 'string' && search['band'] ? { band: search['band'] } : {}),
  // TanStack parses bare URL numbers into JS numbers and quotes numeric-looking
  // strings, so the flag can arrive as 1, '1' or '"1"'; all three mean "widen".
  ...(search['bandUpTo'] === 1 || search['bandUpTo'] === '1' || search['bandUpTo'] === '"1"' || search['bandUpTo'] === true ? { bandUpTo: '1' as const } : {}),
  ...(search['rank'] === 'subtlex' || search['rank'] === 'chipola' ? { rank: search['rank'] } : {}),
  ...(search['freq'] === 'subtlex' || search['freq'] === 'chipola' ? { freq: search['freq'] } : {}),
}), head: () => pageHead('Vocabulary', 'Discover Mandarin words and phrases, listen to pronunciation, and collect vocabulary for everyday life.'), component: VocabularyRoute });
// Every handler that opens, closes or leaves a word also drops `as` (the open card's "view as"
// another entry): that view belongs to one open card only.
function VocabularyRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <VocabularyPage {...search} initialQuery={search.q ?? ''} initialWordId={search.word ?? ''} revealId={search.show ?? ''}
    onFiltersChange={(patch, replace = false) => navigate({ search: prev => { const { word: _word, as: _as, form: _form, ...rest } = prev; return { ...rest, ...patch, page: 1 }; }, resetScroll: false, replace })}
    onPageChange={page => navigate({ search: prev => { const { word: _word, as: _as, show: _show, card: _card, mode: _mode, focus: _focus, form: _form, ...rest } = prev; return { ...rest, page }; }, resetScroll: false })}
    onWordOpen={(id, page) => navigate({ search: prev => { /* Another word keeps the chosen face and mode but not the position inside the previous word; closing drops all three. */ const { word: _word, as: _as, focus: _focus, form: _form, card, mode, ...rest } = prev; return { ...rest, ...(id ? { word: id, ...(card ? { card } : {}), ...(mode ? { mode } : {}) } : {}), ...(page ? { page } : {}) }; }, resetScroll: false, replace: !id })} />;
}

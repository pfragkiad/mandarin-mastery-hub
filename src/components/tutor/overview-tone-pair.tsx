import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { AudioWaveform, ArrowRightLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { words } from '@/lib/mandarin';
import { includeScript } from '@/lib/learning-preferences';
import { stopRecording } from '@/lib/audio';
import { historyEntry, rememberStartDetails } from '@/lib/detail-trail';
import { loadTonePairs, pairLabel, type TonePairData, TONE_RULES, RULE_ORDER, rulePool, type TonePairExample } from '@/lib/tone-pairs';
import { randomDiscoveryPair, recordedDiscoveryPairs, randomDiscoveryChange, recordedDiscoveryChanges } from '@/lib/overview-tone-pair';
import { WordCard } from './word-card';
import { useWorkspace } from './workspace';
import { DiscoveryReroll, DiscoveryRowChevron, DiscoveryRowToggle } from './overview-discovery';
import { RailBookmark, CardDetailsAction } from './record-card-footer';
import { ExamplePronunciation } from './example-pronunciation';
import { MeaningText } from './meaning-text';
import { LessonHintsProvider } from './lesson-hints';

// Exact example IDs are session picks per Start entry, not persisted records.
const pairsByEntry = new Map<string, string>();
const changesByEntry = new Map<string, string>();

/** Start's random tone pair/change with an exact recorded vocabulary example.
 * Full cards are the actual WordCard, not a visual copy. State holds only the lazy
 * bank, a session pick and loading failure; the shared row list owns expansion.
 * Recording, meaning and bookmark retain the vocabulary ID, while Details opens
 * that exact example in its tone page. No spoken-tone draft or audio is inferred. */
export function TonePairDiscoveryTile({ open = false, onToggle = () => {}, mode = 'pairs' }: { open?: boolean; onToggle?: () => void; mode?: 'pairs' | 'changes' }) {
  // Both listening cards share the real WordCard and all controls; only their exact pools/destinations differ.
  const changes = mode === 'changes';
  const title = changes ? 'Tone changes' : 'Tone pairs';
  const target = changes ? '/pinyin/tone-changes' : '/pinyin/tone-pairs';
  const rowKey = changes ? 'tone-change' : 'tone-pair';
  const picks = changes ? changesByEntry : pairsByEntry;
  const Icon = changes ? ArrowRightLeft : AudioWaveform;
  const { preferences, saved, toggleSaved, vocabularyVersion } = useWorkspace();
  const navigate = useNavigate();
  const [data, setData] = useState<TonePairData | null>(null);
  const [selected, setSelected] = useState<TonePairExample | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    loadTonePairs().then(bank => { if (live) setData(bank); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);

  // Fail closed on stale authored attachments: a representative must resolve to
  // the same real word, reading and recording that WordCard will actually use.
  const bank = useMemo(() => {
    if (!data) return null;
    const byId = new Map(words.map(word => [word.id, word]));
    return { ...data, examples: data.examples.filter(row => {
      const word = row.vocabularyEntryId ? byId.get(row.vocabularyEntryId) : undefined;
      return word && includeScript(word.script, preferences.includeTraditional) && word.hanzi === row.headword && word.pinyin === row.sourceReading && row.audio !== null && word.audio?.url === row.audio.url;
    }) };
  }, [data, preferences.includeTraditional, vocabularyVersion]);
  useEffect(() => {
    if (!bank) return;
    setSelected(current => current && bank.examples.some(row => row.id === current.id) ? current : bank.examples.find(row => row.id === picks.get(historyEntry())) ?? (changes ? randomDiscoveryChange(bank)?.example ?? null : randomDiscoveryPair(bank)));
  }, [bank, changes]);
  const row = selected && bank?.examples.some(example => example.id === selected.id) ? selected : null;
  useEffect(() => { if (row) picks.set(historyEntry(), row.id); }, [row?.id]);
  // Replacing the sampled word or leaving Start stops its exact recording.
  useEffect(() => row ? () => stopRecording() : undefined, [row?.id]);
  const word = row ? words.find(item => item.id === row.vocabularyEntryId) : undefined;
  const rule = row && bank ? RULE_ORDER.find(key => rulePool(bank, key).some(example => example.id === row.id)) : undefined;
  const count = bank ? (changes ? recordedDiscoveryChanges(bank).size : recordedDiscoveryPairs(bank).size) : null;
  const search = row ? (changes ? { rule, example: row.id } : { pair: row.pair, example: row.id }) : null;
  // Start is outside a detail sheet, so record its return entry explicitly before
  // opening the exact pair/example. Shared Back/Close can then skip word changes.
  const rememberStart = () => rememberStartDetails();
  const openRecord = () => { if (search) { rememberStart(); void navigate({ to: target, search }); } };
  const shuffle = () => { if (bank) setSelected(changes ? randomDiscoveryChange(bank, rule)?.example ?? null : randomDiscoveryPair(bank, row?.pair)); };
  const label = row ? (changes && rule ? TONE_RULES[rule].short : pairLabel(row.pair)) : '';
  const note = failed ? `${title} could not load. Reload the page to try again.` : bank && !count ? `No recorded ${title.toLowerCase()} are available.` : `Loading ${title.toLowerCase()}…`;
  const bookmark = word && <RailBookmark className="discovery-record-bookmark" recordId={word.id} hanzi={word.hanzi} bookmarked={saved.includes(word.id)} onBookmark={() => toggleSaved(word.id)}/>;
  const header = <div className="discovery-tile-top discovery-card-top">
    <Link to={target} className="discovery-tile-heading" title={`Open ${title}`} aria-label={`Open ${title}`}>
      <span className="stat-icon" aria-hidden="true"><Icon/></span>
      <span className="discovery-tile-count"><strong>{title}<ChevronRight aria-hidden="true"/></strong><span>{count ?? '—'}{label && <> · {label}</>}</span></span>
    </Link>
    <DiscoveryRowToggle open={open} onToggle={onToggle} controls={`discovery-body-${rowKey}`} icon={<Icon/>} label={title} count={count}
      pick={word ? <span lang="zh-CN" className="discovery-row-hanzi" style={{ '--pick-chars': Array.from(word.hanzi).length } as CSSProperties}>{word.hanzi}</span> : note}/>
    <DiscoveryReroll label={changes ? "Show another random tone change" : "Show another random tone pair"} disabled={!row} onClick={shuffle}/>
    {bookmark}<DiscoveryRowChevron open={open} onToggle={onToggle} controls={`discovery-body-${rowKey}`}/>
  </div>;

  return <section className={`discovery-tile discovery-tone-pair${open ? ' is-open' : ''}`} aria-label={changes ? "Random tone change" : "Random tone pair"}>
    <LessonHintsProvider enabled backLabel="Start"><div className="library-page discovery-card-host"><div className={`word-grid vocab-grid vocab-word-grid list-view library-list-view`}>
      {word ? <WordCard word={word} hidePractice hideInternetSearch open={false} onOpenChange={next => { if (next) openRecord(); }} onDetails={openRecord} header={header}/>
        : <article className="word-card discovery-card-loading">{header}<p className="library-note">{note}</p></article>}
    </div></div></LessonHintsProvider>
    <div className="discovery-tile-body" id={`discovery-body-${rowKey}`}>
      {word && row ? <><div className="discovery-tile-record">
        <div className="discovery-record-pinyin"><span className="discovery-sound-count">{label}</span>{preferences.pinyin && <span className="pinyin">{word.pinyin}</span>}<ExamplePronunciation request={{ text: word.hanzi, audio: row.audio }} label={word.hanzi}/></div>
        <Link to={target} search={search ?? {}} onClick={rememberStart} className="overview-record-link" title={`Open details for ${word.hanzi}`}><strong lang="zh-CN">{word.hanzi}</strong>{preferences.meaning && <h2><MeaningText text={word.meaning}/></h2>}</Link>
      </div><div className="daily-hero-actions discovery-tile-actions"><CardDetailsAction hanzi={word.hanzi} onDetails={openRecord}/></div></> : <p className="library-note">{note}</p>}
    </div>
  </section>;
}
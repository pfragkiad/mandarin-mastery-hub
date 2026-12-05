import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { AudioWaveform, Bookmark, ChevronRight, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { words } from '@/lib/mandarin';
import { includeScript } from '@/lib/learning-preferences';
import { stopRecording } from '@/lib/audio';
import { historyEntry, rememberStartDetails } from '@/lib/detail-trail';
import { loadTonePairs, pairLabel, type TonePairData, type TonePairExample } from '@/lib/tone-pairs';
import { randomDiscoveryPair, recordedDiscoveryPairs } from '@/lib/overview-tone-pair';
import { WordCard } from './word-card';
import { useWorkspace } from './workspace';
import { DiscoveryRowLabel, DiscoveryRowToggle } from './overview-discovery';
import { bookmarkHint, bookmarkLabel, CardDetailsAction } from './record-card-footer';
import { ExamplePronunciation } from './example-pronunciation';
import { MeaningText } from './meaning-text';
import { LessonHintsProvider } from './lesson-hints';

// Exact example IDs are session picks per Start entry, not persisted records.
const pairsByEntry = new Map<string, string>();

/** Start's random dictionary-tone pair with an exact recorded vocabulary example.
 * Full cards are the actual WordCard, not a visual copy. State holds only the lazy
 * bank, a session pick and loading failure; the shared row list owns expansion.
 * Recording, meaning and bookmark retain the vocabulary ID, while Details opens
 * that exact example in Tone pairs. No spoken-tone draft or audio is inferred. */
export function TonePairDiscoveryTile({ open = false, onToggle = () => {} }: { open?: boolean; onToggle?: () => void }) {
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
      return word && includeScript(word.script, preferences.includeTraditional) && word.hanzi === row.headword && word.pinyin === row.sourceReading && word.audio?.url === row.audio.url;
    }) };
  }, [data, preferences.includeTraditional, vocabularyVersion]);
  useEffect(() => {
    if (!bank) return;
    setSelected(current => current && bank.examples.some(row => row.id === current.id) ? current : bank.examples.find(row => row.id === pairsByEntry.get(historyEntry())) ?? randomDiscoveryPair(bank));
  }, [bank]);
  const row = selected && bank?.examples.some(example => example.id === selected.id) ? selected : null;
  useEffect(() => { if (row) pairsByEntry.set(historyEntry(), row.id); }, [row?.id]);
  // Replacing the sampled word or leaving Start stops its exact recording.
  useEffect(() => row ? () => stopRecording() : undefined, [row?.id]);
  const word = row ? words.find(item => item.id === row.vocabularyEntryId) : undefined;
  const count = bank ? recordedDiscoveryPairs(bank).size : null;
  const search = row ? { pair: row.pair, example: row.id } : null;
  // Start is outside a detail sheet, so record its return entry explicitly before
  // opening the exact pair/example. Shared Back/Close can then skip word changes.
  const rememberStart = () => rememberStartDetails();
  const openRecord = () => { if (search) { rememberStart(); void navigate({ to: '/pinyin/tone-pairs', search }); } };
  const shuffle = () => { if (bank) setSelected(randomDiscoveryPair(bank, row?.pair)); };
  const label = row ? pairLabel(row.pair) : '';
  const comfortable = preferences.libraryView === 'list';
  const note = failed ? 'Tone pairs could not load. Reload the page to try again.' : bank && !count ? 'No recorded tone pairs are available.' : 'Loading tone pairs…';
  const bookmark = word && <Button variant="ghost" size="icon" className="card-bookmark-action card-rail-bookmark discovery-record-bookmark" title={bookmarkHint(saved.includes(word.id))} aria-label={bookmarkLabel(saved.includes(word.id), word.hanzi)} aria-pressed={saved.includes(word.id)} onClick={() => toggleSaved(word.id)}><Bookmark aria-hidden="true" className={saved.includes(word.id) ? 'bookmark-saved' : ''}/></Button>;
  const header = <div className="discovery-tile-top discovery-card-top">
    <Link to="/pinyin/tone-pairs" className="discovery-tile-heading" title="Open Tone pairs" aria-label="Open Tone pairs">
      <span className="stat-icon" aria-hidden="true"><AudioWaveform/></span>
      <span className="discovery-tile-count"><strong>Tone pairs<ChevronRight aria-hidden="true"/></strong><span>{count ?? '—'}{label && <> · {label}</>}</span></span>
    </Link>
    <Button variant="ghost" size="icon" className="discovery-shuffle" title="Show another random tone pair" aria-label="Show another random tone pair" disabled={!row} onClick={shuffle}><Shuffle/></Button>
    <DiscoveryRowToggle open={open} onToggle={onToggle} controls="discovery-body-tone-pair" icon={<AudioWaveform/>} label="Tone pairs" count={count}
      pick={word ? <span lang="zh-CN" className="discovery-row-hanzi" style={{ '--pick-chars': Array.from(word.hanzi).length } as CSSProperties}>{word.hanzi}</span> : note}
      line={row ? <span className="discovery-row-meaning">{label}</span> : undefined}/>
    {word && <Button variant="ghost" size="icon" className="card-open-arrow discovery-record-arrow" title={`Open details for ${word.hanzi}`} aria-label={`Open details for ${word.hanzi}`} onClick={openRecord}><ChevronRight aria-hidden="true"/></Button>}
    {bookmark}<DiscoveryRowLabel open={open} onToggle={onToggle} controls="discovery-body-tone-pair"/>
  </div>;

  return <section className={`discovery-tile discovery-tone-pair${open ? ' is-open' : ''}`} aria-label="Random tone pair">
    <LessonHintsProvider enabled backLabel="Start"><div className="library-page discovery-card-host"><div className={`word-grid vocab-grid vocab-word-grid${comfortable ? ' list-view library-list-view' : ''}`}>
      {word ? <WordCard word={word} panel hidePractice open={false} onOpenChange={next => { if (next) openRecord(); }} onDetails={openRecord} header={header}/>
        : <article className="word-card discovery-card-loading">{header}<p className="library-note">{note}</p></article>}
    </div></div></LessonHintsProvider>
    <div className="discovery-tile-body" id="discovery-body-tone-pair">
      {word && row ? <><div className="discovery-tile-record">
        <div className="discovery-record-pinyin"><span className="discovery-sound-count">{label}</span>{preferences.pinyin && <span className="pinyin">{word.pinyin}</span>}<ExamplePronunciation request={{ text: word.hanzi, audio: row.audio }} label={word.hanzi}/></div>
        <Link to="/pinyin/tone-pairs" search={{ pair: row.pair, example: row.id }} onClick={rememberStart} className="overview-record-link" title={`Open details for ${word.hanzi}`}><strong lang="zh-CN">{word.hanzi}</strong>{preferences.meaning && <h2><MeaningText text={word.meaning}/></h2>}</Link>
      </div><div className="daily-hero-actions discovery-tile-actions"><CardDetailsAction hanzi={word.hanzi} onDetails={openRecord}/></div></> : <p className="library-note">{note}</p>}
    </div>
  </section>;
}
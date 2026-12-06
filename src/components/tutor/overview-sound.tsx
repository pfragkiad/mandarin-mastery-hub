import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight, Shuffle, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CardDetailsAction } from './record-card-footer';
import { useWorkspace } from './workspace';
import { usePinyinPlayer, sound } from './pinyin-shared';
import { DiscoveryRowChevron, DiscoveryRowToggle } from './overview-discovery';
import { allSounds, loadPinyinData, randomRecordedSyllable, recordedTones, toneMark, type PinyinData, type PinyinSyllable } from '@/lib/pinyin-guide';
import { useSideFit } from './use-side-fit';
import { historyEntry, rememberStartDetails } from '@/lib/detail-trail';

// Keep the sampled sound on the exact Start history entry, including shuffles,
// so either return control restores the card that opened the sound window.
const soundsByEntry = new Map<string, PinyinSyllable>();

/**
 * Start page "Sounds" discovery card, the sixth beside Characters…Phrases.
 * State: the lazily loaded Pinyin data, the shown syllable and a load failure.
 * It shows a random syllable that has at least one human recording; the speaker
 * plays all its recorded tones in order, each tone chip plays just that tone and
 * the syllable opens it in the Sound chart. Neutral tones (never recorded) are not
 * offered. Phones (≤700px) show it as a collapsible row like the other random cards:
 * `open`/`onToggle` come from DiscoveryRowList. The compact header keeps only
 * the sampled syllable; recorded-tone information and playback stay in its body.
 */
export function SoundDiscoveryTile({ open = false, onToggle = () => {} }: { open?: boolean; onToggle?: () => void }) {
  const { preferences } = useWorkspace();
  const [data, setData] = useState<PinyinData | null>(null);
  const [failed, setFailed] = useState(false);
  const [syllable, setSyllable] = useState<PinyinSyllable | null>(null);
  const player = usePinyinPlayer(data, preferences.slow);

  // Data loads after mount (it is a separate download), so the server render shows the loading note.
  useEffect(() => {
    let live = true;
    loadPinyinData().then(loaded => { if (live) { setData(loaded); setSyllable(soundsByEntry.get(historyEntry()) ?? randomRecordedSyllable(loaded)); } }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);

  useEffect(() => { if (syllable) soundsByEntry.set(historyEntry(), syllable); }, [syllable]);
  const rememberStart = () => { player.stop(); rememberStartDetails('sound'); };

  const count = data ? allSounds(data).length : null;
  const tones = data && syllable ? recordedTones(data, syllable) : [];
  const shuffle = () => { if (!data) return; player.stop(); setSyllable(randomRecordedSyllable(data, syllable?.base)); };
  const playAll = () => { if (syllable) void player.sequence(tones.map(t => sound(syllable.base, t))); };
  // The wide-screen card body joins its Start row's side-fit sync (use-side-fit.ts): when any
  // neighbouring card in the row stacks its text under the boxes, this one stacks too.
  const openRef = useRef<HTMLDivElement>(null);
  useSideFit(openRef, Boolean(syllable), [syllable?.base, tones.join(''), preferences.libraryView, preferences.font], { rowSync: true });
  const countText = tones.length === 1 ? '1 recorded tone' : `${tones.length} recorded tones`;
  const toneButtons = (className: string) => syllable ? tones.map(t => {
    const id = sound(syllable.base, t).id;
    return <button key={t} type="button" className={`${className}${player.playing === id ? ' is-playing' : ''}`} aria-label={`Play ${toneMark(syllable.base, t)}, tone ${t}`} aria-pressed={player.playing === id} onClick={() => void player.play(sound(syllable.base, t))}>{toneMark(syllable.base, t)}</button>;
  }) : null;

  // Wider screens: one card built from the Glyphs grid card's parts (same wrappers, body grid
  // and footer classes as CatalogTile) so it lines up with the five library cards beside it:
  // the syllable sits in a bordered box on the left, "N recorded tones" + speaker over the tone
  // chips on the right, and the Details button in the footer. Phones flatten it to the header row.
  const comfortable = preferences.libraryView === 'list';
  const header = (
  <div className="discovery-tile-top discovery-card-top">
    <Link to="/pinyin" className="discovery-tile-heading" title="Open the Pinyin sound chart" aria-label="Open the Pinyin sound chart">
      <span className="stat-icon" aria-hidden="true"><Volume2/></span>
      <span className="discovery-tile-count">
        <strong>Sounds<ChevronRight aria-hidden="true"/></strong>
        <span>{count === null ? '—' : count.toLocaleString('en-US')}</span>
      </span>
    </Link>
    {/* Shuffle stays beside the section link; full cards use the footer Details action. */}
    <Button variant="ghost" size="icon" className="discovery-shuffle" title="Show another random sound" aria-label="Show another random sound" onClick={shuffle} disabled={!syllable}>
      <Shuffle />
    </Button>
    <DiscoveryRowToggle open={open} onToggle={onToggle} controls="discovery-body-sound" icon={<Volume2/>} label="Sounds" count={count}
      pick={syllable ? <span className="discovery-row-syllable">{syllable.base}</span> : failed ? 'Sounds could not load' : 'Loading sounds…'}/>
    <DiscoveryRowChevron open={open} onToggle={onToggle} controls="discovery-body-sound"/>
  </div>
  );
  const details = syllable && <CardDetailsAction hanzi={syllable.base} renderLink={content => <Link to="/pinyin" search={{ s: syllable.base }} onClick={rememberStart}>{content}</Link>}/>;

  return (
    <section className={`discovery-tile discovery-sound${open ? ' is-open' : ''}`} aria-label={`Sounds: ${count ?? '…'} recordings`}>
      <div className="library-page discovery-card-host">
        <div className={`catalog-entry-grid${comfortable ? ' library-list-view' : ''}`}>
          <article className="word-card catalog-card discovery-sound-card">
            {header}
            {syllable ? <div ref={openRef} className="word-open catalog-entry discovery-sound-open">
              <span className="word-character">
                <span className="pinyin"><span className="pinyin-text">{countText}</span>
                  <Button variant="ghost" size="icon" className="tile-speaker" aria-label={`Play every recorded tone of ${syllable.base}`} title="Play all tones · Recording" onClick={player.sequencing ? player.stop : playAll}><Volume2/></Button>
                </span>
                <span className="tile-hanzi-row"><Link to="/pinyin" search={{ s: syllable.base }} onClick={rememberStart} className="tile-form discovery-syllable-form" title={`Open ${syllable.base} in the sound chart`} aria-label={`Open ${syllable.base} in the sound chart`}><span>{syllable.base}</span></Link></span>
              </span>
              <span className="discovery-sound-tones" role="group" aria-label={`Tones of ${syllable.base}`}>{toneButtons('discovery-sound-tone')}</span>
            </div> : <p className="library-note">{failed ? 'Sounds could not load. Reload the page to try again.' : 'Loading sounds…'}</p>}
            {syllable && (comfortable
              ? <div className="word-card-bottom"><span/><div className="daily-hero-actions card-labelled-actions">{details}</div></div>
              : <div className="word-card-bottom"><span/><div className="word-actions card-footer-actions">{details}</div></div>)}
          </article>
        </div>
      </div>
      <div className="discovery-tile-body" id="discovery-body-sound">
      {syllable ? (
        <div className="discovery-tile-record" aria-live="polite">
          <div className="discovery-record-pinyin">
            <span className="discovery-sound-count">{countText}</span>
            <Button variant="ghost" size="icon" aria-label={`Play every recorded tone of ${syllable.base}`} title="Play all tones · Recording" onClick={player.sequencing ? player.stop : playAll}>
              <Volume2 />
            </Button>
          </div>
          <Link to="/pinyin" search={{ s: syllable.base }} onClick={rememberStart} className="overview-record-link" title={`Open ${syllable.base} in the sound chart`} aria-label={`Open ${syllable.base} in the sound chart`}>
            <strong className="discovery-sound-syllable">{syllable.base}</strong>
          </Link>
          <div className="discovery-sound-tones" role="group" aria-label={`Tones of ${syllable.base}`}>
            {toneButtons('discovery-sound-tone')}
          </div>
        </div>
      ) : (
        <p className="library-note">{failed ? 'Sounds could not load. Reload the page to try again.' : 'Loading sounds…'}</p>
      )}
      {/* Both layouts use the library footer's actual Details component, not a styled copy. */}
      {syllable && <div className="daily-hero-actions discovery-tile-actions">
        {details}
      </div>}
      {player.error && <p className="library-note" role="status">{player.error}</p>}
      </div>
    </section>
  );
}

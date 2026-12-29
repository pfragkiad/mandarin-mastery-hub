import { AudioPlaybackIcon } from './audio-playback-icon';
import { PronunciationSpeedControl } from './pronunciation-speed-control';
import { SLOW_SPEED } from '@/lib/practice-speed';
import { STRICTNESS_LEVELS, leniency } from '@/lib/handwriting-strictness';
import { Eye, EyeOff, Info, LockKeyholeOpen, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useState } from 'react';
import { useWorkspace } from './workspace';
import { audioMessage, playPronunciation, setTtsEngine } from '@/lib/audio';
import { useAdminAccess, lockAdmin, unlockAdmin } from '@/lib/admin-access';
import { Input } from '@/components/ui/input';
import { defaultPreferences, vocabularySort, handwrittenFontSource, type Preferences } from '@/lib/learning-preferences';
import { HandwritingTryPad } from './handwriting-try-pad';
import { CharacterStyleToggle } from './character-style-toggle';
import { FilterSelect } from './filter-select';
import { RANK_SOURCES, parseRankSource } from '@/lib/usage-frequency';
import { WORD_RANK_SOURCES, defaultWordRankSource } from '@/lib/word-frequency';
import { LicenseInformation } from './license-information';

// Preferences groups existing workspace settings by display, sources, study,
// handwriting and audio. All controls read/write the shared saved preferences;
// regrouping them does not change their defaults or practice behaviour.
export function PreferencesPage() {
 const { preferences, setPreferences, theme, setTheme } = useWorkspace();
 const [audioError, setAudioError] = useState<string | null>(null);
 const [adminCode, setAdminCode] = useState('');
 const [adminCodeMessage, setAdminCodeMessage] = useState<string | null>(null);
 const adminAccess = useAdminAccess();
 const [checkingAdmin, setCheckingAdmin] = useState(false);
 const [showAdminCode, setShowAdminCode] = useState(false);
 // The four mockup states share one form; verification still belongs to unlockAdmin.
 async function submitAdminCode() {
  if (checkingAdmin || !adminCode) return;
  setCheckingAdmin(true);
  const message = await unlockAdmin(adminCode);
  setCheckingAdmin(false);
  setAdminCodeMessage(message === 'That admin access code is incorrect.' ? 'That code didn’t work. Check it and try again.' : message);
  if (!message) {
   setAdminCode('');
   setShowAdminCode(false);
   setTtsEngine('fish');
   setPreferences({...preferences,ttsEngine:'fish'});
  }
 }
 return <div className="page-enter settings-layout">
  <div className="page-heading"><div><div className="eyebrow">WORKSPACE & STUDY PREFERENCES</div><h1>Preferences</h1><p>Adjust character display, frequency sources, study cards, handwriting and audio.</p></div></div>
  <div className="settings-notice"><Info size={16} className="shrink-0"/>Your preferences are saved in this browser and stay set when you come back.</div>
  <section className="settings-section"><h2>Display & typography</h2>
   {/* The same 永 picker the topbar used to carry; the preview follows the font choices below. */}
   <div className="settings-row"><div><label id="font-setting-label">Character style</label><p>Handwritten, clean sans or print: the font for hanzi everywhere except stroke practice.</p></div><CharacterStyleToggle id="font-setting"/></div>
   {/* Handwritten alone has a device-first history; Sans and Print keep their app-hosted stacks.
       The row stays mounted when another style is active and only its buttons disable, so the
       choice is never missing from the page — the shared Button disabled look marks it inert. */}
   <div className="settings-row"><div><label id="handwritten-font-setting-label">Handwritten font</label><p>Use your device’s Kai font when installed, or always use the app’s LXGW WenKai web font. Both keep the app’s rare-character fallbacks.</p></div><span className="writer-speed-options" role="group" aria-labelledby="handwritten-font-setting-label">{([{ value: 'device', label: 'Device Kai font' }, { value: 'web', label: 'App web font' }] as const).map(option => { const on = handwrittenFontSource(preferences.handwrittenFontSource) === option.value; return <Button key={option.value} variant="ghost" size="sm" type="button" className={on ? 'active' : ''} aria-pressed={on} disabled={preferences.font !== 'Handwritten'} onClick={() => setPreferences({...preferences,handwrittenFontSource:option.value})}>{option.label}</Button>; })}</span></div>
   {/* The preview sits under the last font choice, so a tap on either the style or the Kai source shows the face at once. */}
   <div className="font-preview" lang="zh-CN">学无止境，一步一步。</div>
   {/* Theme and display size mirror the topbar controls, so phones (whose slim header shows only Search) can change them too. Both reuse the shared segmented-button look. */}
   <div className="settings-row"><div><label id="theme-setting-label">Theme</label><p>Light or dark colours for the whole app.</p></div><span className="writer-speed-options" role="group" aria-labelledby="theme-setting-label">{(['light', 'dark'] as const).map(t => <Button key={t} variant="ghost" size="sm" type="button" className={theme === t ? 'active' : ''} aria-pressed={theme === t} onClick={() => setTheme(t)}>{t === 'light' ? <Sun/> : <Moon/>}{t === 'light' ? 'Light' : 'Dark'}</Button>)}</span></div>
  </section>
  <section className="settings-section"><h2>Linguistic sources & script</h2>
   <div className="settings-row"><div><label htmlFor="traditional-setting">Include <span className="traditional-character">traditional characters</span></label><p>Show traditional forms, marked in violet.</p></div><Switch id="traditional-setting" className="traditional-switch" checked={preferences.includeTraditional} onCheckedChange={includeTraditional => setPreferences({...preferences,includeTraditional})}/></div>
   {/* Default frequency source for character ranks everywhere (grid, small cards, hints, Practice); the Characters grid can still switch per visit. Other glyph kinds only have Written ranks. */}
   <div className="settings-row"><div><label id="rank-source-setting-label">Default character rank source</label><p>Which frequency list ranks characters: Written (books, news, web), Subtitles (film and TV) or Podcasts. Component and radical ranks are estimated from written character frequency.</p></div><span className="writer-speed-options" role="group" aria-labelledby="rank-source-setting-label">{RANK_SOURCES.map(source => { const on = parseRankSource(preferences.rankSource) === source.id; return <Button key={source.id} variant="ghost" size="sm" type="button" className={on ? 'active' : ''} aria-pressed={on} title={source.register} onClick={() => setPreferences({...preferences,rankSource:source.id})}>{source.label}</Button>; })}</span></div>
   {/* Separate default for Vocabulary words (which only have spoken SUBTLEX and Chipola corpora, no Written list). */}
   <div className="settings-row"><div><label id="word-rank-source-setting-label">Default word rank source</label><p>Which frequency list ranks Vocabulary words: Subtitles (film and TV) or Podcasts. Words have no Written list.</p></div><span className="writer-speed-options" role="group" aria-labelledby="word-rank-source-setting-label">{WORD_RANK_SOURCES.map(source => { const on = defaultWordRankSource(preferences.wordRankSource) === source.id; return <Button key={source.id} variant="ghost" size="sm" type="button" className={on ? 'active' : ''} aria-pressed={on} title={source.register} onClick={() => setPreferences({...preferences,wordRankSource:source.id})}>{source.label}</Button>; })}</span></div>
  </section>
  <section className="settings-section"><h2>Study cards & reference tools</h2>
   {/* One global choice for glyph hints; library View only manages card visibility and order. */}
   <div className="settings-row"><div><label htmlFor="glyph-quick-cards-setting">Glyph quick cards</label><p>Open a quick reference card when you select a character in libraries, lessons or detail cards.</p></div><Switch id="glyph-quick-cards-setting" checked={preferences.gridHints === true} onCheckedChange={gridHints => setPreferences({...preferences,gridHints})}/></div>
   <div className="settings-row"><div><label id="word-sort-setting-label">Default Vocabulary sort order</label><p>Open Words by frequency rank or recorded HSK index. You can change the order in Vocabulary’s View options.</p></div><span className="writer-speed-options" role="group" aria-labelledby="word-sort-setting-label">{([{ value: 'rank', label: 'Frequency rank' }, { value: 'hsk', label: 'HSK index' }] as const).map(option => { const on = vocabularySort(undefined, preferences.wordSort, 'word') === option.value; return <Button key={option.value} variant="ghost" size="sm" type="button" className={on ? 'active' : ''} aria-pressed={on} onClick={() => setPreferences({...preferences,wordSort:option.value})}>{option.label}</Button>; })}</span></div>
   {/* Stacked on phones (settings-row-stacked): the longest option ("Show only translation") would squeeze the label into one-word lines, so the select drops to its own full-width line. */}
   <div className="settings-row settings-row-stacked"><div><label htmlFor="card-reveal-setting">Default card visibility</label><p>What cards hide at first, for self-testing.</p></div><FilterSelect id="card-reveal-setting" value={preferences.cardReveal} onValueChange={v => setPreferences({...preferences,cardReveal:v as Preferences['cardReveal']})} items={[{ value: 'all', label: 'Show all' }, { value: 'meaning', label: 'Hide translation' }, { value: 'hanzi', label: 'Hide hanzi' }, { value: 'pinyin', label: 'Hide pronunciation' }, { value: 'pinyin-meaning', label: 'Show only Hanzi' }, { value: 'hanzi-pinyin', label: 'Show only translation' }, { value: 'hanzi-meaning', label: 'Show only pinyin' }]}/></div>
   <div className="settings-row"><div><label htmlFor="sound-chart-links-setting">Sound links on cards</label><p>Show the sound-wave link beside glyph and word sound buttons, including on Start. Single characters open Sound chart; recorded two-character words open Tone pairs. Details windows always keep it.</p></div><Switch id="sound-chart-links-setting" checked={preferences.soundChartLinks !== false} onCheckedChange={soundChartLinks => setPreferences({...preferences,soundChartLinks})}/></div>
   {adminAccess && <div className="settings-row"><div><label htmlFor="card-examples-links-setting">Web search links</label><p>Show purple Web buttons in character and word card action rows, and Web search in detail cards. Searches open Purple Culture in a new window.</p></div><Switch id="card-examples-links-setting" className="examples-switch" checked={preferences.cardExamplesLinks === true} onCheckedChange={cardExamplesLinks => setPreferences({...preferences,cardExamplesLinks})}/></div>}
  </section>
  <section className="settings-section"><h2>Handwriting & strokes</h2>
   <div className="settings-row"><div><label htmlFor="slow-strokes-setting">Slower stroke animation</label><p>Play draws strokes at half the normal speed.</p></div><Switch id="slow-strokes-setting" checked={preferences.animationSpeed === SLOW_SPEED} onCheckedChange={slow => setPreferences({...preferences,animationSpeed: slow ? SLOW_SPEED : 0.5})}/></div>
   {(['trace', 'recall'] as const).map(kind => { const key = kind === 'trace' ? 'traceLeniency' : 'recallLeniency'; return <div className="settings-row" key={kind}><div><label htmlFor={`${kind}-strictness`}>{kind === 'trace' ? 'Trace' : 'Recall'} handwriting strictness</label><p>How closely {kind === 'trace' ? 'Trace' : 'Recall'} strokes must follow the model.</p></div><FilterSelect id={`${kind}-strictness`} value={String(leniency(preferences[key]))} onValueChange={v => setPreferences({...preferences,[key]:Number(v)})} items={STRICTNESS_LEVELS.map(level => ({ value: String(level.value), label: level.label }))}/></div>; })}
   <div className="settings-row"><div><label htmlFor="confetti-setting">Show confetti</label><p>Celebrate a character drawn with 100% accuracy on every stroke.</p></div><Switch id="confetti-setting" checked={preferences.confetti !== false} onCheckedChange={confetti => setPreferences({...preferences,confetti})}/></div>
   <div className="settings-row settings-row-try"><div><label>Try handwriting</label><p>Write 大 to feel the strictness you picked.</p></div><HandwritingTryPad/></div>
  </section>
  <section className="settings-section"><h2>Pronunciation & audio</h2>
   <div className="settings-row"><div><label id="slow-setting-label">Pronunciation speed</label><p>Choose normal speed, slower playback or the slowest pace for recordings and Mandarin speech.</p></div><PronunciationSpeedControl id="slow-setting" value={preferences.slow} onChange={slow => setPreferences({...preferences,slow})}/></div>
   <div className="settings-row"><div><label id="tts-engine-label">Mandarin speech</label><p>Recordings play first. Missing multi-character recordings may use Fish Audio, then your device voice; single syllables use recordings or your device voice. Fish receives only the Mandarin text and recorded pinyin you play and uses its free model. Speech may choose the wrong reading.</p></div><span className="writer-speed-options" role="group" aria-labelledby="tts-engine-label">{([{ value: 'fish', label: 'Fish + device' }, { value: 'browser', label: 'Device only' }] as const).map(option => <Button key={option.value} variant="ghost" size="sm" type="button" className={(preferences.ttsEngine ?? 'fish') === option.value ? 'active' : ''} aria-pressed={(preferences.ttsEngine ?? 'fish') === option.value} onClick={() => setPreferences({...preferences,ttsEngine:option.value})}>{option.label}</Button>)}</span></div>
   <div className="settings-row"><div><label>Mandarin audio</label><p>{preferences.ttsEngine !== 'browser' ? 'Tries Fish when available, then your device voice.' : 'Uses your device’s Mandarin voice.'}</p>{audioError && <p role="status">{audioError}</p>}</div><Button variant="outline" size="sm" onClick={async () => setAudioError(audioMessage(await playPronunciation({ text: '你好，欢迎学习中文。', reading: 'nǐ hǎo' }, preferences.slow)))}><AudioPlaybackIcon text="你好，欢迎学习中文。" reading="nǐ hǎo"/>Try audio</Button></div>
  </section>
  <section className="settings-section"><h2>Reset preferences</h2>
   <div className="settings-row"><div><label>Restore defaults</label><p>Restore the default preferences.</p></div><Button variant="outline" size="sm" onClick={() => setPreferences(defaultPreferences)}>Reset preferences</Button></div>
  </section>
  <section className="settings-section"><h2>Admin access</h2>
   <div className="settings-row admin-access-row"><div><label htmlFor={adminAccess ? undefined : 'admin-access-code'}>Access code</label><p>Turns on admin tools.</p></div>
    {adminAccess ? <div className="admin-access-controls"><span className="admin-access-unlocked" role="status"><LockKeyholeOpen size={20} aria-hidden="true"/>Unlocked</span><Button variant="outline" type="button" onClick={() => { try { lockAdmin(); setTtsEngine('fish'); setAdminCodeMessage(null); } catch { setAdminCodeMessage('Could not clear the access code from browser storage.'); } }}>Lock</Button></div> :
     <form className="admin-access-controls" onSubmit={event => { event.preventDefault(); void submitAdminCode(); }} aria-busy={checkingAdmin}>
      <div className="admin-access-field"><Input id="admin-access-code" type={showAdminCode ? 'text' : 'password'} autoComplete="off" value={adminCode} disabled={checkingAdmin} aria-invalid={!!adminCodeMessage} aria-describedby={adminCodeMessage ? 'admin-access-message' : undefined} onChange={event => { setAdminCode(event.target.value); setAdminCodeMessage(null); }} placeholder="Enter code"/><Button type="button" variant="ghost" size="icon" className="admin-access-visibility" aria-label={showAdminCode ? 'Hide access code' : 'Show access code'} onClick={() => setShowAdminCode(!showAdminCode)}>{showAdminCode ? <EyeOff aria-hidden="true"/> : <Eye aria-hidden="true"/>}</Button></div>
      <Button type="submit" className="admin-access-unlock" disabled={checkingAdmin || !adminCode}>{checkingAdmin ? 'Checking…' : 'Unlock'}</Button>
      {adminCodeMessage && <p className="admin-access-message" id="admin-access-message" role="alert">{adminCodeMessage}</p>}
     </form>}
   </div>
  </section>
  {/* Licences and credits for every source, kept here instead of in hints. */}
  <LicenseInformation/>
 </div>;
}

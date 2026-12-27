import { Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useEffect, useState } from 'react';
import { LICENSE_GROUPS } from '@/lib/license-information';
import { loadTatoebaContributors } from '@/lib/character-tatoeba-examples';

// Keep individual attribution and its renderer intact for later restoration;
// the current license display credits Tatoeba contributors collectively.
const SHOW_TATOEBA_CONTRIBUTOR_NAMES = false;

/** Credit line naming every Tatoeba contributor whose sentence or translation the app shows.
 *  Loaded only while the popup is open (it mounts with the dialog); shows a short waiting
 *  line meanwhile and a plain fallback if the list cannot be read. */
function TatoebaContributors() {
  const [names, setNames] = useState<string[] | null | undefined>(undefined);
  useEffect(() => { let live = true; void loadTatoebaContributors().then(list => { if (live) setNames(list); }); return () => { live = false; }; }, []);
  if (names === undefined) return <p className="license-credit">Loading contributors…</p>;
  if (!names?.length) return <p className="license-credit">Sentences and translations by Tatoeba contributors.</p>;
  return <p className="license-credit">Sentences and translations by Tatoeba contributors: {names.join(', ')}.</p>;
}

/** Preferences' closing section: one row with a "View licenses, credits" button. The licences and
 *  credits themselves open in a popup form whose list scrolls inside the window (title and
 *  close button stay in place), so the Preferences page itself stays short. This is the only
 *  place licence terms are shown; hints elsewhere stay about the content itself.
 *  No inputs; the dialog owns its open state. Rows come from the static register in
 *  src/lib/license-information.ts, grouped by type of content. */
export function LicenseInformation() {
  return <section className="settings-section license-section">
    <h2>Licenses, credits</h2>
    <div className="settings-row">
      <div><label>Sources, licenses, credits</label><p>Dictionaries, recordings, example sentences, frequency lists and fonts the app builds on.</p></div>
      <Dialog>
        <DialogTrigger asChild><Button variant="outline" size="sm"><Scale/>View licenses, credits</Button></DialogTrigger>
        <DialogContent className="license-dialog">
          <DialogTitle>Licenses, credits</DialogTitle>
          <DialogDescription>The app builds on these open collections. Each keeps its own licence.</DialogDescription>
          <div className="license-dialog-body" tabIndex={0}>
            {LICENSE_GROUPS.map(group => <div className="license-group" key={group.id}>
              <h3 className="eyebrow">{group.title}</h3>
              {group.note && <p className="license-group-note">{group.note}</p>}
              <ul className="license-list">{group.entries.map(entry => <li className="settings-row license-row" key={entry.name}>
                <div>
                  <span className="license-name">{entry.url ? <a href={entry.url} target="_blank" rel="noopener noreferrer">{entry.name}</a> : entry.name}</span>
                  <p>{entry.use}</p>
                  {entry.credits?.map(credit => <p className="license-credit" key={credit}>{credit}</p>)}
                  {entry.contributors === 'tatoeba' && (SHOW_TATOEBA_CONTRIBUTOR_NAMES
                    ? <TatoebaContributors/>
                    : <p className="license-credit">Sentences and translations by Tatoeba contributors.</p>)}
                </div>
                <span className="license-terms">{entry.licenseUrl ? <a href={entry.licenseUrl} target="_blank" rel="noopener noreferrer">{entry.license}</a> : entry.license}</span>
              </li>)}</ul>
            </div>)}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  </section>;
}

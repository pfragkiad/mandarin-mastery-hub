import { LICENSE_GROUPS } from '@/lib/license-information';

/** Preferences' closing section: every licence and credit the app owes, grouped by type of
 *  content. It is the only place licence terms are shown; hints elsewhere stay about the
 *  content itself. No inputs or state: rows come from the static register in
 *  src/lib/license-information.ts and reuse the settings-row layout (name and use on the
 *  left, licence on the right). */
export function LicenseInformation() {
  return <section className="settings-section license-section" aria-labelledby="license-information-title">
    <h2 id="license-information-title">License information</h2>
    <p className="license-intro">The app builds on these open collections. Each keeps its own licence.</p>
    {LICENSE_GROUPS.map(group => <div className="license-group" key={group.id}>
      <h3 className="eyebrow">{group.title}</h3>
      {group.note && <p className="license-group-note">{group.note}</p>}
      <ul className="license-list">{group.entries.map(entry => <li className="settings-row license-row" key={entry.name}>
        <div>
          <span className="license-name">{entry.url ? <a href={entry.url} target="_blank" rel="noopener noreferrer">{entry.name}</a> : entry.name}</span>
          <p>{entry.use}</p>
          {entry.credits?.map(credit => <p className="license-credit" key={credit}>{credit}</p>)}
        </div>
        <span className="license-terms">{entry.licenseUrl ? <a href={entry.licenseUrl} target="_blank" rel="noopener noreferrer">{entry.license}</a> : entry.license}</span>
      </li>)}</ul>
    </div>)}
  </section>;
}

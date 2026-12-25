import { pronunciationGroupLabel, type HanziPronunciationSearch, type PronunciationRecord } from '@/lib/hanzi-pronunciation-search';

/** Shared applied-search explanation and group headings; no new controls or inferred readings. */
export function PronunciationSearchNote({ search }: { search: HanziPronunciationSearch | null }) {
  if (!search) return null;
  return <p className="pronunciation-search-note">Matching {search.written} first, then words containing {search.written}{search.readings.length ? <> and exact pronunciations: <span className="pinyin">{search.readings.join(' / ')}</span>.</> : '. No recorded pronunciation is available.'}</p>;
}

export function PronunciationSearchLabel({ search, record, previous }: { search: HanziPronunciationSearch | null; record: PronunciationRecord; previous?: PronunciationRecord | undefined }) {
  if (!search) return null;
  const label = pronunciationGroupLabel(search, record);
  if (!label || previous && pronunciationGroupLabel(search, previous) === label) return null;
  return <div className="pronunciation-search-group" role="heading" aria-level={3}>{label}</div>;
}
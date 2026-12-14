import { Fragment, type ReactNode } from 'react';
import { MeaningText } from './meaning-text';
import { PointedParts } from './pointed-meaning';
import type { PairedReadingRow } from '@/lib/meaning-pointers';

// Reading-with-meaning lines for a character whose senses belong to different related
// characters (发: "fā 🔊 issue, dispatch, send out → 發" / "fà 🔊 / fǎ 🔊 hair → 髮").
// Purpose: on these records the reading is what tells the related characters apart, so every
// surface (detail heading, grid card, small card, quick card) keeps each reading on the same
// line as its own sense instead of a row of readings above one joined translation.
// Inputs: `rows` from pairedReadingRows (already validated; readings sharing one sense arrive
// grouped); `speaker(reading)` renders that exact reading's own audio control in the calling
// surface's style; `plain` draws the "→ 髮" markers without links, for cards whose whole face
// is already one button; `showPinyin` / `showMeaning` follow the surface's own display
// preferences. No state. The label and the meaning carry their own classes so a grid's Hide
// pinyin / Hide translation modes blur each part separately.
export function PairedReadings({ rows, speaker, plain = false, showPinyin = true, showMeaning = true, className }: { rows: PairedReadingRow[]; speaker?: ((reading: string) => ReactNode) | undefined; plain?: boolean; showPinyin?: boolean; showMeaning?: boolean; className?: string | undefined }) {
  return <span className={`paired-readings${className ? ` ${className}` : ''}`}>
    {rows.map(row => <span key={row.readings.join('/')} className="paired-reading">
      {showPinyin && <span className="paired-reading-label inline-reading-prefix">{row.readings.map((reading, index) => <Fragment key={reading}>
        {index > 0 && <span className="multi-reading-separator pinyin" aria-hidden="true">/</span>}
        <span className="multi-reading-part"><span className="pinyin" lang="zh-Latn-pinyin">{reading}</span>{speaker?.(reading)}</span>
      </Fragment>)}</span>}
      {showMeaning && <span className="paired-reading-meaning">{row.parts ? <PointedParts parts={row.parts} plain={plain}/> : <MeaningText text={row.meaning}/>}</span>}
    </span>)}
  </span>;
}

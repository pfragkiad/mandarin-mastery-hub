import { characterVariants, scriptHead } from '@/lib/character-variants';
import { hasCharacterRow } from '@/lib/catalog-store';
import { pureComponentForm } from '@/lib/glyph-presentation';
import { radicalFamily } from '@/lib/radical-strokes';
import { ClickHint } from './click-hint';

/** Hint for a hanzi tile's top-right corner stamp (部 radical / 繁 traditional).
 *
 *  Small grid cards drop the "Radical #N" and "Traditional" header pills to save space; the
 *  stamp itself is a CSS pseudo-element and cannot carry a hint, so this invisible target sits
 *  exactly over it and shows the same information on click/tap or Enter/Space.
 *
 *  Inputs: `radicals` are the tile's exact sourced Kangxi numbers (glyphRadicalLinks — never
 *  shape); `traditional` is the record's own script metadata and `glyph` its exact form, used to
 *  check Characters membership and name the recorded simplified counterpart; `kind` distinguishes
 *  standalone characters from components when no simplified counterpart is recorded. Renders nothing
 *  when the tile has no stamp. Only the stamp intercepts clicks; the rest of the tile still
 *  opens its quick card or link. */
export function TileStampHint({ radicals = [], traditional = false, glyph, kind = 'Characters', description, counterpart }: { radicals?: number[]; traditional?: boolean; glyph?: string; kind?: 'Characters' | 'Components' | 'Radicals'; description?: string | undefined; counterpart?: string }) {
  // The recorded simplified counterpart: ordinary script-group head, or context-dependent related head.
  const simplified = counterpart ?? (traditional && glyph && scriptHead(glyph) !== glyph ? scriptHead(glyph) : null);
  const relatedSimplified = !simplified && traditional && glyph ? (characterVariants.relatedHead[glyph] ?? null) : null;
  if (!radicals.length && !traditional) return null;
  const unit = kind === 'Components' ? 'component' : 'character';
  const radicalText = radicals.map(number => `Radical #${number}`).join(', ');
  // The current tab is not lexical identity: a Radical/Component tile may also be a
  // Character, but 忄 and other pure component forms must never claim to be one.
  // Use only the stamped families, preserving shared forms such as 阝 and contextual hints.
  const isCharacter = Boolean(glyph && hasCharacterRow(glyph) && !pureComponentForm(glyph));
  const headings = [...new Set(radicals.flatMap(number => {
    const family = radicalFamily(number);
    return family ? [family.canonical] : [];
  }))];
  const radicalDescription = isCharacter ? 'This character is itself a dictionary radical.'
    : headings.length ? <>Component form of {headings.map((heading, index) => <span key={heading}>{index > 0 && ', '}<span lang="zh-CN">{heading}</span></span>)}.</>
    : 'This is a radical component form.';
  const label = [traditional ? `Traditional ${unit}` : '', radicalText].filter(Boolean).join(' · ');
  return <ClickHint className="tile-tooltip tile-stamp-tooltip" content={<>
    {radicals.length > 0 && <span className="tile-stamp-tooltip-row"><strong className="is-radical">{radicalText}</strong><span>{description || radicalDescription}</span></span>}
    {traditional && <span className="tile-stamp-tooltip-row"><strong className="is-traditional">Traditional</strong><span>{simplified ? <>Traditional form of <span lang="zh-CN">{simplified}</span>.</> : relatedSimplified ? <>Traditional form of <span lang="zh-CN">{relatedSimplified}</span> in some meanings.</> : `Traditional ${unit} with no simplified counterpart.`}</span></span>}
  </>}><span className={`tile-stamp-hint${traditional && radicals.length ? ' is-wide' : ''}`} aria-label={label} lang="en"/></ClickHint>;
}

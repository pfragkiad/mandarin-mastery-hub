/** Per-character recorded names: existing exact records, then a bound supplement.
 * Names are looked up by exact character, never inferred from stroke geometry.
 * Loaded lazily so the dictionary stays out of the page bundle. */
import { RADICAL_STROKE_SUPPLEMENTS } from './radical-stroke-supplements';
import { loadCatalog } from './catalog-store';
import { radicalStrokes, type RadicalForm } from './radical-strokes';
import { supplementalStrokeNames } from './stroke-name-supplements';
export type StrokeName = { name: string; pinyin: string; source?: string; alternatives?: string[];
  ambiguous?: boolean; provisional?: boolean; estimated?: boolean; fallbackReason?: 'source-name-conflict' };

type Cnchar = {
  use: (plugin: unknown) => void;
  hasPlugin: (name: string) => boolean;
  stroke: (word: string, ...args: string[]) => unknown;
  spell: (word: string, ...args: string[]) => unknown;
};

let cncharPromise: Promise<Cnchar> | null = null;
function loadCnchar(): Promise<Cnchar> {
  cncharPromise ??= Promise.all([import('cnchar'), import('cnchar-order')]).then(([cncharModule, orderModule]) => {
    const cnchar = (cncharModule.default ?? cncharModule) as unknown as Cnchar;
    const order = (orderModule.default ?? orderModule) as unknown;
    if (!cnchar.hasPlugin('order')) cnchar.use(order);
    return cnchar;
  });
  return cncharPromise;
}

/** Tone-marked pinyin with one syllable per character: 横折钩 → "héng zhé gōu". */
function spellName(cnchar: Cnchar, name: string): string {
  return [...name].map(char => String(cnchar.spell(char, 'low', 'tone'))).join(' ');
}

// cnchar-order conflates two distinct hook strokes under one entry named 横斜钩 (shape ⺄):
// the true 横斜钩 (飞, 气, 风…) and the 横折弯钩 (乙, 九, 几…). Standard stroke naming
// (通用规范汉字表) records the characters below with 横折弯钩, so we correct them here.
const HENG_ZHE_WAN_GOU = new Set([
  '乙', '九', '乞', '亿', '丸', '几', '凡', '卂', '讯', '迅', '执', '芄', '纨',
  '究', '仇', '轨', '艺', '忆', '屹', '疙', '叽', '饥', '肌', '机', '矶',
  '朵', '垛', '跺', '躲', '剁', '壳', '亮', '亳', '虼', '汔', '矻',
]);
const HENG_XIE_GOU = '横斜钩';
const HENG_ZHE_WAN_GOU_NAME = '横折弯钩';
const CNCHAR_DIAN_VARIANT = '点2';

const cache = new Map<string, StrokeName[] | null>();

/** Existing names, then marked complementary source versions in writing order.
 * Supplements require the drawn glyph's checksum/count; existing family records
 * retain priority. The writing display supplies a basic estimate when this misses. */
export async function strokeNames(character: string, form?: RadicalForm): Promise<StrokeName[] | null> {
  await loadCatalog();
  if (form && form.character !== character) return null;
  const exact = radicalStrokes(character, form);
  if (exact && exact.status !== 'unrecorded') return exact.status === 'recorded' ? exact.strokes.map(({ name, pinyin }) => ({ name, pinyin })) : null;
  const existing = exact ? null : await cncharStrokeNames(character);
  return existing ?? supplementalStrokeNames(character, form);
}

/** Import-time exact cnchar lookup, independent of the generated sidecar. */
export async function cncharStrokeNames(character: string): Promise<StrokeName[] | null> {
  const hit = cache.get(character);
  if (hit !== undefined) return hit;
  const cnchar = await loadCnchar();
  const raw = cnchar.stroke(character, 'order', 'name');
  const row = Array.isArray(raw) && Array.isArray(raw[0]) ? (raw[0] as string[]) : null;
  // Some entries record accepted alternates (斜钩|卧钩); show the primary name.
  let names = row?.length ? row.map(name => {
    let primary = name.split('|')[0] ?? name;
    if (primary === HENG_XIE_GOU && HENG_ZHE_WAN_GOU.has(character)) primary = HENG_ZHE_WAN_GOU_NAME;
    // cnchar-order tags one 点 shape variant as "点2"; the curated radical family source
    // records that entry as plain 点 (diǎn), so the digit never reaches labels or speech.
    if (primary === CNCHAR_DIAN_VARIANT) primary = '点';
    return { name: primary, pinyin: spellName(cnchar, primary) };
  }) : null;
  // Radicals cnchar-order lacks standalone fall back to the verified supplement table.
  names ??= RADICAL_STROKE_SUPPLEMENTS[character]?.map(name => ({ name, pinyin: spellName(cnchar, name) })) ?? null;
  cache.set(character, names);
  return names;
}

/** The word a voice can say for a stroke: the Chinese name the source records (横).
 * A stroke glyph (㇐) has no sound of its own and an English note is not a pronunciation,
 * so anything that isn't Chinese leaves the control with nothing to speak. Shared by the
 * Strokes grid, its detail card, Practice and the hint popup. */
export function strokeSpeech(entry?: { note: string; pinyin: string }) {
  const name = entry?.note.split(' · ')[0]?.trim() ?? '';
  const reading = entry?.pinyin.split(' / ')[0] || null;
  return { name: /^[㐀-鿿]+$/.test(name) ? name : null, reading: /^[㐀-鿿]+$/.test(name) ? reading : null };
}

/** Compact stroke range for component headings: 1-based, "4–5" when contiguous, otherwise a list. */
export function formatStrokeIndices(indices: number[]): string {
  const oneBased = indices.map(i => i + 1).sort((a, b) => a - b);
  if (oneBased.length > 1 && oneBased.every((n, i) => n === oneBased[0]! + i)) {
    return `${oneBased[0]}–${oneBased[oneBased.length - 1]}`;
  }
  return oneBased.join(', ');
}

// A4 practice-sheet pagination, adapted from the uploaded practice-layout.ts.
// Tokens are single hanzi glyphs with an optional per-glyph pinyin reading.
export type PracticeToken = { text: string; pinyin?: string | undefined };
export type PracticeBlock =
  | { kind: 'character'; token: PracticeToken; rows: number }
  | { kind: 'text'; tokens: PracticeToken[]; segment: number; segments: number };
export type PracticePage = { blocks: PracticeBlock[] };

// Rows that fill one A4 page for a single-character sheet (model → trace → copy → memory).
export const SINGLE_CHARACTER_ROWS = 12;
export const PRACTICE_CELLS_PER_ROW = 10;
export type PracticePaper = 'A4' | 'Letter';
/** Physical paper dimensions shared by preview, print and PDF (millimetres). */
export const PRACTICE_PAPER = {
  A4: { width: 210, height: 297, blockHeight: 185, singleRows: 12 },
  Letter: { width: 215.9, height: 279.4, blockHeight: 165, singleRows: 11 },
} as const;

export function buildPracticePages(tokens: PracticeToken[], rows: 1 | 2, strokeCounts: Record<string, number> = {}, paper: PracticePaper = 'A4'): PracticePage[] {
  const unique = new Map<string, PracticeToken>();
  // Dedupe by glyph only: a repeated character (爸爸) gets one practice block,
  // keeping the first reading, not one block per occurrence.
  for (const token of tokens) { if (!unique.has(token.text)) unique.set(token.text, token); }
  // A single character gets a dedicated full page of graduated rows; a "write the
  // whole text" block would just repeat the same glyph, so it is omitted.
  if (unique.size === 1) {
    const token = [...unique.values()][0];
    if (!token) return [];
    return [{ blocks: [{ kind: 'character', token, rows: PRACTICE_PAPER[paper].singleRows }] }];
  }
  const blocks: PracticeBlock[] = [...unique.values()].map((token) => ({ kind: 'character', token, rows }));
  const segments = Math.ceil(tokens.length / PRACTICE_CELLS_PER_ROW);
  for (let i = 0; i < tokens.length; i += PRACTICE_CELLS_PER_ROW)
    blocks.push({ kind: 'text', tokens: tokens.slice(i, i + PRACTICE_CELLS_PER_ROW), segment: i / PRACTICE_CELLS_PER_ROW + 1, segments });
  const pages: PracticePage[] = [];
  let page: PracticePage = { blocks: [] };
  let height = 0;
  for (const block of blocks) {
    // Optional half-size stroke steps use twenty boxes per line; reserve their
    // height before placing multi-character blocks so printing cannot clip them.
    const stepHeight = block.kind === 'character' && (strokeCounts[block.token.text] ?? 0) > 0
      ? Math.ceil((strokeCounts[block.token.text] ?? 0) / 20) * 9 + 3 : 0;
    const size = block.kind === 'character' ? block.rows * 18 + 6 + stepHeight : 65;
    if (page.blocks.length && height + size > PRACTICE_PAPER[paper].blockHeight) {
      pages.push(page);
      page = { blocks: [] };
      height = 0;
    }
    page.blocks.push(block);
    height += size;
  }
  if (page.blocks.length) pages.push(page);
  return pages;
}

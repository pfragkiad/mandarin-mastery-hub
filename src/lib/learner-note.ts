/**
 * Filters out developer- and editor-facing process notes (editorial drafts,
 * review-status reminders, syllabus/taxonomy mapping notes, and generic
 * template descriptions) so only genuine learner-helpful usage or grammar
 * notes appear in the UI. Raw imported data is never mutated.
 */
const NON_LEARNER_NOTE_RE = new RegExp(
  [
    // Contributor and licence credits are attribution, not study help: they belong to
    // Preferences -> License information (owner 2026-12-16). Anchored so a note that
    // only happens to mention a licence keeps showing.
    '^[\\w .&-]*contributors \\(cc by[^)]*\\)\\.?$',
    '\\beditorial\\b',
    '\\beditorially\\b',
    '\\bdraft\\b',
    'mechanically assisted',
    'review remains outstanding',
    'requires review',
    'needs language review',
    'requiring language review',
    'not independently(?: native)?[- ]certified',
    'owner-accepted',
    'owner-requested',
    '\\bhandoff\\b',
    'revised to exemplify',
    'shortened to the owner',
    'resegmented',
    'anki-focused',
    'generic pos template',
    'newly authored',
    'syllabus_pos_zh',
    'parenthesized pos uses',
    'retained in the pos tags',
    '^a short spoken example using\\b',
    '^a simple written example using\\b',
    '^short everyday spoken use of\\b',
    '^simple descriptive or narrative use of\\b',
    '^plain descriptive or narrative use of\\b',
    '^plain written/descriptive use of\\b',
    '^written use of\\b',
    '^conversational use of\\b',
    '^spoken announcement of\\b',
    '^quoted dialogue in written narrative\\b',
    '^quoted speech in a written narrative\\b',
    '^beginner written-style description\\b',
    '^short beginner-level description illustrating\\b',
    '^school or study context showing\\b',
    '^daily time or schedule context illustrating\\b',
    '^practical shopping, food, or everyday-life context\\b',
    '^family or daily-life description using\\b',
    '^short everyday instruction or request using\\b',
    '^written dialogue:.*rather than forced into formal prose',
    '\\bdistinct from ID \\d+\\b',
    '\\bID \\d+ (?:is the|means)\\b',
    '\\bat ID \\d+\\b',
  ].join('|'),
  'i',
);

export function learnerNote(note: string | null | undefined): string | null {
  const trimmed = note?.trim();
  if (!trimmed) return null;
  return NON_LEARNER_NOTE_RE.test(trimmed) ? null : trimmed;
}
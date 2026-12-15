import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_USAGE_LABEL_PILL_WORDS, REVIEWED_USAGE_LABELS, showUsageLabelPill } from './translation-senses';

describe('card usage-label pills', () => {
  it('lists exactly the labels the reviewed readings data records', () => {
    const labels = new Set<string>();
    const walk = (value: unknown) => {
      if (Array.isArray(value)) { value.forEach(walk); return; }
      if (!value || typeof value !== 'object') return;
      const record = value as Record<string, unknown>;
      if (Array.isArray(record['labels']) && Array.isArray(record['glosses'])) for (const label of record['labels']) labels.add(String(label));
      Object.values(record).forEach(walk);
    };
    walk(JSON.parse(readFileSync('public/data/translation-senses.json', 'utf8')));
    expect([...REVIEWED_USAGE_LABELS].sort()).toEqual([...labels].sort());
  });
  it('keeps bound form and pronoun as pills, and descriptive notes as prose', () => {
    expect(REVIEWED_USAGE_LABELS.has('bound form')).toBe(true);
    expect(REVIEWED_USAGE_LABELS.has('pronoun')).toBe(true);
    expect(REVIEWED_USAGE_LABELS.has('used after an attribute when it modifies a noun')).toBe(false);
    expect(REVIEWED_USAGE_LABELS.has('possessive particle')).toBe(false);
  });

  it('limits meaning pills to four words and keeps longer explanations as prose', () => {
    expect(MAX_USAGE_LABEL_PILL_WORDS).toBe(4);
    expect(showUsageLabelPill('bound form')).toBe(true);
    expect(showUsageLabelPill('a four word label')).toBe(true);
    expect(showUsageLabelPill('a five word long label')).toBe(false);
    expect(showUsageLabelPill('when used before a noun of location')).toBe(false);
    expect(showUsageLabelPill('used in the passive voice')).toBe(false);
    expect(showUsageLabelPill('alternative reading; for greater clarity when spelling out numbers digit by digit')).toBe(false);
  });
});

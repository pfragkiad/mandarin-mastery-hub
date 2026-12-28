import { isPair, RULE_ORDER, rulePool, type ToneRule, type TonePairData, type TonePairExample } from './tone-pairs';

/** Use exactly the page's recorded rule pools, including neutral-tone examples. */
export function recordedDiscoveryChanges(data: Pick<TonePairData, 'examples'>): Map<ToneRule, TonePairExample[]> {
  return new Map(RULE_ORDER.flatMap(rule => {
    const examples = rulePool(data, rule).filter(row => Boolean(row.audio?.url));
    return examples.length ? [[rule, examples] as const] : [];
  }));
}

export function randomDiscoveryChange(data: Pick<TonePairData, 'examples'>, previousRule?: ToneRule, random: () => number = Math.random) {
  const groups = recordedDiscoveryChanges(data);
  const all = [...groups.keys()];
  const others = all.filter(rule => rule !== previousRule);
  const keys = others.length ? others : all;
  const rule = keys[Math.floor(random() * keys.length)];
  const rows = rule ? groups.get(rule) : undefined;
  const example = rows?.[Math.floor(random() * rows.length)];
  return rule && example ? { rule, example } : null;
}

/** Start samples dictionary pairs uniformly, then one attached whole-word example.
 * Empty/unrecorded groups fail closed; shuffle avoids the current pair when possible. */
export function recordedDiscoveryPairs(data: Pick<TonePairData, 'examples'>): Map<string, TonePairExample[]> {
  const groups = new Map<string, TonePairExample[]>();
  for (const row of data.examples) {
    if (!row.inPairMatrix || !isPair(row.pair) || !row.audio?.url || row.citationTones.length !== 2 || row.pair !== row.citationTones.join('-')) continue;
    groups.set(row.pair, [...(groups.get(row.pair) ?? []), row]);
  }
  return groups;
}

export function randomDiscoveryPair(data: Pick<TonePairData, 'examples'>, previousPair?: string, random: () => number = Math.random): TonePairExample | null {
  const groups = recordedDiscoveryPairs(data);
  const all = [...groups.keys()];
  const other = all.filter(pair => pair !== previousPair);
  const keys = other.length ? other : all;
  const key = keys[Math.floor(random() * keys.length)];
  const examples = key ? groups.get(key) : undefined;
  return examples?.[Math.floor(random() * examples.length)] ?? null;
}
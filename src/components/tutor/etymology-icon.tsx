import { createLucideIcon } from 'lucide-react';

/** Shared etymology mark: a ding (鼎) with two handles and three legs.
 * Standard Lucide inputs keep size, stroke and theme colour consistent with
 * neighbouring actions; no state or font-dependent character rendering. */
export const EtymologyIcon = createLucideIcon('Ding', [
  ['path', { d: 'M5 8V3h4v5M15 8V3h4v5', key: 'handles' }],
  ['path', { d: 'M3 8h18M4 8v3a8 8 0 0 0 16 0V8', key: 'vessel' }],
  ['path', { d: 'm6 17-3 6M12 19v4m6-6 3 6', key: 'legs' }],
]);
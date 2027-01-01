/** URL search of /roadpath: the three spotlight choices, so Back and shared links restore them.
 * Defaults are left out of the URL. Kept free of catalogue imports so the root router can
 * validate the search without loading library code (like drawing-search.ts). */
export const ROAD_SOUND_TONES = [1, 2, 3, 4] as const;
export type RoadSoundTone = typeof ROAD_SOUND_TONES[number];
export const ROAD_SOUND_DEFAULT_TONE: RoadSoundTone = 4;
/** Characters whose shared written part the Sound bridge compares by reading. */
export const ROAD_SOUND_PARTS = ['青', '包'] as const;
export type RoadSoundPart = typeof ROAD_SOUND_PARTS[number];
/** Characters the Word bridge assembles into recorded words. */
export const ROAD_WORD_SEEDS = ['电', '学', '车', '心'] as const;
export type RoadWordSeed = typeof ROAD_WORD_SEEDS[number];

export type RoadpathSearch = { tone?: RoadSoundTone | undefined; part?: RoadSoundPart | undefined; seed?: RoadWordSeed | undefined };

export function roadpathSearch(search: Record<string, unknown>): RoadpathSearch {
  // The router may parse ?tone=2 as a number; accept either form.
  const tone = ROAD_SOUND_TONES.find(value => value === Number(search['tone']));
  const part = ROAD_SOUND_PARTS.find(value => value === search['part']);
  const seed = ROAD_WORD_SEEDS.find(value => value === search['seed']);
  return {
    ...(tone && tone !== ROAD_SOUND_DEFAULT_TONE ? { tone } : {}),
    ...(part && part !== ROAD_SOUND_PARTS[0] ? { part } : {}),
    ...(seed && seed !== ROAD_WORD_SEEDS[0] ? { seed } : {}),
  };
}

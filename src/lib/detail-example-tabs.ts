/** Shared URL identities for example drawers; invalid values never select content. */
export type ExampleTab = 'character' | 'component' | 'word' | 'phrase' | 'idiom' | 'lesson';
export type ExampleTabSearch = ExampleTab | 'off';
export function exampleTabSearch(value: unknown): ExampleTabSearch | undefined {
  return value === 'character' || value === 'component' || value === 'word' || value === 'phrase' || value === 'idiom' || value === 'lesson' || value === 'off' ? value : undefined;
}
import { readFileSync } from 'node:fs';
import type { CatalogData, CatalogFile, CharacterFile, ComponentFile, RadicalFile, MeaningNormalizationFile } from '@/lib/catalog-store';
import type { ReviewedTranslationSenseLeadFile } from '@/lib/reviewed-translation-senses';

/** Assemble fresh recorded rows for tests that need to rehydrate or mutate the catalogue.
 * Node filesystem access stays in test utilities; production uses loadCatalog(). */
export function readCatalog(): CatalogData {
  const metadata = JSON.parse(readFileSync('public/data/catalog.json', 'utf8')) as CatalogFile;
  const { characters } = JSON.parse(readFileSync('public/data/characters.json', 'utf8')) as CharacterFile;
  const { radicals } = JSON.parse(readFileSync('public/data/radicals.json', 'utf8')) as RadicalFile;
  const { components } = JSON.parse(readFileSync('public/data/components.json', 'utf8')) as ComponentFile;
  const { pairs: meaningNormalizations } = JSON.parse(readFileSync('public/data/character-meaning-normalizations.json', 'utf8')) as MeaningNormalizationFile;
  const translationSenseLeads = JSON.parse(readFileSync('public/data/translation-sense-leads.json', 'utf8')) as ReviewedTranslationSenseLeadFile;
  return { ...metadata, characters, radicals, components, meaningNormalizations, translationSenseLeads };
}

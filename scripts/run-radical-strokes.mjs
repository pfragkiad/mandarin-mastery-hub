/** Run the existing TypeScript importer with its shared @ alias under Node.
 * Arguments, including --check, pass through unchanged; no app data is bundled. */
import { createJiti } from 'jiti';
import { fileURLToPath } from 'node:url';

const jiti = createJiti(import.meta.url, {
  alias: { '@': fileURLToPath(new URL('../src/', import.meta.url)) },
  fsCache: false,
});
await jiti.import(fileURLToPath(new URL('./import-radical-strokes.ts', import.meta.url)));

import { readFileSync } from 'node:fs';

/** Font tests inspect the application sheet with its local font import expanded in place. */
export function appStylesheet(): string {
  return readFileSync('src/styles.css', 'utf8').replace(
    '@import "./fonts.css";',
    () => readFileSync('src/fonts.css', 'utf8'),
  );
}

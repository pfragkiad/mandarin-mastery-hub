import { readFileSync } from 'node:fs';
import { transform } from 'lightningcss';
import { expect, it } from 'vitest';

/* The published site's stylesheet is rewritten by Lightning CSS, the preview's is not.
   When one rule sets both `translate` and `transform`, that rewrite folds them into a
   single `transform` and drops `translate`, so an offset set elsewhere (the dialog's
   -50% centring) survives only on the published site. This compiles every rule that
   sets `translate` the way the published build does and requires the value to survive. */
it('keeps every translate declaration through the published-build CSS rewrite', () => {
  const css = readFileSync('src/styles.css', 'utf8');
  const lost: string[] = [];
  let checked = 0;
  for (const match of css.matchAll(/\{([^{}]*)\}/g)) {
    const body = match[1] ?? '';
    if (!/(?<![\w-])translate\s*:/.test(body)) continue;
    checked += 1;
    const built = transform({ filename: 'rule.css', code: Buffer.from(`.rule{${body}}`), minify: true }).code.toString();
    if (!/(?<![\w-])translate:/.test(built)) lost.push(`line ${css.slice(0, match.index).split('\n').length}: ${built}`);
  }
  expect(checked).toBeGreaterThan(0);
  expect(lost).toEqual([]);
});

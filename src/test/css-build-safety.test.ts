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

/* A `:has()` written inside another `:has()` is never evaluated: the browser keeps the rule
   but it can never match, so the surface silently falls back to whatever the plainer rule
   gives it. That is how the shared pinyin/audio gap rule lost the flashcard answer face,
   which kept the bare 2px speaker gap. Require every `:has()` to stand on its own. */
it('keeps every :has() selector out of another :has()', () => {
  // Blank comment bodies out so prose about `:has()` cannot open or close a selector group,
  // while every character keeps its offset and the file's line numbers stay true.
  const css = readFileSync('src/styles.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, body => body.replace(/[^\n]/g, ' '));
  const nested: string[] = [];
  const stack: boolean[] = [];
  let line = 1;
  for (let i = 0; i < css.length; i += 1) {
    const char = css[i];
    if (char === '\n') { line += 1; continue; }
    if (css.startsWith(':has(', i)) {
      stack.push(true);
      if (stack.filter(Boolean).length > 1) nested.push(`line ${line}: ${css.slice(i, i + 60).split('\n')[0]}`);
      i += 4;
      continue;
    }
    if (char === '(') { stack.push(false); continue; }
    if (char === ')') { stack.pop(); continue; }
  }
  expect(nested).toEqual([]);
});

"""Check real computed control styles against the published CSS, without extra packages.

Run npm run build, then python scripts/check-css-controls.py. Chrome/Edge is discovered
locally, or supplied with --browser / CHROME_BIN; --css selects a particular build.
The temporary DOM uses actual app classes, with no network or application data needed.
"""

import argparse
import html
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile


ROOT = Path(__file__).resolve().parents[1]
FIXTURE = r'''<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="__CSS__">
<style>*,*::before,*::after{font-family:Arial,sans-serif!important;animation:none!important;transition:none!important}</style>
<div class="library-page"><form class="filter-bar shared-filter-form">
  <div id="search" class="search-field is-unified"><input id="input" aria-label="Search"></div>
</form></div>
<div id="segments" class="face-toggles is-toolbar">
  <button class="face-toggle">Grid</button><button id="divider" class="face-toggle">List</button>
</div>
<div class="detail-sheet"><section class="glyph-usage-section section-placeholder">
  <div id="skeleton" class="glyph-usage-example section-placeholder-card">Loading</div>
</section></div>
<label id="lesson" class="course-lesson-check audit-hover"><input type="checkbox">Lesson</label>
<div class="global-search-results"><button id="hit" class="search-hit">Search result</button></div>
<button id="tab" class="stroke-tab">Strokes</button>
<button id="button" data-ui-button>Reset</button>
<button id="apply" class="shared-apply-button" data-ui-button disabled>Apply</button>
<a id="linked-button" data-ui-button href="#">Linked action</a>
<div id="role-button" data-ui-button style="--button-text-size:19px">
  Role action <button id="nested-button" data-ui-button>Independent action</button>
</div>
<div class="word-card" data-card-foot-step="1"><div class="word-card-bottom">
  <button id="footer-step-one" data-ui-button>Trace</button>
</div></div>
<div class="word-card" data-card-foot-step="2"><div class="word-card-bottom">
  <button id="footer-step-two" class="card-open-action" data-ui-button>Open</button>
</div></div>
<div class="word-card" data-card-head-step="2"><div class="word-card-bottom">
  <button id="independent-footer" data-ui-button>Recall</button>
</div></div>
<div class="daily-hero-card"><div class="daily-hero-actions">
  <button id="hero-action" data-ui-button>Trace</button>
</div></div>
<button id="readings-badge" class="more-readings-badge" data-ui-button>+2 readings</button>
<div class="record-metadata-summary" style="font-size:13px">
  <button id="metadata-trigger" class="record-metadata-trigger" data-ui-button>Facts</button>
</div>
<div style="font-size:16px"><button id="native-reading-trigger" class="reading-translation-trigger">Meaning</button></div>
<button id="labelled-open" class="card-open-action card-open-labelled" data-ui-button>Open</button>
<div id="probe"></div><pre id="result"></pre>
<script>
window.onload = () => {
  const results = [];
  try {
    // Exercise the real hover declaration deterministically, without an OS pointer.
    // Only the fixture's CSSOM selector changes; its declarations stay unmodified.
    const hoverRules = [];
    const inspect = rules => { for (const rule of rules) {
      if (rule.selectorText?.includes('.course-lesson-check:hover')) {
        hoverRules.push(rule);
        rule.selectorText = rule.selectorText.replaceAll('.course-lesson-check:hover', '.course-lesson-check.audit-hover');
      }
      if (rule.cssRules) inspect(rule.cssRules);
    }};
    for (const sheet of document.styleSheets) inspect(sheet.cssRules);
    if (!hoverRules.length) throw Error('Checklist hover rule not found in built CSS');
    const el = id => document.getElementById(id);
    const style = id => getComputedStyle(el(id));
    const value = (property, expression) => {
      el('probe').style.setProperty(property, expression);
      return getComputedStyle(el('probe')).getPropertyValue(property);
    };
    const check = (name, pass, actual) => results.push({name, pass, actual});
    for (const theme of ['light', 'dark']) {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      const primary = value('color', 'var(--primary)');
      const border = value('color', 'var(--border)');
      el('input').focus();
      check(`${theme}: search focus halo`, style('search').boxShadow !== 'none', style('search').boxShadow);
      check(`${theme}: toolbar border`, style('segments').borderTopColor === border, style('segments').borderTopColor);
      check(`${theme}: segment divider`, style('divider').borderLeftColor === border && style('divider').borderLeftWidth === '1px', style('divider').borderLeft);
      check(`${theme}: placeholder inset`, style('skeleton').paddingTop === value('padding-top', 'var(--small-card-edge-gap)'), style('skeleton').padding);
      check(`${theme}: placeholder corners`, style('skeleton').borderTopLeftRadius === value('border-top-left-radius', 'var(--form-radius)'), style('skeleton').borderRadius);
      check(`${theme}: checklist hover`, style('lesson').backgroundColor !== 'rgba(0, 0, 0, 0)', style('lesson').backgroundColor);
      for (const id of ['hit', 'tab']) {
        el(id).focus();
        check(`${theme}: ${id} keyboard focus`, style(id).outlineStyle === 'solid' && style(id).outlineWidth === '2px' && style(id).outlineColor === primary, style(id).outline);
      }
      // Exercise the Button contract against the published CSS, including Slot links,
      // disabled/focused controls and isolation from a containing role's custom size.
      for (const id of ['button', 'apply', 'linked-button', 'nested-button']) {
        check(`${theme}: ${id} default text`, style(id).fontSize === '15px', style(id).fontSize);
      }
      check(`${theme}: role text override`, style('role-button').fontSize === '19px', style('role-button').fontSize);
      el('button').focus();
      check(`${theme}: focused Button text`, style('button').fontSize === '15px', style('button').fontSize);
      for (const [id, expected] of [
        ['footer-step-one', '14px'], ['footer-step-two', '13px'],
        ['independent-footer', '15px'], ['hero-action', '15px'],
        ['readings-badge', '15px'], ['metadata-trigger', '15px'],
        ['native-reading-trigger', '16px'], ['labelled-open', '15px'],
      ]) {
        check(`${theme}: ${id} role text`, style(id).fontSize === expected, style(id).fontSize);
      }
    }
    el('result').textContent = JSON.stringify({width: innerWidth, results});
  } catch (error) {
    document.getElementById('result').textContent = JSON.stringify({error: String(error), results});
  }
};
</script>'''


def browser_path(explicit):
    candidates = [explicit, os.environ.get('CHROME_BIN')]
    candidates += [shutil.which(name) for name in ('chromium', 'chromium-browser', 'google-chrome', 'msedge')]
    for base in ('PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'):
        directory = os.environ.get(base)
        if directory:
            candidates += [str(Path(directory) / suffix) for suffix in (
                'Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe')]
    candidates += ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
    return next((str(Path(candidate).resolve()) for candidate in candidates if candidate and Path(candidate).is_file()), None)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--browser')
    parser.add_argument('--css', type=Path)
    args = parser.parse_args()
    browser = browser_path(args.browser)
    if not browser:
        parser.error('Install Chrome/Edge or supply --browser / CHROME_BIN.')
    candidates = list((ROOT / '.output/public/assets').glob('styles-*.css'))
    css = args.css or (max(candidates, key=lambda path: path.stat().st_mtime) if candidates else None)
    if css is None or not css.is_file():
        parser.error('Built stylesheet missing; run npm run build or supply --css.')
    with tempfile.TemporaryDirectory(prefix='mandarin-css-controls-') as directory:
        fixture = Path(directory) / 'controls.html'
        fixture.write_text(FIXTURE.replace('__CSS__', html.escape(css.resolve().as_uri(), quote=True)), encoding='utf-8')
        # A separate temporary profile avoids attaching to a user's existing browser.
        for width in (390, 1280):
            # Chrome's native Windows window has a minimum width. A same-origin frame
            # gives media queries the exact requested viewport, including phone widths.
            page = Path(directory) / f'viewport-{width}.html'
            page.write_text(
                '<!doctype html><meta charset="utf-8"><style>body{margin:0}iframe{border:0}</style>'
                f'<iframe id="fixture" width="{width}" height="1000" src="{html.escape(fixture.as_uri(), quote=True)}"></iframe>'
                '<pre id="result"></pre><script>window.onload=()=>{document.getElementById("result").textContent='
                'document.getElementById("fixture").contentDocument.getElementById("result").textContent}</script>',
                encoding='utf-8')
            process = subprocess.run([
                browser, '--headless=new', '--disable-gpu', '--no-first-run',
                '--allow-file-access-from-files', '--disable-background-networking',
                f'--user-data-dir={Path(directory) / str(width)}',
                f'--window-size={max(width, 600)},1000', '--dump-dom', '--virtual-time-budget=1000',
                page.as_uri(),
            ], capture_output=True, timeout=45,
                creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0)
            output = process.stdout.decode('utf-8', errors='replace')
            match = re.search(r'<pre id="result">(.*?)</pre>', output, re.S)
            if process.returncode or not match or not match.group(1):
                raise SystemExit(f'Browser check failed ({width}px): {process.stderr.decode("utf-8", errors="replace")[-2000:]}')
            result = json.loads(html.unescape(match.group(1)))
            failures = [test for test in result['results'] if not test['pass']]
            if result.get('error') or failures or result.get('width') != width:
                raise SystemExit(json.dumps({'requestedWidth': width, 'actualWidth': result.get('width'), 'error': result.get('error'), 'failures': failures}, indent=2))
            print(f'PASS {width}px: {len(result["results"])} computed-style checks across light/dark themes')


if __name__ == '__main__':
    main()

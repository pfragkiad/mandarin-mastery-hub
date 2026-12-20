"""Group unresolved name pairs with exact bound stroke previews, not approvals.

Whole-character disagreements and extra mapped-donor comparisons are separate
queues. A repeated pair/source pattern is a review aid, never a global rule.
Produces offline Markdown/JSON/CSV and a self-contained HTML preview.
"""
import argparse
from collections import Counter, defaultdict
import csv
import importlib.util
import io
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('stroke_import', ROOT / 'scripts/import-stroke-name-supplements.py')
policy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(policy)


def build():
    audit = policy.load(ROOT / 'reports/missing-stroke-names.json')
    imported = policy.load(ROOT / 'public/data/stroke-names/supplements.json')
    # Keep frozen source evidence intact, but compare against the current exact
    # donor labels when a separately sourced native review supersedes them.
    # This refreshes only the unverified comparison queue, never parent names.
    review_path = ROOT / 'importer/data/stroke-names/radical-form-review/review.json'
    review_sha = policy.source.sha(review_path.read_bytes())
    native = policy.load(ROOT / 'public/data/radical-strokes.json')['exactForms']
    definitions = policy.load(ROOT / 'public/data/radical-families-source.json')['strokeDefinitions']
    current_donors = {}
    for entry in policy.load(review_path)['entries']:
        record = native[entry['glyph']]
        provenance = record.get('provenance', {})
        assert (record['status'] == 'recorded' and provenance.get('reviewSha256') == review_sha
                and provenance.get('family') == entry['family'] and provenance.get('formKey') == entry['formKey'])
        assert policy.source.sha((ROOT / entry['geometry']['path']).read_bytes()) == entry['geometry']['sha256']
        names = [stroke['name'] for stroke in record['strokes']]
        assert names == [definitions[code]['name'] for code in entry['codes']]
        current_donors[entry['glyph']] = {**entry, 'names': names}
    geometries, positions = {}, []
    for row in audit['records']:
        if not row['geometry']:
            continue
        raw = (ROOT / row['geometry']['path']).read_bytes()
        assert policy.source.sha(raw) == row['geometry']['sha256'], (
            f"{row['glyph']}: geometry bytes differ from the frozen binding: {row['geometry']['path']}")
        data = json.loads(raw)
        candidates = [candidate for candidate in row['candidates'] if candidate['countMatches'] is True]
        for i in range(len(data['strokes'])):
            evidence = [{'source': candidate['source'], 'name': candidate['names'][i], 'kind': candidate['evidence']}
                        for candidate in candidates]
            sets = [set(policy.options(item['name'])) for item in evidence]
            disputed = len(sets) > 1 and any(not left & right for left, right in policy.combinations(sets, 2))
            values = [item['name'] for item in evidence]
            retained, geometry_check = policy.arbitrate_by_median(values, data['medians'][i]) if values else ([], None)
            current = policy.choose_disputed_name(retained) if retained else None
            applied = imported['records'].get(row['glyph'], {}).get('strokes', [])
            website_resolved = i < len(applied) and applied[i].get('resolution') == 'website-supported-name'
            scopes = []
            if disputed and current and current['ambiguous'] and not website_resolved and row['glyph'] in imported['records']:
                scopes.append(('whole-character', current['displayNames'], list(evidence), geometry_check))
            record = imported['records'].get(row['glyph'])
            donor_context = []
            donor_evidence = []
            for donor in row['occurrenceCandidates']:
                if i not in donor['strokeIndices'] or not donor['donorChecksumMatches']:
                    continue
                local = donor['strokeIndices'].index(i)
                donor_context.append({'glyph': donor['donor'], 'path': donor['path'], 'localStroke': local + 1,
                                      'standaloneFit': donor['standaloneFit']})
                reviewed = current_donors.get(donor['donor'])
                if reviewed:
                    assert reviewed['geometry']['sha256'] == donor['donorGeometrySha256']
                    assert len(reviewed['names']) == len(donor['names'])
                name = reviewed['names'][local] if reviewed else donor['names'][local]
                donor_evidence.append({'source': 'mapped-component', 'name': name,
                                       'donor': donor['donor'], 'kind': 'comparison-only; standalone fit not assumed',
                                       **({'baselineName': donor['names'][local], 'nativeReview': {
                                           'family': reviewed['family'], 'formKey': reviewed['formKey'],
                                           'localStroke': local + 1, 'occurrencePath': donor['path'],
                                           'reviewSha256': review_sha}} if reviewed else {})})
            # Do not challenge a newly imported exact recorded sequence through
            # a standalone donor whose contextual form can differ. These extra
            # batches help review provisional names, including the three 魚 in 鱻.
            if donor_evidence and (not record or record['provisional']) and row['current']['status'] == 'unrecorded':
                extra = evidence + donor_evidence
                extended = [item['name'] for item in extra]
                kept, checked = policy.arbitrate_by_median(extended, data['medians'][i])
                choice = policy.choose_disputed_name(kept)
                if choice['ambiguous'] and (not current or set(choice['displayNames']) != set(current['displayNames'])):
                    scopes.append(('mapped-component-comparison', choice['displayNames'], extra, checked))
            for scope, names, source_rows, check in scopes:
                pair = sorted(set(names))
                positions.append({'scope': scope, 'names': pair, 'glyph': row['glyph'], 'strokeNumber': i + 1,
                                  'geometrySha256': row['geometry']['sha256'], 'recordIds': row['recordIds'],
                                  'sourceNames': source_rows, 'componentContexts': donor_context,
                                  'geometryArbitration': check, 'approved': False})
                geometries[row['glyph']] = {'sha256': row['geometry']['sha256'], 'strokes': data['strokes']}
    grouped = defaultdict(list)
    for row in positions:
        grouped[(row['scope'], tuple(row['names']))].append(row)
    groups = []
    for (scope, names), entries in sorted(grouped.items(), key=lambda item: (item[0][0] != 'whole-character', -len(item[1]), item[0][1])):
        signatures = Counter()
        contexts = Counter()
        for entry in entries:
            signature = tuple(sorted((source['source'], ' / '.join(sorted(set(policy.options(source['name']))))) for source in entry['sourceNames']))
            signatures[signature] += 1
            contexts.update(context['glyph'] for context in entry['componentContexts'])
        groups.append({'id': f'b{len(groups) + 1:03}', 'scope': scope, 'names': list(names), 'occurrences': len(entries),
                       'glyphCount': len({row['glyph'] for row in entries}),
                       'consistentSourceAssignment': len(signatures) == 1,
                       'sourcePatterns': [{'assignments': dict(signature), 'occurrences': count} for signature, count in signatures.most_common()],
                       'componentSubgroups': [{'glyph': glyph, 'occurrences': count} for glyph, count in contexts.most_common()],
                       'entries': entries})
    core = [group for group in groups if group['scope'] == 'whole-character']
    extra = [group for group in groups if group['scope'] != 'whole-character']
    return {'format': 'stroke-name-review-batches', 'policy': 'Review membership by exact glyph, stroke number and geometry checksum; allow subgroup decisions and per-occurrence exceptions.',
            'inputs': {'auditSha256': policy.source.sha((ROOT / 'reports/missing-stroke-names.json').read_bytes()),
                       'supplementsSha256': policy.source.sha((ROOT / 'public/data/stroke-names/supplements.json').read_bytes()),
                       'nativeRadicalReviewSha256': review_sha},
            'summary': {'unresolvedDisagreementPositions': sum(group['occurrences'] for group in core), 'wholeCharacterGroups': len(core),
                        'websiteSupportedPositions': sum(stroke.get('resolution') == 'website-supported-name' for record in imported['records'].values() for stroke in record['strokes']),
                        'wholeCharacterPairs': sum(len(group['names']) == 2 for group in core),
                        'wholeCharacterMultiWayGroups': sum(len(group['names']) > 2 for group in core),
                        'consistentWholeCharacterGroups': sum(group['consistentSourceAssignment'] for group in core),
                        'mappedComparisonPositions': sum(group['occurrences'] for group in extra), 'mappedComparisonGroups': len(extra)},
            'groups': groups, 'geometries': geometries}


def markdown(data):
    summary = data['summary']
    lines = ['# Stroke-name batch review', '',
             f"**{summary['unresolvedDisagreementPositions']} remaining whole-character disagreement positions** group into "
             f"**{summary['wholeCharacterGroups']} alternative-name sets** after source checks and conservative "
             'Hanzi Writer trajectory arbitration. Length only orders estimated fallback alternatives; '
             'it never removes a candidate or resolves a name. Native recorded records retain priority '
             'and are excluded from this supplemental disagreement queue. Each label still names one continuous pen stroke.', '',
             f"**{summary['consistentWholeCharacterGroups']} groups** have a consistent library-to-name assignment. "
             'This shows a repeatable source convention, not that every drawn occurrence needs the same answer.', '',
             f"The website evidence reviews ([initial](stroke-name-web-review.md), [smaller groups](stroke-name-smaller-groups-web-review.md)) selected detailed names for **{summary.get('websiteSupportedPositions', 0)} positions**; "
             'those positions are excluded from this remaining whole-character queue. Original website review membership is frozen independently.', '',
             '[Open the visual review](stroke-name-review-batches.html) · [Position CSV](stroke-name-review-batches.csv) · '
             '[Complete evidence JSON](stroke-name-review-batches.json)', '',
             'A pair decision can cover its reviewed batch or component subgroup, with individual exceptions. '
             'Apply only to the exact membership and geometry checksums reviewed; preserve existing recorded '
             'names and original source text. No choices or approvals are created by this report.', '',
             '| Batch | Alternative names | Positions | Glyphs | Same source assignment? | Leading component contexts |',
             '| --- | --- | ---: | ---: | --- | --- |']
    for group in data['groups']:
        if group['scope'] != 'whole-character':
            continue
        contexts = ', '.join(f"{row['glyph']} ({row['occurrences']})" for row in group['componentSubgroups'][:4]) or 'No recorded donor context'
        lines.append(f"| {group['id']} | {' / '.join(group['names'])} | {group['occurrences']} | {group['glyphCount']} | {'Yes' if group['consistentSourceAssignment'] else 'Mixed'} | {contexts} |")
    lines += ['', '## Separate mapped-component comparisons', '',
              f"An additional **{summary['mappedComparisonPositions']} comparison positions** in "
              f"**{summary['mappedComparisonGroups']} groups** contrast provisional whole-character names with recorded "
              'standalone donor names. These are review suggestions, not additional recorded parent-stroke names. '
              'Fit remains unestablished where the source says so. They are separate batches in the visual review.', '',
              'This includes the three 魚 occurrences in 鱻: their second strokes can be reviewed together as '
              '横撇 / 横钩 without asserting that decomposition membership already proves the name.', '',
              '## Reviewing a batch', '',
              '1. Pick a name set in the visual review and inspect its exact highlighted paths.',
              '2. Check component subgroups and source conventions before choosing a common name.',
              '3. Record a scoped default and any exceptional glyph/stroke pairs. A default is not a universal '
              'equivalence between the two stroke types.',
              '4. Preserve unresolved alternatives with slashes; all drawn strokes retain a basic fallback.', '',
              'Generate/check with `python scripts/build-stroke-name-review-batches.py --write` / `--check`. '
              'The HTML is self-contained and reads no network resources. It is an evidence viewer, not a persistent approval editor.']
    return '\n'.join(lines) + '\n'


def csv_text(data):
    stream = io.StringIO(newline='')
    writer = csv.writer(stream, lineterminator='\n')
    writer.writerow(['batch', 'scope', 'alternatives', 'glyph', 'stroke_number', 'geometry_sha256', 'component_context', 'source_names'])
    for group in data['groups']:
        for row in group['entries']:
            writer.writerow([group['id'], group['scope'], ' / '.join(group['names']), row['glyph'], row['strokeNumber'], row['geometrySha256'],
                             '; '.join(f"{context['glyph']}:{context['path']}:{context['localStroke']}" for context in row['componentContexts']),
                             '; '.join(f"{source['source']}:{source['name']}" for source in row['sourceNames'])])
    return stream.getvalue()


def html(data):
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    return '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Stroke-name batch review</title><style>
body{margin:0;background:#f4f3ef;color:#202720;font:16px system-ui,sans-serif}main{max-width:1250px;margin:auto;padding:24px}
h1{font-size:26px;margin:0 0 12px}p{line-height:1.55}.controls{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:20px 0}
select,button,input{font:inherit;padding:9px;border:1px solid #939d93;background:white;border-radius:6px}select,input{max-width:100%}
#grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}.card{background:white;border:1px solid #c8d0c8;border-radius:8px;padding:14px}
svg{display:block;width:100%;height:220px}.sources{font-size:13px;overflow-wrap:anywhere;line-height:1.6}.hint{color:#586358}strong{font-weight:650}
</style><main><h1>Stroke-name batch review</h1><p>Review exact Hanzi Writer paths by alternative-name set. The bright stroke is the position under review. Library assignments can repeat across a batch; context can still require exceptions.</p>
<div class="controls"><label>Queue <select id="scope"><option value="whole-character">Whole-character disagreements</option><option value="mapped-component-comparison">Mapped-component comparisons (unverified fit)</option></select></label><label>Batch <select id="batch"></select></label><label>Glyph or component <input id="glyph" maxlength="20" autocomplete="off"></label><button id="prev">Previous page</button><button id="next">Next page</button><span id="page"></span></div>
<p id="summary" class="hint"></p><div id="grid"></div><p class="hint">Read-only evidence viewer. No review decisions are saved or applied. Each decision must retain exact glyph, stroke number and outline checksum.</p></main>
<script id="data" type="application/json">''' + payload + '''</script><script>
const data=JSON.parse(document.getElementById('data').textContent),scope=document.getElementById('scope'),select=document.getElementById('batch'),grid=document.getElementById('grid');
const ns='http://www.w3.org/2000/svg';let page=0;const capacity=24;
function node(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n}
function fill(){select.replaceChildren();for(const b of data.groups.filter(b=>b.scope===scope.value)){const o=node('option',b.id+' · '+b.names.join(' / ')+' · '+b.occurrences+' positions');o.value=b.id;select.append(o)}page=0;render()}
function render(){const b=data.groups.find(b=>b.id===select.value);grid.replaceChildren();if(!b)return;const query=document.getElementById('glyph').value.trim(),entries=b.entries.filter(r=>!query||r.glyph.includes(query)||r.componentContexts.some(c=>c.glyph.includes(query)));const pages=Math.max(1,Math.ceil(entries.length/capacity));page=Math.max(0,Math.min(page,pages-1));
document.getElementById('page').textContent=(page+1)+' / '+pages;document.getElementById('prev').disabled=page===0;document.getElementById('next').disabled=page===pages-1;
document.getElementById('summary').textContent=b.glyphCount+' glyphs · '+(b.consistentSourceAssignment?'Consistent library-to-name assignment.':'Mixed source assignments; inspect subgroups.')+' Components: '+b.componentSubgroups.slice(0,8).map(x=>x.glyph+' ('+x.occurrences+')').join(', ');
if(!entries.length)grid.append(node('p','No positions match this glyph/component in the selected batch.'));
for(const r of entries.slice(page*capacity,(page+1)*capacity)){const c=node('article');c.className='card';c.append(node('strong',r.glyph+' · stroke '+r.strokeNumber+' · '+b.names.join(' / ')));
const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 1024 1024');svg.setAttribute('role','img');svg.setAttribute('aria-label',r.glyph+' stroke '+r.strokeNumber);
const g=document.createElementNS(ns,'g');g.setAttribute('transform','translate(0 900) scale(1 -1)');data.geometries[r.glyph].strokes.forEach((d,i)=>{const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill',i===r.strokeNumber-1?'#007b72':'#718071');p.setAttribute('opacity',i===r.strokeNumber-1?'1':i<r.strokeNumber-1?'.38':'.12');g.append(p)});svg.append(g);c.append(svg);
for(const s of r.sourceNames){const p=node('div',s.source+': '+s.name);p.className='sources';c.append(p)}
const context=node('p',r.componentContexts.map(x=>x.glyph+' · local stroke '+x.localStroke+' · path '+JSON.stringify(x.path)+' · '+x.standaloneFit).join('; ')||'No recorded donor context');context.className='sources hint';c.append(context);grid.append(c)}}
scope.addEventListener('change',fill);select.addEventListener('change',()=>{page=0;render()});document.getElementById('glyph').addEventListener('input',()=>{page=0;render()});document.getElementById('prev').onclick=()=>{page--;render()};document.getElementById('next').onclick=()=>{page++;render()};fill();
</script></html>'''


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = build()
    outputs = {'json': json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n',
               'md': markdown(data), 'csv': csv_text(data), 'html': html(data)}
    for extension, text in outputs.items():
        path = ROOT / f'reports/stroke-name-review-batches.{extension}'
        if args.write:
            path.write_text(text, encoding='utf-8', newline='')
        else:
            assert path.read_text(encoding='utf-8') == text, f'Stale batch review: {path}'
    print(json.dumps(data['summary'], indent=2))

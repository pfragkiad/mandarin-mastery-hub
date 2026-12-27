"""Source-attested removals/repetitions, separate from direct-G occurrence evidence.

Called by audit-babelstone-stroke-candidates.py. Frozen reviews bind exact source
text, catalogue rows, font layouts and original outline bytes. No derived parent
can supply geometry. Only affine transforms of recorded curves are exported.
"""
import json
import html


def transform_geometry(audit, parent, indices, box):
    segments = [audit.path_segments(parent['strokes'][i]) for i in indices]
    medians = [parent['medians'][i] for i in indices]
    points = [p for median in medians for p in median]
    points += [[v[i], v[i + 1]] for stroke in segments for _, v in stroke for i in range(0, len(v), 2)]
    low = [min(p[k] for p in points) for k in (0, 1)]
    high = [max(p[k] for p in points) for k in (0, 1)]
    extent = max(high[k] - low[k] for k in (0, 1))
    if extent <= 0:
        raise ValueError('Empty source geometry')
    # Normalize into a square first, then compress that square into the layout
    # slot. Thin shapes such as 一 retain their relative ink thickness.
    scale = [box[2] / extent, box[3] / extent]
    shift = [box[k] + box[k + 2] / 2 - scale[k] * (low[k] + high[k]) / 2 for k in (0, 1)]
    point = lambda p: [round(p[k] * scale[k] + shift[k], 6) for k in (0, 1)]
    strokes = []
    for stroke in segments:
        parts = []
        for command, values in stroke:
            coordinates = [v for i in range(0, len(values), 2) for v in point(values[i:i + 2])]
            parts.append(' '.join([command, *[format(v, '.6f').rstrip('0').rstrip('.') if v else '0' for v in coordinates]]))
        strokes.append(' '.join(parts))
    return strokes, [[point(p) for p in median] for median in medians], {
        'kind': 'scale-and-translate', 'scale': scale, 'translate': shift, 'sourceBounds': [*low, *high], 'layoutBox': box}


def extend_runtime(audit, runtime, outputs):
    root = audit.ROOT
    folder = root / 'reports/source-derived-strokes'
    inputs = audit.Inputs()
    review = inputs.json(folder / 'construction-review.json')
    if review['schemaVersion'] != 1 or review['ownerApproved'] is not False:
        raise ValueError('Expected separately labelled AI construction review')
    catalog = inputs.json('public/data/catalog.json')
    rows = {r[0]: r for r in inputs.json('public/data/characters.json')['characters']}
    manifests = [inputs.json(f'src/data/{name}.json') for name in
                 ('supplementary-outlines', 'component-stroke-outlines', 'character-stroke-outlines')]
    dictionary = audit.cnchar_dictionary(inputs)
    index = inputs.json('public/data/etymology/wiktionary/index.json')
    font_manifest = inputs.json('importer/data/wiktionary-character-expansion/font-sources.json')
    radical_families = inputs.json('public/data/radical-strokes.json')['families']
    source_archive = review['sourceArchive']
    if audit.sha(inputs.raw(source_archive['file'], 'source-bytes')) != source_archive['sha256']:
        raise ValueError('Pinned Wiktionary source bytes changed')
    report_rows = []
    for reviewed in review['records']:
        glyph, record_id = reviewed['glyph'], reviewed['recordId']
        if record_id != 'Characters:' + glyph or record_id in runtime['records'] or rows.get(glyph) != reviewed['catalogueRow']:
            raise ValueError('Changed/duplicate exact target record: ' + record_id)
        if audit.geometry_file(glyph, manifests):
            raise ValueError('Recorded standalone geometry now exists: ' + glyph)
        target = index['records'][record_id]
        if target['status'] != 'exact-headword' or target['glyph'] != glyph or reviewed['entryId'] not in target['entryIds']:
            raise ValueError('Changed source association: ' + record_id)
        shard_path = 'public/data/etymology/wiktionary/' + target['file']
        shard_raw = inputs.raw(shard_path, 'source-bytes')
        if audit.sha(shard_raw) != index['shards'][target['file']]['sha256']:
            raise ValueError('Changed pinned source shard: ' + shard_path)
        shard = json.loads(shard_raw)
        entry = next(e for e in shard['characters'][glyph]['entries'] if e['id'] == reviewed['entryId'])
        if entry['headword'] != glyph or entry['sourceId'] != 'wiktionary' or any(
                entry['sourceRecord'][key] != source_archive[key] for key in ('file', 'sha256')):
            raise ValueError('Changed exact headword/source archive: ' + glyph)
        if entry['textSha256'] != reviewed['textSha256'] or audit.sha(entry['text'].encode()) != reviewed['textSha256']:
            raise ValueError('Changed construction source text: ' + glyph)
        if entry['sourceRecord'] != reviewed['sourceRecord'] or reviewed['evidenceText'] not in entry['text']:
            raise ValueError('Changed construction source locator: ' + glyph)
        font = reviewed['fontLayout']
        if 'file' in font:
            chunk = next(c for c in font_manifest['chunks'] if c['file'] == font['file'])
            if ord(glyph) not in chunk['codepoints'] or chunk['sha256'] != font['sha256']:
                raise ValueError('Changed exact font layout binding: ' + glyph)
            font_path = 'public/fonts/wiktionary-character-expansion/' + chunk['file']
            if audit.sha(inputs.raw(font_path, 'source-bytes')) != font['sha256']:
                raise ValueError('Changed recorded font bytes: ' + glyph)
        parts, occurrences, strokes, medians, names = [], [], [], [], []
        for part_index, part in enumerate(reviewed['parts']):
            parent_glyph = part['parent']
            if parent_glyph != reviewed['baseGlyph']:
                context = part['contextualFamilyForm']
                family = next(f for f in radical_families if f['id'] == context['family'])
                if family['canonical'] != reviewed['baseGlyph'] or context['canonical'] != family['canonical'] or not any(
                        f['key'] == context['formKey'] and f['character'] == parent_glyph for f in family['forms']):
                    raise ValueError('Changed exact contextual family form: ' + glyph)
            path = audit.geometry_file(parent_glyph, manifests)
            if not path or path != part['geometryFile']:
                raise ValueError('No exact original source geometry: ' + parent_glyph)
            raw = inputs.raw(path, 'source-bytes')
            if audit.sha(raw) != part['geometryChecksum']:
                raise ValueError('Changed original source geometry: ' + parent_glyph)
            parent = json.loads(raw)
            if len(parent['strokes']) != part['strokeCount'] or len(parent['medians']) != part['strokeCount']:
                raise ValueError('Changed original source stroke count: ' + parent_glyph)
            indices = part['strokeIndices']
            if indices != sorted(set(indices)) or not indices or indices[-1] >= part['strokeCount'] or indices[0] < 0:
                raise ValueError('Invalid retained source stroke indices')
            new_strokes, new_medians, transform = transform_geometry(audit, parent, indices, part['box'])
            strokes += new_strokes
            medians += new_medians
            letters = dictionary['orders'].get(parent_glyph)
            source_names = [dictionary['strokeTable'][letter]['name'] for letter in letters] if letters and len(letters) == len(parent['strokes']) else None
            names += [source_names[i] if source_names else None for i in indices]
            source = parent.get('source', {})
            parts.append({k: part[k] for k in ('parent', 'geometryFile', 'geometryChecksum', 'strokeCount', 'strokeIndices')} | {
                'transform': transform, 'name': source.get('name', 'Hanzi Writer Data / Make Me a Hanzi'),
                'license': source.get('license', 'Arphic Public License'),
                'contextualFamilyForm': part.get('contextualFamilyForm')})
            tree = catalog['trees'].get(parent_glyph)
            occurrences.append({'parent': parent_glyph, 'expression': '', 'qualifiers': '', 'occurrencePath': [part_index],
                'directG': False, 'evidenceKind': 'source-described-construction',
                'treeChecksum': audit.tree_checksum(tree) if tree else None, 'geometryChecksum': part['geometryChecksum'],
                'strokeCount': len(parent['strokes']), 'strokeIndices': indices,
                'boundaryStatus': 'source-attested-removal' if reviewed['method'] == 'removal' else 'recorded-repeated-part',
                'agreesWithCandidate': True, 'strokeNames': [source_names[i] for i in indices] if source_names else None,
                'notes': [reviewed['layoutNote'], *part.get('notes', [])]})
        recorded_count = reviewed['recordedStrokeCount']
        count_difference = recorded_count is not None and recorded_count != len(strokes)
        target_letters = dictionary['orders'].get(glyph)
        target_names = [dictionary['strokeTable'][letter]['name'] for letter in target_letters] if target_letters else None
        name_difference = target_names is not None and target_names != names
        note = ('Source-attested stroke removal: keep 有 strokes 1–4 and remove its two inner horizontals (5–6).'
                if reviewed['method'] == 'removal' else
                'Source-attested repeated form. Reuse the recorded strokes of each part; write the parts top to bottom, then left to right.')
        note += ' Geometry is reconstructed from recorded paths; this is an inferred practice form.'
        if count_difference:
            note += f' Practice uses {len(strokes)} strokes; the catalogue records {recorded_count} strokes.'
        if name_difference:
            note += ' The existing cnchar-order sequence differs in contextual stroke names; that recorded alternative is retained.'
        limitations = ['The source establishes the graphical construction, not a standardized standalone handwriting outline.',
            'Repeated-part order follows the owner-selected top-to-bottom, left-to-right convention; source strokes keep their recorded order.',
            'Positive scaling and translation retain every original curve command, control point and median; contextual allographs may differ.',
            'Native Trace/Recall scoring applies to this inferred practice form. Original standalone sources and catalogue counts remain unchanged.']
        source_derivation = {'kind': 'source-attested-' + reviewed['method'], 'sourceId': 'wiktionary',
            'entryId': entry['id'], 'textSha256': entry['textSha256'], 'sourceRecord': entry['sourceRecord'],
            'evidenceText': reviewed['evidenceText'], 'sourceUrl': entry['sourceUrl'], 'historyUrl': entry['historyUrl'],
            'license': index['dataset_metadata']['license'], 'attribution': index['dataset_metadata']['attribution'],
            'layout': reviewed['layout'], 'partCount': len(parts), 'layoutNote': reviewed['layoutNote'],
            'reviewStatus': 'AI-reviewed-construction; not-owner-certification', 'orderPolicy': 'top-to-bottom-then-left-to-right'}
        asset = {'format': 'mandarin-source-composed-strokes', 'schemaVersion': 1, 'character': glyph,
            'recordId': record_id, 'derived': True, 'sourceDerivation': source_derivation,
            'parts': parts, 'strokes': strokes, 'medians': medians}
        path = audit.OUTLINES / f'characters-{ord(glyph):x}.json'
        raw_asset = audit.encoded(asset, compact=True)
        outputs[path] = raw_asset
        sequence = audit.normalized_sequence(medians, list(range(len(medians))), names)
        fields = ('name', 'recordedName', 'nameAlignment', 'direction', 'start', 'end')
        runtime['records'][record_id] = {'recordId': record_id, 'recordKind': 'Characters', 'glyph': glyph,
            'codePoint': f'U+{ord(glyph):04X}', 'familyForms': [], 'inferred': True,
            'status': 'derived-candidate-single-parent', 'displayLabel': 'Source-attested inferred practice form',
            'strokeCount': len(strokes), 'recordedStrokeCount': recorded_count, 'countDifference': count_difference,
            'inferenceNote': note, 'limitations': limitations, 'sourceDerivation': source_derivation,
            'sourceParts': parts, 'parentOccurrences': occurrences,
            'recordedAlternativeStrokeNames': target_names, 'recordedAlternativeDiffers': name_difference,
            'sequence': [{k: s[k] for k in fields} for s in sequence],
            'practice': {'drawAllowed': True, 'traceAllowed': True, 'recallAllowed': True, 'scoringAllowed': True,
                'scoringScope': 'this-source-composed-derived-form'},
            'geometry': {'file': '/data/inferred-stroke-outlines/' + path.name, 'sha256': audit.sha(raw_asset),
                'checksumMode': 'source-bytes', 'derived': True}}
        runtime['glyphs'][glyph] = [record_id]
        report_rows.append({'glyph': glyph, 'recordId': record_id, 'method': reviewed['method'],
            'layout': reviewed['layout'], 'partCount': len(parts), 'parents': [p['parent'] for p in parts],
            'strokeCount': len(strokes), 'recordedStrokeCount': recorded_count, 'countDifference': count_difference,
            'recordedAlternativeDiffers': name_difference, 'sourceDerivation': source_derivation,
            'geometry': runtime['records'][record_id]['geometry']})
    runtime['inferredGlyphCount'] = runtime['drawableGlyphCount'] = len(runtime['glyphs'])
    runtime['recordCount'] = len(runtime['records'])
    runtime['sourceConstructionCount'] = len(report_rows)
    runtime['sourceConstructionMetadata'] = index['dataset_metadata']
    report = {'schemaVersion': 1, 'summary': {'addedDrawableCharacters': len(report_rows),
        'repeatedForms': sum(r['method'] == 'repetition' for r in report_rows),
        'strokeRemovals': sum(r['method'] == 'removal' for r in report_rows),
        'countDifferences': sum(r['countDifference'] for r in report_rows),
        'recordedNameAlternatives': sum(r['recordedAlternativeDiffers'] for r in report_rows)},
        'inputs': inputs.bindings, 'sourceMetadata': index['dataset_metadata'], 'records': report_rows}
    outputs[folder / 'audit.json'] = audit.encoded(report, compact=True)
    runtime['sourceConstructionAuditBinding'] = {'file': 'reports/source-derived-strokes/audit.json',
        'sha256': audit.fingerprint(outputs[folder / 'audit.json']), 'checksumMode': 'repository-text-lf'}
    lines = ['# Source-attested derived practice forms', '',
        f"{len(report_rows)} additional Characters records have real drawable paths and medians: "
        f"{report['summary']['repeatedForms']} repeated forms and {report['summary']['strokeRemovals']} stroke removal.", '',
        'These are inferred forms enabled for native Draw, Trace and Recall. Exact source entries describe the construction; '
        'AI review binds the layout to the existing exact-code-point font. The owner selected top-to-bottom, left-to-right part order. '
        'No original outlines, catalogue rows, etymology notes or source trees change. No derived geometry supplies another derivation.', '',
        '| Character | Source parts | Layout | Practice / recorded count | Notes |', '| --- | --- | --- | --- | --- |']
    for row in report_rows:
        notes = []
        if row['countDifference']:
            notes.append('count difference retained')
        if row['recordedAlternativeDiffers']:
            notes.append('cnchar-order alternative retained')
        lines.append(f"| {row['glyph']} | {''.join(row['parents'])} | {row['layout']} | {row['strokeCount']} / {row['recordedStrokeCount']} | {'; '.join(notes)} |")
    lines += ['', '## Reproduce', '', 'Run `python scripts/audit-babelstone-stroke-candidates.py --write` (or `--check`), '
        '`python scripts/source-derived-strokes.test.py`, and `node scripts/inferred-stroke-practice.test.mjs`.', '',
        'Repository-text fingerprints use UTF-8 with CRLF converted to LF only. Original geometry, source shards, '
        'archives, fonts and generated outline assets are exact-byte SHA-256 bindings. Source entries retain individual '
        'Wiktionary page/history links and CC BY-SA attribution; geometry retains its own original source license.', '']
    outputs[folder / 'audit.md'] = '\n'.join(lines).encode()
    # A reviewable paired rendering of the exact bound font and exported geometry.
    faces = ''.join('@font-face{font-family:SourceReview;src:url(../../public/fonts/wiktionary-character-expansion/' + c['file'] + ');unicode-range:' + ','.join(f'U+{cp:X}' for cp in c['codepoints']) + ';}' for c in font_manifest['chunks'])
    panels = []
    for row in report_rows:
        asset = json.loads(outputs[root / ('public' + row['geometry']['file'])])
        paths = ''.join('<path d="' + html.escape(p, quote=True) + '"/>' for p in asset['strokes'])
        panels.append('<article><b>' + row['glyph'] + ' U+' + f'{ord(row["glyph"]):04X}' + '</b><div><span>' + row['glyph'] + '</span><svg viewBox="0 0 1024 1024"><g transform="translate(0,900) scale(1,-1)">' + paths + '</g></svg></div><p>' + html.escape(row['layout']) + ' · ' + str(row['strokeCount']) + ' practice strokes</p></article>')
    outputs[folder / 'geometry.html'] = ('<!doctype html><meta charset="utf-8"><title>Source-attested practice forms</title><style>' + faces + 'body{font:14px system-ui;margin:16px}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}article{border:1px solid #bbb;padding:8px;break-inside:avoid}article div{display:flex}span,svg{width:50%;height:160px}span{font:140px SourceReview,serif;text-align:center}p{margin:4px}</style><h1>Exact font (left) / inferred practice paths (right)</h1><p>AI-reviewed constructions; inferred geometry, not recorded standalone outlines. See audit.json for individual source attribution and exceptions.</p><div class="grid">' + ''.join(panels) + '</div>').encode()
    return report

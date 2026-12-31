"""Group same-URL vocabulary faces without changing their ordered glyph fallbacks.

Only generated Tutor Vocabulary faces are edited. Other faces, source comments,
URLs and checkout newlines stay intact. This never reads or rebuilds font bytes.
Run with --check / --write; installers also call group_vocabulary_faces directly.
"""
import argparse
from collections import namedtuple
from pathlib import Path
import re

FAMILIES = {'Tutor Vocabulary Kai', 'Tutor Vocabulary Serif'}
FACE = re.compile(r'@font-face\s*\{([^}]+)\}(?:[ \t]*\r?\n)?')
Face = namedtuple('Face', 'match family url descriptors points')


def points(value):
    result = set()
    for part in value.split(','):
        value = part.strip()
        if not re.fullmatch(r'U\+[0-9A-Fa-f]+(?:-[0-9A-Fa-f]+)?', value):
            raise ValueError('Expected exact generated Unicode ranges: ' + value)
        ends = [int(x, 16) for x in value[2:].split('-')]
        if ends[0] > ends[-1] or ends[-1] > 0x10FFFF:
            raise ValueError('Invalid Unicode range: ' + value)
        result.update(range(ends[0], ends[-1] + 1))
    return result


def unicode_range(values):
    ranges = []
    for point in sorted(values):
        if ranges and point == ranges[-1][1] + 1:
            ranges[-1][1] = point
        else:
            ranges.append([point, point])
    return ', '.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in ranges)


def vocabulary_faces(css):
    """Read the generated single-source format used by the vocabulary installers."""
    faces = []
    for match in FACE.finditer(css):
        family = re.search(r"font-family:\s*['\"]([^'\"]+)['\"]", match[1])
        if not family or family[1] not in FAMILIES:
            continue
        pairs = re.findall(r'([\w-]+):\s*([^;]+);', match[1])
        declarations = dict(pairs)
        residue = re.sub(r'[\w-]+:\s*[^;]+;', '', match[1]).strip()
        if residue or len(pairs) != len(declarations) or 'unicode-range' not in declarations:
            raise ValueError('Expected unambiguous generated vocabulary declarations')
        source = re.fullmatch(r"url\(['\"]?([^'\")]+)['\"]?\)\s+format\(['\"]woff2['\"]\)", declarations.get('src', ''))
        if not source:
            raise ValueError('Expected one recorded WOFF2 URL per vocabulary face')
        selected = points(declarations.pop('unicode-range'))
        faces.append(Face(match, family[1], source[1], declarations, selected))
    return faces


def candidate_order(faces):
    """Keep every distinct URL, since an earlier face can supply a missing glyph."""
    result = {}
    for face in reversed(faces):
        for point in face.points:
            order = result.setdefault((face.family, point), [])
            if face.url not in order:
                order.append(face.url)
    return result


def group_vocabulary_faces(css):
    faces = vocabulary_faces(css)
    groups = {}
    for face in faces:
        key = (face.family, face.url)
        if key not in groups:
            groups[key] = (face, set(face.points))
        else:
            first, selected = groups[key]
            if face.descriptors != first.descriptors:
                raise ValueError('Same-URL vocabulary faces have different descriptors')
            selected.update(face.points)
    pieces, end = [], 0
    for face in faces:
        pieces.append(css[end:face.match.start()])
        first, selected = groups[(face.family, face.url)]
        if first is face:
            pieces.append(re.sub(r'unicode-range:\s*[^;]+;',
                                lambda _: 'unicode-range: ' + unicode_range(selected) + ';', face.match[0]))
        end = face.match.end()
    pieces.append(css[end:])
    grouped = ''.join(pieces)
    # A range union alone is insufficient: moving a face past another URL can
    # change glyph selection. Refuse the edit before any caller writes a file.
    if candidate_order(faces) != candidate_order(vocabulary_faces(grouped)):
        raise ValueError('Grouping would change vocabulary font candidate order')
    return grouped


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--write', action='store_true')
    args = parser.parse_args()
    path = Path(__file__).resolve().parents[1] / 'src/fonts.css'
    current = path.read_bytes().decode('utf8')
    grouped = group_vocabulary_faces(current)
    if args.write:
        path.write_bytes(grouped.encode('utf8'))
    elif current != grouped:
        raise SystemExit('Vocabulary faces need same-URL grouping; run with --write')
    print(f'Verified {len(vocabulary_faces(grouped))} grouped vocabulary faces; candidate order unchanged')

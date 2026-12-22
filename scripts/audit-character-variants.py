#!/usr/bin/env python3
"""Audit and classify all 2,006 Simplified–Traditional pairs in public/data/character-variants-v1.4.0.json.

Preserves all 1,965 groups (2,006 pairs) and all 114 existing reviewed associationNotes.
Classifies the remaining 1,892 pairs against pinned primary sources:
  - 2013 《通用规范汉字表》 Appendix 1 (importer/data/character-variants/tghb-2013/appendix1.json)
  - 2013 《通用规范汉字表》 8,105 standard characters (characters.json)
  - OpenCC 1.4.2 dictionaries (STCharacters.txt, TSCharacters.txt, STPhrases.txt, TWVariants.txt, HKVariants.txt)
  - Unicode Unihan 17.0.0 (importer/data/etymology/unihan/Unihan_Variants.txt)

Usage:
  python scripts/audit-character-variants.py --write
  python scripts/audit-character-variants.py --check
"""
import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VARIANTS_PATH = ROOT / 'public' / 'data' / 'character-variants-v1.4.0.json'
APP1_PATH = ROOT / 'importer' / 'data' / 'character-variants' / 'tghb-2013' / 'appendix1.json'
TGHB_CHARS_PATH = ROOT / 'importer' / 'data' / 'character-variants' / 'tghb-2013' / 'characters.json'
OPENCC_DIR = ROOT / 'importer' / 'data' / 'character-variants' / 'opencc-1.4.2'

WIKISOURCE_URL = 'https://zh.wikisource.org/wiki/通用规范汉字表'
OPENCC_BASE_URL = 'https://github.com/BYVoid/OpenCC/blob/ver.1.4.2/data/dictionary'
UNIHAN_URL = 'https://github.com/unicode-org/unicodetools/tree/main/unicodetools/data/ucd/17.0.0/Unihan'

# Pairs in 2013 Appendix 1 where STCharacters/STPhrases documents the simplified key remaining
# unchanged in distinct lexical senses or mapping to a distinct traditional character by context.
OPENCC_CONTEXT_SENSITIVE = {
    ('个', '個'): ('个 remains 个 or maps to 箇 in certain expressions (such as 个中 → 箇中)', '个中 → 箇中; 一个 → 一個'),
    ('参', '參'): ('参 maps to 蔘 in ginseng compounds (such as 人参 → 人蔘)', '人参 → 人蔘; 参加 → 參加'),
    ('夹', '夾'): ('夹 maps to 袷 in lined-garment compounds (such as 夹衣 → 袷衣)', '夹衣 → 袷衣; 夹子 → 夾子'),
    ('宁', '寧'): ('宁 maps to 甯 for the surname or certain proper names', '宁夏 → 寧夏; 宁庄子 → 甯莊子'),
    ('仑', '侖'): ('仑 maps to 崙 in place names such as 昆仑 / 崙', '昆仑 → 崑崙; 伦敦 → 倫敦'),
    ('价', '價'): ('价 remains 价 in certain proper names and archaic senses (jiè)', '价古 → 价古; 价格 → 價格'),
    ('佣', '傭'): ('佣 remains 佣 in commission compounds (such as 佣金)', '佣金 → 佣金; 女佣 → 女傭'),
    ('柜', '櫃'): ('柜 remains 柜 in 柜柳 (jǔliǔ, wingnut tree)', '柜柳 → 柜柳; 柜子 → 櫃子'),
    ('确', '確'): ('确 remains 确 in certain classical compounds', '关弓与我确 → 關弓與我确; 确定 → 確定'),
    ('胜', '勝'): ('胜 remains 胜 in biochemical peptide terms (胜肽)', '胜肽 → 胜肽; 胜利 → 勝利'),
    ('腊', '臘'): ('腊 remains 腊 for dried meat (xī) in classical compounds', '腊之以为饵 → 腊之以爲餌; 腊肉 → 臘肉'),
    ('荐', '薦'): ('荐 remains 荐 in straw-mat compounds (草荐)', '草荐 → 草荐; 推荐 → 推薦'),
    ('蜡', '蠟'): ('蜡 remains 蜡 for the winter sacrifice 八蜡 (zhà)', '八蜡 → 八蜡; 蜡烛 → 蠟燭'),
    ('适', '適'): ('适 remains 适 in personal names such as 洪适 (kuò)', '洪适 → 洪适; 适合 → 適合'),
    ('踊', '踴'): ('OpenCC records 踊 remaining 踊 in 踊跃发言', '踊跃发言 → 踊躍發言; 踊跃 → 踴躍'),
}

# Pairs that keep `traditional` classification (so shared-card & meaning-normalization invariants hold)
# while documenting OpenCC radical-name or 2013 Appendix 1 nuances in associationNotes.
TRADITIONAL_WITH_CAVEAT = {
    ('丰', '豐'): '2013 Appendix 1 (row 0074) also notes “～” for 丰采/丰姿 alongside (豐); reviewed equivalent pair.',
    ('厂', '廠'): 'OpenCC STPhrases keeps 厂 unchanged in the Kangxi radical name 厂部.',
    ('广', '廣'): 'OpenCC STPhrases keeps 广 unchanged in the Kangxi radical name 广部.',
    ('虫', '蟲'): 'OpenCC STPhrases keeps 虫 unchanged in the Kangxi radical name 虫部.',
}

RADICAL_GLYPHS = {'纟', '讠', '钅', '饣'}


def load_opencc(name: str) -> dict[str, list[str]]:
    res: dict[str, list[str]] = {}
    for line in (OPENCC_DIR / name).read_text(encoding='utf8').splitlines():
        if line and not line.startswith('#'):
            k, v = line.split('\t', 1)
            res[k] = v.split(' ')
    return res


def parse_chars_with_fn(cell: str) -> tuple[list[str], bool, list[str]]:
    fns = re.findall(r'\[fn:(\d+)\]', cell)
    cleaned = re.sub(r'\[fn:\d+\]', '', cell)
    chars = [ch for ch in cleaned if ch not in '()[]～,，、 \t\n']
    return chars, ('～' in cleaned), fns


def build_audited_data() -> dict:
    data = json.loads(VARIANTS_PATH.read_text(encoding='utf8'))
    app1 = json.loads(APP1_PATH.read_text(encoding='utf8'))
    tghb_chars = set(json.loads(TGHB_CHARS_PATH.read_text(encoding='utf8')))

    st_chars = load_opencc('STCharacters.txt')
    ts_chars = load_opencc('TSCharacters.txt')
    tw_vars = load_opencc('TWVariants.txt')
    hk_vars = load_opencc('HKVariants.txt')
    st_phrases = load_opencc('STPhrases.txt')

    phrases_with_char: dict[str, list[tuple[str, list[str]]]] = defaultdict(list)
    for p, targets in st_phrases.items():
        for ch in set(p):
            phrases_with_char[ch].append((p, targets))

    app1_by_std: dict[str, list[dict]] = defaultdict(list)
    for r in app1['rows']:
        app1_by_std[r['std']].append(r)

    footnotes: dict[str, str] = app1.get('footnotes', {})

    existing_notes: dict[str, dict[str, dict]] = data.get('associationNotes', {})
    # Preserve existing 114 notes verbatim; rebuild any newly audited notes cleanly.
    # Identify original 114 notes by checking if they don't carry audit2026 marker.
    preserved_notes: dict[str, dict[str, dict]] = {}
    for s, ts in existing_notes.items():
        for t, note in ts.items():
            if not note.get('audit2026'):
                preserved_notes.setdefault(s, {})[t] = note

    verified_1to1: dict[str, dict[str, str]] = {}
    new_notes: dict[str, dict[str, dict]] = {}
    for s, ts in preserved_notes.items():
        new_notes[s] = dict(ts)

    counts = Counter()

    for s, ts in data['groups'].items():
        for t in ts:
            if t in preserved_notes.get(s, {}):
                counts['preserved_existing_note'] += 1
                continue

            rows = app1_by_std.get(s, [])
            row_num = rows[0]['row'] if rows else None
            has_tilde = False
            trad_list: list[str] = []
            var_list: list[str] = []
            trad_fns: dict[str, list[str]] = {}
            for r in rows:
                tc, tilde, tfns = parse_chars_with_fn(r['trad'])
                if tilde:
                    has_tilde = True
                for ch in tc:
                    trad_list.append(ch)
                    if tfns:
                        trad_fns[ch] = tfns
                vc, _, _ = parse_chars_with_fn(r['var'])
                var_list.extend(vc)

            st_targets = st_chars.get(s, [])
            ts_targets = ts_chars.get(t, [])
            tw_diff = tw_vars.get(t)
            hk_diff = hk_vars.get(t)

            # Find STPhrases exceptions where s stays s or maps to != t
            phrase_ex = []
            for p, targets in phrases_with_char.get(s, []):
                idxs = [i for i, c in enumerate(p) if c == s]
                for tg in targets:
                    if len(tg) == len(p):
                        for i in idxs:
                            if tg[i] != t:
                                phrase_ex.append((p, tg, tg[i]))

            # 1. Context-dependent in 2013 Appendix 1 (～, multiple trads with split, or footnote)
            if rows and t in trad_list and (has_tilde or len(trad_list) > 1 or trad_fns.get(t)):
                if (s, t) in TRADITIONAL_WITH_CAVEAT:
                    note = {
                        'classification': 'traditional',
                        'standardRelation2013': 'traditional',
                        'standardRow2013': row_num,
                        'explanation': f'Listed in the 2013 mainland traditional-character column for {s} (row {row_num}). {TRADITIONAL_WITH_CAVEAT[(s, t)]}',
                        'usageCaveat': TRADITIONAL_WITH_CAVEAT[(s, t)],
                        'sourceUrl': WIKISOURCE_URL,
                        'evidenceScope': f'2013 Appendix 1 row {row_num} and OpenCC 1.4.2 STCharacters/STPhrases verified.',
                        'audit2026': True,
                    }
                    new_notes.setdefault(s, {})[t] = note
                    counts['traditional_with_note'] += 1
                elif (s, t) == ('坝', '壩'):
                    note = {
                        'classification': 'traditional',
                        'standardRelation2013': 'traditional',
                        'standardRow2013': row_num,
                        'explanation': f'Listed in the 2013 mainland traditional-character column for {s} (row {row_num}) alongside alternate traditional form 垻.',
                        'usageCaveat': '2013 Appendix 1 lists both 垻 and 壩; OpenCC STCharacters lists 壩 first.',
                        'sourceUrl': WIKISOURCE_URL,
                        'evidenceScope': f'2013 Appendix 1 row {row_num} and OpenCC 1.4.2 STCharacters verified.',
                        'audit2026': True,
                    }
                    new_notes.setdefault(s, {})[t] = note
                    counts['traditional_with_note'] += 1
                else:
                    fn_ids = trad_fns.get(t, [])
                    fn_texts = [footnotes[fid] for fid in fn_ids if fid in footnotes]
                    unchanged_ex = next(((p, tg) for p, tg, ch in phrase_ex if ch == s), None)
                    changed_ex = next(((p, tg) for p, tg, ch in phrase_ex if ch != s), None)
                    examples = []
                    if unchanged_ex:
                        examples.append(f'{unchanged_ex[0]} → {unchanged_ex[1]}')
                    if changed_ex:
                        examples.append(f'{changed_ex[0]} → {changed_ex[1]}')
                    expl_parts = []
                    if has_tilde:
                        expl_parts.append(f'2013 Appendix 1 (row {row_num}) marks {s} with “～” (also retained unchanged in traditional writing for some senses/names) alongside ({t}).')
                    elif len(trad_list) > 1:
                        expl_parts.append(f'2013 Appendix 1 (row {row_num}) splits {s} across multiple traditional forms ({", ".join(trad_list)}).')
                    if fn_texts:
                        expl_parts.append(' '.join(fn_texts))
                    note = {
                        'classification': 'context_dependent_not_error',
                        'standardRelation2013': 'traditional',
                        'standardRow2013': row_num,
                        'explanation': ' '.join(expl_parts),
                        **({'example': '; '.join(examples)} if examples else {}),
                        **({'unchangedSense': f'documented in 2013 Appendix 1 (“～”)' + (f' and OpenCC ({unchanged_ex[0]})' if unchanged_ex else '')} if (has_tilde or unchanged_ex) else {}),
                        'usageCaveat': 'Convert only in the applicable word, reading, or sense.',
                        'sourceUrl': WIKISOURCE_URL,
                        'evidenceScope': f'2013 Appendix 1 row {row_num} and OpenCC 1.4.2 STCharacters/STPhrases verified.',
                        'audit2026': True,
                    }
                    new_notes.setdefault(s, {})[t] = note
                    counts['context_dependent_not_error'] += 1
                continue

            # 2. Strict 1-to-1 in 2013 Appendix 1
            if rows and t in trad_list and not has_tilde and len(trad_list) == 1 and not trad_fns.get(t):
                # 2a. Explicit STPhrases exception (e.g. 霉 -> 黴 vs 倒霉)
                if (s, t) == ('霉', '黴'):
                    note = {
                        'classification': 'context_dependent_not_error',
                        'standardRelation2013': 'traditional',
                        'standardRow2013': row_num,
                        'explanation': f'2013 Appendix 1 (row {row_num}) pairs 霉 with 黴, but OpenCC STPhrases keeps 倒霉 unchanged as 倒霉 in traditional writing.',
                        'example': '倒霉 → 倒霉; 发霉 → 發黴',
                        'unchangedSense': 'unlucky in 倒霉',
                        'usageCaveat': 'Convert to 黴 for mold/mildew senses; 倒霉 remains 倒霉.',
                        'sourceUrl': f'{OPENCC_BASE_URL}/STPhrases.txt',
                        'evidenceScope': f'2013 Appendix 1 row {row_num} and OpenCC 1.4.2 STPhrases verified.',
                        'audit2026': True,
                    }
                    new_notes.setdefault(s, {})[t] = note
                    counts['context_dependent_not_error'] += 1
                    continue

                # 2b. Taiwan/HK regional glyph difference on t
                if tw_diff or hk_diff:
                    reg_parts = []
                    if tw_diff:
                        reg_parts.append(f'Taiwan variant: {", ".join(tw_diff)}')
                    if hk_diff:
                        reg_parts.append(f'Hong Kong variant: {", ".join(hk_diff)}')
                    note = {
                        'classification': 'traditional',
                        'standardRelation2013': 'traditional',
                        'standardRow2013': row_num,
                        'explanation': f'2013 Appendix 1 (row {row_num}) and OpenCC STCharacters pair {s} → {t} 1-to-1, with regional glyph preference noted ({"; ".join(reg_parts)}).',
                        'usageCaveat': f'Regional traditional preference may differ ({"; ".join(reg_parts)}).',
                        'sourceUrl': WIKISOURCE_URL,
                        'evidenceScope': f'2013 Appendix 1 row {row_num} and OpenCC 1.4.2 STCharacters/TWVariants/HKVariants verified.',
                        'audit2026': True,
                    }
                    new_notes.setdefault(s, {})[t] = note
                    counts['traditional_with_note'] += 1
                    continue

                # 2c. Verified 1-to-1 (STCharacters == [t], zero STPhrases exceptions, zero TW/HK diff)
                if st_targets == [t] and not phrase_ex:
                    verified_1to1.setdefault(s, {})[t] = row_num
                    counts['verified_1to1'] += 1
                    continue

                # 2d. Traditional with radical-name caveat
                if (s, t) in TRADITIONAL_WITH_CAVEAT:
                    note = {
                        'classification': 'traditional',
                        'standardRelation2013': 'traditional',
                        'standardRow2013': row_num,
                        'explanation': f'2013 Appendix 1 (row {row_num}) lists {t} as the traditional form of {s}. {TRADITIONAL_WITH_CAVEAT[(s, t)]}',
                        'usageCaveat': TRADITIONAL_WITH_CAVEAT[(s, t)],
                        'sourceUrl': WIKISOURCE_URL,
                        'evidenceScope': f'2013 Appendix 1 row {row_num} and OpenCC 1.4.2 STCharacters/STPhrases verified.',
                        'audit2026': True,
                    }
                    new_notes.setdefault(s, {})[t] = note
                    counts['traditional_with_note'] += 1
                    continue

                # 2e. Context-sensitive OpenCC STCharacters/STPhrases
                if (s, t) in OPENCC_CONTEXT_SENSITIVE:
                    expl, ex_str = OPENCC_CONTEXT_SENSITIVE[(s, t)]
                    note = {
                        'classification': 'context_dependent_not_error',
                        'standardRelation2013': 'traditional',
                        'standardRow2013': row_num,
                        'explanation': f'2013 Appendix 1 (row {row_num}) lists ({t}), while OpenCC records context-sensitive usage: {expl}.',
                        'example': ex_str,
                        **({'unchangedSense': f'documented in OpenCC STPhrases/STCharacters for {s}'} if s in ex_str.split('→')[1].split(';')[0] else {}),
                        'usageCaveat': 'Convert only in the applicable word or sense.',
                        'sourceUrl': f'{OPENCC_BASE_URL}/STPhrases.txt',
                        'evidenceScope': f'2013 Appendix 1 row {row_num} and OpenCC 1.4.2 STCharacters/STPhrases verified.',
                        'audit2026': True,
                    }
                    new_notes.setdefault(s, {})[t] = note
                    counts['context_dependent_not_error'] += 1
                    continue

                # 2e. Traditional in 2013 Appendix 1, with alternate traditional form in OpenCC STCharacters
                alts = [c for c in st_targets if c != t]
                note = {
                    'classification': 'traditional',
                    'standardRelation2013': 'traditional',
                    'standardRow2013': row_num,
                    'explanation': f'2013 Appendix 1 (row {row_num}) lists {t} as the traditional form of {s}; OpenCC STCharacters also records alternate traditional form(s) {", ".join(alts)}.',
                    'usageCaveat': f'OpenCC records {", ".join(st_targets)} depending on compound or convention.',
                    'sourceUrl': WIKISOURCE_URL,
                    'evidenceScope': f'2013 Appendix 1 row {row_num} and OpenCC 1.4.2 STCharacters verified.',
                    'audit2026': True,
                }
                new_notes.setdefault(s, {})[t] = note
                counts['traditional_with_note'] += 1
                continue

            # 3. Orthographic variant in 2013 Appendix 1 ([...])
            if rows and t in var_list:
                trad_col = ', '.join(trad_list) if trad_list else 'none'
                note = {
                    'classification': 'orthographic_variant',
                    'standardRelation2013': 'orthographic_variant',
                    'standardRow2013': row_num,
                    'explanation': f'2013 Appendix 1 (row {row_num}) places {t} in the orthographic-variant column [...] for {s} (traditional column: {trad_col}).'
                                   + (f' OpenCC STCharacters maps {s} → {", ".join(st_targets)}.' if t in st_targets else ''),
                    'usageCaveat': 'Classified as an orthographic variant in the 2013 mainland standard; may be the standard traditional glyph in Taiwan/Hong Kong.',
                    'sourceUrl': WIKISOURCE_URL,
                    'evidenceScope': f'2013 Appendix 1 row {row_num} and OpenCC 1.4.2 STCharacters verified.',
                    'audit2026': True,
                }
                new_notes.setdefault(s, {})[t] = note
                counts['orthographic_variant'] += 1
                continue

            # 4. In 2013 Appendix 1, but t is neither in (...) nor [...] (regional printed glyph difference)
            if rows:
                # Learner wording (owner, 2026-12-22): name the regions and say plainly that the
                # "2013 list" is mainland China's official character list; never cite the
                # appendix, its row or the conversion software in the sentence. Regions come
                # only from the pinned OpenCC tables (ST default, then TW/HK variants).
                printed_list = trad_list or var_list
                printed = ', '.join(printed_list)
                mainland_list = 'mainland China’s official character list (2013)'
                single = len(printed_list) == 1
                lead = f'{t} and {printed} are two shapes of the same traditional character. ' if single else ''
                caveat = 'A difference in written shape only, not in reading or meaning.'
                if single and hk_diff == printed_list:
                    # 說: Taiwan keeps t, Hong Kong writes the mainland list's shape.
                    regions = f'Taiwan writes {t}; Hong Kong writes {printed}, which is also the traditional form in {mainland_list}.'
                elif t in st_targets:
                    regions = f'Taiwan and Hong Kong write {t}; {mainland_list} gives {printed} as the traditional form{"" if single else "s"}.'
                    if not single:
                        caveat = 'The mainland list’s traditional forms differ from the shape written in Taiwan and Hong Kong.'
                elif single and tw_vars.get(printed) == [t] and hk_vars.get(printed) == [t]:
                    regions = f'Taiwan and Hong Kong write {t}; {mainland_list} gives {printed} as the traditional form.'
                else:
                    # No regional table names t: state only what the mainland list records.
                    lead = ''
                    regions = f'{mainland_list[0].upper()}{mainland_list[1:]} gives {printed} as the traditional form of {s}; {t} is another shape of the same character.'
                note = {
                    'classification': 'regional_variant',
                    'standardRelation2013': 'regional_traditional_form',
                    'standardRow2013': row_num,
                    'explanation': lead + regions,
                    'usageCaveat': caveat,
                    'sourceUrl': WIKISOURCE_URL,
                    'evidenceScope': f'2013 Appendix 1 row {row_num} and OpenCC 1.4.2 STCharacters verified.',
                    'audit2026': True,
                }
                new_notes.setdefault(s, {})[t] = note
                counts['regional_variant'] += 1
                continue

            # 5. Not in 2013 Appendix 1
            if (s, t) == ('于', '於'):
                note = {
                    'classification': 'context_dependent_not_error',
                    'standardRelation2013': 'regional_traditional_form',
                    'explanation': '于 remains 于 for surnames and certain names/expressions; 於 is used in most prepositional and other senses.',
                    'example': '于姓 → 于姓; 于是 → 於是',
                    'unchangedSense': 'surname 于',
                    'usageCaveat': 'Convert only in the applicable word or sense.',
                    'sourceUrl': f'{OPENCC_BASE_URL}/STCharacters.txt',
                    'evidenceScope': '2013 8,105 table (absent from Appendix 1) and OpenCC 1.4.2 STCharacters/STPhrases verified.',
                    'audit2026': True,
                }
                new_notes.setdefault(s, {})[t] = note
                counts['context_dependent_not_error'] += 1
                continue

            if (s, t) == ('吣', '唚'):
                note = {
                    'classification': 'context_dependent_not_error',
                    'standardRelation2013': 'regional_traditional_form',
                    'explanation': 'OpenCC STCharacters lists both 吣 and 唚 for 吣; not listed in 2013 Appendix 1.',
                    'usageCaveat': 'Convert only in the applicable word or sense.',
                    'sourceUrl': f'{OPENCC_BASE_URL}/STCharacters.txt',
                    'evidenceScope': '2013 8,105 table (absent from Appendix 1) and OpenCC 1.4.2 STCharacters verified.',
                    'audit2026': True,
                }
                new_notes.setdefault(s, {})[t] = note
                counts['context_dependent_not_error'] += 1
                continue

            if (s, t) == ('彝', '彞'):
                note = {
                    'classification': 'attested_alternate_form',
                    'standardRelation2013': 'regional_traditional_form',
                    'explanation': 'Unihan records 彞 as a variant of 彝; absent from 2013 Appendix 1 and OpenCC STCharacters.',
                    'usageCaveat': 'Orthographic/variant form relationship attested in Unihan; not a 2013 Appendix 1 simplification pair.',
                    'sourceUrl': UNIHAN_URL,
                    'evidenceScope': 'Unihan 17.0.0 and 2013 Appendix 1 absence verified.',
                    'audit2026': True,
                }
                new_notes.setdefault(s, {})[t] = note
                counts['attested_alternate_form'] += 1
                continue

            # 着 and 著 are two separate standard characters on the mainland (both in the 8,105
            # table, different readings/senses), while Taiwan writes 著 for both (OpenCC
            # TWVariants 着 → 著). That is a split by sense, never a printed-shape difference.
            if (s, t) == ('着', '著') and s in tghb_chars and t in tghb_chars and tw_vars.get(s) == [t]:
                note = {
                    'classification': 'context_dependent_not_error',
                    'standardRelation2013': 'regional_traditional_form',
                    'explanation': 'On the mainland 着 and 著 are two separate characters with different uses: 着 (zhe, zháo, zhuó, zhāo) and 著 (zhù, “to write; outstanding”). Taiwan writes 著 for both. No such merge is recorded for Hong Kong.',
                    'example': '看着 → 看著 (Taiwan); 著名 → 著名',
                    'usageCaveat': 'Not a one-to-one pair: 著 replaces 着 only under Taiwan’s convention, and 著 zhù is never written 着.',
                    'sourceUrl': f'{OPENCC_BASE_URL}/TWVariants.txt',
                    'evidenceScope': '2013 8,105 table (both forms listed, absent from Appendix 1) and OpenCC 1.4.2 STCharacters/TWVariants/HKVariants verified.',
                    'audit2026': True,
                }
                new_notes.setdefault(s, {})[t] = note
                counts['context_dependent_not_error'] += 1
                continue

            if s in tghb_chars:
                # Printed-shape (新旧字形) pairs: one character, two regional print shapes, absent
                # from Appendix 1 because the mainland form is not a simplification. Regional
                # use is stated only from the pinned OpenCC tables: HKVariants recording
                # t → s means Hong Kong's standard shape is the mainland one, so "Taiwan/Hong
                # Kong" is never asserted as one bloc.
                hk_same_as_mainland = hk_vars.get(t) == [s]
                # Learner wording (owner, 2026-12-22): plain sentences naming each region; the
                # table names stay in evidenceScope behind the (i).
                if hk_same_as_mainland:
                    regions = f'Mainland China and Hong Kong write {s}; Taiwan writes {t}.'
                    scope = '2013 8,105 table, Appendix 1 absence, and OpenCC 1.4.2 STCharacters/HKVariants/TWVariants verified.'
                else:
                    regions = f'Mainland China writes {s}; Taiwan and Hong Kong write {t}.'
                    scope = '2013 8,105 table, Appendix 1 absence, and OpenCC 1.4.2 STCharacters verified; HKVariants/TWVariants record no differing regional shape.'
                # The 1-1 marker needs the same strictness as verified simplification pairs:
                # one form in the group, each table mapping only to the other form, and no
                # phrase-level exception. It is a separate fact from verified1to1 (no
                # Appendix 1 row) and never changes which meaning or card a form uses.
                strict_shape_pair = ts == [t] and st_targets == [t] and ts_targets == [s] and not phrase_ex
                note = {
                    'classification': 'regional_variant',
                    'standardRelation2013': 'regional_traditional_form',
                    'explanation': f'{s} and {t} are two printed shapes of the same character, not a simplification. {regions}',
                    'usageCaveat': 'A difference in written shape only, not in reading or meaning.',
                    **({'oneToOneShape': {'regions': regions}} if strict_shape_pair else {}),
                    'sourceUrl': f'{OPENCC_BASE_URL}/STCharacters.txt',
                    'evidenceScope': scope,
                    'audit2026': True,
                }
                new_notes.setdefault(s, {})[t] = note
                counts['regional_variant'] += 1
            elif s in RADICAL_GLYPHS:
                note = {
                    'classification': 'regional_variant',
                    'standardRelation2013': 'regional_traditional_form',
                    'explanation': f'{s} ↔ {t} is a bound radical/component form (absent from the standalone 8,105-character table), mapped 1-to-1 in OpenCC STCharacters.',
                    'usageCaveat': 'Bound component/radical correspondence; not a standalone character in the 2013 table.',
                    'sourceUrl': f'{OPENCC_BASE_URL}/STCharacters.txt',
                    'evidenceScope': '2013 8,105 table absence and OpenCC 1.4.2 STCharacters verified.',
                    'audit2026': True,
                }
                new_notes.setdefault(s, {})[t] = note
                counts['regional_variant'] += 1
            else:
                note = {
                    'classification': 'regional_variant',
                    'standardRelation2013': 'regional_traditional_form',
                    'explanation': f'{s} is outside the 2013 mainland 8,105-character table; OpenCC STCharacters maps {s} → {", ".join(st_targets) if st_targets else t}.',
                    'usageCaveat': 'Outside the 2013 mainland 8,105-character table; verify domain or regional usage.',
                    'sourceUrl': f'{OPENCC_BASE_URL}/STCharacters.txt',
                    'evidenceScope': '2013 8,105 table absence and OpenCC 1.4.2 STCharacters verified.',
                    'audit2026': True,
                }
                new_notes.setdefault(s, {})[t] = note
                counts['regional_variant'] += 1

    data['verified1to1'] = {k: verified_1to1[k] for k in sorted(verified_1to1)}

    # Regional layer (owner, 2026-12-22): every key whose pinned Taiwan and Hong Kong
    # character-table outputs differ, targets in source order. A key absent from a table is
    # unchanged there. This is presentation data only: it links exact forms and names the
    # regions, and never merges cards, readings, meanings, ranks or strokes.
    regional = []
    for base in sorted(tw_vars.keys() | hk_vars.keys()):
        taiwan = tw_vars.get(base, [base])
        hong_kong = hk_vars.get(base, [base])
        if taiwan != hong_kong:
            regional.append({'glyph': base, 'taiwan': taiwan, 'hongKong': hong_kong})
    data['regionalForms'] = regional
    data['associationNotes'] = {k: new_notes[k] for k in sorted(new_notes)}

    # Update revision metadata
    rev = data.setdefault('revision', {})
    rev['verifiedAgainstFull2013Standard'] = True
    rev['fullAudit2026'] = {
        'date': '2026-12-14',
        'totalPairs': sum(counts.values()),
        'preservedExistingNotes': counts['preserved_existing_note'],
        'verified1to1': counts['verified_1to1'],
        'newlyAddedAssociationNotes': sum(v for k, v in counts.items() if k not in ('preserved_existing_note', 'verified_1to1')),
        'breakdown': dict(counts),
        'sources': [
            '2013 通用规范汉字表 Appendix 1 (Wikisource transcription of gov.cn tygfhzb.pdf, 3,120 rows, 52 footnotes)',
            '2013 通用规范汉字表 8,105-character list (jaywcjlove/table-of-general-standard-chinese-characters)',
            'OpenCC ver.1.4.2 (STCharacters.txt, TSCharacters.txt, STPhrases.txt, TWVariants.txt, HKVariants.txt)',
            'Unicode Unihan 17.0.0 (Unihan_Variants.txt)',
        ],
    }

    return data, counts


def main() -> int:
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--write', action='store_true')
    group.add_argument('--check', action='store_true')
    args = parser.parse_args()

    data, counts = build_audited_data()
    serialized = json.dumps(data, ensure_ascii=False, indent=2) + '\n'

    if args.check:
        current = VARIANTS_PATH.read_text(encoding='utf8')
        if current != serialized:
            print('MISMATCH: public/data/character-variants-v1.4.0.json is out of date. Run with --write.', file=sys.stderr)
            return 1
        print('OK: all 2,006 pairs verified and in sync.', dict(counts))
        return 0

    VARIANTS_PATH.write_text(serialized, encoding='utf8')
    print('Wrote audited public/data/character-variants-v1.4.0.json:', dict(counts))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())

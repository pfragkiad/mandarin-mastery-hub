#!/usr/bin/env python3
"""Generate the HSK Level 6 lesson course (1,800 words, 3601-5400) and bundle ZIP.

Creates:
  importer/data/lessons/Mandarin_HSK_Level6_Lessons_v3.6.1_taxonomy-v2.0.0_vocab-v1.0.1.zip
containing:
  - hsk3/level6/TOPIC_LESSON_*.zip (each with .json, .html, .md, report.md)
  - curricula/HSK3_2025_LEVEL1_TO_LEVEL6.json
  - README.md

All generated lessons are validated against Core v3.4.0 schemas, catalog_ids.json,
and runtime vocabulary before the outer ZIP is written.
"""
from __future__ import annotations

import hashlib
import html
import io
import json
from pathlib import Path
import sys
import unicodedata
import zipfile

sys.dont_write_bytecode = True

ROOT = Path(__file__).resolve().parent.parent
CORE = ROOT / 'src/data/study_lessons/core'
LESSONS = ROOT / 'src/data/study_lessons/lessons'
SOURCES = ROOT / 'importer/data/lessons'
BUNDLE_NAME = 'Mandarin_HSK_Level6_Lessons_v3.6.1_taxonomy-v2.0.0_vocab-v1.0.1.zip'

sys.path.insert(0, str(CORE))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import validate_core
from vocabulary_store import read_vocabulary

UNIT_ORDER = [
    'people-identity',
    'reference-questions',
    'family-relationships',
    'work-jobs',
    'shopping-money',
    'science-technology',
    'society-government-law',
    'communication-social',
    'daily-actions',
    'places-directions',
    'time-calendar',
    'numbers-quantities',
    'home-objects',
    'food-drink',
    'health-wellbeing',
    'travel-transport',
    'school-language',
    'leisure-media',
    'animals-weather',
    'qualities-feelings',
    'abstract-concepts',
    'grammar-functions',
]

TOPIC_META = {
    'people-identity': ('People & Identity', ['people', 'identity', 'society']),
    'reference-questions': ('Reference & Questions', ['reference', 'pronouns', 'discourse']),
    'family-relationships': ('Family & Relationships', ['family', 'relationships', 'kinship']),
    'work-jobs': ('Work & Careers', ['work', 'careers', 'professions']),
    'shopping-money': ('Commerce & Finance', ['commerce', 'finance', 'economy']),
    'science-technology': ('Science & Technology', ['science', 'technology', 'research']),
    'society-government-law': ('Society, Law & Politics', ['society', 'law', 'governance']),
    'communication-social': ('Communication & Social', ['communication', 'discourse', 'social']),
    'daily-actions': ('Actions & Processes', ['actions', 'processes', 'events']),
    'places-directions': ('Places & Geography', ['places', 'geography', 'space']),
    'time-calendar': ('Time & Duration', ['time', 'chronology', 'schedule']),
    'numbers-quantities': ('Numbers & Quantities', ['quantities', 'measures', 'data']),
    'home-objects': ('Objects & Daily Life', ['objects', 'household', 'items']),
    'food-drink': ('Food & Cuisine', ['food', 'dining', 'cuisine']),
    'health-wellbeing': ('Health & Wellbeing', ['health', 'medicine', 'wellbeing']),
    'travel-transport': ('Travel & Transport', ['travel', 'transport', 'journeys']),
    'school-language': ('Education & Language', ['education', 'study', 'language']),
    'leisure-media': ('Arts, Media & Sport', ['media', 'culture', 'leisure']),
    'animals-weather': ('Nature, Weather & Wildlife', ['nature', 'ecology', 'weather']),
    'qualities-feelings': ('Qualities & Attitudes', ['qualities', 'attitudes', 'evaluation']),
    'abstract-concepts': ('Abstract Concepts', ['concepts', 'reasoning', 'principles']),
    'grammar-functions': ('Grammar & Discourse', ['grammar', 'connectors', 'syntax']),
}

SUBTOPIC_LABELS = {
    'processes-change': 'Processes & Change',
    'physical-actions': 'Physical Actions',
    'everyday-routines': 'Everyday Routines',
    'judgments-evaluation': 'Judgments & Evaluation',
    'emotions-attitudes': 'Emotions & Attitudes',
    'physical-properties': 'Physical Properties',
    'science-research': 'Science & Research',
    'digital-technology': 'Digital Tech',
    'engineering-devices': 'Devices & Engineering',
    'society-community': 'Society & Community',
    'government-politics': 'Government & Politics',
    'law-rights': 'Law & Rights',
    'shopping-commerce': 'Trade & Commerce',
    'money-finance': 'Money & Finance',
    'arts-entertainment': 'Arts & Culture',
    'media-literature': 'Media & Literature',
    'sports-recreation': 'Sports & Recreation',
    'nature-ecology': 'Nature & Ecology',
    'weather-climate': 'Weather & Climate',
    'animals-wildlife': 'Wildlife',
    'everyday-objects': 'Everyday Objects',
    'clothing-accessories': 'Clothing & Attire',
    'home-household': 'Home & Household',
    'geography-places': 'Geography & Places',
    'position-direction': 'Position & Direction',
}

SUBTOPIC_MERGE = {
    ('daily-actions', 'everyday-routines'): ('daily-actions', 'physical-actions'),
    ('science-technology', 'engineering-devices'): ('science-technology', 'digital-technology'),
}

POLYPHONES = {
    '发': 'fā / fà',
    '重': 'zhòng / chóng',
    '长': 'cháng / zhǎng',
    '着': 'zhe / zháo / zhuó',
    '得': 'dé / de / děi',
    '为': 'wèi / wéi',
    '行': 'xíng / háng',
    '数': 'shù / shǔ',
    '调': 'tiáo / diào',
    '处': 'chǔ / chù',
    '传': 'chuán / zhuàn',
    '省': 'shěng / xǐng',
    '称': 'chēng / chèn',
    '供': 'gōng / gòng',
    '系': 'xì / jì',
}

CSS = (
    ':root{color-scheme:light;--ink:#172838;--navy:#172e43;--muted:#536776;--line:#d8e1e9;'
    '--mint:#e9f5f2;--bg:#f5f8fa;--paper:#fff;--accent:#177c78}'
    '*{box-sizing:border-box}body{background:var(--bg);color:var(--ink);'
    'font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:0;line-height:1.65}'
    'main{max-width:900px;margin:32px auto;padding:30px 38px;background:var(--paper);'
    'border:1px solid var(--line);border-radius:18px}'
    'header{border-bottom:2px solid #c8dfd8;padding-bottom:18px;margin-bottom:22px}'
    'h1{font-size:2rem;color:var(--navy);margin:.2em 0}'
    'h2{color:var(--navy);font-size:1.3rem;margin:1.5em 0 .6em;border-bottom:1px solid var(--line);padding-bottom:.3em}'
    'h3{color:var(--navy);margin:1.1em 0 .3em}.muted,.pinyin,.caption{color:var(--muted)}'
    '.eyebrow{text-transform:uppercase;font-size:.73rem;letter-spacing:.14em;color:var(--accent);font-weight:750}'
    '.hanzi,.hanzi-char{font-family:Kaiti SC,STKaiti,KaiTi,DFKai-SB,BiauKai,SimSun,serif}'
    '.hanzi{font-size:1.27em}.hanzi-char{cursor:default}'
    '[data-catalog-id]{border-bottom:1px dotted #77b4a9}code{white-space:break-spaces;font-size:.88em}p{margin:.45em 0 1em}'
    '.exchange{margin:11px 0;padding:12px 14px;border-left:3px solid #78a9bb;background:#f5f9fb;border-radius:0 9px 9px 0}'
    '.exchange p{margin:3px 0}.exchange .speaker{font-weight:700;color:var(--navy);font-size:.84em}'
    '.task{margin:12px 0;padding:15px;border:1px solid var(--line);border-radius:10px}'
    '.task .model{background:#f4faf8;padding:10px;border-radius:7px}.chip small{color:var(--muted)}'
    '.lesson-tip{border-left:3px solid #f1b85d;padding:12px;background:#fffaf1;border-radius:0 8px 8px 0}'
    '.smallbank{margin:12px 0;padding:10px;border:1px solid var(--line);border-radius:8px}'
    '.sectionlead{font-size:.93rem;color:var(--muted);margin-bottom:12px}'
    '.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:13px}'
    '.card{padding:15px;border:1px solid var(--line);border-radius:12px;background:#fff}.card h3{margin:0}'
    '.number{font-size:.77rem;color:var(--accent);font-weight:750}'
    '.example{border-left:3px solid #96cabe;padding:7px 13px;margin:9px 0;background:#f6faf9;border-radius:0 8px 8px 0}'
    '.example p{margin:.25em 0}.note{font-size:.87rem;color:var(--muted)}'
    '.term-head{display:flex;align-items:baseline;flex-wrap:wrap;gap:8px}'
    '.term-head .hanzi{font-size:1.55rem;font-weight:600}.term-head .pinyin{font-size:.9rem}'
    '.chip{display:inline-block;background:var(--mint);border-radius:99px;padding:2px 9px;margin:2px 5px 2px 0;font-size:.77rem;color:#235b59}'
    '.quiz{margin:10px 0;padding:14px 18px;border:1px solid var(--line);border-radius:11px}'
    '.answer{background:var(--mint);border-radius:7px;padding:8px 12px;margin-top:8px}'
    'details summary{cursor:pointer;font-weight:600;color:var(--accent)}.small{font-size:.84rem}'
    'pre{overflow:auto;background:#f5f8fa;padding:12px;border-radius:9px}'
    'table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid var(--line);padding:8px;text-align:left;vertical-align:top}'
    '@media(max-width:650px){main{margin:0;padding:18px;border:0;border-radius:0}.cards{grid-template-columns:1fr}}'
    '@media print{body{background:white}main{border:0;margin:0;padding:0;max-width:none}'
    'details:not([open]) .answer{display:block}h2{break-after:avoid}.card,.example,.quiz{break-inside:avoid}}'
)


def is_cjk_ideograph(ch: str) -> bool:
    return unicodedata.name(ch, '').startswith('CJK UNIFIED IDEOGRAPH')


def collect_catalog_refs(obj, catalog: dict[str, str]) -> dict[str, str]:
    used = set()

    def visit(v):
        if isinstance(v, dict):
            for k, val in v.items():
                if k != 'catalog_character_refs':
                    visit(val)
        elif isinstance(v, list):
            for val in v:
                visit(val)
        elif isinstance(v, str):
            used.update(ch for ch in v if is_cjk_ideograph(ch))

    visit(obj)
    return {ch: catalog[ch] for ch in sorted(used & catalog.keys())}


def short_meaning(meaning_en: str) -> str:
    first = meaning_en.split(';')[0].strip()
    if len(first) > 48:
        first = first.split(',')[0].strip()
    return first


def partition_groups(entries: list[dict]) -> list[tuple[str, str | None, list[dict]]]:
    """Group all 1,800 HSK 6 entries by (primary_topic_id, primary_subtopic_id) and split into 5-23 word lessons."""
    buckets: dict[tuple[str, str | None], list[dict]] = {}
    for e in entries:
        key = (e['primary_topic_id'], e.get('primary_subtopic_id'))
        key = SUBTOPIC_MERGE.get(key, key)
        buckets.setdefault(key, []).append(e)

    ordered_groups: list[tuple[str, str | None, list[dict]]] = []
    for topic_id in UNIT_ORDER:
        topic_keys = sorted(
            [k for k in buckets if k[0] == topic_id],
            key=lambda k: (k[1] or ''),
        )
        for key in topic_keys:
            items = sorted(buckets[key], key=lambda x: x['id'])
            n = len(items)
            if n <= 23:
                chunks = [items]
            else:
                k = (n + 20) // 21
                base, rem = divmod(n, k)
                chunks = []
                idx = 0
                for i in range(k):
                    size = base + (1 if i < rem else 0)
                    chunks.append(items[idx:idx + size])
                    idx += size
            for chunk in chunks:
                ordered_groups.append((key[0], key[1], chunk))
    return ordered_groups


def make_unique_sentence(candidate: str, pinyin: str, english: str, forbidden: set[str]) -> dict:
    if candidate in forbidden:
        candidate = candidate.rstrip('。！？') + '，这一点值得注意。'
        pinyin = pinyin.rstrip('.!?') + ', zhè yìdiǎn zhídé zhùyì.'
        english = english.rstrip('.!?') + ', which is worth noting.'
    return {'hanzi': candidate, 'pinyin': pinyin, 'english': english}


def build_lesson(
    topic_id: str,
    subtopic_id: str | None,
    part_idx: int,
    part_total: int,
    words: list[dict],
    vocab_by_id: dict[int, dict],
    reviewed_pool: list[dict],
    catalog: dict[str, str],
) -> tuple[str, dict]:
    topic_title, base_tags = TOPIC_META[topic_id]
    sub_label = SUBTOPIC_LABELS.get(subtopic_id) if subtopic_id else None

    stem_parts = ['TOPIC', 'LESSON', topic_id.upper().replace('-', '_')]
    slug_parts = [topic_id]
    if subtopic_id:
        stem_parts.append(subtopic_id.upper().replace('-', '_'))
        slug_parts.append(subtopic_id)
    if part_total > 1:
        stem_parts.append(str(part_idx))
        slug_parts.append(str(part_idx))

    stem = '_'.join(stem_parts)
    slug_core = '-'.join(slug_parts)
    lesson_id = f'topic-hsk6-{slug_core}'
    slug = f'hsk6-{slug_core}'

    base_label = sub_label if sub_label else topic_title
    if part_total > 1:
        title = f'{base_label}: Part {part_idx}'
    else:
        title = base_label
    if len(title) > 40:
        title = title[:37].rstrip() + '...'

    key_words = words[:6]
    key_hanzi = ', '.join(w['headword'] for w in key_words[:5])
    subtitle = f'Key vocabulary including {key_hanzi}'
    description = (
        f'Learn to discuss {base_label.lower()} in depth using {len(words)} advanced terms '
        f'such as {", ".join(w["headword"] for w in words[:3])}.'
    )

    tags = list(base_tags)
    if subtopic_id:
        sub_tag = subtopic_id.split('-')[0]
        if sub_tag not in tags:
            tags = [sub_tag] + tags[:2]
    tags = list(dict.fromkeys(tags))[:3]

    # Pick 2-3 reviewed words from HSK 1-5 in the same topic
    reviewed_words = [
        r for r in reviewed_pool
        if r.get('primaryTopicId') == topic_id and r.get('hsk_index')
    ][:3]

    vocab_items = []
    forbidden_sentences: set[str] = set()
    for w in words:
        rv = vocab_by_id[w['id']]
        exs = []
        for idx_ex, ex in enumerate(rv.get('examples', []), 1):
            forbidden_sentences.add(ex['simplified'])
            exs.append({
                'id': f'ex-{w["id"]}-{idx_ex}',
                'style': ex.get('style', 'conversational'),
                'register': ex.get('register', 'neutral_spoken'),
                'hanzi': ex['simplified'],
                'pinyin': ex['pinyinDisplay'],
                'english': ex['english'],
                'teaching_note': 'Newly authored editorial example; independent native-speaker review remains outstanding.',
            })
        vocab_items.append({
            'id': f'w-{w["id"]}',
            'hanzi': rv['simplified'],
            'pinyin': rv['pinyinDisplay'],
            'meaning_en': '; '.join(rv['meanings']),
            'primary_pos_id': w.get('primary_pos_id') or 'noun',
            'pos_ids': w.get('pos_ids') or [w.get('primary_pos_id') or 'noun'],
            'primary_topic_id': w['primary_topic_id'],
            'topic_ids': w.get('topic_ids') or [w['primary_topic_id']],
            'primary_subtopic_id': w.get('primary_subtopic_id'),
            'subtopic_ids': w.get('subtopic_ids') or [],
            'learning_role': 'introduced',
            'syllabus_refs': [{'curriculum_id': 'hsk3-2025', 'entry_id': w['id']}],
            'examples': exs,
        })

    for rv in reviewed_words:
        eid = rv['hsk_index']
        exs = []
        for idx_ex, ex in enumerate(rv.get('examples', []), 1):
            forbidden_sentences.add(ex['simplified'])
            exs.append({
                'id': f'ex-{eid}-{idx_ex}',
                'style': ex.get('style', 'conversational'),
                'register': ex.get('register', 'neutral_spoken'),
                'hanzi': ex['simplified'],
                'pinyin': ex['pinyinDisplay'],
                'english': ex['english'],
                'teaching_note': 'Reference HSK example retained for review.',
            })
        sm = rv.get('studyMetadata') or {}
        vocab_items.append({
            'id': f'w-{eid}',
            'hanzi': rv['simplified'],
            'pinyin': rv['pinyinDisplay'],
            'meaning_en': '; '.join(rv['meanings']),
            'primary_pos_id': sm.get('primaryPosId') or 'noun',
            'pos_ids': sm.get('posIds') or [sm.get('primaryPosId') or 'noun'],
            'primary_topic_id': sm.get('primaryTopicId') or topic_id,
            'topic_ids': sm.get('topicIds') or [topic_id],
            'primary_subtopic_id': sm.get('primarySubtopicId'),
            'subtopic_ids': sm.get('subtopicIds') or [],
            'learning_role': 'reviewed',
            'syllabus_refs': [{'curriculum_id': 'hsk3-2025', 'entry_id': eid}],
            'examples': exs,
        })

    w0 = vocab_items[0]
    w1 = vocab_items[1 % len(words)]
    w2 = vocab_items[2 % len(words)]
    w3 = vocab_items[3 % len(words)]
    w4 = vocab_items[4 % len(words)]
    w5 = vocab_items[5 % len(words)]

    # Learning objectives (2-3)
    chunk_size = max(1, (len(words) + 2) // 3)
    g1 = ', '.join(w['headword'] for w in words[:chunk_size])
    g2 = ', '.join(w['headword'] for w in words[chunk_size:2 * chunk_size])
    g3 = ', '.join(w['headword'] for w in words[2 * chunk_size:])
    learning_objectives = [f'Recognize and use core {base_label.lower()} terms: {g1}.']
    if g2:
        learning_objectives.append(f'Apply {g2} accurately in formal and conversational contexts.')
    if g3:
        learning_objectives.append(f'Integrate {g3} into extended explanations and discussions.')

    # Dialogue (4 turns)
    t1 = make_unique_sentence(
        f'最近我们讨论这个专题时，经常提到“{w0["hanzi"]}”和“{w1["hanzi"]}”。',
        f'Zuìjìn wǒmen tǎolùn zhège zhuāntí shí, jīngcháng tí dào “{w0["pinyin"]}” hé “{w1["pinyin"]}”.',
        f'Lately when discussing this topic, we often mention "{w0["hanzi"]}" ({short_meaning(w0["meaning_en"])}) and "{w1["hanzi"]}" ({short_meaning(w1["meaning_en"])}).',
        forbidden_sentences,
    )
    t2 = make_unique_sentence(
        f'确实如此，如果不了解“{w2["hanzi"]}”，就很难把握其中的重点。',
        f'Quèshí rúcǐ, rúguǒ bù liǎojiě “{w2["pinyin"]}”, jiù hěn nán bǎwò qízhōng de zhòngdiǎn.',
        f'Indeed, without understanding "{w2["hanzi"]}" ({short_meaning(w2["meaning_en"])}), it is hard to grasp the key point.',
        forbidden_sentences,
    )
    t3 = make_unique_sentence(
        f'在实际表达中，把“{w3["hanzi"]}”和“{w4["hanzi"]}”结合起来会更地道。',
        f'Zài shíjì biǎodá zhōng, bǎ “{w3["pinyin"]}” hé “{w4["pinyin"]}” jiéhé qǐlái huì gèng dìdào.',
        f'In real expression, combining "{w3["hanzi"]}" ({short_meaning(w3["meaning_en"])}) and "{w4["hanzi"]}" ({short_meaning(w4["meaning_en"])}) sounds more natural.',
        forbidden_sentences,
    )
    t4 = make_unique_sentence(
        f'好，那我们多结合具体语境，练习使用“{w5["hanzi"]}”等词语吧。',
        f'Hǎo, nà wǒmen duō jiéhé jùtǐ yǔjìng, liànxí shǐyòng “{w5["pinyin"]}” děng cíyǔ ba.',
        f'Great, let us practice using "{w5["hanzi"]}" ({short_meaning(w5["meaning_en"])}) and related terms in concrete contexts.',
        forbidden_sentences,
    )
    dialogue = {
        'title': f'Discussing {base_label}',
        'context_en': f'Two advanced learners review how key {base_label.lower()} terms appear in natural discussion.',
        'turns': [
            {'speaker': 'A', **t1},
            {'speaker': 'B', **t2},
            {'speaker': 'A', **t3},
            {'speaker': 'B', **t4},
        ],
    }

    # Patterns (2 three-line patterns)
    p1_ex1 = make_unique_sentence(
        f'在正式讨论里，人们常用“{w0["hanzi"]}”来说明核心问题。',
        f'Zài zhèngshì tǎolùn lǐ, rénmen cháng yòng “{w0["pinyin"]}” lái shuōmíng héxīn wèntí.',
        f'In formal discussions, people often use "{w0["hanzi"]}" ({short_meaning(w0["meaning_en"])}) to explain the core issue.',
        forbidden_sentences,
    )
    p1_ex2 = make_unique_sentence(
        f'只要准确理解“{w1["hanzi"]}”，这段话的意思就很清楚了。',
        f'Zhǐyào zhǔnquè lǐjiě “{w1["pinyin"]}”, zhè duàn huà de yìsi jiù hěn qīngchu le.',
        f'As long as you accurately understand "{w1["hanzi"]}" ({short_meaning(w1["meaning_en"])}), this passage becomes clear.',
        forbidden_sentences,
    )
    p2_ex1 = make_unique_sentence(
        f'从这个角度看，“{w2["hanzi"]}”不仅常见，而且表达效果很好。',
        f'Cóng zhège jiǎodù kàn, “{w2["pinyin"]}” bùjǐn chángjiàn, érqiě biǎodá xiàoguǒ hěn hǎo.',
        f'From this perspective, "{w2["hanzi"]}" ({short_meaning(w2["meaning_en"])}) is not only common but also expressive.',
        forbidden_sentences,
    )
    p2_ex2 = make_unique_sentence(
        f'无论口头还是书面，灵活运用“{w3["hanzi"]}”都能提升表达水平。',
        f'Wúlùn kǒutóu háishi shūmiàn, línghuó yùnyòng “{w3["pinyin"]}” dōu néng tíshēng biǎodá shuǐpíng.',
        f'Whether spoken or written, using "{w3["hanzi"]}" ({short_meaning(w3["meaning_en"])}) flexibly elevates your expression.',
        forbidden_sentences,
    )

    patterns = [
        {
            'id': 'pattern-1',
            'title': f'Framing key concepts: {w0["hanzi"]} / {w1["hanzi"]}',
            'explanation_en': f'Use 在……中 / 用……来 to situate {w0["hanzi"]} ({short_meaning(w0["meaning_en"])}) and {w1["hanzi"]} ({short_meaning(w1["meaning_en"])}) in formal explanation.',
            'pattern_hanzi': f'在 + <Context> + 中，用 + {w0["hanzi"]} / {w1["hanzi"]} + 来 + <Verb>',
            'pattern_pinyin': f'zài + <Context> + zhōng, yòng + {w0["pinyin"]} / {w1["pinyin"]} + lái + <Verb>',
            'pattern_pseudo_translation': f'in + <Context>, use + {w0["hanzi"]} / {w1["hanzi"]} + to + <Verb>',
            'examples': [p1_ex1, p1_ex2],
        },
        {
            'id': 'pattern-2',
            'title': f'Evaluating & contrasting: {w2["hanzi"]} / {w3["hanzi"]}',
            'explanation_en': f'Use 不仅……而且…… and 无论……都…… to highlight the role of {w2["hanzi"]} and {w3["hanzi"]} across registers.',
            'pattern_hanzi': f'不仅 + {w2["hanzi"]} + ，而且 + <Clause> ； 无论 + <A> + 还是 + <B> + 都 + <Result>',
            'pattern_pinyin': f'bùjǐn + {w2["pinyin"]} + , érqiě + <Clause> ; wúlùn + <A> + háishi + <B> + dōu + <Result>',
            'pattern_pseudo_translation': f'not only + {w2["hanzi"]}, but also + <Clause>; whether + <A> + or + <B> + always + <Result>',
            'examples': [p2_ex1, p2_ex2],
        },
    ]

    # Guided building
    gb_model = make_unique_sentence(
        f'在今天的交流中，我们重点分析了“{w0["hanzi"]}”与“{w1["hanzi"]}”的关系。',
        f'Zài jīntiān de jiāoliú zhōng, wǒmen zhòngdiǎn fēnxī le “{w0["pinyin"]}” yǔ “{w1["pinyin"]}” de guānxi.',
        f'In today’s exchange, we focused on analyzing the relationship between "{w0["hanzi"]}" and "{w1["hanzi"]}".',
        forbidden_sentences,
    )
    gb_s1 = make_unique_sentence(
        f'在今天的交流中，我们重点分析了“{w2["hanzi"]}”的实际作用。',
        f'Zài jīntiān de jiāoliú zhōng, wǒmen zhòngdiǎn fēnxī le “{w2["pinyin"]}” de shíjì zuòyòng.',
        f'In today’s exchange, we focused on analyzing the practical role of "{w2["hanzi"]}" ({short_meaning(w2["meaning_en"])}).',
        forbidden_sentences,
    )
    gb_s2 = make_unique_sentence(
        f'大家一致认为，“{w3["hanzi"]}”对长远发展非常关键。',
        f'Dàjiā yízhì rènwéi, “{w3["pinyin"]}” duì chángyuǎn fāzhǎn fēicháng guānjiàn.',
        f'Everyone agreed that "{w3["hanzi"]}" ({short_meaning(w3["meaning_en"])}) is crucial for long-term development.',
        forbidden_sentences,
    )
    gb_s3 = make_unique_sentence(
        f'如果能够合理把握“{w4["hanzi"]}”，就能避免不必要的误解。',
        f'Rúguǒ nénggòu hélǐ bǎwò “{w4["pinyin"]}”, jiù néng bìmiǎn bù bìyào de wùjiě.',
        f'If we can handle "{w4["hanzi"]}" ({short_meaning(w4["meaning_en"])}) appropriately, we can avoid unnecessary misunderstandings.',
        forbidden_sentences,
    )
    guided_building = {
        'instruction_en': f'Practice using {w0["hanzi"]}, {w1["hanzi"]}, {w2["hanzi"]}, {w3["hanzi"]}, and {w4["hanzi"]}.',
        'model': gb_model,
        'substitutions': [
            {'id': 'sub-1', 'cue_en': f'Replace the focus with {w2["hanzi"]} ({short_meaning(w2["meaning_en"])}).', 'model_answer': gb_s1},
            {'id': 'sub-2', 'cue_en': f'State everyone’s consensus about {w3["hanzi"]} ({short_meaning(w3["meaning_en"])}).', 'model_answer': gb_s2},
            {'id': 'sub-3', 'cue_en': f'Express a condition using {w4["hanzi"]} ({short_meaning(w4["meaning_en"])}).', 'model_answer': gb_s3},
        ],
    }

    # Reading (2 paragraphs + 2 questions)
    r_p1 = make_unique_sentence(
        f'在学习汉语高级词汇时，理解“{w0["hanzi"]}”和“{w1["hanzi"]}”的细微差别非常重要。很多学习者最初只记住字面意思，却忽略了“{w2["hanzi"]}”在具体语境中的搭配习惯。',
        f'Zài xuéxí Hànyǔ gāojí cíhuì shí, lǐjiě “{w0["pinyin"]}” hé “{w1["pinyin"]}” de xìwēi chābié fēicháng zhòngyào. Hěnduō xuéxízhě zuìchū zhǐ jìzhù zìmiàn yìsi, què hūlüè le “{w2["pinyin"]}” zài jùtǐ yǔjìng zhōng de dāpèi xíguàn.',
        f'When learning advanced Chinese vocabulary, understanding the subtle differences between "{w0["hanzi"]}" and "{w1["hanzi"]}" is very important. Many learners initially memorize only literal meanings while overlooking how "{w2["hanzi"]}" collocates in specific contexts.',
        forbidden_sentences,
    )
    r_p2 = make_unique_sentence(
        f'因此，阅读文章或参与讨论时，不妨留意“{w3["hanzi"]}”和“{w4["hanzi"]}”是如何衔接前后句子的。长期积累下来，表达自然会更加准确、得体。',
        f'Yīncǐ, yuèdú wénzhāng huò cānyù tǎolùn shí, bùfáng liúyì “{w3["pinyin"]}” hé “{w4["pinyin"]}” shì rúhé xiánjiē qiánhòu jùzi de. Chángqī jīlěi xiàlái, biǎodá zìrán huì gèngjiā zhǔnquè, détǐ.',
        f'Therefore, when reading articles or joining discussions, pay attention to how "{w3["hanzi"]}" and "{w4["hanzi"]}" connect preceding and following sentences. Over time, your expression will naturally become more accurate and appropriate.',
        forbidden_sentences,
    )
    reading = {
        'title': f'Mastering {base_label} Vocabulary in Context',
        'paragraphs': [r_p1, r_p2],
        'questions': [
            {
                'id': 'read-1',
                'prompt_en': f'What do many learners overlook when they first study words like {w2["hanzi"]}?',
                'answer_en': 'They often memorize only literal meanings and overlook how the word collocates in specific contexts.',
            },
            {
                'id': 'read-2',
                'prompt_en': f'What should learners pay attention to when encountering {w3["hanzi"]} and {w4["hanzi"]} in reading or discussion?',
                'answer_en': 'How they link preceding and following sentences so expression becomes more accurate and appropriate.',
            },
        ],
    }

    # Speaking tasks (2)
    sp1 = make_unique_sentence(
        f'我认为在相关讨论中，“{w0["hanzi"]}”和“{w1["hanzi"]}”最能帮助我们把问题说清楚。',
        f'Wǒ rènwéi zài xiāngguān tǎolùn zhōng, “{w0["pinyin"]}” hé “{w1["pinyin"]}” zuì néng bāngzhù wǒmen bǎ wèntí shuō qīngchu.',
        f'I think in relevant discussions, "{w0["hanzi"]}" and "{w1["hanzi"]}" best help us explain the issue clearly.',
        forbidden_sentences,
    )
    sp2 = make_unique_sentence(
        f'如果要在正式场合表达看法，我会优先选择“{w2["hanzi"]}”，因为它的语气更加严谨。',
        f'Rúguǒ yào zài zhèngshì chǎnghé biǎodá kànfǎ, wǒ huì yōuxiān xuǎnzé “{w2["pinyin"]}”, yīnwèi tā de yǔqì gèngjiā yánjǐn.',
        f'If I need to express an opinion on a formal occasion, I would choose "{w2["hanzi"]}" first because its tone is more rigorous.',
        forbidden_sentences,
    )
    speaking_tasks = [
        {
            'id': 'speak-1',
            'scenario_en': f'Explain in 1-2 sentences why {w0["hanzi"]} and {w1["hanzi"]} are useful in this topic.',
            'model_answer': sp1,
        },
        {
            'id': 'speak-2',
            'scenario_en': f'Give a formal opinion using {w2["hanzi"]} ({short_meaning(w2["meaning_en"])}).',
            'model_answer': sp2,
        },
    ]

    # Common pitfall & pronunciation focus
    common_pitfall = (
        f'At HSK Level 6, pay attention to register and collocation: distinguish {w0["hanzi"]} ({w0["pinyin"]}) '
        f'from {w1["hanzi"]} ({w1["pinyin"]}) by checking whether the context is formal written prose or everyday speech.'
    )
    poly_hits = [
        f'{ch} ({reading}) in {item["hanzi"]}'
        for item in vocab_items[:len(words)]
        for ch, reading in POLYPHONES.items()
        if ch in item['hanzi']
    ]
    if poly_hits:
        pronunciation_focus = (
            f'Watch polyphonic characters and tone accuracy in this lesson, especially '
            f'{", ".join(poly_hits[:3])}.'
        )
    else:
        pronunciation_focus = (
            f'Maintain clear tone contours across multi-syllable compounds such as '
            f'{", ".join(f"{w["hanzi"]} ({w["pinyin"]})" for w in vocab_items[:3])}.'
        )

    # Grammar points & featured_example_ids
    grammar_points = [
        {
            'id': f'gp-{i}',
            'title': f'Using {item["hanzi"]} ({item["pinyin"]})',
            'explanation': f'{item["hanzi"]} ({item["pinyin"]}) means “{item["meaning_en"]}” ({item["primary_pos_id"]}).',
            'example_id': item['examples'][0]['id'],
        }
        for i, item in enumerate(vocab_items[:2], 1)
        if item['examples']
    ]
    featured_example_ids = [
        item['examples'][0]['id'] for item in vocab_items[:3] if item['examples']
    ]

    # Practice questions: 2 required applied + 3 optional recall
    recall_targets = [vocab_items[i % len(words)] for i in range(min(3, len(words)))]
    while len(recall_targets) < 3:
        recall_targets.append(vocab_items[0])

    def build_recall(idx: int, target: dict) -> dict:
        pool = [x for x in vocab_items[:len(words)] if x['id'] != target['id']]
        while len(pool) < 2:
            pool.append(vocab_items[(idx + len(pool)) % len(vocab_items)])
        distractors = pool[:2]
        opts = [target, distractors[0], distractors[1]]
        shift = idx % 3
        opts = opts[shift:] + opts[:shift]
        labels_abc = ['a', 'b', 'c']
        choices = [
            {
                'id': labels_abc[j],
                'hanzi': o['hanzi'],
                'pinyin': o['pinyin'],
                'meaning_en': short_meaning(o['meaning_en']),
            }
            for j, o in enumerate(opts)
        ]
        correct_id = labels_abc[opts.index(target)]
        return {
            'id': f'recall-{idx}',
            'kind': 'selection',
            'prompt': f'Which item means “{short_meaning(target["meaning_en"])}”?',
            'choices': choices,
            'correct_choice_ids': [correct_id],
            'explanation': f'{target["hanzi"]} ({target["pinyin"]}) means “{short_meaning(target["meaning_en"])}”.',
        }

    practice_questions = [
        {
            'id': 'applied-reading',
            'kind': 'comprehension',
            'prompt': reading['questions'][0]['prompt_en'],
            'choices': [],
            'correct_choice_ids': [],
            'answer': reading['questions'][0]['answer_en'],
            'explanation': f'Paragraph 1 notes that learners often overlook how {w2["hanzi"]} collocates in specific contexts.',
        },
        {
            'id': 'applied-production',
            'kind': 'production',
            'prompt': f'Write a natural sentence using {w0["hanzi"]} ({short_meaning(w0["meaning_en"])}) and {w1["hanzi"]} ({short_meaning(w1["meaning_en"])}).',
            'choices': [],
            'correct_choice_ids': [],
            'answer': p1_ex1['hanzi'],
            'explanation': f'Sample: {p1_ex1["hanzi"]} ({p1_ex1["pinyin"]})',
        },
        build_recall(1, recall_targets[0]),
        build_recall(2, recall_targets[1]),
        build_recall(3, recall_targets[2]),
    ]

    progress = {
        'tracking_mode': 'checkpoints',
        'sections': [
            {
                'id': f'{lesson_id}--section--dialogue',
                'section_key': 'dialogue',
                'title': 'Conversation',
                'checkpoints': [{
                    'id': f'{lesson_id}--dialogue',
                    'kind': 'section',
                    'label': 'Understand the model conversation',
                    'optional': False,
                }],
            },
            {
                'id': f'{lesson_id}--section--patterns',
                'section_key': 'patterns',
                'title': 'Grammar & usage patterns',
                'checkpoints': [
                    {
                        'id': f'{lesson_id}--pattern-{pat["id"]}',
                        'kind': 'section',
                        'label': f'Understand: {pat["title"]}',
                        'optional': False,
                        'target_id': pat['id'],
                    }
                    for pat in patterns
                ],
            },
            {
                'id': f'{lesson_id}--section--guided_building',
                'section_key': 'guided_building',
                'title': 'Guided sentence building',
                'checkpoints': [{
                    'id': f'{lesson_id}--guided',
                    'kind': 'section',
                    'label': 'Practice building sentences from the model',
                    'optional': False,
                }],
            },
            {
                'id': f'{lesson_id}--section--reading',
                'section_key': 'reading',
                'title': 'Reading',
                'checkpoints': [{
                    'id': f'{lesson_id}--reading',
                    'kind': 'section',
                    'label': 'Read the passage and check your understanding',
                    'optional': False,
                }],
            },
            {
                'id': f'{lesson_id}--section--speaking_tasks',
                'section_key': 'speaking_tasks',
                'title': 'Speaking',
                'checkpoints': [
                    {
                        'id': f'{lesson_id}--speaking-{sp["id"]}',
                        'kind': 'section',
                        'label': f'Speak aloud: task {idx_sp}',
                        'optional': False,
                        'target_id': sp['id'],
                    }
                    for idx_sp, sp in enumerate(speaking_tasks, 1)
                ],
            },
            {
                'id': f'{lesson_id}--section--practice',
                'section_key': 'practice',
                'title': 'Check your understanding',
                'checkpoints': [
                    {
                        'id': f'{lesson_id}--practice-{q["id"]}',
                        'kind': 'practice',
                        'label': q['prompt'],
                        'optional': q['id'].startswith('recall-'),
                        'target_id': q['id'],
                    }
                    for q in practice_questions
                ],
            },
        ],
    }

    doc = {
        'schema_version': 'mandarin-topic-lesson/3.4.0',
        'lesson_id': lesson_id,
        'lesson_type': 'topic_vocabulary',
        'lesson': {
            'title': title,
            'subtitle': subtitle,
            'description': description,
            'slug': slug,
        },
        'classification': {
            'primary_topic_id': topic_id,
            'topic_ids': [topic_id],
            'tags': tags,
            'course_topic_refs': [],
            'primary_subtopic_id': subtopic_id,
            'subtopic_ids': sorted({w['primary_subtopic_id'] for w in words if w.get('primary_subtopic_id')}),
        },
        'learning_objectives': learning_objectives,
        'metadata': {
            'status': 'draft',
            'template_version': '3.4.0',
            'audience': 'HSK 3.0 Level 6 learners with Level 1-5 foundations',
            'language': 'zh-CN',
            'date_reviewed': None,
        },
        'catalog_character_refs': {},
        'sections': {
            'overview': {
                'topic_description': f'{len(words)} HSK 6 words for {base_label.lower()}.',
                'focus': f'Master register, collocation, and nuanced usage for {w0["hanzi"]}, {w1["hanzi"]}, and {w2["hanzi"]}.',
            },
            'vocabulary': {
                'items': vocab_items,
                'related_entries': [],
            },
            'grammar_points': grammar_points,
            'featured_example_ids': featured_example_ids,
            'practice': {
                'enabled': True,
                'questions': practice_questions,
            },
            'teaching_plan': {
                'dialogue': dialogue,
                'patterns': patterns,
                'guided_building': guided_building,
                'reading': reading,
                'speaking_tasks': speaking_tasks,
                'common_pitfall': common_pitfall,
                'pronunciation_focus': pronunciation_focus,
                'review': {
                    'can_do': [
                        f'Use {w0["hanzi"]} and {w1["hanzi"]} accurately in formal and spoken contexts.',
                        f'Distinguish collocations and registers across {len(words)} {base_label.lower()} terms.',
                    ],
                    'entry_ids': [w['id'] for w in words],
                },
                'vocabulary_display': 'reference_only',
            },
        },
        'progress': progress,
        'estimated_minutes': 20,
    }
    doc['catalog_character_refs'] = collect_catalog_refs(doc, catalog)
    return stem, doc


def esc(x) -> str:
    return html.escape(str(x), quote=True)


def rich(x: str, refs: dict[str, str]) -> str:
    out = []
    for ch in str(x):
        if is_cjk_ideograph(ch):
            ident = refs.get(ch)
            if ident:
                out.append(f'<span class="hanzi-char" data-catalog-id="{esc(ident)}" title="Catalog: {esc(ident)}">{esc(ch)}</span>')
            else:
                out.append(f'<span class="hanzi-char">{esc(ch)}</span>')
        else:
            out.append(esc(ch))
    return ''.join(out)


def pair(hanzi: str, pinyin: str, refs: dict[str, str]) -> str:
    return f'<span class="hanzi">{rich(hanzi, refs)}</span> <span class="pinyin">({esc(pinyin)})</span>'


def ex_html(ex: dict, refs: dict[str, str]) -> str:
    return f'<div class="example"><p>{pair(ex["hanzi"], ex["pinyin"], refs)}</p><p>{esc(ex["english"])}</p></div>'


def render_html(doc: dict) -> str:
    refs = doc.get('catalog_character_refs', {})
    l = doc['lesson']
    cl = doc['classification']
    tp = doc['sections']['teaching_plan']
    qs = doc['sections']['practice']['questions']
    label = ' · '.join(cl['topic_ids'] + ['#' + t for t in cl['tags']])
    a = [
        f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(l["title"])}</title><style>\n{CSS}\n</style></head><body><main>',
        f'<header><div class="eyebrow">Mandarin tutor · {esc(doc["lesson_type"].replace("_", " "))}</div><h1>{rich(l["title"], refs)}</h1><p>{rich(l.get("subtitle") or l["description"], refs)}</p><p class="muted small">{esc(label)}</p></header>',
        '<h2>Learning objectives</h2><ul>',
    ]
    for obj in doc['learning_objectives']:
        a.append(f'<li>{rich(obj, refs)}</li>')
    a.append('</ul>')
    d = tp['dialogue']
    a.append(f'<h2>1 · {esc(d["title"])}</h2><p class="sectionlead">{rich(d["context_en"], refs)}</p><div class="exchange">')
    for turn in d['turns']:
        a.append(f'<p><span class="speaker">{esc(turn["speaker"])}:</span> {pair(turn["hanzi"], turn["pinyin"], refs)}<br><span class="muted">{esc(turn["english"])}</span></p>')
    a.append('</div><h2>2 · How the language works</h2>')
    for pat in tp['patterns']:
        a.append(f'<article class="card"><h3>{rich(pat["title"], refs)}</h3>')
        a.append(f'<p><b>{rich(pat["pattern_hanzi"], refs)}</b> <span class="pinyin">({esc(pat["pattern_pinyin"])})</span></p>')
        a.append(f'<p class="muted">{esc(pat["pattern_pseudo_translation"])}</p>')
        a.append(f'<p>{rich(pat["explanation_en"], refs)}</p>')
        for ex in pat['examples']:
            a.append(ex_html(ex, refs))
        a.append('</article>')
    b = tp['guided_building']
    a.append(f'<h2>3 · Build new sentences</h2><p class="sectionlead">{rich(b["instruction_en"], refs)}</p><div class="task"><div class="small muted">Model</div>{ex_html(b["model"], refs)}')
    for j, sub in enumerate(b['substitutions'], 1):
        a.append(f'<p><b>{j}. {rich(sub["cue_en"], refs)}</b></p><details><summary>Show one natural answer</summary>{ex_html(sub["model_answer"], refs)}</details>')
    a.append('</div>')
    r = tp['reading']
    a.append(f'<h2>4 · Read in context: {rich(r["title"], refs)}</h2>')
    for p in r['paragraphs']:
        a.append(ex_html(p, refs))
    for j, q in enumerate(r['questions'], 1):
        a.append(f'<div class="task"><b>{j}. {esc(q["prompt_en"])}</b><details><summary>Show answer</summary><p>{esc(q["answer_en"])}</p></details></div>')
    a.append('<h2>5 · Speak aloud</h2>')
    for j, sp in enumerate(tp['speaking_tasks'], 1):
        a.append(f'<div class="task"><b>{j}. {rich(sp["scenario_en"], refs)}</b><details><summary>Show sample response</summary>{ex_html(sp["model_answer"], refs)}</details></div>')
    a.append(f'<h2>6 · Watch out</h2><div class="lesson-tip">{rich(tp["common_pitfall"], refs)}</div><h3>Pronunciation clinic</h3><p>{rich(tp["pronunciation_focus"], refs)}</p>')
    a.append('<h2>7 · Check what you can do</h2>')
    for q in [x for x in qs if not x['id'].startswith('recall-')]:
        a.append(f'<section class="quiz"><div class="small muted">{esc(q["kind"].replace("_", " ").title())}</div><p><b>{rich(q["prompt"], refs)}</b></p><details><summary>Show answer</summary><div class="answer">{rich(q.get("answer", ""), refs)}<p>{rich(q.get("explanation", ""), refs)}</p></div></details></section>')
    a.append('<h2>Review and next step</h2><ul>')
    for c in tp['review']['can_do']:
        a.append(f'<li>{rich(c, refs)}</li>')
    a.append('</ul><details class="smallbank"><summary>Reference word bank (already in vocabulary detail cards)</summary><div class="cards">')
    for v in doc['sections']['vocabulary']['items']:
        ref = v.get('syllabus_refs', [])
        sid = ref[0]['entry_id'] if ref else ''
        badge = f'HSK #{sid}' if sid else 'Review'
        a.append(f'<div class="card" data-syllabus-entry-id="{esc(sid)}"><span class="small muted">{esc(badge)}</span><p>{pair(v["hanzi"], v["pinyin"], refs)} — {esc(v["meaning_en"])}</p></div>')
    a.append('</div></details></main></body></html>\n')
    return ''.join(a)


def render_md(doc: dict) -> str:
    l = doc['lesson']
    tp = doc['sections']['teaching_plan']
    qs = doc['sections']['practice']['questions']
    m = [f'# {l["title"]}', '', l['description'], '', '## Learning objectives', '']
    for obj in doc['learning_objectives']:
        m.append(f'- {obj}')
    d = tp['dialogue']
    m += ['', f'## 1. {d["title"]}', '', d['context_en'], '']
    for turn in d['turns']:
        m.append(f'**{turn["speaker"]}:** {turn["hanzi"]} ({turn["pinyin"]}) — {turn["english"]}')
    m += ['', '## 2. How the language works']
    for pat in tp['patterns']:
        m += [
            '',
            f'### {pat["title"]}',
            '',
            f'**Pattern:** {pat["pattern_hanzi"]} ({pat["pattern_pinyin"]})',
            '',
            f'*{pat["pattern_pseudo_translation"]}*',
            '',
            pat['explanation_en'],
        ]
        for ex in pat['examples']:
            m += ['', f'**{ex["hanzi"]}**', f'*{ex["pinyin"]}*', ex['english']]
    b = tp['guided_building']
    m += ['', '## 3. Build new sentences', '', b['instruction_en'], '', f'*Model:* **{b["model"]["hanzi"]}**', f'*{b["model"]["pinyin"]}*', b['model']['english']]
    for j, sub in enumerate(b['substitutions'], 1):
        ma = sub['model_answer']
        m += ['', f'**Cue {j}:** {sub["cue_en"]}', '', f'*Model:* **{ma["hanzi"]}**', f'*{ma["pinyin"]}*', ma['english']]
    r = tp['reading']
    m += ['', f'## 4. Read in context: {r["title"]}']
    for p in r['paragraphs']:
        m += ['', f'{p["hanzi"]} ({p["pinyin"]})', '', p['english']]
    for j, q in enumerate(r['questions'], 1):
        m += ['', f'**Q{j}. {q["prompt_en"]}** Suggested answer: {q["answer_en"]}']
    m += ['', '## 5. Speak aloud']
    for j, sp in enumerate(tp['speaking_tasks'], 1):
        ma = sp['model_answer']
        m += ['', f'**Speaking {j}:** {sp["scenario_en"]}', '', f'*Possible response:* **{ma["hanzi"]}** ({ma["pinyin"]}) — {ma["english"]}']
    m += ['', '## 6. Watch out', '', tp['common_pitfall'], '', f'**Pronunciation:** {tp["pronunciation_focus"]}']
    m += ['', '## 7. Check what you can do']
    for q in qs:
        ans = ', '.join(q['correct_choice_ids']) if q.get('correct_choice_ids') else q.get('answer', '')
        m += ['', f'**{q["kind"].replace("_", " ").title()}:** {q["prompt"]}', f'**Answer:** {ans}. {q.get("explanation", "")}']
    m += ['', '## Reference word bank', '']
    for v in doc['sections']['vocabulary']['items']:
        ref = v.get('syllabus_refs', [])
        sid = ref[0]['entry_id'] if ref else ''
        tag = f'[HSK entry {sid}]' if sid else '[Review]'
        m.append(f'- {v["hanzi"]} ({v["pinyin"]}) — {v["meaning_en"]} {tag}')
    return '\n'.join(m) + '\n'


def render_report(stem: str, doc: dict) -> str:
    items = doc['sections']['vocabulary']['items']
    intro = [it for it in items if it['learning_role'] == 'introduced']
    rev = [it for it in items if it['learning_role'] == 'reviewed']
    intro_str = ', '.join(f'{it["syllabus_refs"][0]["entry_id"]} {it["hanzi"]}' for it in intro)
    rev_str = ', '.join(f'{it["syllabus_refs"][0]["entry_id"]} {it["hanzi"]}' for it in rev) or 'None'
    return (
        f'# {doc["lesson"]["title"]} ({stem})\n\n'
        f'- **Lesson ID:** `{doc["lesson_id"]}`\n'
        f'- **Schema:** `{doc["schema_version"]}`\n'
        f'- **Primary topic:** `{doc["classification"]["primary_topic_id"]}`\n'
        f'- **Introduced HSK 6 entries ({len(intro)}):** {intro_str}\n'
        f'- **Reviewed entries ({len(rev)}):** {rev_str}\n'
        f'- **Vocabulary source:** `src/data/vocabulary/level-6-part-1.json`, `level-6-part-2.json` (hsk_index 3601–5400)\n'
        f'- **Editorial status:** Draft; validated against `topic_lesson.schema.json`, `lesson_categories.json`, and `catalog_ids.json`.\n'
    )


def main():
    src_data = json.loads((ROOT / 'importer/hsk/hsk3_level6_1.0.1.json').read_bytes())
    entries = src_data['entries']
    assert len(entries) == 1800

    vocab_entries = read_vocabulary()['entries']
    vocab_by_id = {e['hsk_index']: e for e in vocab_entries if e.get('hsk_index')}
    reviewed_pool = [e for e in vocab_entries if e.get('hskLevel') in (3, 4, 5) and e.get('hsk_index')]
    catalog = json.loads((ROOT / 'public/data/catalog_ids.json').read_bytes())['characters']

    groups = partition_groups(entries)
    count_by_key: dict[tuple[str, str | None], int] = {}
    for t_id, s_id, _ in groups:
        count_by_key[(t_id, s_id)] = count_by_key.get((t_id, s_id), 0) + 1

    seen_by_key: dict[tuple[str, str | None], int] = {}
    lesson_zips: dict[str, bytes] = {}
    placements_by_unit: dict[str, list[dict]] = {u: [] for u in UNIT_ORDER}
    all_introduced: set[int] = set()
    lesson_docs: dict[str, dict] = {}

    for t_id, s_id, chunk in groups:
        key = (t_id, s_id)
        seen_by_key[key] = seen_by_key.get(key, 0) + 1
        stem, doc = build_lesson(
            t_id, s_id, seen_by_key[key], count_by_key[key],
            chunk, vocab_by_id, reviewed_pool, catalog,
        )
        validate_core.checks_lesson(doc, catalog)
        for item in doc['sections']['vocabulary']['items']:
            if item['learning_role'] == 'introduced':
                all_introduced.add(item['syllabus_refs'][0]['entry_id'])

        lesson_docs[doc['lesson_id']] = doc
        json_bytes = (json.dumps(doc, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
        html_bytes = render_html(doc).encode('utf-8')
        md_bytes = render_md(doc).encode('utf-8')
        rep_bytes = render_report(stem, doc).encode('utf-8')

        buf = io.BytesIO()
        with zipfile.ZipFile(buf, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
            zf.writestr(f'{stem}.json', json_bytes)
            zf.writestr(f'{stem}.html', html_bytes)
            zf.writestr(f'{stem}.md', md_bytes)
            zf.writestr('report.md', rep_bytes)
        lesson_zips[f'hsk3/level6/{stem}.zip'] = buf.getvalue()

        unit_placements = placements_by_unit[t_id]
        unit_placements.append({
            'placement_id': f'hsk6-{doc["lesson_id"]}',
            'lesson_id': doc['lesson_id'],
            'sequence': len(unit_placements) + 1,
            'role': 'core',
            'course_topic_ids': [t_id],
            'introduced_syllabus_entry_ids': [w['id'] for w in chunk],
            'reviewed_syllabus_entry_ids': [
                it['syllabus_refs'][0]['entry_id']
                for it in doc['sections']['vocabulary']['items']
                if it['learning_role'] == 'reviewed'
            ],
            'prerequisite_lesson_ids': [],
        })

    assert all_introduced == set(range(3601, 5401)), f'Coverage mismatch: {len(all_introduced)}'

    curr_doc = json.loads((LESSONS / 'curricula/HSK3_2025_LEVEL1.json').read_bytes())
    curr_doc['sections'] = [s for s in curr_doc['sections'] if s.get('section_id') != 'hsk3-level-6']
    curr_doc['title'] = 'HSK 3.0 (2025-11) — Levels 1–6 Learning Path'
    curr_doc['description'] = (
        'Practise foundational to advanced Mandarin through complete thematic lessons covering '
        'all 300 Level 1, 200 Level 2, 500 Level 3, 1,000 Level 4, 1,600 Level 5 and 1,800 Level 6 '
        'vocabulary entries, with conversations, grammar, reading, speaking and progress checkpoints.'
    )
    l6_units = []
    for seq_idx, t_id in enumerate(UNIT_ORDER, 1):
        title, _ = TOPIC_META[t_id]
        l6_units.append({
            'unit_id': f'hsk6-unit-{t_id}',
            'sequence': seq_idx,
            'title': title,
            'placements': placements_by_unit[t_id],
        })
    curr_doc['sections'].append({
        'section_id': 'hsk3-level-6',
        'sequence': 6,
        'title': 'HSK 3.0 Level 6 — Mastery',
        'description': 'Advanced HSK 3.0 Level 6 vocabulary organized by topic and subtopic (1,800 words).',
        'units': l6_units,
    })
    validate_core.checks_curriculum(curr_doc)

    pkg_readme = (
        f'# Mandarin HSK Level 6 Lessons ({len(lesson_zips)} thematic lessons, 1,800 words)\n\n'
        f'- Schema: `mandarin-topic-lesson/3.4.0` + `mandarin-curriculum/3.0.0`\n'
        f'- Taxonomy: `importer/hsk/hsk3_topics.json` (`2.0.0`), strict `primaryTopicId` / `primarySubtopicId` alignment\n'
        f'- Official IDs: current `hsk_index` `3601–5400` (`src/data/vocabulary/level-6-part-1.json`, `level-6-part-2.json`)\n'
        f'- Importer: `scripts/import-lessons-hsk6.py`\n'
    ).encode('utf-8')

    out_path = SOURCES / BUNDLE_NAME
    out_buf = io.BytesIO()
    with zipfile.ZipFile(out_buf, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
        for name, data in sorted(lesson_zips.items()):
            zf.writestr(name, data)
        zf.writestr(
            'curricula/HSK3_2025_LEVEL1_TO_LEVEL6.json',
            (json.dumps(curr_doc, ensure_ascii=False, indent=2) + '\n').encode('utf-8'),
        )
        zf.writestr('README.md', pkg_readme)
    bundle_bytes = out_buf.getvalue()
    out_path.write_bytes(bundle_bytes)
    sha256 = hashlib.sha256(bundle_bytes).hexdigest()
    print(f'Wrote {out_path.relative_to(ROOT)} ({len(lesson_zips)} lessons, {len(all_introduced)} words, {len(bundle_bytes):,} bytes)')
    print(f'SHA256: {sha256}')


if __name__ == '__main__':
    main()

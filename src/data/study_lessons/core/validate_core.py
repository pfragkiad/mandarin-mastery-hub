#!/usr/bin/env python3
"""Mandarin core v3 validator. Needs pip install jsonschema.
Usage: python validate_core.py --self-test
       python validate_core.py --lesson file.json --schema character_lesson.schema.json --catalog-ids /path/catalog_ids.json
       python validate_core.py --curriculum file.json --library-dir /path/to/lessons
"""
import json, argparse, pathlib, sys, re, copy
from collections import Counter
from jsonschema import Draft202012Validator, FormatChecker
HERE=pathlib.Path(__file__).resolve().parent

def load(p):return json.loads(pathlib.Path(p).read_text(encoding='utf-8'))
def check_schema(schema_name,document):
    schema=load(HERE/schema_name)
    if schema_name=='topic_lesson.schema.json' and document.get('schema_version')=='mandarin-topic-lesson/3.4.1':
        schema=runtime_topic_schema(schema)
    Draft202012Validator.check_schema(schema)
    problems=list(Draft202012Validator(schema,format_checker=FormatChecker()).iter_errors(document))
    if problems:
        raise ValueError('\n'.join(f"{'.'.join(map(str,e.path))}: {e.message}" for e in problems[:15]))


def runtime_topic_schema(source):
    """Local 3.4.1 word-bank handoff; the pinned 3.4.0 authoring schema stays exact.

    Pass-only selection permits empty/more-than-two example lists. Every other
    authoring constraint, including three-line patterns, remains in force.
    Full source/target fidelity is checked by reconcile-lesson-examples.py.
    """
    schema=copy.deepcopy(source)
    schema['properties']['schema_version']['enum'].append('mandarin-topic-lesson/3.4.1')
    for branch in schema['allOf']:
        version=branch.get('if',{}).get('properties',{}).get('schema_version',{})
        if version.get('const')=='mandarin-topic-lesson/3.4.0':
            version.clear()
            version['enum']=['mandarin-topic-lesson/3.4.0','mandarin-topic-lesson/3.4.1']
    examples=schema['$defs']['vocab']['properties']['examples']
    examples['minItems']=0
    del examples['maxItems']
    # A held example has no replacement. Keep its grammar point's ID/prose but
    # allow the now-unavailable example binding to be absent in runtime only.
    schema['$defs']['grammar']['required'].remove('example_id')
    example=schema['$defs']['example']
    for key in ('vocabulary_entry_id','vocabulary_example_id','linguisticSource','provenance','reviewStatus'):
        example['properties'][key]={'type':'string','minLength':1}
    for key in ('source','sourceReference'):
        example['properties'][key]={'type':'object'}
    example['dependentRequired']={'vocabulary_entry_id':['vocabulary_example_id'],
                                  'vocabulary_example_id':['vocabulary_entry_id']}
    review_schema = {
        'type': 'object', 'required': ['status', 'kind', 'bindingSha256'],
        'properties': {'status': {'const': 'Pass'}, 'kind': {'const': 'ai'}}}
    source_schema = {
        'required': ['chinese', 'english', 'license', 'license_url', 'review'],
        'properties': {'review': review_schema}}
    example['allOf'] = [{
        'if': {'properties': {'linguisticSource': {'const': 'tatoeba'}}, 'required': ['linguisticSource']},
        'then': {
            'required': ['vocabulary_entry_id', 'vocabulary_example_id', 'source', 'sourceReference', 'reviewStatus'],
            'properties': {'reviewStatus': {'const': 'ai_review_pass'}, 'sourceReference': source_schema}}}]
    return schema


def runtime_example_overlaps(lesson):
    """Two unchanged teaching lines predate newly selected corpus examples.

    These exact source-bound additions do not author new teaching duplicates.
    Do not exempt other sentences, records or lessons from the overlap guard.
    """
    reviewed={
        ('topic-health-and-rest','w-183','0d47d49e-7048-57c4-8b76-e3aaff213f0f'):
            ('我生病了。','4ea575cc0733c57defea077ecb1c6721551d9e6e1e5045e28332a121b16f2caf'),
        ('topic-school-people-places','w-028','55b2acdc-9dbb-5ca8-8d4b-f4efdeb38d6a'):
            ('我是大学生。','0edce4e20581a649c16d5ce3ee978d1cc9fe48e4fd3beb7d5e0250d9724df441')}
    allowed=set()
    for item in lesson['sections']['vocabulary']['items']:
        for ex in item['examples']:
            pair=reviewed.get((lesson['lesson_id'],item['id'],ex.get('vocabulary_example_id')))
            review=ex.get('sourceReference',{}).get('review',{})
            if pair and ex['hanzi']==pair[0] and review.get('bindingSha256')==pair[1] and review.get('status')=='Pass':
                allowed.add(ex['hanzi'])
    return allowed

def each_dict(obj):
    if isinstance(obj,dict):
        yield obj
        for v in obj.values():yield from each_dict(v)
    elif isinstance(obj,list):
        for v in obj:yield from each_dict(v)

def checks_lesson(lesson,catalog=None,allow_overlap=()):
    if 'lesson_type' not in lesson and lesson.get('schema_version','').startswith('mandarin-character-lesson/2.'):
        check_schema('character_lesson.schema.json',lesson)
        return  # Historical files are validated structurally, not against v3 taxonomy.
    kind=lesson['lesson_type']
    expected={'character_usage':'character_lesson.schema.json','topic_vocabulary':'topic_lesson.schema.json',
              'grammar':'general_lesson.schema.json','dialogue':'general_lesson.schema.json',
              'review':'general_lesson.schema.json','generic':'general_lesson.schema.json'}[kind]
    check_schema(expected,lesson)
    if lesson.get('schema_version')=='mandarin-topic-lesson/3.4.1':
        example_ids=[ex['id'] for item in lesson['sections']['vocabulary']['items'] for ex in item['examples']]
        if len(example_ids)!=len(set(example_ids)):raise ValueError('duplicate runtime example ID')
        linked=list(lesson['sections'].get('featured_example_ids',[]))
        linked += [point['example_id'] for point in lesson['sections'].get('grammar_points',[]) if 'example_id' in point]
        if set(linked)-set(example_ids):raise ValueError('unresolved runtime example reference')
    cl=lesson['classification'];primary=cl['primary_topic_id'];topics=cl['topic_ids']
    if primary is not None and primary not in topics:raise ValueError('primary_topic_id must occur in topic_ids')
    taxonomy=load(HERE/'lesson_categories.json')
    registry={c['id']:c for c in taxonomy['categories']}
    for topic in topics:
        if topic not in registry:raise ValueError('unknown global topic '+topic)
        if registry[topic].get('kind','topic')!='topic':raise ValueError('subtopic used as a top-level topic '+topic)
        if registry[topic]['status']=='deprecated':raise ValueError('v3 lessons must not use deprecated topic '+topic)
    seen_refs=set()
    for n in each_dict(lesson):
        if 'subtopic_ids' in n:
            # Exact recorded parent links; subtopics never replace global parent topics.
            subtopics={s['id']:s for s in taxonomy['categories'] if s.get('kind')=='subtopic' and s['status']=='active'}
            parents=n.get('topic_ids',[])
            if any(parent not in registry or registry[parent].get('kind','topic')!='topic' or registry[parent]['status']!='active' for parent in parents):
                raise ValueError('unknown, deprecated or non-parent topic in classification')
            for sid in n['subtopic_ids']:
                if sid not in subtopics or subtopics[sid]['parent_topic_id'] not in parents:
                    raise ValueError('unknown or unrelated subtopic '+sid)
            primary_sub=n.get('primary_subtopic_id')
            if primary_sub is not None and (primary_sub not in n['subtopic_ids'] or
                    subtopics[primary_sub]['parent_topic_id']!=n.get('primary_topic_id')):
                raise ValueError('primary_subtopic_id must match its recorded primary parent')
        if 'correct_choice_ids' in n:
            cid=[c['id'] for c in n.get('choices',[])]
            if len(cid)!=len(set(cid)):raise ValueError('duplicate quiz choice ID: '+n.get('id',''))
            if not set(n['correct_choice_ids']).issubset(set(cid)):
                raise ValueError('incorrect quiz answer ID: '+n.get('id',''))
        if n.get('learning_role')=='introduced':
            for ref in n.get('syllabus_refs',[]):
                pair=(ref['curriculum_id'],str(ref['entry_id']))
                if pair in seen_refs:raise ValueError('duplicate introduced syllabus item '+str(pair))
                seen_refs.add(pair)
    if catalog is not None:
        refs=lesson.get('catalog_character_refs',{})
        for ch,ident in refs.items():
            if catalog.get(ch)!=ident:raise ValueError('catalog ID mismatch or missing for '+ch)
        # Every known Chinese written character anywhere in learner-visible JSON must be resolved.
        import unicodedata
        used=set()
        def visit(v):
            if isinstance(v,dict):
                for key,val in v.items():
                    if key!='catalog_character_refs':visit(val)
            elif isinstance(v,list):
                for val in v:visit(val)
            elif isinstance(v,str):
                used.update(ch for ch in v if unicodedata.name(ch,'').startswith('CJK UNIFIED IDEOGRAPH'))
        visit(lesson)
        missing=sorted((used & catalog.keys())-refs.keys())
        if missing:raise ValueError('missing catalog character references: '+''.join(missing))
        if kind=='character_usage':
            hanzi=lesson['headword']['hanzi']
            if len(hanzi)==1 and catalog.get(hanzi) and lesson['metadata']['catalog_character_id']!=catalog[hanzi]:
                raise ValueError('headword catalog character ID mismatch')
    # Pedagogical v3.1 integrity rules beyond JSON Schema.
    if lesson['schema_version'] in ('mandarin-topic-lesson/3.1.0','mandarin-topic-lesson/3.2.0','mandarin-topic-lesson/3.3.0','mandarin-topic-lesson/3.4.0','mandarin-topic-lesson/3.4.1'):
        t=lesson['sections']['teaching_plan']
        intro={ref['entry_id'] for v in lesson['sections']['vocabulary']['items']
               for ref in v.get('syllabus_refs',[]) if v.get('learning_role')=='introduced'}
        if not set(t['review']['entry_ids']).issubset(intro):
            raise ValueError('review.entry_ids must refer to introduced vocabulary in this lesson')
        for kind,parts in [('patterns',t['patterns']),('speaking_tasks',t['speaking_tasks'])]:
            ids=[a['id'] for a in parts]
            if len(ids)!=len(set(ids)):raise ValueError('duplicate '+kind+' IDs')
        qs=lesson['sections']['practice']['questions']
        qids=[q['id'] for q in qs]
        if len(qids)!=len(set(qids)):raise ValueError('duplicate practice question ID')
        # v3.3 lessons record which questions are core work: their practice checkpoints'
        # `optional` flags (recall drills are optional). Applied questions are then the
        # required ones, whatever their kind (an in-context selection counts). Lessons
        # without checkpoints keep the v3.1 rule: comprehension/production questions only.
        quiz_cps={c.get('target_id'):c for s in (lesson.get('progress') or {}).get('sections',[])
                  for c in s['checkpoints'] if c.get('kind')=='practice'}
        applied=([q for q in qs if q['id'] in quiz_cps and not quiz_cps[q['id']]['optional']] if quiz_cps
                 else [q for q in qs if q['kind'] in ('comprehension','production')])
        # v3.3 checkpoint lessons need 2 required questions (reading + production); others keep 4.
        if len(applied)<(2 if quiz_cps else 4):
            raise ValueError('topic lessons need enough applied (required) practice questions')
        if len(t['dialogue']['turns'])<4 or len(t['reading']['questions'])<2:
            raise ValueError('v3.1 teaching content incomplete')
        # Recorded word-detail sentences must not be copied as new teaching
        # examples. Runtime 3.4.1 retains two narrowly bound older teaching lines.
        source_sentences={e['hanzi'] for v in lesson['sections']['vocabulary']['items'] for e in v['examples']}
        fresh=[x for x in t['dialogue']['turns']]
        fresh += [e for pattern in t['patterns'] for e in pattern['examples']]
        fresh += t['reading']['paragraphs']
        fresh += [t['guided_building']['model']]
        fresh += [p['model_answer'] for p in t['guided_building']['substitutions']]
        fresh += [p['model_answer'] for p in t['speaking_tasks']]
        runtime_overlap=runtime_example_overlaps(lesson) if lesson['schema_version']=='mandarin-topic-lesson/3.4.1' else set()
        overlap=({e['hanzi'] for e in fresh}&source_sentences)-set(allow_overlap)-runtime_overlap
        if overlap:raise ValueError('v3.1 new examples duplicate existing detail-card examples: '+repr(sorted(overlap)))
        # All written learner-facing utterances are supplied with pinyin and translation.
        for example in fresh:
            if not example.get('pinyin') or not example.get('english'):
                raise ValueError('missing pinyin/English in new teaching example')
    # Authoring: do not allow source/provenance in learner-facing source blocks.
    if lesson['schema_version'].endswith(('/3.0.0','/3.1.0','/3.2.0','/3.3.0','/3.4.0','/3.4.1')):
        forbidden={'report_intake','source_files','original_video','extraction_stats'}
        bad=[key for node in each_dict(lesson) for key in node if key in forbidden]
        if bad:raise ValueError('report-only field(s) in learner lesson: '+str(bad))
    check_progress(lesson)

def check_progress(lesson):
    """Core v3.3 checkpoint contract: unique section/checkpoint IDs, and every target_id names
    exactly one recorded item ID in this lesson (never an array position)."""
    progress=lesson.get('progress')
    if progress is None:return
    if progress.get('tracking_mode')!='checkpoints':raise ValueError('progress.tracking_mode must be checkpoints')
    ids=Counter(n['id'] for n in each_dict(lesson.get('sections',{})) if isinstance(n.get('id'),str))
    sids=[s['id'] for s in progress['sections']]
    cids=[c['id'] for s in progress['sections'] for c in s['checkpoints']]
    if len(sids)!=len(set(sids)):raise ValueError('duplicate progress section ID')
    if len(cids)!=len(set(cids)):raise ValueError('duplicate checkpoint ID')
    for s in progress['sections']:
        for c in s['checkpoints']:
            t=c.get('target_id')
            if t is not None and ids[t]!=1:raise ValueError(f'checkpoint {c["id"]} target {t} resolves to {ids[t]} items')
    if not any(not c['optional'] for s in progress['sections'] for c in s['checkpoints']):
        raise ValueError('progress needs at least one required checkpoint')

def checks_curriculum(doc,library=None):
    check_schema('curriculum.schema.json',doc)
    glob={t['id'] for t in load(HERE/'lesson_categories.json')['categories'] if t['status']=='active' and t.get('kind','topic')=='topic'}
    private={t['id'] for t in doc['course_topics']}
    if len(private)!=len(doc['course_topics']):raise ValueError('duplicate private course topic ID')
    for t in doc['course_topics']:
        if set(t['global_topic_ids'])-glob:raise ValueError('unknown global topic in private topic '+t['id'])
    sections=doc['sections']
    if len({s['section_id'] for s in sections})!=len(sections):raise ValueError('duplicate section ID')
    allp=[];unitids=[]
    for s in sections:
        if len({u['sequence'] for u in s['units']})!=len(s['units']):raise ValueError('duplicate unit sequence')
        for u in s['units']:
            unitids.append(u['unit_id'])
            if len({p['sequence'] for p in u['placements']})!=len(u['placements']):raise ValueError('duplicate placement sequence')
            allp += u['placements']
    if len(unitids)!=len(set(unitids)):raise ValueError('duplicate unit id')
    if len([p['placement_id'] for p in allp])!=len({p['placement_id'] for p in allp}):raise ValueError('duplicate placement id')
    intro=[]
    for p in allp:
        if set(p['course_topic_ids'])-private:raise ValueError('undefined course-private topic in placement')
        if set(p['introduced_syllabus_entry_ids'])&set(p['reviewed_syllabus_entry_ids']):raise ValueError('entry introduced AND reviewed in one placement')
        intro += p['introduced_syllabus_entry_ids']
    if len(intro)!=len(set(intro)):raise ValueError('a syllabus item is introduced in more than one course placement')
    if library is not None:
        known={load(f)['lesson_id'] for f in pathlib.Path(library).rglob('*.json')
               if isinstance(load(f),dict) and 'lesson_id' in load(f)}
        missing={p['lesson_id'] for p in allp}-known
        if missing:raise ValueError('unresolved lesson IDs: '+str(sorted(missing)))

def run_test():
    tests=[('character_lesson.schema.json','CHARACTER_LESSON_TEMPLATE.json'),
        ('topic_lesson.schema.json','TOPIC_LESSON_TEMPLATE.json'),
        ('general_lesson.schema.json','GRAMMAR_LESSON_TEMPLATE.json'),
        ('general_lesson.schema.json','DIALOGUE_LESSON_TEMPLATE.json'),
        ('general_lesson.schema.json','REVIEW_LESSON_TEMPLATE.json'),
        ('general_lesson.schema.json','GENERIC_LESSON_TEMPLATE.json'),
        ('curriculum.schema.json','CURRICULUM_HSK3_TEMPLATE.json'),
        ('curriculum.schema.json','CURRICULUM_CONVERSATIONAL_MANDARIN_TEMPLATE.json'),
        ('lesson_categories.schema.json','lesson_categories.json')]
    for schema,file in tests:
        check_schema(schema,load(HERE/file))
        if 'LESSON_TEMPLATE.json' in file:checks_lesson(load(HERE/file))
        if file.startswith('CURRICULUM_'):checks_curriculum(load(HERE/file))
        print('OK',file)
    cats=load(HERE/'lesson_categories.json')['categories']
    assert sum(c['status']=='active' and c.get('kind','topic')=='topic' for c in cats)==22
    assert sum(c['status']=='active' and c.get('kind')=='subtopic' for c in cats)==25
    print('All self-tests passed; 22 active global topics and 25 active subtopics')

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--self-test',action='store_true')
    ap.add_argument('--lesson',type=pathlib.Path);ap.add_argument('--schema',type=str)
    ap.add_argument('--catalog-ids',type=pathlib.Path)
    ap.add_argument('--curriculum',type=pathlib.Path);ap.add_argument('--library-dir',type=pathlib.Path)
    args=ap.parse_args()
    try:
        if args.self_test:run_test()
        if args.lesson:
            obj=load(args.lesson)
            if args.schema:check_schema(args.schema,obj)
            catalog=load(args.catalog_ids)['characters'] if args.catalog_ids else None
            checks_lesson(obj,catalog)
            print('VALID lesson:',obj['lesson_id'])
        if args.curriculum:
            doc=load(args.curriculum);checks_curriculum(doc,args.library_dir)
            print('VALID curriculum:',doc['curriculum_id'])
        if not (args.lesson or args.curriculum or args.self_test):ap.print_help()
    except (ValueError,KeyError,AssertionError) as err:
        print('INVALID:',str(err),file=sys.stderr);sys.exit(1)

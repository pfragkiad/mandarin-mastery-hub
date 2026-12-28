import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sentencePhraseEntries, vocabularyData } from './data-contract';
import { vocabularyFacetOptions, vocabularyKind, words } from './mandarin';

const raw = readFileSync('importer/hsk/hsk3_level6_1.0.1.json');
const source = JSON.parse(raw.toString());
const level6 = vocabularyData.entries.filter(e => e.hskLevel === 6);
const pronunciationReview = JSON.parse(readFileSync('importer/data/hsk-audio/pinyin-application-review.json', 'utf8')).rows as {
  entryId: string; recordedEntry: { pinyinDisplay: string }; applied: { pinyinDisplay: string };
}[];
const tatoebaImport = JSON.parse(readFileSync('reports/tatoeba-word-review/import.json', 'utf8'));
const acceptedTatoeba = new Set<string>(tatoebaImport.historical.acceptedIds);
const addedTatoeba = new Set<string>(tatoebaImport.batch002.acceptedIds);
const OWNER_APPROVED_PINYIN: Record<string, string> = {
  '这里有方便残疾人士的通道吗？': 'Zhèlǐ yǒu fāngbiàn cánjí rénshì de tōngdào ma?',
  '员工可通过手机完成考勤打卡。': 'Yuángōng kě tōngguò shǒujī wánchéng kǎoqín dǎkǎ.',
  '新政策提高了退休人员的福利。': 'Xīn zhèngcè tígāo le tuìxiū rényuán de fúlì.',
  '你看门口的公告了吗？': 'Nǐ kàn ménkǒu de gōnggào le ma?',
  '新旧制度之间设置了过渡期。': 'Xīn jiù zhìdù zhījiān shèzhì le guòdù qī.',
  '欢乐的笑声回荡在校园里。': 'Huānlè de xiàoshēng huídàng zài xiàoyuán lǐ.',
  '食堂为师生准备了可口的饭菜。': 'Shítáng wèi shīshēng zhǔnbèi le kěkǒu de fàncài.',
  '这款有别的颜色吗？': 'Zhè kuǎn yǒu biéde yánsè ma?',
  '厨师切碎辣椒后加入锅中。': 'Chúshī qiēsuì làjiāo hòu jiārù guō zhōng.',
  '这味道让我联想起家乡。': 'Zhè wèidào ràng wǒ liánxiǎng qǐ jiāxiāng.',
  '模特儿展示了设计师的新作品。': 'Mótèr zhǎnshì le shèjìshī de xīn zuòpǐn.',
  '他年轻时在外地念书。': 'Tā niánqīng shí zài wàidì niànshū.',
  '损坏设备的一方应承担赔偿责任。': 'Sǔnhuài shèbèi de yīfāng yīng chéngdān péicháng zérèn.',
  '你把头发染黑了？': 'Nǐ bǎ tóufa rǎn hēi le?',
  '亲身体验加深了学生对生态的认知。': 'Qīnshēn tǐyàn jiāshēn le xuéshēng duì shēngtài de rènzhī.',
  '那家公司被谁收购了？': 'Nà jiā gōngsī bèi shéi shōugòu le?',
  '这种材料只在特定条件下发生变化。': 'Zhèzhǒng cáiliào zhǐ zài tèdìng tiáojiàn xià fāshēng biànhuà.',
  '学校组织学生参加天文观测活动。': 'Xuéxiào zǔzhī xuéshēng cānjiā tiānwén guāncè huódòng.',
  '这种结构能够调节室内的空气流动。': 'Zhèzhǒng jiégòu nénggòu tiáojié shìnèi de kōngqì liúdòng.',
  '她在跳水比赛中完成了高难度动作。': 'Tā zài tiàoshuǐ bǐsài zhōng wánchéng le gāo nándù dòngzuò.',
  '铜具有良好的导电性能。': 'Tóng jùyǒu liánghǎo de dǎodiàn xìngnéng.',
  '工人挖开路面检查地下管道。': 'Gōngrén wā kāi lùmiàn jiǎnchá dìxià guǎndào.',
  '往年这时候也这么热吗？': 'Wǎngnián zhè shíhòu yě zhème rè ma?',
  '未经许可，外来人员不得进入。': 'Wèi jīng xǔkě, wàilái rényuán bùdé jìnrù.',
  '这一发现无疑推动了相关研究。': 'Zhè yī fāxiàn wúyí tuīdòng le xiāngguān yánjiū.',
  '新兴产业吸引了大量年轻人才。': 'Xīnxīng chǎnyè xīyǐn le dàliàng niánqīng réncái.',
  '野生动物在保护区内自由活动。': 'Yěshēng dòngwù zài bǎohùqū nèi zìyóu huódòng.',
  '工匠把银打造成精致的手镯。': 'Gōngjiàng bǎ yín dǎzào chéng jīngzhì de shǒuzhuó.',
  '最近涌现了不少新作品。': 'Zuìjìn yǒngxiàn le bùshǎo xīn zuòpǐn.',
  '你会演奏这首乐曲吗？': 'Nǐ huì yǎnzòu zhè shǒu yuèqǔ ma?',
  '专家对数据的可靠性提出了质疑。': 'Zhuānjiā duì shùjù de kěkàoxìng tíchū le zhìyí.',
  '影片配有中英文字幕。': 'Yǐngpiàn pèiyǒu zhōngyīngwén zìmù.',
};

describe('Level 6 imported vocabulary', () => {
  it('loads both compact parts below 9 MB with all current official IDs', () => {
    const index = JSON.parse(readFileSync('src/data/vocabulary/index.json', 'utf8'));
    const names = index.parts.filter((name: string) => name.startsWith('level-6'));
    expect(names).toEqual(['level-6-part-1.json', 'level-6-part-2.json']);
    for (const name of names) {
      const bytes = readFileSync(`src/data/vocabulary/${name}`);
      expect(bytes.byteLength).toBeLessThan(9_000_000);
      expect(bytes.toString().trim().split(/\r?\n/)).toHaveLength(902);
      expect(JSON.parse(bytes.toString())).toHaveLength(900);
    }
    expect(level6).toHaveLength(1800);
    expect(level6.map(e => e.hsk_index).sort((a, b) => a! - b!)).toEqual(source.entries.map((e: { id: number }) => e.id));
  });

  it('retains handoff fields, review statuses and field-level source evidence', () => {
    const hash = createHash('sha256').update(raw).digest('hex');
    for (const entry of level6) {
      const recorded = source.entries.find((row: { id: number }) => row.id === entry.hsk_index);
      expect(entry.simplified).toBe(recorded.headword);
      const applied = pronunciationReview.find(row => row.entryId === entry.id);
      if (applied) expect(applied.recordedEntry.pinyinDisplay).toBe(recorded.pinyin);
      expect(entry.pinyinDisplay).toBe(applied?.applied.pinyinDisplay ?? recorded.pinyin);
      expect(entry.studyMetadata?.sourceSha256).toBe(hash);
      expect(entry.studyMetadata?.meaningSource).toEqual(recorded.meaning_source);
      expect(entry.studyMetadata?.subtopicIds).toEqual(recorded.subtopic_ids);
      expect(entry.contentStatus).toBe('draft');
      // Word recordings come only from the owner's HSK 6 audio package: an entry either
      // carries its attached CDN recording or stays unrecorded (never TTS-substituted).
      if (entry.audio) {
        expect(entry.audio.recordingKind).toBe('word');
        expect(entry.audio.url).toMatch(/^\/__l5e\/assets-v1\//);
      }
      for (const ex of entry.examples) {
        expect(ex.tokens.map(t => t.text).join('')).toBe(ex.simplified);
        expect(ex.audio).toBeNull();
        if (addedTatoeba.has(ex.id)) {
          expect(ex.linguisticSource).toBe('tatoeba');
          expect(ex.reviewStatus).toBe('ai_review_pass');
          expect(ex.sourceReference?.['review']).toMatchObject({ kind: 'ai', status: 'Pass', batch: '002' });
          continue;
        }
        // The Pass-only overlay can remove a source example; match the exact
        // retained text rather than its old array position.
        const original = recorded.examples.find((row: { hanzi: string }) => row.hanzi.replace(/^\u00ad/, '') === ex.simplified);
        expect(original).toBeDefined();
        expect(ex.simplified).toBe(original.hanzi.replace(/^\u00ad/, ''));
        expect(ex.pinyinDisplay).toBe(OWNER_APPROVED_PINYIN[ex.simplified] ?? original.pinyin.replace(/^\u00ad /, ''));
        expect(ex.english).toBe(original.english);
        expect(ex.reviewStatus).toBe(acceptedTatoeba.has(ex.id) ? 'ai_review_pass' : original.review_status);
        const reference = { ...original.source_reference };
        if (reference.handoff) delete reference.entry_id;
        if (acceptedTatoeba.has(ex.id)) {
          const { review, ...retainedReference } = ex.sourceReference!;
          expect(review).toMatchObject({ kind: 'ai', status: 'Pass', version: 'v2-secondary-review' });
          expect(retainedReference).toEqual(reference);
        } else {
          expect(ex.sourceReference).toEqual(original.source_reference ? reference : undefined);
        }
        expect(ex.revision).toEqual(original.revision);
        expect(ex.tokens.map(t => t.text).join('')).toBe(ex.simplified);
        expect(ex.audio).toBeNull();
      }
    }
    expect(level6.flatMap(e => e.examples)).toHaveLength(3348);
    const exampleIds = new Set(vocabularyData.entries.flatMap(e => e.examples.map(ex => ex.id)));
    for (const row of tatoebaImport.historical.heldRows) expect(exampleIds.has(row.id)).toBe(false);
    // 1,313 originals + 65 first-round reviews + 13 second-round sandhi + 17 third-round global missing-audio clips.
    const applicationReview = JSON.parse(readFileSync('importer/data/hsk-audio/pinyin-application-review.json', 'utf8')).rows as { entryId: string; applied: { audio: unknown } }[];
    const setAside = new Set(applicationReview.filter(row => row.applied.audio === null).map(row => row.entryId));
    expect(level6.filter(e => e.audio).length).toBe(1408 - level6.filter(entry => setAside.has(entry.id)).length);
    const review = JSON.parse(readFileSync('importer/data/missing-audio/listening-review.json', 'utf8'));
    const clips = JSON.parse(readFileSync('importer/data/missing-audio/manifest.json', 'utf8')).clips;
    const reviewed = review.words.filter((row: { hskLevel: number }) => row.hskLevel === 6);
    expect(reviewed).toHaveLength(65);
    for (const selected of reviewed) {
      const entry = level6.find(e => e.id === selected.entryId);
      if (!entry) throw new Error(`Missing reviewed word ${selected.entryId}`);
      expect(entry.audio?.url).toContain(`missing-${clips[selected.clipId].sha256.slice(0, 16)}`);
      expect(entry.audio?.recordingKind).toBe('word');
    }
    const roundTwo = JSON.parse(readFileSync('importer/data/missing-audio/v2/review.json', 'utf8'));
    const roundTwoClips = JSON.parse(readFileSync('importer/data/missing-audio/v2/manifest.json', 'utf8')).clips;
    const selectedRoundTwo = roundTwo.words.filter((row: { hskLevel: number }) => row.hskLevel === 6);
    expect(selectedRoundTwo).toHaveLength(13);
    for (const selected of selectedRoundTwo) {
      const entry = level6.find(e => e.id === selected.entryId);
      expect(entry?.pinyinDisplay).toBe(selected.pinyinDisplay);
      expect(entry?.audio?.url).toContain(`missing-${roundTwoClips[selected.clipId].sha256.slice(0, 16)}`);
    }
    expect(level6.find(e => e.hsk_index === 4491)?.examples[1]?.importNormalization).toContain('U+00AD');
  });

  it('offers the new level in word and sentence pools', () => {
    const facets = vocabularyFacetOptions(words.filter(w => vocabularyKind(w) === 'word'), {
      collection: 'All collections', level: 'All levels', pos: 'All types',
    });
    expect(facets.levels).toContain('HSK 3.0 · 6');
    const phrases = sentencePhraseEntries(level6);
    expect(phrases.length).toBeGreaterThan(0);
    expect(phrases.every(e => e.hskLevel === 6 && e.contentStatus === 'draft')).toBe(true);
  });
});

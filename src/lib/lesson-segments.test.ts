import { describe, expect, it } from 'vitest';
import { segmentLessonExpression } from './lesson-segments';

const words: Record<string, string> = { 对不起: 'w-duibuqi', 请问: 'w-qingwen', 明天: 'w-mingtian', 见: 'w-jian', 你好: 'w-nihao' };
const lookup = (h: string) => words[h] ?? null;

describe('segmentLessonExpression', () => {
  it('splits 对不起请问 into the two words', () => {
    expect(segmentLessonExpression('对不起请问', lookup)).toEqual([
      { kind: 'word', text: '对不起', id: 'w-duibuqi' },
      { kind: 'word', text: '请问', id: 'w-qingwen' },
    ]);
  });
  it('prefers a one-character word over the character', () => {
    expect(segmentLessonExpression('明天见', lookup).map(s => s.kind)).toEqual(['word', 'word']);
  });
  it('falls back to characters only when no word matches', () => {
    expect(segmentLessonExpression('你好吗', lookup)).toEqual([
      { kind: 'word', text: '你好', id: 'w-nihao' },
      { kind: 'char', text: '吗' },
    ]);
  });
  it('keeps punctuation as plain text', () => {
    expect(segmentLessonExpression('你好！', lookup)[1]).toEqual({ kind: 'text', text: '！' });
  });

  // Overlapping words: 看中, 中文, 看 and 文 are all headwords.
  const overlap: Record<string, string> = { 看中: 'kanzhong', 中文: 'zhongwen', 看: 'kan', 文: 'wen', 书: 'shu', 文书: 'wenshu', 中: 'zhong' };
  const levels: Record<string, number> = { 看中: 6, 中文: 1, 文书: 7 };
  const find = (h: string) => overlap[h] ?? null;
  const texts = (segments: ReturnType<typeof segmentLessonExpression>) => segments.map(s => s.text);
  it('lets the recorded pinyin spacing rule out a word that crosses it', () => {
    // "kàn Zhōngwén": 看 is one token, 中文 the next.
    const guard = (start: number, end: number) => !(start < 1 && end > 1);
    expect(texts(segmentLessonExpression('看中文', find, guard))).toEqual(['看', '中文']);
  });
  it('without pinyin, prefers the reading built from the more common words', () => {
    const level = (h: string) => levels[h] ?? 99;
    expect(texts(segmentLessonExpression('看中文', find, undefined, level))).toEqual(['看', '中文']);
    expect(texts(segmentLessonExpression('中文书', find, undefined, level))).toEqual(['中文', '书']);
  });
  it('prefers fewer one-character leftovers when the two directions differ', () => {
    const lookup2 = (h: string) => ({ 上学: 'a', 学习: 'b', 好学习: 'c' } as Record<string, string>)[h] ?? null;
    expect(texts(segmentLessonExpression('好学习', lookup2))).toEqual(['好学习']);
  });
});

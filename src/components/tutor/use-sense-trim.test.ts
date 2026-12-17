import { describe, expect, it, vi, afterEach } from 'vitest';
import { createElement, useRef } from 'react';
import { render, cleanup } from '@testing-library/react';
import { joinSenses, splitSenses, useSenseTrim } from './use-sense-trim';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function PrintMeaning({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const fitted = useSenseTrim(ref, text, 2);
  return createElement('span', { ref, className: 'collection-sheet-meaning' }, fitted);
}

function measuredPrint(text: string, capacity: number) {
  vi.spyOn(window, 'getComputedStyle').mockReturnValue({ webkitLineClamp: '2' } as CSSStyleDeclaration);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(20);
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return (this.textContent?.length ?? 0) > capacity ? 30 : 20;
  });
  return render(createElement(PrintMeaning, { text })).container.textContent;
}

describe('collection print meaning fitting', () => {
  it('removes trailing semicolon sub-meanings until two lines fit', () => {
    expect(measuredPrint('heart; mind; soul', 11)).toBe('heart; mind');
  });
  it('keeps all sub-meanings when they already fit', () => {
    expect(measuredPrint('heart; mind; soul', 30)).toBe('heart; mind; soul');
  });
  it('keeps a long first sub-meaning intact even when it cannot fit', () => {
    expect(measuredPrint('a very long first meaning; second; third', 5)).toBe('a very long first meaning');
  });
  it('never removes a bracketed semicolon as a sub-meaning boundary', () => {
    expect(measuredPrint('to go (lit.; fig.); to leave', 18)).toBe('to go (lit.; fig.)');
  });
});

describe('card translation senses', () => {
  it('splits a translation at its semicolons so the last sense can be dropped', () => {
    const senses = splitSenses('"ears-out" component used in some Chinese characters (for example, 兑); archaic form of 八; kwukyel, an archaic hanja-based writing system used in Korea before the invention of hangul');
    expect(senses).toHaveLength(3);
    expect(joinSenses(senses.slice(0, 2))).toBe('"ears-out" component used in some Chinese characters (for example, 兑); archaic form of 八');
  });
  it('never splits at a semicolon inside brackets', () => {
    expect(splitSenses('to go (lit.; fig.); to leave')).toEqual(['to go (lit.; fig.)', 'to leave']);
  });
  it('always keeps the first sense, even when everything past it is trimmed', () => {
    const senses = splitSenses('west(ern); westward; occident');
    // The hook renders senses.slice(0, Math.max(1, shown)): a single-entry translation is never removed.
    expect(joinSenses(senses.slice(0, Math.max(1, 0)))).toBe('west(ern)');
    expect(splitSenses('one single sense')).toHaveLength(1);
  });
  it('drops only trailing senses, so a long translation shortens from the end', () => {
    const senses = splitSenses('to understand; bright, clear; clear-sighted; to look from afar');
    expect(joinSenses(senses.slice(0, Math.max(1, senses.length - 1)))).toBe('to understand; bright, clear; clear-sighted');
    expect(joinSenses(senses.slice(0, Math.max(1, senses.length - 3)))).toBe('to understand');
  });
});

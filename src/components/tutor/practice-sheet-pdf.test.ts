import { describe, expect, it, vi } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { preparePracticePdf } from './practice-sheet-pdf';

// Replace only browser rasterization; PDF creation and page dimensions remain real.
vi.mock('html2canvas-pro', () => ({ default: vi.fn(async () => ({
  toDataURL: () => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
})) }));

describe('practice PDF pages', () => {
  it.each([['A4', 595.2756, 841.8898], ['Letter', 612, 792]] as const)('keeps each article on its own %s page', async (paper, width, height) => {
    Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: Promise.resolve() } });
    const preview = document.createElement('div');
    preview.innerHTML = '<article class="practice-page">First page</article><article class="practice-page">Second page</article>';
    const blob = await preparePracticePdf(preview, paper);
    const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(reader.result as ArrayBuffer); reader.onerror = reject; reader.readAsArrayBuffer(blob);
    });
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(2);
    for (const page of pdf.getPages()) {
      expect(page.getWidth()).toBeCloseTo(width, 3);
      expect(page.getHeight()).toBeCloseTo(height, 3);
    }
    expect(document.querySelector('[aria-hidden="true"][style*="-10000px"]')).toBeNull();
  });
});
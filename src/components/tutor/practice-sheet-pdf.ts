import { PRACTICE_PAPER, type PracticePaper } from '@/lib/practice-layout';

/** Prepare from full-size copies of the shared sheet, never the narrow preview.
 * Each article becomes one PDF page, so no writing row is sliced at a page break.
 * Dependencies load only when the sheet opens. Everything stays in the browser. */
export async function preparePracticePdf(preview: HTMLElement, paper: PracticePaper): Promise<Blob> {
  const [{ PDFDocument }, { default: capture }] = await Promise.all([import('pdf-lib'), import('html2canvas-pro')]);
  await document.fonts.ready;
  const size = PRACTICE_PAPER[paper];
  const width = Math.round(size.width * 96 / 25.4);
  const height = Math.round(size.height * 96 / 25.4);
  const pdf = await PDFDocument.create();
  pdf.setTitle('Mandarin handwriting practice');
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `position:absolute;left:-10000px;top:0;width:${width}px;pointer-events:none;`;
  document.body.appendChild(host);
  try {
    for (const article of preview.querySelectorAll<HTMLElement>('.practice-page')) {
      const copy = article.cloneNode(true) as HTMLElement;
      copy.style.cssText = `width:${width}px;min-height:${height}px;height:auto;aspect-ratio:auto;border:0;border-radius:0;box-shadow:none;padding:45px 53px;`;
      host.appendChild(copy);
      const canvas = await capture(copy, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
      const image = await pdf.embedPng(canvas.toDataURL('image/png'));
      const page = pdf.addPage([size.width * 72 / 25.4, size.height * 72 / 25.4]);
      const fit = Math.min(page.getWidth() / image.width, page.getHeight() / image.height);
      page.drawImage(image, { x: (page.getWidth() - image.width * fit) / 2, y: page.getHeight() - image.height * fit, width: image.width * fit, height: image.height * fit });
      copy.remove();
    }
    const bytes = await pdf.save();
    return new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' });
  } finally { host.remove(); }
}

/** Called synchronously by the ready Download button to preserve mobile activation. */
export async function downloadPracticePdf(blob: Blob, filename: string): Promise<void> {
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (error) { if ((error as DOMException).name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { detailInlineWidth, RecordDetailTitle } from './record-detail-title';

const head = (container: HTMLElement) => container.querySelector('.catalog-detail-head') as HTMLElement;

describe('Record detail heading', () => {
  it('measures the full reading line even when its wrappers are already narrowed or have no box', () => {
    const { container } = render(<span className="catalog-detail-reading"><span className="multi-reading"><span className="multi-reading-part"><span>chē</span><button>Audio</button></span><button>+1 reading</button></span></span>);
    const reading = container.querySelector<HTMLElement>('.catalog-detail-reading')!;
    const group = reading.querySelector<HTMLElement>('.multi-reading')!;
    const part = reading.querySelector<HTMLElement>('.multi-reading-part')!;
    reading.style.columnGap = '8px';
    group.style.columnGap = '8px';
    part.style.columnGap = '8px';
    for (const wrapper of [reading, group, part]) Object.defineProperty(wrapper, 'offsetWidth', { configurable: true, value: 0 });
    for (const [element, width] of [[part.children[0], 32.25], [part.children[1], 70.5], [group.children[1], 84.5]] as const) {
      Object.defineProperty(element, 'offsetWidth', { value: Math.round(width) });
      vi.spyOn(element!, 'getBoundingClientRect').mockReturnValue({ width } as DOMRect);
    }
    expect(detailInlineWidth(reading)).toBe(203.25);
  });
  it('keeps identity pills inside the pinyin row, before the translation, with no measured relocation', () => {
    const { container } = render(<RecordDetailTitle hanzi="車" pinyin="chē" meaning="car; vehicle" script="Traditional" pill={<span>Radical #159</span>}/>);
    const info = container.querySelector('.catalog-detail-info')!;
    const pills = info.querySelector('.catalog-detail-pinyin-row > .catalog-detail-pills');
    expect(pills).not.toBeNull();
    expect(pills!.previousElementSibling).toHaveClass('catalog-detail-reading');
    expect(info.querySelector(':scope > .catalog-detail-pills')).toBeNull();
    expect(info.querySelector('h2')!.compareDocumentPosition(pills!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });
  it('returns the information beside the hanzi when the card is wide again, whatever width the stretched facts row reports', () => {
    // The facts row stretches to its block: once stacked it is as wide as the whole row.
    // Only its own items may count, or narrowing would never be undone by widening.
    const width = (element: HTMLElement) => element.matches('.catalog-detail-glyph-row') ? 900
      : element.matches('.record-metadata-summary') ? 900
      : element.tagName === 'STRONG' ? 100
      : element.matches('.catalog-detail-state') ? 120
      : element.closest('.record-metadata-summary') ? 90 : 0;
    const spies = [
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) { return { width: width(this) } as DOMRect; }),
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) { return width(this); }),
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) { return width(this); }),
      vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) { return width(this); }),
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(100),
    ];
    try {
      const { container } = render(<RecordDetailTitle hanzi="车" pinyin="chē" meaning="car; vehicle" stateControl={<button>Bookmark</button>} metadataSummary={<span>Written #361</span>} metadataDetails={<dl><dt>Stroke count</dt><dd>4</dd></dl>}/>);
      const row = container.querySelector('.catalog-detail-glyph-row')!;
      expect(row).not.toHaveClass('has-state-corner');
      expect(row).not.toHaveClass('has-corner-above-reading');
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });
  it('starts full facts folded by default and toggles them without changing the card face', () => {
    const { getByRole, queryByText } = render(<RecordDetailTitle hanzi="很" metadataSummary={<span>Written #88</span>} metadataDetails={<dl><dt>Stroke count</dt><dd>9</dd></dl>}/>);
    expect(queryByText('Stroke count')).toBeNull();
    fireEvent.click(getByRole('button', { name: 'Facts' }));
    expect(queryByText('Stroke count')).not.toBeNull();
    expect(getByRole('button', { name: 'Facts' }).getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(getByRole('button', { name: 'Facts' }));
    expect(queryByText('Stroke count')).toBeNull();
  });

  it('resets expanded facts to collapsed when selecting another record', () => {
    const props = { hanzi: '很', metadataSummary: <span>Written #88</span>, metadataDetails: <dl><dt>Stroke count</dt><dd>9</dd></dl> };
    const { rerender, queryByText, getByRole } = render(<RecordDetailTitle {...props}/>);
    expect(queryByText('Stroke count')).toBeNull();
    fireEvent.click(getByRole('button', { name: 'Facts' }));
    expect(queryByText('Stroke count')).not.toBeNull();
    rerender(<RecordDetailTitle {...props} hanzi="好"/>);
    expect(queryByText('Stroke count')).toBeNull();
  });

  it('copies the whole headword once without activating its glyph hint', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const openHint = vi.fn();
    const { getByRole, getAllByRole } = render(<RecordDetailTitle hanzi="可以" glyphContent={<span onClick={openHint}>可以</span>}/>);
    expect(getAllByRole('button', { name: 'Copy 可以' })).toHaveLength(1);
    fireEvent.click(getByRole('button', { name: 'Copy 可以' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('可以'));
    expect(openHint).not.toHaveBeenCalled();
  });

  it('does not expose Recall answers through copying', () => {
    const { queryByRole } = render(<RecordDetailTitle hanzi="以" hideCopy/>);
    expect(queryByRole('button', { name: 'Copy 以' })).toBeNull();
  });

  it('does not copy numbered BabelStone component identities or their PUA drawings', () => {
    const { queryByRole } = render(<RecordDetailTitle hanzi="{48}" glyphContent="\uE000"/>);
    expect(queryByRole('button', { name: 'Copy {48}' })).toBeNull();
  });

  it('places pinyin and pills beside the hero with the translation below and bookmark at the far right', () => {
    const { container } = render(<RecordDetailTitle hanzi="今天天气怎么样？" pinyin="Jīntiān tiānqì zěnmeyàng?" meaning="How is the weather today?"/>);
    const row = head(container).querySelector('.catalog-detail-glyph-row') as HTMLElement;
    expect([...row.children].map(node => node.tagName)).toEqual(['STRONG', 'DIV']);
    const info = row.querySelector('.catalog-detail-info') as HTMLElement;
    expect([...info.children].map(node => node.className || node.tagName)).toEqual(['catalog-detail-top-row', 'H2']);
    expect(head(container).querySelector('strong')?.textContent).toBe('今天天气怎么样？');
    expect(head(container).querySelector('h2')?.textContent).toBe('How is the weather today?');
  });

  it('puts the meanings pill at the end of the translation, on the same line', () => {
    const { container } = render(<RecordDetailTitle hanzi="要" pinyin="yào" meaning="to want" meaningExtra={<button type="button" className="more-readings-badge">+8 meanings</button>}/>);
    const h2 = head(container).querySelector('h2') as HTMLElement;
    expect(h2.textContent).toBe('to want\u2060+8 meanings');
    expect(h2.querySelector('.more-readings-badge')).not.toBeNull();
  });

  it('puts the audio control on the pinyin line, vertically centered with it', () => {
    const { container } = render(<RecordDetailTitle hanzi="我" pinyin="wǒ" meaning="I" audio={<button type="button" aria-label="Listen to 我"/>}/>);
    const row = head(container).querySelector('.catalog-detail-pinyin-row') as HTMLElement;
    const reading = row.querySelector('.catalog-detail-reading') as HTMLElement;
    expect(reading.firstElementChild?.className).toBe('pinyin');
    expect(reading.querySelector('button[aria-label="Listen to 我"]')).not.toBeNull();
    expect(row.querySelector('button[aria-label="Listen to 我"]')).not.toBeNull();
    expect(row.className).toBe('catalog-detail-pinyin-row');
  });

  it('tells the layout how many glyphs to fit so a long phrase keeps its translation readable', () => {
    const { container } = render(<RecordDetailTitle hanzi="我的生日是八月八号。" pinyin="Wǒ de shēngrì shì bā yuè bā hào." meaning="My birthday is August 8."/>);
    expect(head(container).style.getPropertyValue('--detail-chars')).toBe('10');
    expect(head(container).querySelector('strong')?.getAttribute('lang')).toBe('zh-CN');
  });

  it('marks traditional forms and falls back when a reading or meaning is missing', () => {
    const { container } = render(<RecordDetailTitle hanzi="中" script="Traditional"/>);
    expect(head(container).querySelector('strong')?.className).toBe('traditional-character');
    expect(head(container).querySelector('.pinyin')?.textContent).toBe('Pinyin not recorded');
    expect(head(container).querySelector('h2')?.textContent).toBe('No English meaning recorded yet');
    expect(head(container).querySelector('.traditional-pill')?.textContent).toBe('Traditional');
  });

  it('places identity pills consecutively on the pinyin line and keeps the bookmark alone at the far right', () => {
    const { container } = render(<RecordDetailTitle hanzi="一" pinyin="yī" meaning="one" pill={<span>Radical #1</span>} stateControl={<button type="button" aria-label="Save 一"/>}/>);
    const topRow = head(container).querySelector('.catalog-detail-top-row') as HTMLElement;
    const pinyinRow = topRow.querySelector('.catalog-detail-pinyin-row') as HTMLElement;
    expect([...pinyinRow.children].map(node => node.className)).toEqual(['catalog-detail-reading', 'catalog-detail-pills']);
    expect(pinyinRow.querySelector('.catalog-detail-pills')?.textContent).toBe('Radical #1');
    expect(topRow.querySelector('.catalog-detail-state button[aria-label="Save 一"]')).not.toBeNull();
    expect(pinyinRow.querySelector('button[aria-label="Save 一"]')).toBeNull();
  });

  it('drops the separate pinyin line when each reading line carries its own speaker', () => {
    const { container } = render(<RecordDetailTitle hanzi="了" pinyin="le / liǎo" readingsInMeaning meaningContent={<h2 className="reading-meanings">lines</h2>}/>);
    expect(head(container).querySelector('.catalog-detail-pinyin-row')).toBeNull();
    const info = head(container).querySelector('.catalog-detail-info') as HTMLElement;
    expect([...info.children].map(node => node.className)).toEqual(['reading-meanings']);
  });

  it('keeps the single selected hanzi in the title and puts a form switch on its own row below the meaning', () => {
    const { container } = render(<RecordDetailTitle hanzi="钅" pinyin="jīn" meaning="gold" glyphClassName="card-ink-radical" formSwitch={<div className="form-switch">switch</div>}/>);
    expect(head(container).querySelector('.catalog-detail-glyph-row > strong')?.textContent).toBe('钅');
    expect(head(container).querySelector('.catalog-detail-glyph-row > strong')?.className).toBe('card-ink-radical');
    expect(head(container).querySelector('.form-switch')).toBeNull();
    const title = container.querySelector('.catalog-detail-title') as HTMLElement;
    expect([...title.children].map(node => node.className)).toEqual(['catalog-detail-head', 'catalog-detail-forms']);
  });

  it('marks a one-glyph tile as a square box and leaves a multi-character headword as a wide one', () => {
    const single = render(<RecordDetailTitle hanzi="车" pinyin="chē" meaning="cart"/>);
    expect(head(single.container).querySelector('.catalog-detail-glyph-row > strong')?.hasAttribute('data-single-glyph')).toBe(true);
    const multi = render(<RecordDetailTitle hanzi="电话" pinyin="diànhuà" meaning="telephone"/>);
    expect(head(multi.container).querySelector('.catalog-detail-glyph-row > strong')?.hasAttribute('data-single-glyph')).toBe(false);
  });

  it('judges the square by the glyph actually shown, so a numbered component label stays a wide box', () => {
    const glyph = render(<RecordDetailTitle hanzi="{48}" glyphContent="ﹼ" meaning="bottom of 年"/>);
    expect(head(glyph.container).querySelector('.catalog-detail-glyph-row > strong')?.hasAttribute('data-single-glyph')).toBe(true);
    const label = render(<RecordDetailTitle hanzi="{48}" glyphContent="{48}" meaning="bottom of 年"/>);
    expect(head(label.container).querySelector('.catalog-detail-glyph-row > strong')?.hasAttribute('data-single-glyph')).toBe(false);
  });

  it('keeps a record-specific source ⓘ in the top-right pills row rather than beside the hanzi', () => {
    const { container } = render(<RecordDetailTitle hanzi="地" pinyin="dì / de" meaning="earth" pill={<span>Character</span>} source="Reading-specific meanings: Taiwan MOE"/>);
    expect(head(container).querySelector('.catalog-detail-glyph-row > .source-info-trigger')).toBeNull();
    const pinyinRow = head(container).querySelector('.catalog-detail-pinyin-row') as HTMLElement;
    expect(pinyinRow.querySelector('.source-info-trigger')?.getAttribute('aria-label')).toBe('Source details');
  });
});

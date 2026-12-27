"""Browser regression for tone-pair layout across full/slim and bottom navigation.
Run against the supervised preview with: python3 scripts/check-tone-pair-layout.py
Screenshots are kept in /tmp/browser/tone-transition, never in the repository.
"""
import asyncio, re
from pathlib import Path
Path("/tmp/browser/tone-transition").mkdir(parents=True, exist_ok=True)
from playwright.async_api import async_playwright, expect

WIDTHS=sorted(set(range(320,1281,10))|{1027,1025,1024,1023,851,850,849,820,810},reverse=True)

async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  page=await browser.new_page(viewport={'width':1280,'height':1800})
  page.on('pageerror',lambda e: print('PAGEERROR:',e))
  try:
   await page.goto('http://localhost:8080/pinyin/tone-pairs',wait_until='domcontentloaded')
   matrix=page.get_by_role('group',name='Tone pairs by dictionary tones',exact=True)
   filters=page.get_by_role('group',name='Tone pair filter',exact=True)
   cells=matrix.get_by_role('button',name=re.compile(r'^\d \+ .*;')).filter(visible=True)
   await expect(page.get_by_role('button',name='Shrink menu to icons',exact=True)).to_be_visible()
   await expect(page.get_by_text('Loading words…',exact=True)).to_be_hidden()
   await expect(cells).to_have_count(20)
   horizontal=matrix.get_by_text('Second syllable →',exact=True)
   vertical=matrix.get_by_text('← First syllable',exact=True)
   await expect(horizontal).to_be_visible()
   await expect(vertical).to_be_visible()
   axes=await matrix.evaluate('''root=>{
    const h=root.querySelector('.tone-matrix-position.is-second'),v=root.querySelector('.tone-matrix-position.is-first');
    const headers=Array.from(root.querySelectorAll('.tone-matrix-axis'));
    const cells=Array.from(root.querySelectorAll('.tone-matrix-cell'));
    const hr=h.getBoundingClientRect(),vr=v.getBoundingClientRect(),first=cells[0].getBoundingClientRect(),last=cells.at(-1).getBoundingClientRect();
    return {above:hr.bottom<=headers[0].getBoundingClientRect().top,left:vr.right<=headers[5].getBoundingClientRect().left,
     aligned:Math.abs(hr.left-first.left)<1&&Math.abs(hr.right-last.right)<1,
     centred:Math.abs((vr.top+vr.bottom)/2-(first.top+last.bottom)/2)<1,
     lines:['::before','::after'].every(p=>getComputedStyle(h,p).borderTopWidth==='1px'),vertical:getComputedStyle(v).writingMode==='vertical-rl'};
   }''')
   assert all(axes.values()),axes
   await matrix.screenshot(path='/tmp/browser/tone-transition/mockup-axes.png')
   print('PASS mockup axes above columns and beside rows, aligned rules and centred vertical title',axes,flush=True)
   await expect(matrix.get_by_text('Tone 1',exact=True)).to_have_count(2)
   await expect(matrix.get_by_text('Tone 4',exact=True)).to_have_count(2)
   labels=await matrix.evaluate('''root=>Array.from(root.querySelectorAll('.tone-matrix-axis')).filter(el=>el.textContent==='Tone 1').map(el=>{const c=getComputedStyle(el);return {size:c.fontSize,weight:c.fontWeight,color:c.color,gap:c.gap}})''')
   assert len(labels)==2 and labels[0]==labels[1],labels
   print('PASS first-tone column matches top-row Tone labels',labels,flush=True)
   await page.evaluate('document.fonts.ready')
   for menu in ['full','rail']:
    await page.set_viewport_size({'width':1280,'height':1800})
    if menu=='rail':
     await page.get_by_role('button',name='Shrink menu to icons',exact=True).click()
     await expect(page.get_by_role('button',name='Show full menu',exact=True)).to_be_visible()
    for axis in ['first','second']:
     if axis=='second':
      await page.set_viewport_size({'width':849,'height':1800})
      await expect(filters).to_be_visible()
      await filters.get_by_role('combobox',name='Filter syllable position',exact=True).click()
      await page.get_by_role('option',name='Second syllable',exact=True).click()
      await filters.get_by_role('button',name='Neutral',exact=True).click()
      await expect(cells).to_have_count(4)
     elif menu=='rail':
      await page.set_viewport_size({'width':849,'height':1800})
      await expect(filters).to_be_visible()
      await filters.get_by_role('combobox',name='Filter syllable position',exact=True).click()
      await page.get_by_role('option',name='First syllable',exact=True).click()
      await expect(cells).to_have_count(5)
     states={}
     switches=[]
     for direction,widths in [('narrow',WIDTHS),('wide',list(reversed(WIDTHS)))]:
      seen_selector=False
      last=None
      changed=[]
      for width in widths:
       await page.set_viewport_size({'width':width,'height':1800})
       toggle=page.get_by_role('button',name='Shrink menu to icons' if menu=='full' else 'Show full menu',exact=True)
       if width>850: await expect(toggle).to_be_visible()
       else: await expect(toggle).to_be_hidden()
       await page.wait_for_function("() => !document.querySelector('.main-shell').getAnimations().some(a=>a.playState==='running')")
       selector=await filters.is_visible()
       if selector:
        await expect(horizontal).to_be_hidden()
        await expect(vertical).to_be_hidden()
       else:
        await expect(horizontal).to_be_visible()
        await expect(vertical).to_be_visible()
       if last is not None and selector!=last: changed.append(width)
       last=selector
       if width<=850: assert selector,(menu,axis,direction,width,'bottom navigation restored grid')
       if direction=='narrow':
        if seen_selector: assert selector,(menu,axis,width,'selector reverted while narrowing')
        seen_selector=seen_selector or selector
        states[width]=selector
       else: assert selector==states[width],(menu,axis,width,'direction-dependent layout')
       await expect(cells).to_have_count((5 if axis=='first' else 4) if selector else 20)
       assert await matrix.evaluate('''root=>Array.from(root.querySelectorAll('.tone-matrix-cell')).filter(el=>el.getBoundingClientRect().width).every(el=>{const p=el.querySelector('.pinyin').getBoundingClientRect();const a=el.querySelector('.tone-matrix-audio').getBoundingClientRect();return Math.abs((p.top+p.bottom)/2-(a.top+a.bottom)/2)<1})'''),(menu,axis,width,'audio wrapped')
       if menu=='full' and axis=='first' and direction=='narrow' and width in [1280,851,850,390]:
        await page.screenshot(path=f'/tmp/browser/tone-transition/{width}.png')
      assert len(changed)==1,(menu,axis,direction,changed)
      switches.append((direction,changed))
     print('PASS',menu,axis,len(WIDTHS)*2,'actual resizes; one transition each direction;',switches,flush=True)
   # Fresh loads at the previously reverting widths must show the same layout.
   for width in [1027,1024,851,850,849,830,820,810,390]:
    await page.set_viewport_size({'width':width,'height':1800})
    await page.reload(wait_until='domcontentloaded')
    await expect(page.get_by_text('Loading words…',exact=True)).to_be_hidden()
    await expect(matrix).to_be_visible()
    if width<=850: await expect(filters).to_be_visible()
    await expect(cells).to_have_count(4 if (await filters.is_visible()) else 20)
   print('PASS fresh loads through navigation boundary; Neutral retained',flush=True)
  except Exception:
   print('FAILED at',page.url)
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path='/tmp/browser/tone-transition/failure.png')
   raise
  await browser.close()
asyncio.run(main())

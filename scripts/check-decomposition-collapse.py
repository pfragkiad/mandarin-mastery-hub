import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect
OUT=Path('/tmp/browser/decomposition-collapse'); OUT.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=15000)
CASES=[('character','/characters?tab=Characters&id=Characters%3A%E6%88%91&card=decomposition'),('word','/vocabulary?tab=word&word=b7339cc1-0af4-43f5-b7de-90ce791e5444&card=decomposition')]
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True)
  page=await b.new_page(viewport={'width':1280,'height':1800})
  try:
   for case,url in CASES:
    await page.goto('http://localhost:8080'+url,wait_until='domcontentloaded')
    for source,op in [('BabelStone G-source 1','⿻'),('Hanzi graphical structure','⿰')]:
     tree=page.get_by_role('list',name=source,exact=True).filter(has=page.get_by_role('button',name='我: quick card',exact=True))
     await expect(tree).to_be_visible()
     names=tree.locator('..').get_by_role('switch',name='Structure names',exact=True)
     await names.check()
     operator=tree.locator('li.decomposition-operator').first
     await operator.locator(':scope > .decomposition-node').get_by_role('button',name=f'Collapse {op} decomposition',exact=True).click()
     await expect(operator.locator(':scope > ul')).to_be_hidden()
     await names.uncheck()
     await expect(operator.locator(':scope > ul')).to_be_visible()
     if source=='BabelStone G-source 1':
      marker=tree.locator('li.decomposition-operator > .decomposition-node > .decomposition-position.has-icon > .decomposition-position-icon').filter(visible=True)
      await expect(marker).to_have_count(1)
      await expect(marker).to_be_visible()
      await expect(marker).to_have_attribute('aria-label','first')
      assert await marker.locator('rect').evaluate_all("rs=>rs.map(r=>r.getAttribute('x'))")==['3','8']
      group=marker.locator('../../..')
      toggle=group.locator(':scope > .decomposition-node').get_by_role('button',name='Collapse ⿱ decomposition',exact=True)
      await expect(toggle).to_be_visible()
      reference=tree.get_by_role('button',name='Expand 扌 decomposition',exact=True)
      for control in [toggle,reference]:
       assert await control.evaluate("e=>[getComputedStyle(e).width,getComputedStyle(e).height]")==['24px','24px']
      await toggle.click()
      await expect(group.locator(':scope > ul')).to_be_hidden()
      await names.check()
      await expect(group.locator(':scope > ul')).to_be_hidden()
      await names.uncheck()
      await expect(group.locator(':scope > ul')).to_be_hidden()
      await group.locator(':scope > .decomposition-node').get_by_role('button',name='Expand ⿱ decomposition',exact=True).click()
      await expect(group.locator(':scope > ul')).to_be_visible()
     await tree.screenshot(path=str(OUT/f'{case}-{op}-wide.png'))
     await page.set_viewport_size({'width':390,'height':1800})
     await expect(operator.locator(':scope > ul')).to_be_visible()
     await tree.screenshot(path=str(OUT/f'{case}-{op}-narrow.png'))
     await page.set_viewport_size({'width':1280,'height':1800})
     await names.check()
     await expect(operator.locator(':scope > ul')).to_be_hidden()
     await operator.locator(':scope > .decomposition-node').get_by_role('button',name=f'Expand {op} decomposition',exact=True).click()
     await names.uncheck()
     await tree.get_by_role('button',name='Collapse 我 decomposition',exact=True).click()
     await expect(tree.locator('li.decomposition-owning-root > ul')).to_be_hidden()
     await tree.get_by_role('button',name='Expand 我 decomposition',exact=True).click()
     await expect(operator.locator(':scope > ul')).to_be_visible()
     print(f'PASS {case}/{source}: collapse-hide, restored state, glyph collapse, wide/narrow'+(' and overlaid slot icon' if op=='⿻' else ''))
  except Exception:
   print('FAILED at',page.url)
   if page.url!='about:blank': print(await page.locator('body').aria_snapshot())
   raise
  finally: await b.close()
asyncio.run(main())

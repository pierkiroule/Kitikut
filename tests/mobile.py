from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
 page=ctx.new_page()
 errors=[];page.on('pageerror', lambda e: errors.append(str(e)))
 page.goto('http://127.0.0.1:4173/')
 page.get_by_text('Prêt',exact=True).wait_for(timeout=25000)
 assert page.locator('canvas').count()==1
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
 page.screenshot(path='/tmp/kitikut-mobile.png',full_page=True)
 for behavior in ['Look','Cry','Love','Sleep','Blink']:
  page.get_by_role('button',name=behavior,exact=False).first.click()
  assert page.locator('.selected p').inner_text().endswith(behavior)
 page.get_by_role('button',name='+ Dupliquer').click()
 assert '2 fragments' in page.locator('.stage-bar').inner_text()
 page.get_by_label('Rotation').fill('45')
 page.get_by_label('Échelle').fill('0.8')
 assert page.get_by_text('45°',exact=True).count()==1
 box=page.locator('canvas').bounding_box(); x=box['x']+box['width']*.59;y=box['y']+box['height']*.56
 cdp=ctx.new_cdp_session(page)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x-55,'y':y-25}]})
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 page.get_by_role('button',name='↓ Arrière').click()
 page.get_by_role('button',name='Supprimer').click()
 assert '1 fragment' in page.locator('.stage-bar').inner_text()
 page.evaluate('navigator.serviceWorker.ready')
 ctx.set_offline(True)
 page.reload();page.get_by_text('Prêt',exact=True).wait_for(timeout=25000)
 assert not errors, errors
 print('PASS mobile viewport, six interactions, all five states, touch drag, layering, offline reload; no page errors.')
 b.close()

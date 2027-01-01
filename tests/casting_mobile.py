from playwright.sync_api import sync_playwright
ids=['Boussole','Nuage','Porte','Pelote','Bateau','Œil','Papillon','Pousse','Main','Galet','Plume','Sablier']
photo_ids=dict(zip(['Boussole','Nuage','Porte','Pelote','Bateau','Papillon','Main','Galet','Plume','Sablier'],['compass','cloud','door','thread','boat','butterfly','hand','stone','feather','hourglass']))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
 page=ctx.new_page();errors=[];failed=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.on('response',lambda r:failed.append((r.status,r.url)) if r.status>=400 else None)
 page.goto('http://127.0.0.1:4173/')
 for name in ids:
  page.get_by_role('button',name='Voir vivre '+name,exact=True).click()
  d=page.get_by_role('dialog'); d.locator('canvas').wait_for(timeout=15000)
  d.get_by_role('button',name='Auto',exact=True).wait_for()
  # The WebGL canvas is appended before assets finish loading; wait for ready state.
  d.get_by_text('Chargement…',exact=True).wait_for(state='hidden',timeout=20000)
  assert not d.get_by_text('Rendu WebGL indisponible.',exact=True).count(),name
  if name in photo_ids:
   assert photo_ids[name] in (d.locator('canvas').get_attribute('data-photo-atlases') or '').split(','),name+' photographic atlas did not load'
  mode=d.get_by_role('button',name='Éclore',exact=True) if name=='Pousse' else d.get_by_role('button',name='Auto',exact=True)
  mode.click();page.wait_for_timeout(300)
  if name=='Pousse':
   page.wait_for_timeout(1500);d.screenshot(path='/tmp/kitikut-sprout-casting.png')
  d.get_by_role('button',name='Fermer ×').click();print('PASS',name,flush=True)
 assert not errors,errors
 assert not failed,failed
 page.get_by_role('button',name='Révéler ma création').click();page.get_by_role('button',name='Essayer un exemple').click();page.get_by_role('button',name='Révéler mon collage →').click();page.get_by_role('button',name='▶ Lancer le clip de 30 s').wait_for();page.wait_for_function("!document.querySelector('.film-loading')",timeout=20000)
 page.get_by_label('Position dans le clip').fill('15');page.wait_for_timeout(500)
 assert not errors,errors
 page.evaluate('navigator.serviceWorker.ready');ctx.set_offline(True);page.reload();page.get_by_role('button',name='Voir vivre Pousse').click();page.get_by_role('dialog').get_by_text('Chargement…',exact=True).wait_for(state='hidden',timeout=20000)
 assert not page.get_by_text('Rendu WebGL indisponible.',exact=True).count()
 print('PASS 12 castings, film, offline',flush=True);b.close()

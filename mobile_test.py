"""Touch workflow with simulated GPS and offline reload. Serve dist on localhost."""
import sys
from playwright.sync_api import sync_playwright,expect
from shutil import which
import http.server,threading,functools
webkit='--webkit' in sys.argv
if webkit:
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory='dist'))
 threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.webkit.launch(executable_path=p.webkit.executable_path) if '--webkit' in sys.argv else p.chromium.launch(executable_path=which('chromium'))
 c=b.new_context(viewport={'width':360,'height':720},is_mobile=True,has_touch=True,permissions=['geolocation'],geolocation={'latitude':37.94,'longitude':-107.81,'accuracy':8},ignore_https_errors=True)
 t=c.new_page()
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(14000)
 t.goto('http://127.0.0.1:'+ (str(server.server_port) if webkit else sys.argv[1] if len(sys.argv)>1 else '4295')+'/',wait_until='domcontentloaded')
 t.wait_for_selector('.marker-cluster')
 t.wait_for_function('!!navigator.serviceWorker.controller')
 def tap(s):t.get_by_text(s,exact=True).first.tap()
 def field():t.locator('.field>button').tap()
 def shot(s):
  if '--capture' in sys.argv:t.screenshot(path='../scratch/'+s+'.png')
 shot('mobile')
 for w,h in [(320,568),(844,390),(768,1024),(360,720)]:
  t.set_viewport_size({'width':w,'height':h})
  t.wait_for_timeout(400)
  assert t.evaluate("document.body.scrollWidth<=innerWidth")
  for selector in ['.field>button','.locate','.histOpen','[aria-label=Filters]']:
   assert t.locator(selector).evaluate('e=>{let r=e.getBoundingClientRect();return r.height>=44&&r.width>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}'),(w,selector)
  t.get_by_label('Filters',exact=True).tap()
  t.get_by_label('Filter records').fill('gold')
  t.get_by_label('Filter records').fill('')
  t.get_by_label('Filters',exact=True).tap()
  print('touch controls',w,h)
 t.locator('.locate').tap()
 t.get_by_text('GPS ±8 m').wait_for()
 field()
 tap('Save GPS fix')
 t.get_by_label('Waypoint name').fill('Creek crossing')
 t.get_by_label('Field notes').fill('Check gravel')
 tap('Save waypoint')
 t.get_by_text('Waypoint saved').wait_for()
 shot('notes')
 tap('Save area around center')
 t.locator('.tools').get_by_text('Verify in airplane mode.',exact=False).or_(t.get_by_text('Localities saved.',exact=False)).wait_for(timeout=60000)
 print(t.locator('.tools').inner_text()[-300:])
 tap('Save history · 15 MB')
 t.get_by_text('Collection, scans and lore saved.',exact=False).wait_for(timeout=60000)
 if webkit:
  # WebKit's simulated network switch can reject navigation before the worker.
  # Stop the real origin and prevent all third-party network requests.
  server.shutdown()
  server.server_close()
  t.route('https://**/*',lambda r:r.abort())
  t.add_init_script('Object.defineProperty(navigator,"onLine",{get:()=>false})')
 else:
  c.set_offline(True)
 t.reload(wait_until='domcontentloaded')
 t.wait_for_selector('.leaflet-marker-icon')
 print('offline',t.locator('.status').inner_text())
 shot('offline')
 field()
 t.get_by_text('Check gravel').wait_for()
 with t.expect_download() as d:tap('Export GeoJSON')
 assert 'Creek crossing' in open(d.value.path()).read()
 field()
 t.locator('.histOpen').tap()
 t.get_by_text('Lore',exact=True).tap()
 t.get_by_text('Rip Van Winkle',exact=True).wait_for()
 t.get_by_text('Close ×',exact=True).tap()
 assert not errors,errors
 print('GPS, waypoint, offline restart, localities, notes, export and lore passed')
 b.close()

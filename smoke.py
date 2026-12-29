"""Run with a local server serving dist on port 4210."""
from playwright.sync_api import sync_playwright,expect
from shutil import which
import json
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=which("chromium"))
    t=b.new_page()
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.route('https://**/*',lambda r:r.abort())
    t.goto('http://127.0.0.1:4210/')
    t.wait_for_selector('.marker-cluster')
    print(t.locator('.status').inner_text())
    f=t.get_by_label('Filter records')
    f.fill('unmatched-000000')
    expect(t.locator('.leaflet-marker-icon')).to_have_count(0)
    f.fill('gold')
    t.wait_for_selector('.leaflet-marker-icon')
    t.locator('.marker-icon').first.dispatch_event('click')
    t.get_by_text('Locality Information',exact=True).wait_for()
    t.get_by_text('Collapse Report').click()
    t.get_by_text('⚑ Field',exact=False).first.click()
    t.get_by_text('Save map center').click()
    t.get_by_label('Waypoint name').fill('Trailhead')
    t.get_by_text('Save waypoint',exact=True).click()
    with t.expect_download() as download:t.get_by_text('Export GeoJSON').click()
    assert json.load(open(download.value.path()))['features'][0]['properties']['name']=='Trailhead'
    t.set_viewport_size({'width':390,'height':780})
    t.reload()
    t.get_by_text('⚑ Field 1').wait_for()
    t.get_by_placeholder('Place or lat, lon').fill('39,-105')
    t.keyboard.press('Enter')
    t.wait_for_function("document.querySelector('.status').innerText.includes('nearby')")
    assert not errors,errors
    print('Passed regional load, filter, record, waypoint, export, phone width and coordinate input')
    b.close()

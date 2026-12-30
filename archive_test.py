"""Test built archive against start.py with external catalogs stubbed."""
import json,sys
from playwright.sync_api import sync_playwright,expect
from shutil import which
def main():
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=which('chromium'))
        t=b.new_page(viewport={'width':1150,'height':780})
        errors=[]
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.route('https://**/*',lambda r:r.abort())
        t.goto('http://127.0.0.1:'+ (sys.argv[1] if len(sys.argv)>1 else '4291')+'/')
        def click(s):t.get_by_text(s,exact=True).first.click()
        click('History')
        t.wait_for_selector('.history article')
        print(t.locator('.history').inner_text()[:180])
        states=json.load(open('states.json'))
        for code in states:
            t.get_by_label('State',exact=True).select_option(code)
            assert t.locator('.history article').count()>=1,code
        t.get_by_label('State',exact=True).select_option('CO')
        t.get_by_placeholder('Filter by district, mine or mineral').fill('Telluride')
        t.locator('.history article').filter(has_text='The Beatrice').first.get_by_text('View scan').click()
        t.wait_for_selector('iframe')
        t.get_by_text('Full page OCR',exact=False).click()
        assert len(t.locator('pre').inner_text())>1000
        click('← Results')
        click('Save')
        click('Saved')
        t.wait_for_selector('article')
        click('Topo maps')
        click('Browse Denver')
        t.locator('.sheet').first.click()
        t.wait_for_selector('.leaflet-image-layer',state='attached')
        click('Remove')
        t.set_viewport_size({'width':390,'height':780})
        click('History')
        click('Lore')
        t.get_by_label('State',exact=True).select_option('AZ')
        t.get_by_text('The Lost Dutchman gold mine', exact=True).wait_for()
        click('Add')
        t.locator('[name=title]').fill('Interview')
        t.locator('[name=url]').fill('https://example.org/story')
        t.locator('[name=excerpt]').fill('Notes')
        click('Save locally')
        t.reload()
        click('History')
        click('Saved')
        expect(t.locator('.history article')).to_have_count(2)
        assert not errors,errors
        print('All 51 jurisdictions, scan, OCR, save, overlay controls, mobile lore and persistence passed')
        b.close()
if __name__=='__main__':main()

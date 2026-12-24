"""Mobile fan, four-card spread and music regression. Start HTTP on port 8080."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("CHROME_BIN") or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("window.Audio=class extends Audio {constructor(...a){super(...a);if(String(a[0]).includes('night.mp3'))window.track=this}}")
    page.goto(os.getenv('TAROT_URL','http://127.0.0.1:8080'))
    page.locator('.spread-option').nth(2).tap()
    page.locator('#begin').tap()
    if page.locator('#skipRitual').is_visible():page.locator('#skipRitual').tap()
    page.wait_for_function("document.querySelector('#scene').dataset.rows==='1' && !document.querySelector('#shuffle').disabled")
    page.wait_for_function('window.track.currentTime>0 && window.track.loop')
    print('PASS music playing')
    r=page.locator('#world').bounding_box()
    cdp=page.context.new_cdp_session(page)
    def touch(kind,x):
        cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if kind in ('touchEnd','touchCancel') else [{'x':r['x']+r['width']*x,'y':r['y']+r['height']*.58,'id':0}]})
    touch('touchStart',.75);touch('touchMove',.25);touch('touchEnd',0)
    touch('touchStart',.5);touch('touchCancel',0)
    assert page.locator('#progress').inner_text().startswith('0 /')
    for x in [.5,.34,.65,.43]:
        touch('touchStart',x)
        i=page.locator('#scene').get_attribute('data-focus')
        assert i
        touch('touchMove',x+.015);touch('touchEnd',0)
        assert page.locator('#accessibleDeck button').nth(int(i)).is_disabled()
    print('PASS drag, cancel, tap jitter and four selections')
    assert page.locator('#positions span').all_text_contents()==['我的狀態','對方視角','關係動態','建議']
    for _ in range(4):page.locator('#revealAll').tap(timeout=60000)
    page.wait_for_selector('.result-card')
    assert page.locator('.result-card').count()==4
    page.evaluate('window.scrollTo(0,0)')
    page.screenshot(path='/tmp/four.png',timeout=60000)
    assert not errors,errors
    print('PASS four reveals and result cards')
    b.close()

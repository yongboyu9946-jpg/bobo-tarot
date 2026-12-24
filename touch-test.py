"""Chromium CDP touch regression. Run against localhost or set TAROT_URL."""
import os
from playwright.sync_api import sync_playwright

URL = os.getenv("TAROT_URL", "http://127.0.0.1:8080/")
with sync_playwright() as p:
    proxy = {"server": os.environ["HTTPS_PROXY"]} if URL.startswith("https:") else None
    browser=p.chromium.launch(executable_path=os.getenv("CHROME_BIN") or None, proxy=proxy,
        args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    context=browser.new_context(viewport={"width":390,"height":844}, is_mobile=True,
        has_touch=True, reduced_motion="reduce", ignore_https_errors=bool(proxy))
    page=context.new_page()
    errors=[]
    page.on("pageerror", lambda err:errors.append(str(err)))
    page.goto(URL,wait_until="domcontentloaded")
    cdp=context.new_cdp_session(page)
    def enter(spread=1):
        page.locator(".spread-option").nth(spread).tap()
        page.locator("#begin").tap()
        page.wait_for_function("""document.querySelector('#scene').dataset.rows === '1' &&
            document.querySelector('#accessibleDeck button:not([disabled])')""")
        page.locator('#world').scroll_into_view_if_needed()
    def back():
        page.locator('#backBtn').tap()
    def center(i):
        return page.evaluate("""async i=>{
          const {celestialLayout}=await import('./layout.js?v=2.1.3-r2');
          const r=document.querySelector('#world').getBoundingClientRect();
          const H=13,W=H*r.width/r.height,{x,y}=celestialLayout(W,H,true)[i];
          return [r.left+r.width*(.5+x/W),r.top+r.height*(.5-y/H)];
        }""",i)
    def send(kind,x=0,y=0):
        cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':
            [] if kind in ('touchEnd','touchCancel') else [{'x':x,'y':y,'id':0}]})
    def drawn():
        return page.locator('#accessibleDeck button').evaluate_all(
            '(buttons)=>buttons.flatMap((b,i)=>b.disabled?[i]:[])')
    def select(i,dx=0):
        x,y=center(i)
        send('touchStart',x,y)
        assert page.locator('#scene').get_attribute('data-focus') == str(i)
        if dx: send('touchMove',x+dx,y)
        send('touchEnd')
    enter()
    select(38,6)
    assert drawn()==[38], f'6 px release drift drew indices {drawn()}, expected 38'
    select(1)
    assert drawn()==[1,38], drawn()
    back()
    enter()
    x,y=center(22)
    send('touchStart',x,y)
    x,y=center(61)
    send('touchMove',x,y)
    page.wait_for_function("""document.querySelector('#scene').dataset.focus === '61'""")
    send('touchEnd')
    assert drawn()==[], f'sweep drew {drawn()}'
    x,y=center(50)
    send('touchStart',x,y)
    send('touchCancel')
    assert drawn()==[], f'cancel drew {drawn()}'
    select(76)
    assert drawn()==[76], drawn()
    assert not errors, errors
    print('PASS mobile Chromium touch: jitter, drag-only, cancel, both fan edges, second draw')
    for spread,count in ((0,1),(1,3)):
        back()
        enter(spread)
        for index in [38,26,50][:count]:
            select(index)
        for _ in range(count):
            page.locator('#revealAll').tap()
        page.wait_for_function(f'document.querySelectorAll(".result-card").length === {count}')
        page.locator('#world').scroll_into_view_if_needed()
        page.screenshot(path=f'/tmp/tarot-revealed-{count}.png')
    assert not errors, errors
    print('PASS one- and three-card reveal and interpretation')
    browser.close()

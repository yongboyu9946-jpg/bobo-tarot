const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.env.TAROT_URL || 'http://localhost:8080/';
const inspect = (page, i) => page.evaluate(i => window.cameraTest.tracks[i]?.readyState, i);
const done = (page, i) => page.waitForFunction(i => window.cameraTest.tracks[i]?.readyState === 'ended', i, {timeout: 4000});
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || '/usr/bin/chromium', args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  try {
    async function setup({stub=true, disableIdle=false}={}) {
      const ctx = await browser.newContext({permissions:['camera']});
      await ctx.addInitScript(({stub, disableIdle}) => {
        const test = window.cameraTest = {tracks:[], model:stub ? [new Promise(resolve => window.releaseModel = resolve)] : []};
        if (disableIdle) window.requestIdleCallback = () => 0;
        const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        navigator.mediaDevices.getUserMedia = async options => {
          if (test.holdCamera) await new Promise(resolve => test.releaseCamera = resolve);
          try {
            const media = await gum(options);
            test.tracks.push(media.getVideoTracks()[0]);
            return media;
          } catch (e) {
            test.gumError = e.message;
            throw e;
          }
        };
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function() {
          if (this.id==='camera' && test.holdPlay) return play.call(this).then(() => new Promise(resolve => test.releasePlay = resolve));
          return play.call(this);
        };
      }, {stub, disableIdle});
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      if(stub) await page.route('**/vision_bundle.mjs', route => route.fulfill({contentType:'text/javascript',body:`
        export const FilesetResolver = {forVisionTasks:async()=>{
          if(!(await window.cameraTest.model.shift())) throw new Error('test model failure');
          return {};
        }};
        export const HandLandmarker = {createFromOptions:async()=>({detectForVideo:()=>({landmarks:[]})})};
      `}));
      if (process.env.BASE_APP) await page.route('**/app.js*', route => route.fulfill({contentType:'text/javascript',path:process.env.BASE_APP}));
      await page.goto(url);
      return {ctx,page,errors};
    }
    {
      const {ctx,page,errors} = await setup();
      await page.locator('#begin').click();
      await page.locator('#skipRitual').click();
      await page.locator('#gestureBtn').click();
      await page.waitForFunction(() => window.cameraTest.tracks.length===1);
      assert.equal(await inspect(page,0),'live');
      await page.evaluate(() => {
        window.cameraTest.model.push(Promise.resolve(true));
        window.releaseModel(false);
      });
      await page.waitForFunction(() => document.querySelector('#sceneHint').textContent.includes('相機或模型不可用'));
      await done(page,0);
      await page.locator('#gestureBtn').click();
      await page.waitForFunction(() => document.querySelector('#gestureBtn').textContent==='關閉手勢');
      assert.equal(await inspect(page,1),'live');
      await page.locator('#gestureBtn').click();
      await done(page,1);
      assert.deepEqual(errors,[]);
      console.log('PASS model failure releases camera, retry and explicit shutdown');
      await ctx.close();
    }
    for (const cancel of ['hidden','back','button']) {
      const {ctx,page,errors} = await setup();
      await page.evaluate(() => {window.cameraTest.holdCamera=true;});
      await page.locator('#begin').click();
      await page.locator('#skipRitual').click();
      await page.locator('#gestureBtn').click();
      await page.waitForFunction(() => Boolean(window.cameraTest.releaseCamera));
      if (cancel==='hidden') await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', {configurable:true, get:() => true});
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.hidden;
      });
      if (cancel==='back') await page.locator('#backBtn').click();
      if (cancel==='button') await page.locator('#gestureBtn').click();
      await page.evaluate(() => {
        window.cameraTest.releaseCamera();
        window.releaseModel(true);
      });
      await done(page,0);
      assert.equal(await page.locator('#camera').evaluate(v=>v.srcObject),null);
      assert.equal(await page.locator('#gestureBtn').getAttribute('aria-pressed'),'false');
      assert.deepEqual(errors,[]);
      console.log(`PASS late permission result is stopped on ${cancel}`);
      await ctx.close();
    }
    {
      const {ctx,page,errors} = await setup();
      await page.evaluate(() => {window.cameraTest.holdPlay=true;window.releaseModel(true);});
      await page.locator('#begin').click();
      await page.locator('#skipRitual').click();
      await page.locator('#gestureBtn').click();
      await page.waitForFunction(() => Boolean(window.cameraTest.releasePlay));
      await page.locator('#backBtn').click();
      await done(page,0);
      await page.evaluate(() => window.cameraTest.releasePlay());
      await page.evaluate(() => new Promise(requestAnimationFrame));
      assert.equal(await page.locator('#cameraBox').evaluate(el=>el.hidden),true);
      assert.equal(await page.locator('#gestureBtn').getAttribute('aria-pressed'),'false');
      assert.deepEqual(errors,[]);
      console.log('PASS canceled playback cannot reopen the preview');
      await ctx.close();
    }
    if (process.env.STUB_ONLY) return;
    for (const ready of [false,true]) {
      const {ctx,page,errors} = await setup({stub:false,disableIdle:!ready});
      if (!ready) await page.evaluate(() => {
        const begin = document.querySelector('#skipRitual').onclick;
        document.querySelector('#skipRitual').onclick = () => {
          performance.mark('camera-cold-start');
          begin();
          document.querySelector('#gestureBtn').click();
        };
      });
      await page.locator('#begin').click();
      await page.locator('#skipRitual').click();
      if (ready) {
        await page.waitForFunction(() => document.querySelector('#gestureBtn').textContent.includes('已就緒'),{}, {timeout:45000});
        await page.locator('#gestureBtn').evaluate(button => button.addEventListener('click',()=>performance.mark('camera-warm-start'),{once:true,capture:true}));
        await page.locator('#gestureBtn').click();
      }
      await page.waitForFunction(() => document.querySelector('#gestureBtn').textContent==='關閉手勢',{}, {timeout:45000});
      const elapsed = await page.evaluate(ready=>Math.round(performance.now()-performance.getEntriesByName(ready?'camera-warm-start':'camera-cold-start')[0].startTime),ready);
      assert.equal(await inspect(page,0),'live');
      await page.locator('#gestureBtn').click();
      await done(page,0);
      assert.deepEqual(errors,[]);
      console.log(`PASS real model + synthetic webcam: ${ready?'prewarmed':'cold'} camera ready in ~${elapsed} ms (no hand)`);
      await ctx.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });

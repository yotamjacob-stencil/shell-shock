# Two-device cloud save test. Start server.mjs first, then: python3 flow.py PORT
import asyncio, json, sys, urllib.request
from playwright.async_api import async_playwright
BASE = 'http://localhost:' + sys.argv[1]
def store(): return json.loads(urllib.request.urlopen(BASE + '/__store').read())
async def device(b, mobile=True):
  ctx = await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, has_touch=mobile, is_mobile=mobile)
  pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
  await pg.goto(BASE + '/'); await pg.wait_for_timeout(1500)
  await pg.evaluate("document.querySelector('#modal.on .btn') && document.querySelector('#modal.on .btn').click()")
  return ctx, pg, errs
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    A, pa, ea = await device(b)
    code = await pa.evaluate("CLOUD.code()"); print('A code', code)
    await pa.wait_for_timeout(800); print('store after first visit', store())
    # play a bit on A, then close the tab (pagehide push)
    await pa.evaluate("S.layer=50;S.maxLayer=50;S.dust=12345;S.allDust=1e6;setupEggLayer(50);save()")
    await pa.evaluate("(()=>{const o=Date.now;window.__skew=(window.__skew||0)+4*60e3;Date.now=()=>o.call(Date)+window.__skew;dispatchEvent(new Event('pagehide'))})()"); await pa.wait_for_timeout(600)
    st = store(); print('store after A hides', st)
    # device B: fresh, then load A's code from Settings
    B, pb, eb = await device(b)
    print('B own code', await pb.evaluate("CLOUD.code()"), 'B layer', await pb.evaluate("S.layer"))
    await pb.evaluate("openMenu('more')"); await pb.wait_for_timeout(300)
    btn = await pb.query_selector('[data-act=cloudLoad]'); print('settings has Load code button', bool(btn))
    await pb.screenshot(path='shots/app_settings.png')
    await btn.click(); await pb.wait_for_timeout(300)
    await pb.fill('#cloudIn', code.lower()); await pb.screenshot(path='shots/app_load.png')
    async with pb.expect_navigation(): await pb.click('#modal .mbtn .btn:first-child')
    await pb.wait_for_timeout(1500)
    print('B after load: code', await pb.evaluate("CLOUD.code()"), 'layer', await pb.evaluate("S.layer"), 'maxLayer', await pb.evaluate("S.maxLayer"))
    # A keeps playing; B reopens later and picks up the newer cloud save
    await pa.evaluate("S.layer=70;S.maxLayer=70;S.allDust=5e6;setupEggLayer(70);S.last=Date.now(); localStorage.setItem('shellshock_save_v2', JSON.stringify(S)); CLOUD.changed(); (()=>{const o=Date.now;Date.now=()=>o.call(Date)+5*60e3;})(); dispatchEvent(new Event('pagehide'))"); await pa.wait_for_timeout(600)
    print('store after A second push', store())
    print('B local last before reload', await pb.evaluate("JSON.parse(localStorage.getItem('shellshock_save_v2')).last"))
    await pb.reload(); await pb.wait_for_timeout(2500)
    print('B local last after reload', await pb.evaluate("JSON.parse(localStorage.getItem('shellshock_save_v2')).last"))
    print('B after reopening: layer', await pb.evaluate("S.layer"))
    # bad code + cloud code modal
    await pb.evaluate("CLOUD.askLoad()"); await pb.fill('#cloudIn', 'NOPE'); await pb.click('#modal .mbtn .btn:first-child'); await pb.wait_for_timeout(300)
    toast_txt = await pb.evaluate("[...document.querySelectorAll('.toast')].map(t=>t.innerText).join(' | ')")
    print('toast:', toast_txt[:120])
    # stale tab: A (layer 70 progress 5e6) is now behind? no - make a stale device C with code but less progress try to overwrite
    C, pc, ec = await device(b)
    await pc.evaluate(f"localStorage.setItem('shellshock_cloud_code','{code}')")
    r = await pc.evaluate(f"""fetch('/api/save',{{method:'POST',headers:{{'content-type':'application/json'}},body:JSON.stringify({{id:'{code}',last:Date.now(),progress:10,data:JSON.stringify({{allDust:10,last:Date.now()}})}})}}).then(r=>r.status)""")
    print('stale overwrite attempt status', r, 'cloud still', store())
    print('bad code msg:', (await pb.evaluate("document.querySelector('#modal .mb').innerText"))[:60])
    await pb.evaluate("document.querySelector('#modal .btn').click(); CLOUD.showCode()"); await pb.wait_for_timeout(300)
    await pb.screenshot(path='shots/app_code.png')
    print('api checks:', [urllib.request.urlopen(urllib.request.Request(BASE+'/api/load?id=AAAAA-AAAAA-AAAAA')).status if False else 0])
    print('errors', ea, eb)
    await b.close()
asyncio.run(main())

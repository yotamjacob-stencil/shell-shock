# Self-update test. Start server.mjs first, then: python3 update.py PORT
import asyncio, json, sys, os
from playwright.async_api import async_playwright
V=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'version.json')
async def main():
  orig=open(V).read()
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:%s/' % sys.argv[1]); await pg.wait_for_timeout(4500)
    nav=[]; pg.on('framenavigated', lambda f: nav.append(f.url) if f==pg.main_frame else None)
    print('build', await pg.evaluate("window.__BUILD"), 'sw', await pg.evaluate("navigator.serviceWorker.controller?'active':'none'"))
    open(V,'w').write(json.dumps({'build':'newbuild01'}))      # "deploy" a new version
    await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(2500)
    print('reloaded on return:', len(nav)>0)
    nav.clear(); await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(2500)
    print('no reload loop (page build still old, same new version):', len(nav)==0)
    print('errors', errs)
    await b.close()
  open(V,'w').write(orig)
asyncio.run(main())

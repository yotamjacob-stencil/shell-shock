import os as _os
GAME_URL = 'file://' + _os.path.abspath(_os.path.join(_os.path.dirname(__file__), '..', 'ShellShock.html'))
import asyncio, random
from playwright.async_api import async_playwright
async def run(p, name, w, h, dsf):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = await b.new_page(viewport={'width':w,'height':h}, device_scale_factor=dsf)
    errs=[]
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text else None)
    await pg.goto(GAME_URL); await pg.wait_for_timeout(1500)
    await pg.screenshot(path=f'v2_{name}_intro.png')
    await pg.evaluate("document.querySelector('#modal .btn').click()")
    await pg.wait_for_timeout(500)
    await pg.screenshot(path=f'v2_{name}_start.png')
    # crowd the sky: lots of monkeys of many kinds
    await pg.evaluate("S.maxLayer=40; S.dust=1e15; for(let i=0;i<9;i++) econBuyMonkey(i,40); recalc(); rebuildSwarm(false);")
    await pg.wait_for_timeout(1500)
    # collect egg pixel points in page coords
    pts = await pg.evaluate("""(()=>{const out=[];const r=GAME.fx.getBoundingClientRect();for(let k=0;k<4000&&out.length<300;k++){const lx=EGG.cx+(Math.random()*2-1)*EGG.A*0.95, ly=EGG.cy+(Math.random()*2-1)*EGG.B*0.95; if(eggHitAt(lx,ly)) out.push([r.left+lx*GAME.scale, r.top+ly*GAME.scale]);} return out;})()""")
    t0 = await pg.evaluate("S.stats.taps")
    for (x,y) in pts:
        await pg.mouse.click(x,y); 
    await pg.wait_for_timeout(300)
    t1 = await pg.evaluate("S.stats.taps")
    print(name, f'tap reliability with {await pg.evaluate("SWARM.length")} monkeys flying: {t1-t0}/{len(pts)}')
    await pg.screenshot(path=f'v2_{name}_play.png')
    await pg.click('#menuBtn'); await pg.wait_for_timeout(400)
    for tab in ['monkeys','upgrades','weapons','yolk','codex','more']:
        await pg.evaluate(f"setTab('{tab}')"); await pg.wait_for_timeout(350)
        await pg.screenshot(path=f'v2_{name}_menu_{tab}.png')
    # buy through the menu with a real click
    await pg.evaluate("setTab('monkeys')"); await pg.wait_for_timeout(300)
    before = await pg.evaluate("S.monkeys[0]")
    await pg.click('#mb0'); await pg.wait_for_timeout(200)
    print(name, 'menu hire click worked:', (await pg.evaluate("S.monkeys[0]")) > before)
    await pg.click('#menuBtn'); await pg.wait_for_timeout(300)
    print(name, 'menu closed:', not await pg.evaluate("document.body.classList.contains('menu-open')"))
    print(name, 'errors:', errs)
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p,'desk',1440,900,1)
        await run(p,'mob',390,844,2)
asyncio.run(main())

import os as _os
GAME_URL = 'file://' + _os.path.abspath(_os.path.join(_os.path.dirname(__file__), '..', 'ShellShock.html'))
# Checks for: screens refresh on unlock while open, next-gen discovery card, toast links, tree spacing
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for name, vp, d in [('desk', {'width':1440,'height':900}, 1), ('mob', {'width':390,'height':844}, 2)]:
            pg = await b.new_page(viewport=vp, device_scale_factor=d)
            errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(GAME_URL); await pg.wait_for_timeout(1200)
            await pg.evaluate("document.querySelector('#modal .btn').click(); S.dust=1e6; recalc(); openMenu('monkeys')"); await pg.wait_for_timeout(400)
            t0 = await pg.evaluate("TILES.cards.length")
            # buy chimps through the UI until the next generation is discovered by the game loop
            await pg.evaluate("S.mDmg[0]=genDmgNeed(1)")
            for k in range(10):
                await pg.evaluate("selectTile(0)"); await pg.click('#detail [data-act=buyM]'); await pg.wait_for_timeout(60)
            await pg.wait_for_timeout(1500)
            disc = await pg.evaluate("[!!S.disc[1], TILES.cards.length, TILES.cards.map(c=>(c.querySelector('.nm')||{}).textContent).join(' | ')]")
            print(name, 'tiles before:', t0, 'after discovery (menu still open):', disc)
            # weapons screen refresh when a weapon is bought by automation while open
            await pg.evaluate("setTab('weapons')"); await pg.wait_for_timeout(300)
            w0 = await pg.evaluate("TILES.cards.filter(c=>!c.classList.contains('locked')).length")
            await pg.evaluate("S.dust=1e9; econBuyWeapon(1)"); await pg.wait_for_timeout(700)
            w1 = await pg.evaluate("TILES.cards.filter(c=>!c.classList.contains('locked')).length")
            print(name, 'weapons unlocked tiles', w0, '->', w1, '(auto refresh)')
            # toast links
            await pg.evaluate("closeMenu(); unlockSecret('cloud')"); await pg.wait_for_timeout(500)
            await pg.click('#toasts .toast.link'); await pg.wait_for_timeout(500)
            print(name, 'secret toast opened:', await pg.evaluate("[curTab(), SUB.codex, (document.querySelector('#detail .nm')||{}).textContent]"))
            # tree
            await pg.evaluate("S.yolks=50; S.prestiges=1; S.tree={root:1}; setTab('tree')"); await pg.wait_for_timeout(400)
            ov = await pg.evaluate("""(()=>{const ns=[...document.querySelectorAll('.node')].map(n=>n.getBoundingClientRect()); let o=0; for(let i=0;i<ns.length;i++) for(let j=i+1;j<ns.length;j++){const a=ns[i],b=ns[j]; if(a.left<b.right+4&&b.left<a.right+4&&a.top<b.bottom+4&&b.top<a.bottom+4) o++;} return [ns.length, Math.round(ns[0].width), o]})()""")
            print(name, 'tree nodes, size px, touching pairs:', ov)
            await pg.screenshot(path=f'shots/t14_{name}_tree.png')
            await pg.evaluate("setTab('monkeys')"); await pg.wait_for_timeout(300); await pg.evaluate("selectTile(TILES.cards.length-1)"); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'shots/t14_{name}_gen.png')
            print(name, 'errors', errs)
        await b.close()
asyncio.run(main())

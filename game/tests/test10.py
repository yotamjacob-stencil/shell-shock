import os as _os
GAME_URL = 'file://' + _os.path.abspath(_os.path.join(_os.path.dirname(__file__), '..', 'ShellShock.html'))
import asyncio, json
from playwright.async_api import async_playwright
CASES = [
 # (description, setup js, expected tabs with dot)
 ('fresh game: Baby Chimp is new to the player', "S.dust=0", ['monkeys']),
 ('first visit: Baby Chimp is new', "S.dust=45; S.mSeen=0", ['monkeys']),
 ('chimp affordable but already seen', "S.dust=45; S.mSeen=1", []),
 ('nothing affordable', "S.dust=5; S.monkeys[0]=1; recalc()", []),
 ('spoon affordable', "S.dust=2800; S.monkeys[0]=99; recalc()", ['weapons','upgrades'] ),
 ('chimp affordable, nothing new', "S.monkeys[0]=1; S.weapons={fist:1}; S.dust=320; recalc()", []),
 ('new monkey type discovered', "S.dust=0; S.disc[1]=1; recalc()", ['monkeys']),
 ('after looking at Monkeys', "S.dust=0; openMenu('monkeys'); refreshDots(); closeMenu()", []),
 ('automation open + bot affordable', "S.maxLayer=26; S.monkeys=MONKEYS.map(()=>0); S.monkeys[0]=200; S.weapons={fist:1}; S.dust=8100; recalc()", ['auto','upgrades','weapons']),
 ('expedition idle', "S.maxLayer=46; S.dust=0; recalc()", ['expeditions']),
 ('expedition running', "S.maxLayer=46; S.dust=0; S.exp={id:'grove',start:Date.now(),end:Date.now()+9e5,dust:5}; recalc()", []),
 ('expedition done', "S.maxLayer=46; S.dust=0; S.exp={id:'grove',start:0,end:Date.now()-1,dust:5}; recalc()", ['expeditions']),
 ('tree node affordable', "S.maxLayer=1; S.unlocked={}; S.exp=null; S.dust=0; S.yolks=1; recalc()", ['tree']),
 ('prestige worthwhile', "S.yolks=0; S.allDust=1e15; recalc()", ['prestige']),
 ('infusion affordable', "S.allDust=0; S.tree={root:1,f1:1,s1:1,g1:1,t1:1}; S.yolks=30; recalc()", ['prestige','tree']),
]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(GAME_URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelector('#modal .btn').click(); NEWTAB.clear(); ANN.add=()=>{}; GAME.t=0;")
        ok=True
        for desc, js, exp in CASES:
            await pg.evaluate(js + "; NEWTAB.clear(); buildNav(); refreshDots();")
            got = await pg.evaluate("[...document.querySelectorAll('.nitem.buy')].map(e=>e.dataset.id).sort()")
            # cross-check: does each dotted screen really have an enabled buy/claim button? open each nav item and look
            real = []
            if await pg.evaluate("hireableTypes() > (S.mSeen||0)"): real.append('monkeys')
            for t in ['upgrades','weapons','auto','expeditions','prestige','tree']:
                await pg.evaluate(f"openMenu('{t}'); if('{t}'==='prestige') SUB.prestige=(S.allDust>1e10?'egg':'infuse'); markDirty(true); updatePanel(); updateCosts();")
                has = await pg.evaluate("""[...document.querySelectorAll('#mInner [data-act=buyM],[data-act=buyU],[data-act=buyW],[data-act=buyA],[data-act=sendX],[data-act=claimX],[data-act=buyT],[data-act=infuse],[data-act=prestige]')].some(b=>!b.disabled)""")
                if t=='tree': has = await pg.evaluate("TREE.some(n=>treeAvail(n)&&S.yolks>=n.cost)")
                if t=='prestige' and has: has = await pg.evaluate("(yolkGain()>0 && yolkGain()>=Math.max(1,S.prestigeLevel*.25)) || (featureOn('infusion') && S.yolks>=infuseCost(S.infuse||0))")
                if has: real.append(t)
            await pg.evaluate("closeMenu()")
            exp=sorted(exp); real=sorted(real)
            status = 'PASS' if got==exp==real else 'FAIL'
            if status=='FAIL': ok=False
            print(f"{status}  {desc:34s} dots={got}  expected={exp}  screens-with-enabled-buttons={real}")
        print('ALL PASS' if ok else 'SOME FAILED', '| errors', errs)
        await b.close()
asyncio.run(main())

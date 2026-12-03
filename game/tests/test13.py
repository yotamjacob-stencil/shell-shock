import os as _os
GAME_URL = 'file://' + _os.path.abspath(_os.path.join(_os.path.dirname(__file__), '..', 'ShellShock.html'))
import asyncio
from playwright.async_api import async_playwright
AUDIT_JS = open(_os.path.join(_os.path.dirname(__file__), 'test12.py')).read().split('AUDIT_JS = r"""')[1].split('"""')[0]
async def run(p, name, w, h, d):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = await b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=d)
    await pg.goto(GAME_URL); await pg.wait_for_timeout(1200)
    out = []
    async def chk(label, sel):
        r = await pg.evaluate(AUDIT_JS, sel)
        if r: out.append(f'{label}: {r[:4]}')
    await chk('intro modal', '#modal')
    await pg.evaluate("document.querySelector('#modal .btn').click(); S.maxLayer=60; S.layer=60; S.dust=1e9; S.monkeys[0]=40; recalc(); rebuildSwarm(false)")
    await pg.evaluate("toast('<b>Hero ready to recruit!</b>The Infinite Spork of Kevin the Pirate from Another Dimension wants a word with you right now', 'hero:twin', '', {tab:'heroes'}); toast('<b>New cosmetic: Candy Corn Nest</b>Equip it in the Wardrobe (nest).', 'cos:nest:candy')")
    await pg.wait_for_timeout(400); await chk('toasts', '#toasts')
    for ev in ["startStrike()", "closeEvent(); hideEventBar(); S.strike=0; startTalk()", "closeEvent(); startRival()"]:
        await pg.evaluate(ev); await pg.wait_for_timeout(300); await chk('eventBar ' + ev[-14:], '#eventBar')
    await pg.evaluate("closeEvent(); S.weapons.thunder=1; S.equip=7; weaponLevelUp(7, 25)"); await pg.wait_for_timeout(400); await chk('banner', '#banner'); await pg.screenshot(path=f'shots/p_{name}_lvl.png')
    await pg.evaluate("showBanner('HERO RECRUITED: KEVIN THE PIRATE', 'Kevin from Another Dimension — Everything +40%. Nobody knows how. Don\\'t ask Kevin.')"); await pg.wait_for_timeout(300); await chk('banner2', '#banner')
    await pg.evaluate("S.allDust=1e12; confirmPrestige()"); await pg.wait_for_timeout(300); await chk('prestige modal', '#modal')
    await pg.evaluate("document.querySelector('#modal .btn.sec') && document.querySelector('#modal .btn.sec').click(); confirmChallenge('inflation')"); await pg.wait_for_timeout(300); await chk('challenge modal', '#modal')
    await pg.evaluate("document.querySelector('#modal .btn.sec') && document.querySelector('#modal .btn.sec').click()")
    for tip in ['dust', 'layer', 'wpn', 'skill:frenzy']:
        await pg.evaluate(f"(()=>{{const el=document.querySelector('[data-tip=\"{tip}\"]'); if(el) showTip(el)}})()"); await pg.wait_for_timeout(150); await chk('tip ' + tip, '#tip')
    await chk('hud', '#hud')
    print(name, 'popup problems:', out if out else 'none')
    await b.close()
async def main():
    async with async_playwright() as p:
        for v in [('desk', 1440, 900, 1), ('mob', 390, 844, 2), ('smallmob', 360, 740, 2)]: await run(p, *v)
asyncio.run(main())

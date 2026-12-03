# Forces every main-screen event (awake/dodgy egg, weather, naps, chats, fly-bys) and plays it through. Screenshots go to /tmp/ssrun/shots.
import asyncio, sys
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('file://' + __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'ShellShock.html'))); await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelector('#modal .btn') && document.querySelector('#modal .btn').click(); S.layer=60;S.maxLayer=60;S.dust=1e9;S.monkeys=MONKEYS.map((_,i)=>i<6?12:0); MONKEYS.forEach((_,i)=>{if(i<6)S.disc[i]=1}); setupEggLayer(60); recalc(); rebuildSwarm(false); FUN.evT=FUN.wxT=FUN.napT=1e9;")
    await pg.wait_for_timeout(800)
    shot=lambda n: pg.screenshot(path=f'/tmp/ssrun/shots/fun_{n}.png')
    # awake egg
    await pg.evaluate("startAwake()"); await pg.wait_for_timeout(1600); await shot('awake')
    r=await pg.evaluate("""(()=>{const pts=AWAKE.pts.map(awakePos); const out=[]; out.push(funTap(pts[1][0],pts[1][1])); out.push(AWAKE.idx); for(const p of pts) out.push(funTap(p[0],p[1])); return [out, AWAKE.ph, S.stats.eggKOs]})()""")
    print('awake taps', r)
    await pg.wait_for_timeout(500); await shot('ko'); await pg.wait_for_timeout(2500)
    print('awake cleared', await pg.evaluate("AWAKE===null"))
    # dodge
    await pg.evaluate("startDodge()"); await pg.wait_for_timeout(1500); await shot('dodge')
    r=await pg.evaluate("[EGG.cx, Math.round(GAME.W/2)]"); print('dodge egg x vs centre', r)
    # land hits by tapping the egg's current position via real pointer events
    c=await pg.evaluate("(()=>{const r=GAME.fx.getBoundingClientRect(); return [r.left, r.top, GAME.scale]})()")
    for i in range(14):
      pos=await pg.evaluate("[EGG.cx, EGG.cy+EGG.bob]")
      await pg.mouse.click(c[0]+pos[0]*c[2], c[1]+pos[1]*c[2]); await pg.wait_for_timeout(250)
    print('dodge hits', await pg.evaluate("DODGE&&DODGE.hits"))
    await pg.wait_for_timeout(9000); print('dodge over', await pg.evaluate("[DODGE===null, S.stats.dodgeWins, EGG.cx===Math.round(GAME.W/2)]"))
    # weathers
    for w in ['storm','bananas','heat','blizzard','rainbow','hail','tornado','eclipse','aurora']:
      await pg.evaluate(f"WEATHER=null; RAIN.length=0; BANANAS.length=0; startWeather('{w}')"); await pg.wait_for_timeout(2600); await shot('wx_'+w)
    await pg.evaluate("WEATHER=null; S.buffs=S.buffs.filter(b=>b.id!=='wx'); startWeather('bananas')"); await pg.wait_for_timeout(3000)
    n=await pg.evaluate("(()=>{let n=0; for(const b of [...BANANAS]) if(funTap(b.x,b.y)) n++; return [n, S.stats.bananas]})()"); print('bananas caught', n)
    # nap
    await pg.evaluate("WEATHER=null; RAIN.length=0; BANANAS.length=0; startNap()"); await pg.wait_for_timeout(1200); await shot('nap')
    r=await pg.evaluate("(()=>{const m=SLEEPER.m; const a=[D.dps]; for(let i=0;i<3;i++) funTap(m.x,m.y); recalc(); a.push(D.dps, SLEEPER===null, S.stats.wakeups); return a})()"); print('nap dps before/after, woken', r)
    # convo + flybys + tricks
    await pg.evaluate("BUBBLES.length=0; startConvo(); startFlyby(); startFlyby(); FLYBYS.push({k:'balloon',dir:1,x:60,y:60,by:60,t:0,sp:9,n:3,ph:0,msg:'GO'}); FLYBYS.push({k:'ufo',dir:-1,x:150,y:40,by:40,t:2,sp:40,n:3,ph:0,paused:1})")
    await pg.wait_for_timeout(1500); await shot('convo')
    for i in range(4): await pg.wait_for_timeout(3500); print('convo bubble:', await pg.evaluate("BUBBLES.map(b=>b.text).join('|')"))
    print('convos', await pg.evaluate("S.stats.convos"))
    await pg.evaluate("for(let i=0;i<20;i++) startTrick()"); await pg.wait_for_timeout(300); await shot('tricks')
    await pg.evaluate("checkAchs()"); print('new achs', await pg.evaluate("Object.keys(S.ach).filter(k=>/ko|wake|bnn|convo|wx_|dodge|awake/.test(k)).join(',')"))
    print('errors', errs)
    await b.close()
asyncio.run(main())

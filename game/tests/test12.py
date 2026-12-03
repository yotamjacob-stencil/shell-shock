import os as _os
GAME_URL = 'file://' + _os.path.abspath(_os.path.join(_os.path.dirname(__file__), '..', 'ShellShock.html'))
# Text-clipping + no-scroll audit for every menu screen, sub-view and selected tile, on 4 viewports.
import asyncio, json, sys
from playwright.async_api import async_playwright
AUDIT_JS = r"""
(rootSel) => {
  const out = [], root = document.querySelector(rootSel); if (!root) return out;
  const clipAnc = el => { const a = []; for (let p = el; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') a.push(p); } return a; };
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) {
    const t = n.textContent.trim(); if (!t) continue; const el = n.parentElement;
    if (el.closest('.cstore') || el.closest('script,style,option')) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || el.offsetParent === null && cs.position !== 'fixed') continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const rects = [...rg.getClientRects()]; if (!rects.length) continue;
    for (const p of clipAnc(el)) {
      const pr = p.getBoundingClientRect(), pcs = getComputedStyle(p), bl = parseFloat(pcs.borderLeftWidth), bt = parseFloat(pcs.borderTopWidth);
      const box = { l: pr.left + bl, t: pr.top + bt, r: pr.left + bl + p.clientWidth, b: pr.top + bt + p.clientHeight };
      for (const r of rects) if (r.width && (r.left < box.l - 1 || r.right > box.r + 1 || r.top < box.t - 1 || r.bottom > box.b + 1)) { out.push(`CLIPPED "${t.slice(0, 40)}" by <${p.tagName.toLowerCase()} id=${p.id} class=${p.className}>`); break; }
    }
    for (const r of rects) if (r.width && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1)) { out.push(`OFFSCREEN "${t.slice(0, 40)}"`); break; }
    for (let p = el; p && p !== root.parentElement; p = p.parentElement) { const s = getComputedStyle(p); if ((s.webkitLineClamp && s.webkitLineClamp !== 'none' && p.scrollHeight > p.clientHeight + 1) || (s.textOverflow === 'ellipsis' && p.scrollWidth > p.clientWidth + 1)) { out.push(`TRUNCATED "${t.slice(0, 40)}"`); break; } }
  }
  return [...new Set(out)];
}
"""
SCROLL_JS = r"""() => { const out = []; for (const s of ['#mBody', '#mNav', '.scr', '#mInner', '#detail', '#detail .card']) { const e = document.querySelector(s); if (e && e.scrollHeight > e.clientHeight + 2) out.push(`${s} overflows by ${e.scrollHeight - e.clientHeight}px`); }
  const g = document.querySelector('#tgrid'); if (g) { const gr = g.getBoundingClientRect(); const ts = [...g.querySelectorAll('.tile')]; const bad = ts.filter(t => t.getBoundingClientRect().bottom > gr.bottom + 1 || t.getBoundingClientRect().right > gr.right + 1).length; if (bad) out.push(`${bad}/${ts.length} tiles outside the grid`); }
  return out; }"""
SCREENS = {'monkeys': [None], 'upgrades': ['buy', 'soon', 'owned'], 'weapons': [None], 'auto': [None], 'heroes': [None], 'expeditions': [None], 'relics': [None], 'challenges': [None],
           'daily': [None], 'market': [None], 'prestige': ['egg', 'infuse'], 'tree': [None], 'codex': ['ach', 'sec', 'lore', 'hall'], 'wardrobe': ['nest', 'sky', 'aura'], 'wiki': ['WIKI'], 'more': ['settings', 'stats']}
LATE = """S.layer=131; S.maxLayer=140; S.runMaxLayer=131; S.prestiges=9; S.prestigeLevel=4000; S.yolks=900; S.tree={root:1,s1:1,f1:1,g1:1,t1:1}; S.dust=1e40; S.allDust=1e45;
  for(let i=0;i<MONKEYS.length;i++) S.monkeys[i]=Math.max(S.monkeys[i],12345); WEAPONS.slice(0,9).forEach((w,i)=>{S.weapons[w.id]=1; S.wxp[w.id]=wXpFor(3+i*2)+7}); S.equip=8;
  HEROES.slice(0,8).forEach((h,i)=>S.heroes[h.id]={lv:1+i}); S.training={id:'bertha',start:Date.now(),end:Date.now()+5e6};
  RELICS.forEach((r,i)=>S.relics[r.id]=1+i%5); S.chDone={hands:1,lonely:1}; S.secrets.cloud=1; S.secrets.moon=1; S.daily.best=12; S.daily.streak=5;
  for(let k=0;k<12;k++) S.lore.push({L:(k+1)*10,text:LORE[k % LORE.length]});
  AUTOS.forEach(a=>{S.auto[a.id]=a.id==='bot'?3:1; S.autoOn[a.id]=true});
  setupEggLayer(131); recalc(); S.market.next=0; checkAchs(); progressTick(1); S.dust=1e40; recalc(); rebuildSwarm(false); buildNav(); updateHUD();"""
async def audit(p, name, w, h, dsf, state):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = await b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=dsf)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(GAME_URL); await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelector('#modal .btn') && document.querySelector('#modal .btn').click()")
    if state == 'late': await pg.evaluate(LATE)
    else: await pg.evaluate("S.dust=5000; S.monkeys[0]=3; recalc(); updateHUD()")
    await pg.wait_for_timeout(300)
    problems = {}
    hud = await pg.evaluate(AUDIT_JS, '#hud'); 
    if hud: problems['HUD'] = hud
    await pg.evaluate("openMenu('monkeys')"); await pg.wait_for_timeout(200)
    nav = await pg.evaluate(AUDIT_JS, '#mNav')
    if nav: problems['NAV'] = nav
    for tab, subs in SCREENS.items():
        for sub in subs:
            if sub == 'WIKI': subs2 = await pg.evaluate("WIKI_SECS.map(s=>s[0])")
            else: subs2 = [sub]
            for s2 in subs2:
                if sub == 'WIKI': await pg.evaluate(f"wikiSec='{s2}'")
                elif s2: await pg.evaluate(f"SUB['{tab}']='{s2}'")
                await pg.evaluate(f"setTab('{tab}')"); await pg.wait_for_timeout(120)
                key = f"{tab}{':'+s2 if s2 else ''}"
                n = await pg.evaluate("TILES ? TILES.cards.length : 0")
                found = await pg.evaluate(SCROLL_JS) + await pg.evaluate(AUDIT_JS, '#mBody')
                for k in range(n):
                    await pg.evaluate(f"selectTile({k})")
                    r = await pg.evaluate(AUDIT_JS, '#detail') + await pg.evaluate(SCROLL_JS)
                    nm = await pg.evaluate(f"(TILES.cards[{k}].querySelector('.nm')||{{}}).textContent")
                    found += [f"[{(nm or '')[:22]}] {x}" for x in r]
                if found: problems[key] = sorted(set(found))
                if '--shots' in sys.argv: await pg.screenshot(path=f'shots/a_{name}_{state}_{key.replace(":","_")}.png')
    await b.close()
    return problems, errs
async def main():
    vps = [('desk', 1440, 900, 1), ('laptop', 1280, 720, 1), ('mob', 390, 844, 2), ('smallmob', 360, 740, 2)]
    total = 0
    async with async_playwright() as p:
        for name, w, h, d in vps:
            for state in ['early', 'late']:
                probs, errs = await audit(p, name, w, h, d, state)
                cnt = sum(len(v) for v in probs.values()); total += cnt
                print(f"== {name} {state}: {cnt} problems, errors: {errs[:3]}")
                from collections import Counter
                import re
                c = Counter()
                for k, v in probs.items():
                    for x in v: c[(k.split(':')[0], re.sub(r'^\[[^\]]*\] ', '', x))] += 1
                for (k, x), m in sorted(c.items(), key=lambda z: -z[1])[:int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 25]: print(f"   {k}: {x}  (x{m})")
    print('TOTAL PROBLEMS', total)
asyncio.run(main())

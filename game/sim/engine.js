/* ============================================================
   BALANCE SIMULATOR — runs the real economy (1-core.js + 2-econ.js)
   under different player behaviours over weeks/months of play.
   ============================================================ */
const DAY = 86400, HOUR = 3600;
const STRATS = {
  casual:     { label: 'Casual (3 short sessions/day, 2 taps/s, closes game)', sessions: [[8, 20], [13, 15], [20, 40]], between: 'closed', tap: 2, buyer: 'smart', catchP: .8, skills: true, prestige: { min: 10, ratio: .75, stall: 2 * DAY }, exp: 1, challenges: 1 },
  hardcore:   { label: 'Hardcore (4h/day active @6 taps/s, tab left open)', sessions: [[9, 120], [19, 120]], between: 'open', tap: 6, buyer: 'smart', catchP: .95, skills: true, prestige: { min: 5, ratio: .5, stall: 4 * HOUR }, exp: 1, challenges: 1 },
  idler:      { label: 'Idler (5 quick check-ins/day, barely taps, tab open)', sessions: [[8, 3], [12, 3], [16, 3], [20, 3], [23, 3]], between: 'open', tap: .3, buyer: 'smart', catchP: .3, skills: false, prestige: { min: 10, ratio: 1, stall: DAY }, exp: 1 },
  tapper:     { label: 'Tapper (2×45min/day @8 taps/s, weapon focus, closes game)', sessions: [[10, 45], [21, 45]], between: 'closed', tap: 8, buyer: 'tapFocus', catchP: .9, skills: true, prestige: { min: 8, ratio: .75, stall: DAY } },
  hoarder:    { label: 'Monkey hoarder (casual schedule, only buys monkeys)', sessions: [[8, 20], [13, 15], [20, 40]], between: 'closed', tap: 1, buyer: 'monkeys', catchP: .6, skills: false, prestige: { min: 10, ratio: 1, stall: 2 * DAY } },
  noprestige: { label: 'Never prestiges (casual schedule)', sessions: [[8, 20], [13, 15], [20, 40]], between: 'closed', tap: 2, buyer: 'smart', catchP: .8, skills: true, prestige: null },
  classic:    { label: 'Casual, ignoring all new features (old game)', sessions: [[8, 20], [13, 15], [20, 40]], between: 'closed', tap: 2, buyer: 'smart', catchP: .8, skills: true, prestige: { min: 10, ratio: .75, stall: 2 * DAY }, exp: 1, challenges: 1, heroes: false, market: false, noDaily: true },
  greedy:     { label: 'Greedy-cheapest buyer, prestiges eagerly', sessions: [[8, 20], [13, 15], [20, 40]], between: 'closed', tap: 2, buyer: 'cheapest', catchP: .8, skills: true, prestige: { min: 1, ratio: .1, stall: 6 * HOUR } },
};
const LAYER_MARKS = [10, 25, 50, 75, 100, 125, 150, 200, 250, 300];

function simulate(st, days) {
  SIM_T = 0;
  S = freshState(); S.settings.season = 'autumn'; S.settings.holiday = 'none'; S.seen.season_autumn = 1; recalc();
  const R = { layer: {}, mtype: {}, buys: [], prestiges: [], firstPrestige: null, snaps: {}, act: {}, expDust: 0, exps: 0, chDone: [], relicAt: {}, heroAt: {}, dailies: 0, deals: 0, lastDay: -1 };
  const ACT_MARKS = [600, 1800, 3600, 7200, 18000, 36000, 72000, 144000, 288000]; let am = 0;
  let t = 0, act = 0, lastProgress = 0, lastRunMax = 1, combo = 0;
  let nextGold = goldInterval(), nextEvent = eventInterval(), strike = 0;
  const income = () => (D.dps + st.tap * D.avgTap * (st.tap * D.comboRate > COMBO_DRAIN ? D.comboCap : 1) + D.botDps) * D.dustMul;
  const mark = () => {
    for (const L of LAYER_MARKS) if (S.maxLayer >= L && R.layer[L] === undefined) R.layer[L] = [t, act];
    S.monkeys.forEach((n, i) => { if (n > 0 && R.mtype[i] === undefined) R.mtype[i] = [t, act]; });
    if (S.runMaxLayer > lastRunMax) { lastRunMax = S.runMaxLayer; lastProgress = t; }
  };
  const deal = d => { applyDamage(d); mark(); };
  const syncT = () => { SIM_T = t; };
  function expTick(horizon) {
    syncT(); if (!st.exp || !featureOn('expeditions')) return;
    if (S.exp && expLeft() <= 0) { const o = econClaimExp(); if (o) { R.expDust += o.dust; R.exps++; } }
    if (!S.exp) { const ok = EXPEDITIONS.filter(x => expUnlocked(x) && x.dur <= Math.max(900, horizon)); if (ok.length) econSendExp(ok[ok.length - 1].id); }
  }
  // ---- heroes, daily egg, market ----
  function newStuff(active) {
    syncT();
    const lv = heroTick();
    if (st.heroes === false) return;
    for (const h of HEROES) if (!heroLv(h.id) && heroUnlocked(h) && S.dust >= heroPrice(h)) { if (econRecruitHero(h.id)) R.heroAt[h.id] = t / DAY; }
    if (!S.training) { const own = HEROES.filter(h => heroLv(h.id) && heroLv(h.id) < BAL.heroMax).sort((a, b) => heroLv(a.id) - heroLv(b.id)); if (own.length && S.dust >= heroTrainCost(heroLv(own[0].id)) * 2) econTrainHero(own[0].id); }
    if (active && !st.noDaily && dailyReady()) { const o = econClaimDaily(); if (o) { R.dailies++; if (o.gold) goldEffect(rollGold()); } }
    if (active && st.market !== false) {
      if (marketDue()) econRestock();
      S.market.stock.forEach((it, i) => { if (it.sold || !dealUsable(it)) return; const p = dealPrice(it);
        const want = it.id === 'relic' ? p.v <= S.yolks * .5 : (it.id === 'espresso' || it.id === 'glitter' || it.id === 'manual') ? p.cur === 'dust' && S.dust >= p.v * 3 : false;
        if (want && econBuyDeal(i)) R.deals++; });
    }
  }
  // ---- buying ----
  function buyWeaponLikeAPerson() { const nx = WEAPONS.findIndex(w => !S.weapons[w.id]); if (nx >= 0 && weaponCost(nx) < S.dust * .25) econBuyWeapon(nx); }
  function gainOf(apply, undo) { const before = income(); apply(); recalc(); const g = income() - before; undo(); recalc(); return g; }
  function candidates() {
    const c = [];
    if (st.buyer !== 'tapFocus' || true) MONKEYS.forEach((m, i) => { if (!monkeyKnown(i) || monkeyGated(i) || monkeyBlocked(i)) return; c.push({ k: 'm', i, cost: monkeyCost(i), gain: () => gainOf(() => S.monkeys[i]++, () => S.monkeys[i]--) }); });
    if (st.buyer !== 'monkeys') {
      for (const u of upgradeAvailable()) c.push({ k: 'u', id: u.id, cost: u.cost, gain: () => { const g = gainOf(() => S.ups[u.id] = 1, () => delete S.ups[u.id]); return g > 0 ? g : income() * .03; } });
      const nx = WEAPONS.findIndex(w => !S.weapons[w.id]);
      if (nx >= 0) c.push({ k: 'w', i: nx, cost: WEAPONS[nx].cost, gain: () => gainOf(() => { S.weapons[WEAPONS[nx].id] = 1; S._eq = S.equip; S.equip = nx; }, () => { delete S.weapons[WEAPONS[nx].id]; S.equip = S._eq; }) });
      if (!autoMaxed('bot')) c.push({ k: 'a', id: 'bot', cost: autoCost('bot'), gain: () => gainOf(() => S.auto.bot = (S.auto.bot || 0) + 1, () => S.auto.bot--) });
    } else {
      for (const u of upgradeAvailable()) if (u.kind === 'monkey' || u.kind === 'depth') c.push({ k: 'u', id: u.id, cost: u.cost, gain: () => gainOf(() => S.ups[u.id] = 1, () => delete S.ups[u.id]) });
    }
    return c;
  }
  function buyOne(x) {
    let ok = false;
    if (x.k === 'm') ok = econBuyMonkey(x.i, 1); else if (x.k === 'u') ok = econBuyUpgrade(x.id);
    else if (x.k === 'w') ok = econBuyWeapon(x.i); else if (x.k === 'a') ok = econBuyAuto(x.id);
    if (ok) R.buys.push([act, x.k, x.cost]);
    return ok;
  }
  function shop(activeNow) {
    // automation purchases (cheap relative to income)
    for (const a of AUTOS) if (a.id !== 'bot' && !S.auto[a.id] && autoCost(a.id) < S.dust * .3 && autoCost(a.id) < income() * 900 && st.buyer !== 'monkeys') { if (econBuyAuto(a.id)) R.buys.push([act, 'a', a.base]); }
    for (let guard = 0; guard < 400; guard++) {
      const inc = Math.max(1e-9, income());
      const cs = candidates(); if (!cs.length) return;
      let best = null, bs = Infinity;
      if (st.buyer === 'cheapest') { for (const x of cs) if (x.cost < bs) { bs = x.cost; best = x; } }
      else for (const x of cs) {
        let g = x.gain(); x._g = g; if (st.buyer === 'tapFocus' && (x.k === 'w' || x.k === 'wl' || (x.k === 'u' && UPG_BY_ID[x.id].kind === 'tap'))) g *= 2;
        if (g <= 0) continue;
        const score = Math.max(0, x.cost - S.dust) / inc + x.cost / g;
        if (score < bs) { bs = score; best = x; }
      }
      if (!best || best.cost > S.dust || !buyOne(best)) return;
    }
  }
  function autoShop() { // what the game's automation does while you're away (tab open)
    if (S.auto.hire && S.autoOn.hire) for (let k = 0; k < 50; k++) { let b = -1, bv = 0; MONKEYS.forEach((m, i) => { const c = monkeyCost(i); if (monkeyKnown(i) && !monkeyGated(i) && c <= S.dust) { const v = D.typeDps[i] / c; if (v > bv) { bv = v; b = i; } } }); if (b < 0 || !econBuyMonkey(b, 1)) break; }
    if (S.auto.smith && S.autoOn.smith) { const nx = WEAPONS.findIndex(w => !S.weapons[w.id]); if (nx >= 0 && S.dust >= weaponCost(nx)) econBuyWeapon(nx); econAddWeaponXp(120); }
    if (S.auto.clerk && S.autoOn.clerk) for (const u of upgradeAvailable()) if (u.cost <= S.dust * .5) econBuyUpgrade(u.id);
  }
  function maybePrestige() {
    const P = st.prestige; if (!P) return;
    const g = yolkGain();
    if (S.challenge && t - lastProgress >= P.stall) { econAbandonChallenge(); lastProgress = t; return; }
    if (S.challenge) return;
    if (g >= Math.max(P.min, P.ratio * S.prestigeLevel) && t - lastProgress >= P.stall) {
      const nextC = st.challenges && featureOn('challenges') && CHALLENGES.find(c => !S.chDone[c.id] && !(R.chTried || {})[c.id]);
      if (nextC) { R.chTried = R.chTried || {}; R.chTried[nextC.id] = 1; econStartChallenge(nextC.id); } else econPrestige(); R.prestiges.push([t, g, S.runMaxLayer]); if (!R.firstPrestige) R.firstPrestige = [t, act, g];
      // spend yolks: cheapest available node first, branch priority by strategy
      for (let k = 0; k < 30; k++) { const av = TREE.filter(n => treeAvail(n) && S.yolks >= n.cost).sort((a, b) => a.cost - b.cost); if (!av.length) break; econBuyTree(av[0].id); }
      for (let k = 0; k < 200 && econInfuse(); k++);
      lastRunMax = 1; lastProgress = t; combo = 0; recalc();
    }
  }
  function events(dt, active) {
    nextGold -= dt;
    if (nextGold <= 0) { nextGold = goldInterval(); const caught = active ? Math.random() < st.catchP : !!(S.auto.net); if (caught) { const r = goldEffect(rollGold()); if (r.kind === 'crack') deal(r.value); } }
    nextEvent -= dt;
    if (nextEvent <= 0) {
      nextEvent = eventInterval(); const r = Math.random();
      if (r < .38) { if (active || S.auto.net) { gainDust(chestReward()); S.stats.chests++; } }
      else if (r < .82 || totalMonkeys() < 15) { S.stats.meteors++; for (let k = 0; k < 8; k++) deal(meteorDamage()); }
      else { S.stats.strikes++; if (active && S.dust > strikeCost() * 2) { S.dust -= strikeCost(); addBuffEcon({ id: 'motivated', name: 'Motivated', dur: 60, dps: 2 }); } else { strike = 30; S.strike = 30; recalc(); } }
    }
    if (strike > 0) { strike -= dt; if (strike <= 0) { S.strike = 0; recalc(); } }
  }
  function runActive(sec) {
    const dt = 2; econDiscover(); buyWeaponLikeAPerson(); shop(true); expTick(sec);
    for (let s = 0; s < sec; s += dt) {
      t += dt; act += dt; S.stats.time += dt;
      if (am < ACT_MARKS.length && act >= ACT_MARKS[am]) { R.act[ACT_MARKS[am]] = { L: S.maxLayer, dust: S.allDust, types: S.monkeys.filter(n => n > 0).length, pl: S.prestigeLevel, day: t / DAY }; am++; }
      tickBuffs(dt);
      if (st.skills) for (const sk of SKILLS) if (skillReady(sk)) { const d = skillEffect(sk.id); if (d) deal(d); }
      const comboOn = st.tap * D.comboRate > COMBO_DRAIN;
      let tapDmg = st.tap * D.avgTap * (comboOn ? D.comboCap : 1);
      if (weakLayer(S.layer)) tapDmg *= 1 + BAL.weakSimShare * (D.weakMul - 1);
      if (D.mega) tapDmg *= 1 + (BAL.megaMul - 1) / BAL.megaEvery;
      S.stats.taps += st.tap * dt; S.stats.crits += st.tap * dt * D.crit; if (comboOn) S.stats.maxCombo = Math.max(S.stats.maxCombo, Math.min(200, Math.round(st.tap * D.comboRate / COMBO_DRAIN * 60)));
      if (st.tap) econAddWeaponXp(st.tap * dt * (1 + D.crit));
      trackMonkeyDmg(dt); if (s % 20 === 0) econDiscover();
      deal((D.dps + D.botDps + tapDmg + D.dpsNoBuff * D.fling / BAL.flingEvery) * dt);
      events(dt, true);
      if (s % 60 === 0) newStuff(true);
      if (s % 10 === 0) shop(true);
      if (typeof DEBUG !== 'undefined' && DEBUG && s % 60 === 0 && act < 1800) console.log(act, 'L' + S.layer, fmt(S.dust), 'dps', fmt(D.dps, 1), 'tap', fmt(D.tap, 1), 'avgTap', fmt(D.avgTap), 'buffs', S.buffs.map(b => b.id + ':' + Math.round(b.t)).join(','), 'mk', S.monkeys.join(','), 'W', S.equip + ':' + S.weapons[WEAPONS[S.equip].id], 'wp', fmt(weaponPower(S.equip)), 'all', D.all.toFixed(2), 'ups', Object.keys(S.ups).filter(k => !k.startsWith('m')).join(' '), 'bot', S.auto.bot);
      if (s % 30 === 0) { newAchievements(); newUnlocks(); const r = challengeTick(30); if (r === 'done') R.chDone.push([S.lastChDone, t / DAY]); maybePrestige(); }
    }
  }
  function runOpen(sec) {
    const dt = 30; expTick(sec);
    for (let s = 0; s < sec; s += dt) {
      t += dt; S.stats.time += dt; tickBuffs(dt);
      if (S.auto.cast && S.autoOn.cast) for (const sk of SKILLS) if (skillReady(sk)) { const d = skillEffect(sk.id); if (d) deal(d); }
      trackMonkeyDmg(dt); if (s % 300 === 0) econDiscover();
      deal((D.dps + D.botDps + D.dpsNoBuff * D.fling / BAL.flingEvery) * dt); events(dt, false);
      if (s % 600 === 0) newStuff(false);
      if (s % 120 === 0) { autoShop(); newAchievements(); newUnlocks(); const r = challengeTick(120); if (r === 'done') R.chDone.push([S.lastChDone, t / DAY]); }
      if (s % 600 === 0) { syncT(); if (S.auto.disp && S.autoOn.disp && S.exp && expLeft() <= 0) { const o = econClaimExp(); if (o) { R.expDust += o.dust; R.exps++; } if (S.lastExp) econSendExp(S.lastExp); } }
    }
  }
  function runClosed(sec) { trackMonkeyDmg(sec * D.offEff); econDiscover(); newStuff(false); expTick(sec); t += sec; for (const b of S.buffs) b.t -= sec; tickBuffs(0); for (const k in S.skillCd) S.skillCd[k] -= sec; deal(offlineDamage(sec)); }
  // ---- timeline ----
  for (let d = 0; d < days; d++) {
    const dayStart = d * DAY;
    for (const [h, mins] of st.sessions) {
      const start = dayStart + h * HOUR; if (start > t) { (st.between === 'open' && d > 0 || st.between === 'open' && t > 0) ? runOpen(start - t) : runClosed(start - t); }
      runActive(mins * 60);
      maybePrestige();
    }
    const end = (d + 1) * DAY; if (end > t) st.between === 'open' ? runOpen(end - t) : runClosed(end - t);
    if ([1, 3, 7, 14, 30, 60, 90, 120, 180].includes(d + 1)) R.snaps[d + 1] = { wl: WEAPONS.map((w, i) => weaponLevel(i)).filter(x => x).join('.'), layer: S.maxLayer, run: S.runMaxLayer, pl: S.prestigeLevel, pr: S.prestiges, mk: totalMonkeys(), types: S.monkeys.filter(n => n > 0).length, act: act / HOUR, relics: relicCount(), ch: Object.keys(S.chDone).length, heroes: HEROES.map(h => heroLv(h.id)).join('') };
  }
  return R;
}
function fmtT(x) { if (!x) return '—'; const [w, a] = x; const s = w < DAY ? (w / HOUR).toFixed(1) + 'h' : (w / DAY).toFixed(1) + 'd'; return `${s} (${(a / HOUR).toFixed(1)}h act)`; }
function median(a) { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }
function gaps(R) { // median active-seconds between purchases, by active-hours phase
  const ph = [[0, 1], [1, 5], [5, 20], [20, 60], [60, 1e9]], out = [];
  for (const [a, b] of ph) { const ts = R.buys.filter(x => x[0] >= a * HOUR && x[0] < b * HOUR).map(x => x[0]); const g = []; for (let i = 1; i < ts.length; i++) g.push(ts[i] - ts[i - 1]); const big = g.filter(x => x > 0); out.push(big.length ? Math.round(median(big)) + 's' : '—'); }
  return out;
}
function report(name, R, days) {
  const st = STRATS[name];
  const lines = [`\n## ${name}: ${st.label}`];
  lines.push('  layers: ' + LAYER_MARKS.map(L => `L${L} ${R.layer[L] ? fmtT(R.layer[L]) : '—'}`).join(' | '));
  lines.push('  monkey types: ' + MONKEYS.map((m, i) => R.mtype[i] ? `${m.id}@${fmtT(R.mtype[i]).split(' ')[0]}` : null).filter(Boolean).join(' '));
  lines.push(`  expeditions: ${R.exps} trips, ${fmt(R.expDust)} dust · challenges done: ${R.chDone.map(c => c[0] + '@d' + c[1].toFixed(0)).join(' ') || '—'}`);
  lines.push(`  heroes recruited: ${Object.entries(R.heroAt).map(([k, d]) => k + '@d' + d.toFixed(0)).join(' ') || '—'} · daily eggs: ${R.dailies} · market deals: ${R.deals}`);
  lines.push(`  first prestige: ${R.firstPrestige ? fmtT(R.firstPrestige) + ' +' + R.firstPrestige[2] + ' yolks' : '—'} · prestiges: ${R.prestiges.length}`);
  lines.push('  median active gap — any purchase [0-1h,1-5h,5-20h,20-60h,60h+ act]: ' + gaps(R).join(', ') + '  · upgrades/weapons only: ' + gaps({ buys: R.buys.filter(b => b[1] !== 'm') }).join(', '));
  lines.push('  by ACTIVE time: ' + Object.entries(R.act).map(([a, s]) => `${a < 3600 ? a / 60 + 'm' : a / 3600 + 'h'}: L${s.L} ${fmt(s.dust)} t${s.types} pl${s.pl} (day ${s.day.toFixed(1)})`).join(' | '));
  lines.push('  snapshots: ' + Object.entries(R.snaps).map(([d, s]) => `d${d}: L${s.layer} pl${s.pl} pr${s.pr} rel${s.relics} ch${s.ch} H${s.heroes} W${s.wl} ${s.act.toFixed(0)}h`).join(' | '));
  return lines.join('\n');
}

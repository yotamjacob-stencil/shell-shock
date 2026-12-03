/* ============================================================
   ECONOMY (part 2) — heroes, daily egg, market, cosmetics, weak spots.
   Pure math & state, shared with the balance simulator.
   ============================================================ */
function incomeRate() { return Math.max(1, ((D.dpsNoBuff || 0) + (D.botDps || 0) + (D.avgTap || 0) * 2) * (D.dustMul || BAL.dustRate)); }
function layerBaseHP(L) { return layerHP(L) / (L % 10 === 0 ? BAL.bossMul : 1); }

/* ---------- heroes ---------- */
function heroLv(id) { return (S.heroes && S.heroes[id] && S.heroes[id].lv) || 0; }
function heroUnlocked(h) { return featureOn('heroes') && meets(h.unlock); }
function heroPrice(h) { return layerBaseHP(h.priceLayer || h.unlock.layer || 60) * BAL.heroPrice * (D.priceMul || 1); }
function heroTrainTime(lv) { return BAL.heroTrain * Math.pow(BAL.heroGrow, lv - 1); }
function heroTrainCost(lv) { return incomeRate() * 60 * BAL.heroTrainMin * lv; }
function heroCount() { return HEROES.filter(h => heroLv(h.id)).length; }
function heroEff() {
  const e = { tapMul: 1, monkeyAll: 1, chest: 1, weak: 0, goldFreq: 1, lucky: 1, offEff: 0, offCap: 0, price: 1, yolk: 1, fling: 0, all: 1, mega: 0 };
  const add = { weak: 1, offEff: 1, offCap: 1, fling: 1, mega: 1 };
  for (const h of HEROES) { const lv = heroLv(h.id); if (!lv) continue; const f = h.eff(lv); for (const k in f) { if (add[k]) e[k] += f[k]; else e[k] *= f[k]; } }
  return e;
}
function econRecruitHero(id) {
  const h = HERO_BY_ID[id]; if (!h || heroLv(id) || !heroUnlocked(h)) return false;
  const c = heroPrice(h); if (S.dust < c) return false;
  S.dust -= c; S.heroes[id] = { lv: 1 }; recalc(); return true;
}
function econTrainHero(id) {
  if (S.training) return false; const lv = heroLv(id); if (!lv || lv >= BAL.heroMax) return false;
  const c = heroTrainCost(lv); if (S.dust < c) return false;
  S.dust -= c; S.training = { id, start: nowMs(), end: nowMs() + heroTrainTime(lv) * 1000 }; return true;
}
function trainLeft() { return S.training ? Math.max(0, (S.training.end - nowMs()) / 1000) : 0; }
// finishes training when its time is up (works across closed-game time); returns the hero id that levelled
function heroTick() {
  if (!S.training || trainLeft() > 0) return null;
  const id = S.training.id; S.training = null; if (S.heroes[id]) S.heroes[id].lv = Math.min(BAL.heroMax, S.heroes[id].lv + 1); recalc(); return id;
}

/* ---------- daily egg ---------- */
function dayNum(ms) { const d = new Date(ms === undefined ? nowMs() : ms); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
function dailyMod(day) { return DAILY_MODS[Math.floor(hash2(day, 77, 13) * DAILY_MODS.length) % DAILY_MODS.length]; }
function dailyActive() { return S.daily && featureOn('daily') && S.daily.last === dayNum() ? dailyMod(S.daily.last) : null; }
function dailyReady() { return featureOn('daily') && S.daily.last !== dayNum(); }
function dailyNextStreak() { const gap = dayNum() - S.daily.last; if (gap === 1) return S.daily.streak + 1; if (gap === 2 && S.daily.freeze > 0 && S.daily.streak > 0) return S.daily.streak + 1; return 1; }
function dailyMinutes(streak) { return Math.min(BAL.dailyMax, BAL.dailyMin + BAL.dailyStep * (streak - 1)); }
function dailyYolks() { return Math.max(2, Math.ceil(S.prestigeLevel * .01)); }
function econClaimDaily() {
  if (!dailyReady()) return null;
  const t = dayNum(), gap = t - S.daily.last, streak = dailyNextStreak();
  const usedFreeze = gap === 2 && streak > 1; if (usedFreeze) S.daily.freeze--;
  const c = ((streak - 1) % 7) + 1, out = { streak, cycle: c, usedFreeze, dust: 0, yolk: 0, relic: null, gold: false, chest: 0, frenzy: false };
  S.daily.last = t; S.daily.streak = streak; S.daily.best = Math.max(S.daily.best, streak); recalc();
  out.mod = dailyMod(t);
  let dust = incomeRate() * 60 * dailyMinutes(streak);
  if (c === 2) out.gold = true;
  if (c === 3) { if (S.prestiges > 0) out.yolk = 1; else dust *= 2; }
  if (c === 4) { out.frenzy = true; addBuffEconQuiet({ id: 'dailyfrenzy', name: 'Daily Frenzy', icon: 'star', dur: 120, dps: 2, tap: 2 }); }
  if (c === 5) { if (S.prestiges > 0) out.yolk = dailyYolks(); else dust *= 2; }
  if (c === 6) { out.chest = chestReward() * 2; gainDust(out.chest); }
  if (c === 7) {
    if (featureOn('relics') && Math.random() < Math.min(1, relicOdds(3))) out.relic = grantRandomRelic();
    if (!out.relic) { dust *= 3; if (S.prestiges > 0) out.yolk = dailyYolks(); }
  }
  out.dust = dust; gainDust(dust); S.yolks += out.yolk; return out;
}
function addBuffEconQuiet(b) { S.buffs = S.buffs.filter(x => x.id !== b.id); b.t = b.dur; S.buffs.push(b); recalc(); }

/* ---------- egg market ---------- */
const DEAL_BY_ID = {}; MARKET_DEALS.forEach(d => DEAL_BY_ID[d.id] = d);
function marketSkins() { const out = []; for (const [slot] of COS_SLOTS) for (const c of COSMETICS[slot]) if (c.market && !S.cosOwn[slot + ':' + c.id]) out.push(slot + ':' + c.id); return out; }
function dealOffer(d) {
  switch (d.id) {
    case 'omelette': return S.prestiges >= 1;
    case 'relic': return featureOn('relics') && relicCount() < RELICS.length * RELIC_MAX && S.market.relicDay !== dayNum();
    case 'freeze': return featureOn('daily') && S.daily.freeze < 3;
    case 'manual': return featureOn('heroes') && heroCount() > 0;
    case 'courier': return featureOn('expeditions');
    case 'skin': return marketSkins().length > 0;
  }
  return true;
}
function dealUsable(it) {
  switch (it.id) {
    case 'relic': return relicCount() < RELICS.length * RELIC_MAX;
    case 'freeze': return S.daily.freeze < 3;
    case 'manual': return !!S.training && trainLeft() > 0;
    case 'courier': return !!S.exp && expLeft() > 0;
    case 'skin': return !S.cosOwn[it.skin];
  }
  return true;
}
function dealWhyNot(it) { return { manual: 'No hero is training', courier: 'No squad is out', freeze: 'You hold the max (3)', skin: 'Already owned', relic: 'All relics maxed' }[it.id] || ''; }
function omeletteYolks() { return Math.max(1, Math.floor(S.prestigeLevel * .02)); }
function dealPrice(it) {
  const d = DEAL_BY_ID[it.id];
  if (it.id === 'relic') return { cur: 'yolk', v: Math.ceil((8 + S.prestigeLevel * .03) * Math.pow(1.22, relicCount())) };
  if (it.id === 'skin') return { cur: 'yolk', v: Math.max(10, Math.ceil(S.prestigeLevel * .01)) };
  return { cur: 'dust', v: incomeRate() * 60 * d.dust };
}
function canPay(p) { return p.cur === 'dust' ? S.dust >= p.v : S.yolks >= p.v; }
function marketDue() { return featureOn('market') && nowMs() >= (S.market.next || 0); }
function econRestock() {
  const every = BAL.marketEvery * 1000, now = nowMs();
  S.market.next = (Math.floor(now / every) + 1) * every; S.market.visits++;
  const pool = MARKET_DEALS.filter(dealOffer), stock = [];
  for (let k = 0; k < 3 && pool.length; k++) {
    let r = Math.random() * pool.reduce((s, d) => s + d.w, 0), i = 0; while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++;
    const d = pool.splice(i, 1)[0], it = { id: d.id, sold: false };
    if (d.id === 'skin') it.skin = pick(marketSkins());
    stock.push(it);
  }
  if (stock.some(it => it.id === 'relic')) S.market.relicDay = dayNum(); // at most one relic offer a day
  S.market.stock = stock; return stock;
}
function econBuyDeal(idx) {
  const it = S.market.stock[idx]; if (!it || it.sold || !dealUsable(it)) return null;
  const p = dealPrice(it); if (!canPay(p)) return null;
  if (p.cur === 'dust') S.dust -= p.v; else S.yolks -= p.v;
  it.sold = true; const out = { id: it.id };
  switch (it.id) {
    case 'espresso': addBuffEconQuiet({ id: 'espresso', name: 'Monkey Espresso', icon: 'banana', dur: 3600, dps: 2 }); break;
    case 'glitter': addBuffEconQuiet({ id: 'glitter', name: 'Bag of Glitter', icon: 'gem', dur: 3600, dust: 1.5 }); break;
    case 'whistle': out.gold = true; break;
    case 'omelette': out.yolk = omeletteYolks(); S.yolks += out.yolk; break;
    case 'relic': out.relic = grantRandomRelic(); S.market.relicDay = dayNum(); break;
    case 'freeze': S.daily.freeze++; break;
    case 'manual': S.training.end -= 7200 * 1000; break;
    case 'courier': S.exp.end = nowMs(); break;
    case 'skin': S.cosOwn[it.skin] = 1; out.skin = it.skin; break;
  }
  recalc(); return out;
}

/* ---------- cosmetics ---------- */
function cosOwned(slot, c) { if (c.market) return !!S.cosOwn[slot + ':' + c.id]; return c.test ? !!c.test() : true; }
function cosDef(slot) { const id = S.cos && S.cos[slot], list = COSMETICS[slot]; const c = list.find(c => c.id === id); return c && cosOwned(slot, c) ? c : list[0]; }
function cosCount() { let n = 0, all = 0; for (const [slot] of COS_SLOTS) for (const c of COSMETICS[slot]) { all++; if (cosOwned(slot, c)) n++; } return [n, all]; }
// cosmetics earned since the last check (only once the Wardrobe is open)
function newCosmetics() {
  if (!featureOn('wardrobe')) return [];
  const out = [];
  for (const [slot] of COS_SLOTS) for (const c of COSMETICS[slot]) { const k = slot + ':' + c.id; if (!S.cosSeen[k] && (c.test || c.market) && cosOwned(slot, c)) { S.cosSeen[k] = 1; out.push([slot, c]); } }
  return out;
}

/* ---------- weak spots ---------- */
function weakLayer(L) { if (!featureOn('weak')) return false; L = L || S.layer; return L % 10 === 0 || ((D.heroWeak || 0) >= 5 && L % 5 === 0); }

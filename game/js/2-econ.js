/* ============================================================
   ECONOMY — pure game math. No DOM, no visuals.
   Used by the game AND by the balance simulator (sim/run.js),
   so whatever the simulator measures is exactly what you play.
   ============================================================ */
let S = null, D = {};

function layerHP(L) {
  // quadratic exponent: early layers fly by, deep layers take weeks
  const n = L - 1, ln = Math.log(BAL.hpBase) + BAL.hpA * n + BAL.hpB * n * n;
  let h = Math.exp(Math.min(ln, BAL.hpCapLn));
  // early layers get extra toughness that fades out by layer earlyN (so the opening isn't a speed-run)
  const ef = Math.max(0, 1 - n / BAL.earlyN); h *= 1 + (BAL.earlyX - 1) * ef * ef;
  if (L % 10 === 0) h *= BAL.bossMul;
  return h;
}
function freshState() {
  return {
    v: 2, dust: 0, runDust: 0, allDust: 0, layer: 1, layerDmg: 0, maxLayer: 1, runMaxLayer: 1,
    monkeys: MONKEYS.map(() => 0), mDmg: MONKEYS.map(() => 0), disc: { 0: 1 }, mSeen: 0, ann: {}, ups: {}, weapons: { fist: 1 }, wxp: {}, wMast: {}, equip: 0,
    auto: { bot: 0 }, autoOn: {}, buffs: [], skillCd: {},
    yolks: 0, prestigeLevel: 0, prestiges: 0, tree: {}, infuse: 0,
    exp: null, lastExp: null, relics: {}, challenge: null, chDone: {}, unlocked: {},
    heroes: {}, training: null, daily: { last: -99, streak: 0, best: 0, freeze: 0 }, market: { next: 0, stock: [], visits: 0 },
    cos: { nest: 'twig', sky: 'auto', aura: 'none' }, cosOwn: {}, cosSeen: {}, hall: {},
    ach: {}, secrets: {}, seen: {}, lore: [],
    stats: { taps: 0, crits: 0, golden: 0, chests: 0, meteors: 0, strikes: 0, skills: 0, maxCombo: 0, pokes: 0, layersBroken: 0, time: 0, handsOff: 0, bestTap: 0, megas: 0, weakHits: 0, talks: 0, rivals: 0, dailies: 0, deals: 0, tosses: 0, awakes: 0, eggKOs: 0, dodges: 0, dodgeWins: 0, weathers: 0, bolts: 0, hail: 0, bananas: 0, wakeups: 0, convos: 0, ufos: 0, balloons: 0, hi5: 0 },
    settings: { sound: true, quality: 'high', shake: true, numbers: true, season: 'auto', holiday: 'auto', tod: 'auto' },
    nextGold: 120, nextEvent: 240, strike: 0, buyAmt: 1, last: Date.now(), started: Date.now(), intro: false, menuTab: 'monkeys',
  };
}
const T = id => !!(S && S.tree[id]);
function totalMonkeys() { return S.monkeys.reduce((a, b) => a + b, 0); }
function curSeason(real) {
  if (!real && S && S.settings.season !== 'auto') return S.settings.season;
  const m = new Date().getMonth(); return (m === 11 || m < 2) ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
}
function easterDate(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); }
function curHoliday(real) {
  if (!real && S && S.settings.holiday !== 'auto') return S.settings.holiday === 'none' ? null : S.settings.holiday;
  const n = new Date(), m = n.getMonth() + 1, d = n.getDate(), md = m * 100 + d;
  if (md >= 1015 && md <= 1102) return 'halloween';
  if (md >= 1125 && md <= 1230) return 'winterfest';
  if (md === 1231 || md <= 102) return 'newyear';
  if (md >= 207 && md <= 215) return 'valentine';
  if (md >= 314 && md <= 318) return 'stpatrick';
  const e = easterDate(n.getFullYear()); if (Math.abs(n - e) < 6 * 864e5) return 'eggfest';
  return null;
}
const SEASON_BONUS = { winter: 'Taps +10%', spring: 'Dust +10%', summer: 'Monkeys +10%', autumn: 'Golden Monkeys +10% more often' };

/* ---------- derived stats ---------- */
// weapons are bought once and kept forever; they level up from USE (every tap gives the equipped weapon XP)
function wXpFor(L) { return L <= 1 ? 0 : BAL.wXp * (Math.pow(BAL.wXpGrow, L - 1) - 1) / (BAL.wXpGrow - 1); } // total XP needed to reach level L
function wMax(i) { return i === 0 ? 10 : 14 + i; } // fist 10, spoon 15 ... Infinite Spork 25
function weaponMastered(i) { return !!(S.wMast && S.wMast[WEAPONS[i].id]); }
function weaponXp(i) { return (S.wxp && S.wxp[WEAPONS[i].id]) || 0; }
function weaponLevel(i) {
  if (!S.weapons[WEAPONS[i].id]) return 0; const xp = weaponXp(i);
  let L = Math.max(1, Math.floor(1 + Math.log(xp * (BAL.wXpGrow - 1) / BAL.wXp + 1) / Math.log(BAL.wXpGrow)));
  while (L > 1 && wXpFor(L) > xp) L--; while (L < wMax(i) && wXpFor(L + 1) <= xp) L++;
  return Math.min(wMax(i), L);
}
function weaponLvlMul(i, L) { L = L === undefined ? weaponLevel(i) : L; return i === 0 ? 1 : Math.pow(BAL.wLvlMul, Math.max(0, L - 1)); }
function weaponPower(i, L) { const W = WEAPONS[i]; L = L === undefined ? weaponLevel(i) : L; if (!L) return 0; return i === 0 ? BAL.fistLv * (L - 1) : W.power * weaponLvlMul(i, L); }
// returns the new level when the equipped weapon levels up, else 0
function econAddWeaponXp(n) {
  const W = WEAPONS[S.equip]; if (!S.weapons[W.id]) return 0;
  const b = weaponLevel(S.equip), mx = wMax(S.equip); if (b >= mx) return 0;
  S.wxp[W.id] = Math.min(wXpFor(mx), (S.wxp[W.id] || 0) + n); const a = weaponLevel(S.equip);
  if (a >= mx && !S.wMast[W.id]) S.wMast[W.id] = 1;
  if (a > b) { recalc(); return a; } return 0;
}
function checkMasteries() { if (!S.wMast) S.wMast = {}; WEAPONS.forEach((w, i) => { if (S.weapons[w.id] && weaponLevel(i) >= wMax(i)) S.wMast[w.id] = 1; }); }
function migrateWeapons() { // old saves bought weapon levels with dust: turn those levels into XP once
  if (S.wMig) return; S.wMig = 1;
  for (const id in S.weapons) { const l = S.weapons[id]; if (l > 1) S.wxp[id] = Math.max(S.wxp[id] || 0, wXpFor(l)); S.weapons[id] = 1; }
}
function recalc() {
  let tapMul = 1, tapDps = 0, crit = BAL.critBase, critMul = BAL.critMul, dustMul = 1, monkeyAll = 1, goldFreq = 1, combo = 0;
  const typeMul = MONKEYS.map(() => 1);
  for (const id in S.ups) {
    const u = UPG_BY_ID[id]; if (!u) continue; const e = u.eff;
    if (e.type !== undefined) typeMul[e.type] *= e.mul; if (e.tapMul) tapMul *= e.tapMul; if (e.tapDps) tapDps += e.tapDps;
    if (e.crit) crit += e.crit; if (e.critMul) critMul *= e.critMul; if (e.dustMul) dustMul *= e.dustMul;
    if (e.monkeyAll) monkeyAll *= e.monkeyAll; if (e.goldFreq) goldFreq *= e.goldFreq; if (e.combo) combo++;
  }
  let price = 1, upPrice = 1, cdRel = 1, offRel = 0, breakBonus = 1, evilMul = 1, cuteMul = 1, allRel = 1;
  for (const id in S.relics) { const r = RELIC_BY_ID[id], lv = S.relics[id]; if (!r || !lv) continue; const f = r.eff;
    if (f.goldFreq) goldFreq *= Math.pow(f.goldFreq, lv); if (f.monkeyAll) monkeyAll *= Math.pow(f.monkeyAll, lv); if (f.tapMul) tapMul *= Math.pow(f.tapMul, lv);
    if (f.crit) crit += f.crit * lv; if (f.dustMul) dustMul *= Math.pow(f.dustMul, lv); if (f.breakBonus) breakBonus *= Math.pow(f.breakBonus, lv);
    if (f.offEff) offRel += f.offEff * lv; if (f.cd) cdRel *= Math.pow(f.cd, lv); if (f.critMul) critMul *= Math.pow(f.critMul, lv); if (f.all) allRel *= Math.pow(f.all, lv); }
  for (const id in S.chDone) { const c = CH_BY_ID[id]; if (!c) continue; const f = c.eff;
    if (f.monkeyAll) monkeyAll *= f.monkeyAll; if (f.tapMul) tapMul *= f.tapMul; if (f.evil) evilMul *= f.evil; if (f.cute) cuteMul *= f.cute;
    if (f.price) price *= f.price; if (f.cd) cdRel *= f.cd; if (f.upPrice) upPrice *= f.upPrice; }
  // heroes & today's Daily Egg modifier
  const H = heroEff(), DM = typeof dailyActive === 'function' ? dailyActive() : null, de = DM ? DM.eff : {};
  tapMul *= H.tapMul; monkeyAll *= H.monkeyAll; goldFreq *= H.goldFreq; price *= H.price; allRel *= H.all; offRel += H.offEff;
  if (de.goldFreq) goldFreq *= de.goldFreq; if (de.tapMul) tapMul *= de.tapMul; if (de.monkeyAll) monkeyAll *= de.monkeyAll; if (de.dustMul) dustMul *= de.dustMul; if (de.crit) crit += de.crit;
  // weapon masteries (permanent, whichever weapon is equipped)
  let mChest = 1, mWeak = 0;
  for (const id in (S.wMast || {})) { const m = W_MASTERY[id]; if (!m) continue; const f = m.eff;
    if (f.crit) crit += f.crit; if (f.dustMul) dustMul *= f.dustMul; if (f.critMul) critMul *= f.critMul; if (f.tapMul) tapMul *= f.tapMul; if (f.chest) mChest *= f.chest;
    if (f.monkeyAll) monkeyAll *= f.monkeyAll; if (f.weak) mWeak += f.weak; if (f.cd) cdRel *= f.cd; if (f.breakBonus) breakBonus *= f.breakBonus; if (f.goldFreq) goldFreq *= f.goldFreq; if (f.all) allRel *= f.all; }
  D.chestMul = H.chest * (de.chest || 1) * mChest; D.luckyMul = H.lucky; D.heroWeak = H.weak; D.weakMul = (BAL.weakMul + H.weak + mWeak) * (de.weakX || 1);
  D.fling = H.fling; D.mega = H.mega; D.yolkMul = H.yolk;
  const ch = S.challenge && S.challenge.id;
  if (ch === 'inflation') price *= 5;
  let achN = 0, secN = 0; for (const k in S.ach) { if (k.startsWith('sec_')) secN++; else achN++; }
  let all = (1 + BAL.yolkPct * S.prestigeLevel) * (1 + BAL.achPct * achN + BAL.secretPct * secN);
  if (T('root')) all *= 1.1;
  all *= Math.pow(INFUSE.mul, S.infuse || 0);
  if (T('f1')) tapMul *= 2; if (T('f2')) crit += .05; if (T('f3')) critMul *= 2; if (T('f5')) tapDps += .05;
  if (T('s1')) monkeyAll *= 1.5; if (T('s3')) monkeyAll *= 1 + .01 * Math.floor(totalMonkeys() / 10); if (T('s5')) monkeyAll *= 2;
  if (T('g1')) goldFreq *= .83; if (T('g3')) dustMul *= 1.5;
  const se = curSeason(), ho = curHoliday();
  if (se === 'winter') tapMul *= 1.1; if (se === 'spring') dustMul *= 1.1; if (se === 'summer') monkeyAll *= 1.1; if (se === 'autumn') goldFreq *= .9;
  if (ho) all *= 1.15;
  all *= allRel;
  let bTap = 1, bDps = 1, bDust = 1, bCrit = 0;
  for (const b of S.buffs) { bTap *= b.tap || 1; bDps *= b.dps || 1; bDust *= b.dust || 1; bCrit += b.crit || 0; }
  D.all = all; D.typeMul = typeMul; D.monkeyAll = monkeyAll;
  D.typeDps = MONKEYS.map((m, i) => m.dps * BAL.monkeyPow * typeMul[i] * monkeyAll * all * (m.align === 'evil' ? evilMul : cuteMul));
  D.dpsNoBuff = 0; for (let i = 0; i < MONKEYS.length; i++) D.dpsNoBuff += D.typeDps[i] * S.monkeys[i];
  D.expShare = S.exp ? BAL.expShare : 0; D.dpsNoBuff *= 1 - D.expShare; // squad away on an expedition
  D.dps = S.strike > 0 ? 0 : D.dpsNoBuff * bDps;
  D.tapBase = (1 + weaponPower(S.equip)) * tapMul * all + D.dpsNoBuff * tapDps;
  if (ch === 'hands') D.tapBase = 0;
  D.tap = D.tapBase * bTap;
  D.crit = Math.min(.6, crit + bCrit); D.critMul = critMul; D.dustMul = dustMul * bDust * BAL.dustRate; D.goldFreq = goldFreq;
  D.goldDur = (T('g2') ? 1.3 : 1) * (1 + .1 * ((S.ups.gold0 ? 1 : 0) + (S.ups.gold1 ? 1 : 0) + (S.ups.gold2 ? 1 : 0)));
  D.goldPow = T('g5') ? 1.5 : 1;
  D.comboCap = T('f4') ? 3 : BAL.comboCap; D.comboRate = 1 + combo * .5;
  D.priceMul = price; D.upPriceMul = price * upPrice; D.breakBonus = breakBonus;
  D.costMul = (T('s4') ? .9 : 1) * price; D.cdMul = (T('t4') ? .7 : 1) * cdRel;
  D.offCap = (T('t5') ? 86400 : T('t3') ? 43200 : T('t1') ? 14400 : BAL.offCap) + H.offCap;
  D.offEff = Math.min(1, ((T('t5') ? .85 : T('t3') ? .6 : T('t1') ? .4 : BAL.offEff) + offRel) * (de.off || 1));
  D.botRate = autoIsOn('bot') ? botRate(S.auto.bot || 0) * (T('t5') ? 2 : 1) : 0;
  D.botDps = D.botRate * D.tap * botShare(S.auto.bot || 0);
  D.avgTap = D.tap * (1 + D.crit * (D.critMul - 1));
  D.dustPS = (D.dps + D.botDps) * D.dustMul;
}
const UPG_BY_ID = {}; UPGRADES.forEach(u => UPG_BY_ID[u.id] = u);
const RELIC_BY_ID = {}; RELICS.forEach(r => RELIC_BY_ID[r.id] = r);
const CH_BY_ID = {}; CHALLENGES.forEach(c => CH_BY_ID[c.id] = c);

/* ---------- costs ---------- */
function gainDust(x) { S.dust += x; S.runDust += x; S.allDust += x; }
function monkeyCost(i, n = 1) { const g = BAL.mGrow, b = MONKEYS[i].cost * D.costMul * Math.pow(g, S.monkeys[i]); return b * (Math.pow(g, n) - 1) / (g - 1); }
function maxAfford(i) { const g = BAL.mGrow, b = MONKEYS[i].cost * D.costMul * Math.pow(g, S.monkeys[i]); return Math.max(0, Math.floor(Math.log(S.dust * (g - 1) / b + 1) / Math.log(g))); }
function upgCost(u) { return u.cost * (D.upPriceMul || 1); }
function weaponCost(i) { return WEAPONS[i].cost * (D.priceMul || 1); }
function upgradeAvailable() { if (S.challenge && S.challenge.id === 'monk') return []; return UPGRADES.filter(u => !S.ups[u.id] && u.cond()).sort((a, b) => a.cost - b.cost); }
function upgradeUpcoming(n) { return UPGRADES.filter(u => !S.ups[u.id] && !u.cond()).sort((a, b) => a.cost - b.cost).slice(0, n); }
function autoCost(id) { const a = AUTOS.find(a => a.id === id); return (a.max ? a.base * Math.pow(a.grow, S.auto[id] || 0) : a.base) * (D.priceMul || 1); }
function meets(u) { if (!u) return true; if (u.layer && S.maxLayer < u.layer) return false; if (u.prestiges && S.prestiges < u.prestiges) return false; if (u.nodes && Object.keys(S.tree).length < u.nodes) return false; if (u.feature && !featureOn(u.feature)) return false; return true; }
function reqText(u) { const p = []; if (u.layer) p.push(`reach layer ${u.layer}`); if (u.prestiges) p.push(`prestige ${u.prestiges} time${u.prestiges > 1 ? 's' : ''}`); if (u.nodes) p.push(`own ${u.nodes} Yolk Tree nodes`); if (u.feature) p.push(`unlock ${FEATURES[u.feature].name}`); return p.join(' and '); }
function featureOn(f) { return !!(S.unlocked[f] || meets(FEATURES[f].unlock)); }
function autoUnlocked(id) { return featureOn('auto') && meets(AUTOS.find(a => a.id === id).unlock); }
// returns features that just became available (for the "new feature!" announcement)
function newUnlocks() { const out = []; for (const f in FEATURES) if (!S.unlocked[f] && meets(FEATURES[f].unlock)) { S.unlocked[f] = 1; out.push(f); } return out; }
// every machine has an on/off switch; the bot counts as on until you switch it off
function autoIsOn(id) { return !!S.auto[id] && (id === 'bot' ? S.autoOn.bot !== false : !!S.autoOn[id]); }
function autoMaxed(id) { const a = AUTOS.find(a => a.id === id); return a.max ? (S.auto[id] || 0) >= a.max : !!S.auto[id]; }
function treeAvail(n) { return !S.tree[n.id] && n.req.every(r => S.tree[r]); }
function yolksFor(dust) { return Math.floor(Math.pow(dust / BAL.yolkDiv, BAL.yolkExp)); }
function yolkGain() { return Math.max(0, Math.floor(Math.pow(S.allDust / BAL.yolkDiv, BAL.yolkExp) * (D.yolkMul || 1)) - S.prestigeLevel); }
function nextYolkAt() { const k = S.prestigeLevel + yolkGain() + 1; return Math.pow(k / (D.yolkMul || 1), 1 / BAL.yolkExp) * BAL.yolkDiv; }

/* ---------- purchases (pure) ---------- */
/* next generation of monkeys: discovered once the previous one is big enough AND has done enough work (kept forever) */
function genOwnNeed(i) { const n = Math.min(BAL.genOwnMax, BAL.genOwn + BAL.genOwnStep * (i - 1)); return S.challenge && S.challenge.id === 'lonely' ? Math.min(10, n) : n; }
function genDmgNeed(i) { return MONKEYS[i].cost * BAL.genDmg; }
function monkeyKnown(i) { return i === 0 || !!(S.disc && S.disc[i]); }
function genProgress(i) { return [Math.min(1, S.monkeys[i - 1] / genOwnNeed(i)), Math.min(1, ((S.mDmg && S.mDmg[i - 1]) || 0) / genDmgNeed(i))]; }
function econDiscover() {
  const out = []; if (!S.disc) S.disc = { 0: 1 }; if (!S.mDmg) S.mDmg = MONKEYS.map(() => 0);
  for (let i = 1; i < MONKEYS.length; i++) if (!S.disc[i] && S.disc[i - 1]) { const [a, b] = genProgress(i); if (a >= 1 && b >= 1) { S.disc[i] = 1; out.push(i); } }
  return out;
}
// how much damage each monkey type dealt (needed to discover the next generation)
function trackMonkeyDmg(sec) { if (S.strike > 0) return; for (let i = 0; i < MONKEYS.length; i++) if (S.monkeys[i]) S.mDmg[i] += D.typeDps[i] * S.monkeys[i] * sec; }
function migrateDisc() { if (!S.disc) S.disc = { 0: 1 }; if (!S.mDmg || S.mDmg.length !== MONKEYS.length) S.mDmg = MONKEYS.map((_, i) => (S.mDmg && S.mDmg[i]) || 0); MONKEYS.forEach((_, i) => { if (S.monkeys[i] > 0 || (S.hall && S.hall[i] > 0)) S.disc[i] = 1; }); }
function monkeyGated(i) { return S.maxLayer < (MONKEYS[i].unlockLayer || 0); }
function monkeyBlocked(i) { const ch = S.challenge && S.challenge.id; if (ch === 'evil' && MONKEYS[i].align !== 'evil') return 'Villain Arc: evil monkeys only'; if (ch === 'cute' && MONKEYS[i].align !== 'cute') return 'Cuteness Overload: cute monkeys only'; if (ch === 'lonely' && S.monkeys[i] >= 10) return 'Lonely Kevin: max 10 of each'; return ''; }
function monkeyCap(i, n) { return S.challenge && S.challenge.id === 'lonely' ? Math.min(n, 10 - S.monkeys[i]) : n; }
function econBuyMonkey(i, n) { n = monkeyCap(i, n || 1); if (!monkeyKnown(i) || monkeyGated(i) || monkeyBlocked(i)) return false; if (n <= 0) return false; const c = monkeyCost(i, n); if (S.dust < c) return false; S.dust -= c; S.monkeys[i] += n; recalc(); return true; }
function econBuyUpgrade(id) { const u = UPG_BY_ID[id], c = u && upgCost(u); if (!u || S.ups[id] || S.dust < c || !u.cond() || (S.challenge && S.challenge.id === 'monk')) return false; S.dust -= c; S.ups[id] = 1; recalc(); return true; }
function econBuyWeapon(i) { const W = WEAPONS[i], c = weaponCost(i); if (S.weapons[W.id] || S.dust < c) return false; S.dust -= c; S.weapons[W.id] = 1; S.equip = i; recalc(); return true; }
function econBuyAuto(id) { if (autoMaxed(id) || !autoUnlocked(id)) return false; const c = autoCost(id); if (S.dust < c) return false; S.dust -= c; S.auto[id] = (S.auto[id] || 0) + 1; S.autoOn[id] = true; recalc(); return true; }
function econBuyTree(id) { const n = TREE.find(n => n.id === id); if (!n || !treeAvail(n) || S.yolks < n.cost) return false; S.yolks -= n.cost; S.tree[id] = 1; recalc(); return true; }
function econInfuse() { if (!featureOn('infusion')) return false; const c = infuseCost(S.infuse || 0); if (S.yolks < c) return false; S.yolks -= c; S.infuse = (S.infuse || 0) + 1; recalc(); return true; }
function econPrestige(force) {
  const g = yolkGain(); if (g <= 0 && !force) return 0;
  S.prestigeLevel += g; S.yolks += g; S.prestiges++; S.challenge = null;
  const keepAuto = T('t2');
  Object.assign(S, { dust: 0, runDust: 0, layer: 1, layerDmg: 0, runMaxLayer: 1, monkeys: MONKEYS.map((_, i) => T('s2') ? (i === 0 ? 10 : i === 1 ? 5 : 0) : 0), mDmg: MONKEYS.map(() => 0), ups: {}, buffs: [], skillCd: {}, strike: 0,
    // every new egg starts with only the Baby Chimp known: later monkey types must be discovered again
    disc: T('s2') ? { 0: 1, 1: 1 } : { 0: 1 }, ann: {} });
  if (!keepAuto) { S.auto = { bot: 0 }; S.autoOn = {}; }
  recalc(); S.mSeen = MONKEYS.filter((_, i) => monkeyKnown(i) && !monkeyGated(i)).length; return g;
}
function addBuffEcon(b) { S.buffs = S.buffs.filter(x => x.id !== b.id); b.t = b.dur; S.buffs.push(b); recalc(); }

/* ---------- damage ---------- */
// returns number of layers broken; onBreak(L, theme, bonus, isFirstOfCall) lets the game add visuals
function applyDamage(dmg, onBreak) {
  if (!(dmg > 0)) return 0;
  gainDust(dmg * D.dustMul);
  let breaks = 0;
  while (dmg > 0 && breaks < 5000) {
    const hp = layerHP(S.layer), rem = hp - S.layerDmg;
    if (dmg < rem) { S.layerDmg += dmg; dmg = 0; break; }
    dmg -= rem;
    const L = S.layer, boss = L % 10 === 0, bonus = hp * (boss ? BAL.bossBonus : BAL.layerBonus) * D.dustMul * (D.breakBonus || 1);
    gainDust(bonus);
    S.layer++; S.layerDmg = 0; S.stats.layersBroken++;
    if (S.layer > S.maxLayer) S.maxLayer = S.layer;
    if (S.layer > S.runMaxLayer) S.runMaxLayer = S.layer;
    if (boss && featureOn('relics') && Math.random() < relicOdds(BAL.relicBoss)) { const r = grantRandomRelic(); if (r) DROPS.push({ type: 'relic', id: r, from: 'boss' }); }
    if (onBreak) onBreak(L, boss, bonus, breaks === 0);
    breaks++;
  }
  return breaks;
}
/* ---------- achievements ---------- */
function newAchievements() { const out = []; for (const a of ACHS) if (!S.ach[a.id] && a.test()) { S.ach[a.id] = Date.now(); out.push(a); } if (out.length) recalc(); return out; }

/* ---------- combo ---------- */
// each tap adds comboRate; combo drains 2.5/s continuously -> you need ~3 taps/sec to build it
const COMBO_DRAIN = 2.5, COMBO_FULL = 100;
function comboMultOf(c) { return 1 + Math.min(c, COMBO_FULL) / COMBO_FULL * (D.comboCap - 1); }

/* ---------- golden monkey / events / skills (pure effects) ---------- */
function goldInterval() { return (BAL.goldMin + Math.random() * (BAL.goldMax - BAL.goldMin)) * D.goldFreq; }
function eventInterval() { return (BAL.eventMin + Math.random() * (BAL.eventMax - BAL.eventMin)) * (T('g4') ? .7 : 1); }
function rollGold() { const r = Math.random(); if (S.maxLayer >= 60 && r < .004) return 'yolk'; return r < .45 ? 'frenzy' : r < .8 ? 'lucky' : r < .92 ? 'storm' : 'crack'; }
// returns {kind, value} ; value = dust gained or damage dealt
function goldEffect(kind) {
  const p = D.goldPow, dur = D.goldDur; S.stats.golden++;
  if (kind === 'yolk') { S.yolks += 1; return { kind, value: 1 }; }
  if (kind === 'frenzy') { addBuffEcon({ id: 'gfrenzy', name: 'Golden Frenzy', icon: 'star', dur: BAL.frenzyDur * dur, dps: 1 + (BAL.frenzyMul - 1) * p, tap: 1 + (BAL.frenzyMul - 1) * p }); return { kind, value: 0 }; }
  if (kind === 'lucky') { const inc = D.dustPS + D.avgTap * 3 * D.dustMul; const v = Math.max(inc * 120, Math.min(S.dust * BAL.luckyPct, inc * BAL.luckyCap)) * p * (D.luckyMul || 1) + 13; gainDust(v); return { kind, value: v }; }
  if (kind === 'storm') { addBuffEcon({ id: 'tapstorm', name: 'Tap Storm', icon: 'fist', dur: BAL.stormDur * dur, tap: BAL.stormMul * p }); return { kind, value: 0 }; }
  const v = capHP(S.layer % 10 === 0 ? BAL.crackPct / 3 : BAL.crackPct, 120) * p + 20; return { kind: 'crack', value: v };
}
// all event rewards are capped by YOUR income, so they can never carry you deeper than your economy
function incomeDmg() { return D.dps + D.botDps + D.avgTap * 2; }
function capHP(frac, secs) { return Math.min(layerHP(S.layer) * frac, incomeDmg() * secs); }
function chestReward() { return (D.dustPS + D.avgTap * 2 * D.dustMul) * (BAL.chestMin + Math.random() * (BAL.chestMax - BAL.chestMin)) * (T('g4') ? 2 : 1) * (D.chestMul || 1) + 25; }
function meteorDamage() { return capHP(S.layer % 10 === 0 ? BAL.meteorHP / 3 : BAL.meteorHP, 6) + 5; }
function strikeCost() { return Math.max(100, D.dpsNoBuff * 90); }
function skillReady(s) { return S.maxLayer >= s.unlock && !(S.skillCd[s.id] > 0); }
// applies the skill; returns direct damage to deal (bomb) or 0
function skillEffect(id) {
  const s = SKILLS.find(s => s.id === id); S.skillCd[id] = s.cd * D.cdMul; S.stats.skills++;
  if (id === 'frenzy') addBuffEcon({ id, name: s.name, icon: 'fist', dur: s.dur, tap: BAL.skFrenzy });
  if (id === 'banana') addBuffEcon({ id, name: s.name, icon: 'banana', dur: s.dur, dps: BAL.skBanana });
  if (id === 'gold') addBuffEcon({ id, name: s.name, icon: 'coin', dur: s.dur, dust: BAL.skGold });
  if (id === 'storm') addBuffEcon({ id, name: s.name, icon: 'storm', dur: s.dur, dps: BAL.skStorm });
  if (id === 'bomb') return capHP(S.layer % 10 === 0 ? BAL.skBomb / 3 : BAL.skBomb, 90) + 50;
  return 0;
}
function tickBuffs(dt) { let ch = false; for (const b of S.buffs) b.t -= dt; if (S.buffs.some(b => b.t <= 0)) { S.buffs = S.buffs.filter(b => b.t > 0); ch = true; } for (const k in S.skillCd) if (S.skillCd[k] > 0) S.skillCd[k] -= dt; if (ch) recalc(); return ch; }
// offline gains (game closed). Returns damage dealt.
// game closed: monkeys and the bot keep working, and so does every automation that is switched on.
// Time is simulated in steps so hires, upgrades and weapons bought along the way speed up the rest.
function econOffline(sec, deal) {
  const R = { hired: 0, ups: 0, weapons: 0, wLv: 0, gold: 0, chests: 0, skills: 0, exps: 0, expDust: 0, prestiges: 0, yolks: 0 };
  recalc(); const cap = Math.min(sec, D.offCap), eff = D.offEff;
  const N = Math.min(300, Math.max(1, Math.ceil(cap / 60))), dt = cap / N; let gAcc = 0, cAcc = 0;
  for (let k = 0; k < N && cap > 0; k++) {
    recalc();
    let dps = D.dpsNoBuff, bot = D.botRate * D.tapBase * botShare(S.auto.bot || 0), dustX = 1, bomb = 0;
    if (autoIsOn('cast')) for (const s of SKILLS) if (S.maxLayer >= s.unlock) {
      const cd = s.cd * D.cdMul, up = Math.min(1, s.dur / cd), uses = dt / cd; R.skills += uses;
      if (s.id === 'banana') dps *= 1 + (BAL.skBanana - 1) * up;
      if (s.id === 'storm') dps *= 1 + (BAL.skStorm - 1) * up;
      if (s.id === 'frenzy') bot *= 1 + (BAL.skFrenzy - 1) * up;
      if (s.id === 'gold') dustX *= 1 + (BAL.skGold - 1) * up;
      if (s.id === 'bomb') bomb += capHP(S.layer % 10 === 0 ? BAL.skBomb / 3 : BAL.skBomb, 90) * uses;
    }
    const dmg = (dps + bot) * dt * eff + bomb * eff;
    trackMonkeyDmg(dt * eff); deal(dmg); if (dustX > 1) gainDust(dmg * D.dustMul * (dustX - 1)); econDiscover();
    if (autoIsOn('net')) {
      gAcc += dt / ((BAL.goldMin + BAL.goldMax) / 2 * D.goldFreq);
      while (gAcc >= 1) { gAcc--; R.gold++; let kind = rollGold(); if (kind === 'frenzy' || kind === 'storm') kind = 'lucky'; const r = goldEffect(kind); if (kind === 'crack') deal(r.value); if (kind === 'yolk') R.yolks++; }
      cAcc += dt / ((BAL.eventMin + BAL.eventMax) / 2 * (T('g4') ? .7 : 1)) * .38;
      while (cAcc >= 1) { cAcc--; R.chests++; S.stats.chests = (S.stats.chests || 0) + 1; gainDust(chestReward()); }
    }
    if (autoIsOn('smith')) {
      const nx = WEAPONS.findIndex(w => !S.weapons[w.id]); if (nx >= 0 && econBuyWeapon(nx)) R.weapons++;
      const b = weaponLevel(S.equip); econAddWeaponXp(dt * eff); R.wLv += weaponLevel(S.equip) - b;
    }
    if (autoIsOn('clerk')) for (let j = 0; j < 60; j++) { const u = upgradeAvailable()[0]; if (!u || upgCost(u) > S.dust * .5 || !econBuyUpgrade(u.id)) break; R.ups++; }
    if (autoIsOn('hire')) for (let j = 0; j < 80; j++) {
      let best = -1, bv = 0;
      MONKEYS.forEach((m, i) => { if (!monkeyKnown(i) || monkeyGated(i) || monkeyBlocked(i)) return; const c = monkeyCost(i); if (c <= S.dust) { const v = D.typeDps[i] / c; if (v > bv) { bv = v; best = i; } } });
      if (best < 0) break; let n = 0; for (const t of [100, 10, 1]) if (econBuyMonkey(best, t)) { n = t; break; } if (!n) break; R.hired += n;
    }
    if (autoPrestigeReady()) { R.yolks += econPrestige(); R.prestiges++; }
  }
  // the dispatcher works in real time for the whole time away, not just the offline cap
  if (autoIsOn('disp') && featureOn('expeditions')) {
    const now = nowMs();
    for (let g = 0; g < 500 && S.exp && S.exp.end <= now; g++) {
      const end = S.exp.end, id = S.exp.id, o = econClaimExp(); if (!o) break; R.exps++; R.expDust += o.dust; if (o.yolk) R.yolks += o.yolk;
      if (econSendExp(id)) { const len = S.exp.end - S.exp.start; S.exp.start = end; S.exp.end = end + len; }
    }
    if (!S.exp && S.lastExp) econSendExp(S.lastExp);
  }
  recalc(); return R;
}
function offlineDamage(sec) { const cap = Math.min(sec, D.offCap); return (D.dpsNoBuff + D.botRate * D.tapBase * botShare(S.auto.bot || 0)) * cap * D.offEff; }

/* ---------- relics ---------- */
const DROPS = []; // relic/yolk finds waiting to be announced by the game
function grantRandomRelic() {
  const open = RELICS.filter(r => (S.relics[r.id] || 0) < RELIC_MAX); if (!open.length) return null;
  const r = open[Math.floor(Math.random() * open.length)]; S.relics[r.id] = (S.relics[r.id] || 0) + 1; recalc(); return r.id;
}
// finds get rarer as the collection fills: the 50th level takes far longer than the 5th
function relicOdds(base) { const n = relicCount(); return base / (1 + n / 4 + n * n / 60); }
function relicCount() { let n = 0; for (const k in S.relics) n += S.relics[k]; return n; }

/* ---------- expeditions (real time, keeps going while the game is closed) ---------- */
function nowMs() { return typeof SIM_NOW === 'function' ? SIM_NOW() : Date.now(); }
function expUnlocked(x) { return featureOn('expeditions') && (!x.layer || S.maxLayer >= x.layer); }
function expPreview(x) { const sq = (D.dpsNoBuff / (1 - (D.expShare || 0))) * BAL.expShare; return sq * x.dur * x.mult * D.dustMul; }
function econSendExp(id) {
  const x = EXPEDITIONS.find(x => x.id === id); if (!x || S.exp || !expUnlocked(x)) return false;
  const squad = (D.dpsNoBuff / (1 - (D.expShare || 0))) * BAL.expShare;
  S.exp = { id, start: nowMs(), end: nowMs() + x.dur * 1000, dust: Math.max(50, squad * x.dur * x.mult * D.dustMul) }; S.lastExp = id; recalc(); return true;
}
function expLeft() { return S.exp ? Math.max(0, (S.exp.end - nowMs()) / 1000) : 0; }
function econClaimExp() {
  if (!S.exp || expLeft() > 0) return null;
  const x = EXPEDITIONS.find(x => x.id === S.exp.id), out = { name: x.name, dust: S.exp.dust, relic: null, yolk: 0 };
  gainDust(out.dust);
  if (featureOn('relics') && Math.random() < relicOdds(x.relic)) out.relic = grantRandomRelic();
  if (Math.random() < x.yolk) { out.yolk = 1 + Math.floor(Math.random() * 3); S.yolks += out.yolk; }
  S.exp = null; recalc(); return out;
}

/* ---------- challenges ---------- */
function econStartChallenge(id) { const g = yolkGain(); econPrestige(true); S.challenge = { id, t: 0 }; recalc(); return g; }
// call every second of play; returns 'done' | 'fail' | null
function challengeTick(dt) {
  const c = S.challenge; if (!c) return null; c.t += dt; const C = CH_BY_ID[c.id];
  if (S.runMaxLayer >= C.goal) { S.chDone[c.id] = 1; S.lastChDone = c.id; S.challenge = null; recalc(); return 'done'; }
  if (C.time && c.t > C.time) { S.challenge = null; recalc(); return 'fail'; }
  return null;
}
function econAbandonChallenge() { S.challenge = null; recalc(); }
function autoPrestigeReady() { return autoIsOn('nest') && !S.challenge && yolkGain() >= Math.max(1, S.prestigeLevel); }

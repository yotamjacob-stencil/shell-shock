/* ============================================================
   GAME — wires the pure economy (2-econ.js) to visuals, input & UI
   ============================================================ */
const GAME = { t: 0, W: 300, H: 200, scale: 3, dpr: 1, px: null, pctx: null, fx: null, fctx: null, ready: false, income: 0 };
const SAVE_KEY = 'shellshock_save_v2';

/* ---------- purchases with feedback ---------- */
function buyMonkey(i, n) {
  if (n === 'max') n = maxAfford(i); n = n || 1; if (n <= 0) return false;
  const first = S.monkeys[i] === 0;
  if (!econBuyMonkey(i, n)) return false;
  rebuildSwarm(true); SFX.buy();
  if (first && i > 0) { const m = SWARM.find(m => m.t === i && !m.mini); if (m) say(m, MONKEYS[i].align === 'evil' ? 'Reporting for duty. #@$% yeah.' : 'Hi! I\'m new! Which way is the egg?', 4); toast(`<b>New monkey type!</b>${MONKEYS[i].name} joined the swarm.`, 'monkey:' + i); }
  markDirty(); return true;
}
function buyUpgrade(id) { if (!econBuyUpgrade(id)) return false; SFX.buy(); glitter(EGG.cx, EGG.cy, 10, EGG.B * .8); markDirty(); return true; }
function buyWeapon(i) { if (!econBuyWeapon(i)) return false; setCursor(); SFX.buy(); toast(`<b>New weapon!</b>${WEAPONS[i].name} equipped. Tap with it to level it up!`, 'weapon:' + i, '', { tab: 'weapons', key: 'w' + i }); weaponShowoff(i, 1, true); markDirty(true); return true; }
function equipWeapon(i) { if (!S.weapons[WEAPONS[i].id]) return; S.equip = i; recalc(); setCursor(); markDirty(); }
function buyAuto(id) {
  const t0 = botTier(S.auto.bot || 0), had = S.auto[id] || 0; if (!econBuyAuto(id)) return false; SFX.buy(); markDirty(true);
  if (id === 'bot') { // upgrade show: sparks, and a bigger celebration when the bot gets a new body
    const l = S.auto.bot, t1 = botTier(l), p = botPos(); BOT.up = 1.2; glitter(p[0] + 6, p[1] + 4, 24, 10, ['#6ff3ff', '#ffffff', '#ffd34e']);
    spawn({ type: 'ring', x: p[0] + 6, y: p[1] + 4, life: .4, max: .4, s: 16, c: '#6ff3ff' });
    floatText(p[0] + 6, p[1] - 10, had ? `LV ${l}!` : 'ONLINE!', '#6ff3ff', 1.3, -26);
    if (had && t1 !== t0) { BOT.up = 2.2; flash(.3); shake(4); SFX.ach(); showBanner(`TAPPER BOT EVOLVED: ${BOT_TIERS[t1].toUpperCase()}!`, `${fmt(botRate(l), true)} taps/sec at ${Math.round(botShare(l) * 100)}% of your tap damage`); }
  }
  if (id === 'hold') {
    const l = S.auto.hold; glitter(EGG.cx, EGG.cy, 26, EGG.B * .8, ['#ffd34e', '#ffffff', '#ff9aa2']);
    spawn({ type: 'ring', x: EGG.cx, y: EGG.cy, life: .5, max: .5, s: EGG.B * .9, c: '#ffd34e' });
    floatText(EGG.cx, EGG.cy - EGG.B - 6, had ? `STICKY LV ${l}!` : 'STICKY FINGER!', '#ffd34e', 1.4, -26);
    if (!had) toast('<b>Sticky Finger built!</b>Press and hold on the egg to keep tapping.', 'finger', '', { tab: 'auto', key: 'ahold' });
  }
  return true;
}
function toggleAuto(id) { S.autoOn[id] = !autoIsOn(id); recalc(); markDirty(); }
function buyTree(id) { if (!econBuyTree(id)) return false; SFX.ach(); glitter(EGG.cx, EGG.cy, 30, EGG.B, ['#ffd34e', '#fff6b0', '#ffffff']); markDirty(); return true; }
function buyInfuse() { if (!econInfuse()) return false; SFX.ach(); glitter(EGG.cx, EGG.cy, 20, EGG.B, ['#ffd34e', '#fff6b0']); markDirty(); return true; }
function addBuff(b) { addBuffEcon(b); markDirty(); }

/* ---------- damage ---------- */
let breaksSinceTap = 0;
function dealDamage(dmg, quiet) {
  return applyDamage(dmg, (L, boss, bonus, first) => {
    breaksSinceTap++; if (breaksSinceTap >= 25) unlockSecret('pacifist');
    if (!quiet && first) shatterFX(layerTheme(L), bonus, L);
    if (boss && S.maxLayer === L + 1) addLore(L);
    if (S.maxLayer === L + 1) {
      SKILLS.forEach(s => { if (S.maxLayer === s.unlock) { toast(`<b>Skill unlocked!</b>${s.name}: ${s.desc}`, s.icon, '', { tab: 'wiki', sub: 'skills' }); buildSkillBar(); } });
      MONKEYS.forEach((m, i) => { if (m.unlockLayer && S.maxLayer === m.unlockLayer && !S.hall[i]) toast(`<b>New monkey available!</b>${m.name} can now be hired.`, 'monkey:' + i, '', { tab: 'monkeys', key: 'm' + i }); });
    }
    setupEggLayer(S.layer); WEAK.length = 0; weakT = 1; if (!quiet && first) EGG.pop = 0;
    markDirty();
  });
}
function addLore(L) {
  let txt = LORE[L];
  if (!txt) { if (L % 50 !== 0 && L > 100) return; txt = pick(LORE_GEN).replace('{x}', pick(LORE_X)); }
  txt = txt.replace('{taps}', fmt(S.stats.taps));
  if (S.lore.some(l => l.L === L)) return;
  S.lore.push({ L, text: txt }); toast(`<b>Lore fragment — Layer ${L}</b>Read it in the Codex.`, 'scroll', '', { tab: 'codex', sub: 'lore' }); notifyTab('codex');
}
function shatterFX(th, bonus, L) {
  const img = EGG.img; if (!img) return;
  const half = EGG.size / 2, ox = EGG.cx - half, oy = EGG.cy + EGG.bob - half, d = img.data;
  const n = S.settings.quality === 'low' ? 50 : 110;
  for (let k = 0; k < n * 3 && k < 3000; k++) {
    const x = (Math.random() * EGG.size) | 0, y = (Math.random() * EGG.size) | 0, i = (x + y * EGG.size) * 4;
    if (!d[i + 3]) continue;
    const dx = x - half, dy = y - half, dl = Math.hypot(dx, dy) || 1, v = rand(40, 140);
    spawn({ x: ox + x, y: oy + y, vx: dx / dl * v + rand(-20, 20), vy: dy / dl * v - rand(30, 90), g: 220, life: rand(.7, 1.5), c: rgbToHex(d[i], d[i + 1], d[i + 2]), s: Math.random() < .5 ? 2 : 1, bounce: .45, drag: .3 });
  }
  glitter(EGG.cx, EGG.cy, 30, EGG.B, ['#ffffff', '#fff6b0', '#ffd34e', '#ff9af0', '#6ff3ff', '#7dff8a']);
  spawn({ type: 'ring', x: EGG.cx, y: EGG.cy, life: .55, max: .55, s: EGG.B * 1.8, c: '#ffffff' });
  for (let i = 0; i < 3; i++) setTimeout(() => boom(EGG.cx + rand(-EGG.A, EGG.A) * .8, EGG.cy + rand(-EGG.B, EGG.B) * .8, rand(5, 9), 5), i * 80);
  shake(th.boss ? 8 : 4); flash(th.boss ? .8 : .4); SFX.brk();
  const nt = layerTheme(L + 1); showBanner(th.boss ? `BOSS LAYER ${L} SHATTERED!` : `LAYER ${L} CRACKED!`, th.boss ? `New act: ${nt.act.toUpperCase()} · next: ${nt.name}` : `+${fmt(bonus)} dust · next: ${nt.name}`);
  if (SWARM.length && BUBBLES.length === 0 && Math.random() < .35) say(pickSpeaker(), pick(['WOOOO! Another one!', 'Did you see that?! That was me!', 'Layer go BOOM!', 'Ha! Take THAT, shell!', 'Oh #@$%, there\'s MORE?', 'Kevin did it. (I\'m Kevin.)']), 3);
}

/* ---------- tapping ---------- */
let combo = 0, tapTimes = [], lastTapAt = 0, SWINGS = [], lastNum = null;
function comboMult() { return comboMultOf(combo); }
function doTap(lx, ly, uv, held) {
  SFX.init();
  const now = performance.now() / 1000;
  S.stats.taps++; breaksSinceTap = 0; lastTapAt = GAME.t;
  if (!held) tapTimes.push(now); while (tapTimes.length && now - tapTimes[0] > 1) tapTimes.shift();
  if (tapTimes.length >= 14) unlockSecret('speed');
  combo = Math.min(200, combo + D.comboRate); if (combo > S.stats.maxCombo) S.stats.maxCombo = Math.floor(combo);
  let dmg = D.tap * comboMult(); const crit = Math.random() < D.crit;
  if (crit) { dmg *= D.critMul; S.stats.crits++; }
  if (uv && uv[1] <= 6 && ++topPokes >= 15) unlockSecret('upside'); // bonk the very tip of the egg
  dmg = tapExtras(dmg, lx, ly, uv);
  if (dmg > S.stats.bestTap) S.stats.bestTap = dmg;
  dealDamage(dmg);
  const wl = held && Math.random() < .5 ? 0 : econAddWeaponXp(crit ? 2 : 1); if (wl) weaponLevelUp(S.equip, wl);
  EGG.sqv += crit ? 2 : 1.1;
  const W = WEAPONS[S.equip], th = EGG.ramps, low = S.settings.quality === 'low';
  const cols = [th[0].hex[2], th[0].hex[3], th[1].hex[2], th[0].hex[1]];
  burstShards(lx, ly, crit ? 9 : (low ? 3 : 5), cols, crit ? 85 : 55);
  glitter(lx, ly, crit ? 6 : 2, 5);
  spawn({ type: 'ring', x: lx, y: ly, life: .28, max: .28, s: crit ? 14 : 8, c: W.fx });
  if (uv) addCrack(uv[0], uv[1], crit ? randi(10, 18) : randi(4, 9));
  SWINGS.push({ x: lx, y: ly, t: 0, img: glyph('weapon:' + S.equip) });
  if (S.settings.numbers) {
    // fast tapping merges into one growing number instead of a cloud of digits
    if (!crit && lastNum && lastNum.life > .5 && GAME.t - lastNum.at < .35) { lastNum.val += dmg; lastNum.text = fmt(lastNum.val, true); lastNum.life = lastNum.max; lastNum.at = GAME.t; lastNum.size = Math.min(1.5, lastNum.size + .04); }
    else { const t = floatText(lx, ly - 4, fmt(dmg, true), crit ? '#ffd34e' : '#ffffff', crit ? 1.6 : 1, crit ? -38 : -26); if (!crit) { lastNum = t; t.val = dmg; t.at = GAME.t; t.vx = 0; } }
  }
  if (crit) { boom(lx, ly, 6, 6); SFX.crit(); } else SFX.tap();
  if (W.id === 'thunder' || (W.id === 'gavel' && crit)) lightning(lx + rand(-20, 20), 0, lx, ly, W.fx);
  if (W.id === 'laser') { spawn({ type: 'beam', x: lx - 40, y: 0, dx: 40 / Math.hypot(40, ly), dy: ly / Math.hypot(40, ly), len: Math.hypot(40, ly), s: 1, life: .12, max: .12, c: W.fx }); }
  if (W.id === 'star' || W.id === 'spork') glitter(lx, ly, 5, 8, ['#ff4fd8', '#6ff3ff', '#ffd34e', '#7dff8a', '#ffffff']);
  if (W.id === 'drill') for (let i = 0; i < 3; i++) spawn({ type: 'spark', x: lx, y: ly, vx: rand(-60, 60), vy: rand(-60, 10), g: 80, life: .4, c: W.fx });
}

/* ---------- swarm (kept sparse so the egg stays visible & tappable) ---------- */
const SWARM = [], BUBBLES = [];
let bubbleT = 6, kevinIntro = false, crackSaid = { layer: 0, stage: 0 }, crackT = 0;
// what the monkeys yell when the layer is about to give
const CRACK_LINES = {
  cute: ['It\'s gonna crack! It\'s gonna crack! I can\'t look! (I\'m looking)', 'Hold me, I\'m scared of how AWESOME this is!', 'Group hug when it breaks, okay?? OKAY??', 'I can hear it creaking! It sounds like my tummy!', 'Almost there, little egg! You did your best! (We did better)', 'I\'m gonna cry. Happy tears. Egg tears.', 'Everybody say cheeeese! It\'s cracking!', 'Mama said this day would come!', 'Is it a baby?! Is it a pizza?! Is it a baby PIZZA?!', 'Shhh! The egg is saying goodbye.'],
  evil: ['One more bonk and this #@$% is DONE.', 'Crack, you smug little #@$%!', 'I can smell its fear. It smells like omelette.', 'Ha! Your shell is weak, and so was your #@$% attitude!', 'Say goodnight, Humpty. HAHAHA!', 'Get the frying pan. GET THE #@$% PAN.', 'Nobody move. I want to hear it scream.', 'Tell my lawyer I did this on purpose.', 'This egg owes me money. Time to collect!', 'Crack already! I have a #@$% dentist appointment!'],
  any: ['Everybody hit it NOW!', 'IT\'S WOBBLING! IT\'S WOBBLING!', 'Ooh, that crack is bigger than my brain!', 'Last one to hit it is a rotten egg!', 'Drumroll please... *bonk bonk bonk*', 'I bet you ten bananas it cracks in 3 seconds!', 'This is the best day of my #@$% life!', 'Somebody call the news! Egg in critical condition!'],
  boss: ['The BOSS is cracking! Somebody film this!', 'Big egg, big crack, big #@$% party!', 'It\'s getting angry! Hit it harder before it hatches a lawyer!', 'Weak spot! WEAK SPOT! Aim for the #@$% weak spot!', 'Boss egg says ow. Boss egg is a baby.'],
  final: ['3... 2... 1...', 'GOODBYE SHELL!', 'HERE IT GOOOOES!', 'Cover your eyes! ...no wait, WATCH!', 'BONK IT! BONK IT! BONK IT!', 'Brace for yolk!'],
};
function crackChatter(dt) {
  crackT -= dt;
  const hp = layerHP(S.layer), left = hp - S.layerDmg, hpR = left / hp;
  if (crackSaid.layer !== S.layer) crackSaid = { layer: S.layer, stage: 0 };
  // only talk if the crack will last long enough to read it, and not every single layer
  const rate = D.dps + D.botDps + (GAME.t - lastTapAt < 2 ? D.tap * 4 : 0), secs = rate > 0 ? left / rate : 99;
  if (crackSaid.stage === 0 && hpR < .18 && secs > 2.5 && crackT <= 0) {
    crackSaid.stage = 1; crackT = rand(14, 24);
    const m = pickSpeaker(); if (!m) return;
    const pool = S.layer % 10 === 0 && Math.random() < .6 ? CRACK_LINES.boss : Math.random() < .6 ? CRACK_LINES[(m.hero ? HERO_BY_ID[m.hero].align : MONKEYS[m.t].align) === 'evil' ? 'evil' : 'cute'] : CRACK_LINES.any;
    say(m, pick(pool), Math.min(4.2, Math.max(2.4, secs)));
  } else if (crackSaid.stage === 1 && hpR < .05 && secs > 1.2) {
    crackSaid.stage = 2; const m = pickSpeaker(); if (m) say(m, pick(CRACK_LINES.final), 1.8);
  }
}
function newMonkey(t, fromEdge, ghost, mini) {
  const side = Math.random() < .5;
  return {
    t, ghost: !!ghost, name: t === 0 && !SWARM.some(m => m.name === 'Kevin') ? 'Kevin' : pick(MONKEY_NAMES),
    mini: !!mini, a: rand(0, TAU), sp: rand(.3, .65) * (Math.random() < .5 ? 1 : -1) * (mini ? .8 : 1), r: mini ? rand(1.75, 3.1) : rand(1.6, 2.5), h: mini ? rand(-.9, .8) : rand(-.75, .55), ph: rand(0, TAU),
    st: fromEdge ? 'enter' : 'orbit', tt: 0, x: side ? -20 : GAME.W + 20, y: rand(0, GAME.H * .5), z: 1, flip: 0, cd: rand(2, 7),
    fx: side ? -20 : GAME.W + 20, fy: rand(0, GAME.H * .5), tx: 0, ty: 0, life: ghost ? 20 : 0,
  };
}
function rebuildSwarm(fromEdge) {
  // on-screen swarm is capped so the egg stays clear: a few big monkeys + small ones, whatever you own
  const low = S.settings.quality === 'low', narrow = GAME.W < 260, bigCap = low || narrow ? 3 : 4, cap = low ? 8 : narrow ? 10 : 14, total = totalMonkeys();
  const alloc = S.monkeys.map(n => total <= cap ? n : (n > 0 ? Math.max(1, Math.floor(n / total * cap)) : 0));
  const sumA = alloc.reduce((a, b) => a + b, 0);
  let bigLeft = Math.min(bigCap, sumA); const bigAlloc = alloc.map(() => 0);
  for (let i = MONKEYS.length - 1; i >= 0 && bigLeft > 0; i--) { const take = Math.min(alloc[i], 2); bigAlloc[i] = Math.min(take, bigLeft); bigLeft -= bigAlloc[i]; }
  for (let i = 0; i < MONKEYS.length && bigLeft > 0; i++) { const add = Math.min(alloc[i] - bigAlloc[i], bigLeft); bigAlloc[i] += add; bigLeft -= add; }
  MONKEYS.forEach((_, i) => {
    [[true, alloc[i] - bigAlloc[i]], [false, bigAlloc[i]]].forEach(([mini, want]) => {
      const cur = SWARM.filter(m => m.t === i && !m.ghost && !m.hero && m.mini === mini);
      for (let k = cur.length; k < want; k++) { const m = newMonkey(i, fromEdge, false, mini); SWARM.push(m); if (fromEdge) glitter(m.x, m.y, 4, 4); }
      for (let k = want; k < cur.length; k++) SWARM.splice(SWARM.indexOf(cur[k]), 1);
    });
  });
  syncHeroSwarm(fromEdge);
}
function orbitPos(m) {
  const ang = m.a + EGG.yaw * .5, R = EGG.A * m.r, oz = Math.sin(ang);
  return [EGG.cx + Math.cos(ang) * R, Math.min(BG.groundY - 8, EGG.cy + m.h * EGG.B + oz * R * .22 + Math.sin(GAME.t * 3 + m.ph) * 2), oz, -Math.sin(ang) * Math.sign(m.sp)];
}
const easeIn = t => t * t * t, easeOut = t => 1 - Math.pow(1 - t, 3);
function updateSwarm(dt) {
  const rush = S.buffs.some(b => b.id === 'banana' || b.id === 'storm');
  for (let i = SWARM.length - 1; i >= 0; i--) {
    const m = SWARM[i];
    if (m.ghost) { m.life -= dt; if (m.life <= 0) { glitter(m.x, m.y, 3, 3, ['#bfe0ff', '#ffffff']); SWARM.splice(i, 1); continue; } }
    m.a += m.sp * dt * (rush ? 1.8 : 1) * (S.strike > 0 ? .3 : 1);
    if (m.dizzy > 0) m.dizzy -= dt;
    const [ox, oy, oz, vx] = orbitPos(m);
    if (m.st === 'orbit') {
      m.x = ox; m.y = oy; m.z = oz; m.flip = vx < 0 ? 1 : 0;
      m.cd -= dt * (rush ? 2 : 1);
      if (m.cd <= 0 && oz > .15 && S.strike <= 0) {
        m.st = 'dive'; m.tt = 0; m.fx = m.x; m.fy = m.y;
        // aim at the egg's rim so divers don't park in the middle of the egg
        const side = m.x < EGG.cx ? -1 : 1, ang = rand(-1.1, 1.1);
        m.tx = EGG.cx + side * EGG.A * .82 * Math.cos(ang); m.ty = EGG.cy + EGG.bob + EGG.B * .8 * Math.sin(ang); m.flip = m.tx < m.x ? 1 : 0;
      }
    } else if (m.st === 'dive') {
      m.tt += dt / .28; const k = easeIn(Math.min(1, m.tt)); m.x = lerp(m.fx, m.tx, k); m.y = lerp(m.fy, m.ty, k); m.z = 1;
      if (m.tt >= 1) { monkeyHit(m); m.st = 'ret'; m.tt = 0; m.fx = m.x; m.fy = m.y; }
    } else if (m.st === 'held' || m.st === 'toss' || m.st === 'dazed' || m.st === 'gone') { updateTossed(m, dt);
    } else if (m.st === 'ret' || m.st === 'enter') {
      m.tt += dt / (m.st === 'enter' ? 1.3 : .5); const k = easeOut(Math.min(1, m.tt));
      m.x = lerp(m.fx, ox, k); m.y = lerp(m.fy, oy, k) - Math.sin(k * Math.PI) * 8; m.z = lerp(1, oz, k); m.flip = ox < m.fx ? 1 : 0;
      if (m.tt >= 1) { m.st = 'orbit'; m.cd = rand(3, 8); }
    }
  }
  bubbleT -= dt;
  if (!kevinIntro && GAME.t > 1 && SWARM.length) { kevinIntro = true; const k = SWARM.find(m => m.name === 'Kevin') || SWARM[0]; say(k, totalMonkeys() === 1 && !S.prestiges ? 'Hi! I\'m Kevin! You HIRED me?! Best day ever. Let\'s bonk this egg!' : pick(['I\'m back, baby!', 'Did you miss me? I missed the egg.', 'Back to work... #@$%.']), 5); }
  crackChatter(dt);
  if (bubbleT <= 0) { bubbleT = rand(10, 18); if (!BUBBLES.length) { const m = pickSpeaker(); if (m) say(m, monkeyLine(m)); } }
  for (let i = BUBBLES.length - 1; i >= 0; i--) { BUBBLES[i].life -= dt; if (BUBBLES[i].life <= 0 || !SWARM.includes(BUBBLES[i].m)) BUBBLES.splice(i, 1); }
}
// prefer monkeys flying beside the egg, so the bubble doesn't cover it
function pickSpeaker() {
  const side = SWARM.filter(m => !m.ghost && !m.mini && m.st === 'orbit' && m.z > -.3 && Math.abs(m.x - EGG.cx) > EGG.A * 1.05);
  return side.length ? pick(side) : SWARM.find(m => !m.ghost && !m.mini) || null;
}
function monkeyLine(m) {
  if (S.strike > 0) return pick(LINES.strike);
  if (m.hero && Math.random() < .7) return pick(HERO_BY_ID[m.hero].lines);
  const r = Math.random(), hol = curHoliday();
  if (hol && LINES[hol] && r < .18) return pick(LINES[hol]);
  if (r < .32) return pick(LINES[curSeason()]);
  return pick(LINES[MONKEYS[m.t].align]);
}
function say(m, text, dur) { if (!m) return; BUBBLES.length = 0; BUBBLES.push({ m, text, life: dur || 4.2, max: dur || 4.2 }); }
function monkeyHit(m) {
  const uv = eggHitAt(m.x, m.y); if (uv) addCrack(uv[0], uv[1], randi(2, 6));
  const th = EGG.ramps;
  burstShards(m.x, m.y, 2, [th[0].hex[2], th[0].hex[3], th[1].hex[2]], 45);
  spawn({ type: 'spark', x: m.x, y: m.y, life: .2, max: .2, c: '#ffffff' });
  EGG.sqv += .12;
}
function pokeMonkey(m) {
  S.stats.pokes++; if (S.stats.pokes >= 25) unlockSecret('whisper');
  if (!m.mini) say(m, pick(LINES.ouch), 2.6); else floatText(m.x, m.y - 6, pick(['eep!', '#@$%!', 'oi!', 'hey!']), '#ffd0e0', .75, -20); SFX.ouch();
  for (let i = 0; i < 4; i++) spawn({ x: m.x, y: m.y, vx: rand(-30, 30), vy: rand(-40, -10), g: 60, life: .8, c: MONKEYS[m.t].wc });
  m.st = 'ret'; m.tt = 0; m.fx = m.x + rand(-10, 10); m.fy = m.y - 14;
}

/* ---------- grab & toss monkeys (swipe them away!) ---------- */
const TOSS_LINES = ['WHEEEEEE!', '#@$%!!!', 'I CAN FL— oh wait, I CAN fly.', 'NOT THE FACE!', 'YEET ME AGAIN!', 'This is assault!', 'Weeee... ow.', 'I regret NOTHING!'];
const GRAB_LINES = ['Put me DOWN!', 'Hey! Personal space!', 'Wheee?', 'Unhand me, giant!', 'Is this a hug? This is a hug.'];
const BACK_LINES = ['Not cool, boss.', 'Again! Again!', 'I saw my life flash by. It was mostly bananas.', 'I\'m telling the union.', 'My spine is a circle now.', 'Totally meant to land like that.'];
const CANNON_LINES = ['MONKEY CANNON!', 'Worth it.', 'I AM the weapon!', 'Headbutt of DESTINY!'];
let yeetN = 0;
function grabMonkey(m, p) {
  if (m.st === 'toss' || m.st === 'gone') return;
  p.mon = m; m.st = 'held'; m.rot = 0; SFX.ouch();
  if (!m.mini) say(m, pick(GRAB_LINES), 1.8); else floatText(m.x, m.y - 6, pick(['eep!', 'hey!', '?!']), '#ffd0e0', .75, -20);
}
function tossMonkey(m, vx, vy, swat) {
  const sp = Math.hypot(vx, vy);
  m.st = 'toss'; m.vx = clamp(vx, -420, 420); m.vy = clamp(vy, -420, 420); m.spin = (vx >= 0 ? 1 : -1) * (6 + sp / 30); m.rot = m.rot || 0; m.bounces = 0; m.bonked = false; m.tt = 0;
  if (sp > 90) {
    S.stats.tosses = (S.stats.tosses || 0) + 1; if (S.stats.tosses >= 25) unlockSecret('yeet');
    if (!m.mini) say(m, pick(TOSS_LINES), 1.6); else floatText(m.x, m.y - 6, pick(['wheee!', '#@$%!', 'AAAA!']), '#ffd0e0', .8, -20);
    SFX.tone(700, .25, 'square', .04, .4); if (swat) { spawn({ type: 'ring', x: m.x, y: m.y, life: .25, max: .25, s: 8, c: '#ffffff' }); shake(1); }
    for (let i = 0; i < 3; i++) spawn({ x: m.x, y: m.y, vx: rand(-20, 20), vy: rand(-30, 0), g: 40, life: 1, c: (m.hero ? HERO_BY_ID[m.hero] : MONKEYS[m.t]).wc });
  }
}
function updateTossed(m, dt) {
  if (m.st === 'held') { m.z = 1; return; }
  if (m.st === 'gone') { m.tt -= dt; if (m.tt <= 0) { const side = Math.random() < .5; m.st = 'enter'; m.tt = 0; m.fx = side ? -20 : GAME.W + 20; m.fy = rand(10, GAME.H * .4); m.x = m.fx; m.y = m.fy; m.rot = 0; m.dizzy = 3; if (!m.mini && Math.random() < .7) say(m, pick(BACK_LINES), 3); } return; }
  if (m.st === 'dazed') { m.tt -= dt; m.rot = Math.sin(GAME.t * 10) * .2 * Math.max(0, m.tt); if (m.tt <= 0) { m.st = 'ret'; m.tt = 0; m.fx = m.x; m.fy = m.y; m.rot = 0; m.dizzy = 2.5; if (!m.mini && Math.random() < .6) say(m, pick(BACK_LINES), 3); } return; }
  // flying through the air
  m.vy += 260 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.spin * dt; m.z = 1; m.tt += dt;
  if (Math.random() < .3) spawn({ type: 'spark', x: m.x, y: m.y, vy: 0, life: .2, c: '#ffffff' });
  // MONKEY CANNON: thrown into the egg
  const sp = Math.hypot(m.vx, m.vy);
  if (!m.bonked && sp > 90 && eggHitAt(m.x, m.y)) {
    m.bonked = true; const dmg = D.tap * (m.mini ? 3 : 6) + D.dpsNoBuff * 1.5;
    dealDamage(dmg); monkeyHit(m); boom(m.x, m.y, 8, 10); shake(4); SFX.boom(); EGG.sqv += .6;
    floatText(m.x, m.y - 10, fmt(dmg * D.dustMul), '#ffd34e', 1.1, -26); unlockSecret('cannon');
    if (!m.mini) say(m, pick(CANNON_LINES), 2.2); else floatText(m.x, m.y - 16, 'BONK!', '#ff9af0', 1, -20);
    m.vx = -m.vx * .45; m.vy = -Math.abs(m.vy) * .4 - 50; m.spin *= -1.5;
  }
  // bounce on the ground, then sit there dazed
  const gy = BG.groundY - 3;
  if (m.y > gy && m.vy > 0) {
    m.y = gy; m.vy = -m.vy * .45; m.vx *= .6; m.spin *= .6; m.bounces++; SFX.tone(220 - m.bounces * 40, .08, 'triangle', .05);
    burstShards(m.x, gy + 2, 3, ['#8a5a2a', '#c8d0e0'], 30);
    if (m.bounces >= 3 || Math.abs(m.vy) < 40) { m.st = 'dazed'; m.tt = 1.4; m.vx = m.vy = 0; if (!m.mini && Math.random() < .5) say(m, pick(['ow.', 'Ow ow ow.', '#@$%. My tail.', 'I meant to do that.']), 1.6); }
  }
  // thrown off-screen: comes back later, grumbling
  if (m.x < -30 || m.x > GAME.W + 30 || m.y < -50) { m.st = 'gone'; m.tt = rand(2, 4.5); m.rot = 0; }
  if (m.tt > 6) { m.st = 'ret'; m.tt = 0; m.fx = m.x; m.fy = m.y; m.rot = 0; }
}
/* ---------- events ---------- */
let GOLD = null, CHEST = null, METEORS = [], meteorLeft = 0, meteorT = 0;
function spawnGold() {
  const dir = Math.random() < .5 ? 1 : -1, life = 14 * D.goldDur;
  GOLD = { x: dir > 0 ? -16 : GAME.W + 16, y: rand(GAME.H * .18, GAME.H * .42), by: 0, dir, t: 0, life, sp: (GAME.W + 32) / life, flip: dir < 0 ? 1 : 0 };
  GOLD.by = GOLD.y; SFX.gold();
}
function catchGold() {
  if (!GOLD) return; const g = GOLD; GOLD = null;
  glitter(g.x, g.y, 30, 10, ['#ffd34e', '#fff6b0', '#ffffff']); spawn({ type: 'ring', x: g.x, y: g.y, life: .5, max: .5, s: 22, c: '#ffd34e' }); SFX.gold();
  const r = goldEffect(rollGold()), dur = Math.round(BAL.frenzyDur * D.goldDur);
  if (r.kind === 'yolk') toast('<b>Golden Yolk Crumb!</b>+1 spendable Yolk.', 'yolk', '', { tab: 'tree' });
  if (r.kind === 'frenzy') toast(`<b>Golden Frenzy!</b>Everything x${fmt(1 + (BAL.frenzyMul - 1) * D.goldPow, true)} for ${dur}s!`, 'star');
  if (r.kind === 'lucky') { floatText(g.x, g.y, '+' + fmt(r.value), '#ffd34e', 1.6, -25); toast(`<b>Lucky!</b>+${fmt(r.value)} dust.`, 'coin'); }
  if (r.kind === 'storm') toast(`<b>TAP STORM!</b>Taps x${fmt(BAL.stormMul * D.goldPow)} for ${Math.round(BAL.stormDur * D.goldDur)}s. GO GO GO!`, 'fist');
  if (r.kind === 'crack') { dealDamage(r.value); boom(EGG.cx, EGG.cy, 12, 14); toast('<b>Crack Attack!</b>The golden monkey headbutts the egg.', 'bomb'); }
  markDirty();
}
// drop beside the egg but always fully on screen (narrow phones have little room at the sides)
function spawnChest() {
  const M = 10, near = EGG.A * 1.12;
  let side = Math.random() < .5 ? -1 : 1, x = clamp(EGG.cx + side * EGG.A * rand(1.12, 2), M, GAME.W - M);
  if (Math.abs(x - EGG.cx) < near) { side = -side; x = clamp(EGG.cx + side * EGG.A * rand(1.12, 2), M, GAME.W - M); }
  CHEST = { x, y: -10, vy: 0, landed: false, life: 25, open: 0 };
}
function openChest() {
  if (!CHEST || !CHEST.landed || CHEST.open) return; CHEST.open = 1; CHEST.life = 1.2; S.stats.chests++;
  const v = chestReward(); gainDust(v);
  glitter(CHEST.x, CHEST.y - 4, 30, 8, ['#ffd34e', '#fff6b0', '#ffffff', '#ff9f1c']); SFX.gold();
  floatText(CHEST.x, CHEST.y - 10, '+' + fmt(v), '#ffd34e', 1.6, -30);
  toast(`<b>${curHoliday() === 'winterfest' ? 'Present' : 'Treasure chest'}!</b>+${fmt(v)} dust.`, curHoliday() === 'winterfest' ? 'gift' : 'chest'); markDirty();
}
function startMeteors() { meteorLeft = 8; meteorT = .5; toast('<b>Meteor shower!</b>Space rocks are bonking the egg for you.', 'fire'); S.stats.meteors++; }
function startStrike() {
  S.strike = 30; recalc();
  const cost = strikeCost();
  showEventBar(`<b>MONKEY UNION STRIKE!</b>Your monkeys won't work for 30s unless you pay them in bananas.<div class="btns"><button class="btn" data-act="payStrike" data-cost="${cost}">Pay ${fmt(cost)} dust</button><button class="btn sec" data-act="ignoreStrike">Wait it out</button></div>`);
  const m = pickSpeaker(); if (m) say(m, pick(LINES.strike), 5);
}
function endStrike(paid) {
  S.strike = 0; hideEventBar(); S.stats.strikes++;
  if (paid) { addBuff({ id: 'motivated', name: 'Motivated', icon: 'banana', dur: 60, dps: 2 }); toast('<b>Strike over!</b>Well-fed monkeys work twice as hard for 60s.', 'banana'); }
  recalc(); markDirty();
}
function updateEvents(dt) {
  S.nextGold -= dt;
  if (S.nextGold <= 0 && !GOLD) { spawnGold(); S.nextGold = goldInterval(); }
  S.nextEvent -= dt;
  if (S.nextEvent <= 0) {
    if (S.strike <= 0 && !CHEST && meteorLeft <= 0 && !EVT && !RIVAL) {
      const r = Math.random();
      if (r < .38) spawnChest(); else if (r < .66 || totalMonkeys() < 15) startMeteors(); else if (r < .8) startStrike();
      else if (r < .9 && S.maxLayer >= 40) startTalk(); else if (S.maxLayer >= 60) startRival(); else spawnChest();
    }
    S.nextEvent = eventInterval();
  }
  if (GOLD) {
    GOLD.t += dt; GOLD.x += GOLD.dir * GOLD.sp * dt; GOLD.y = GOLD.by + Math.sin(GOLD.t * 2.2) * 8;
    if (Math.random() < .4) spawn({ type: 'spark', x: GOLD.x + rand(-6, 6), y: GOLD.y + rand(-4, 6), vy: rand(4, 14), life: rand(.4, .8), c: pick(['#ffd34e', '#fff6b0', '#ffffff']) });
    if (autoIsOn('net') && GOLD.t > 1.5) catchGold();
    else if (GOLD && GOLD.t > GOLD.life + 2) GOLD = null;
  }
  if (CHEST) {
    CHEST.life -= dt;
    if (!CHEST.landed) { CHEST.vy += 240 * dt; CHEST.y += CHEST.vy * dt; if (CHEST.y >= BG.groundY + 4) { CHEST.y = BG.groundY + 4; if (CHEST.vy > 60) { CHEST.vy *= -.35; burstShards(CHEST.x, CHEST.y, 4, ['#8a5a2a', '#ffd34e'], 40); } else { CHEST.landed = true; CHEST.vy = 0; } } }
    if (CHEST.landed && !CHEST.open && autoIsOn('net') && CHEST.life < 23) openChest();
    if (CHEST && CHEST.life <= 0) CHEST = null;
  }
  if (meteorLeft > 0) { meteorT -= dt; if (meteorT <= 0) { meteorT = rand(.5, 1.2); meteorLeft--; const sx = rand(GAME.W * .5, GAME.W * 1.1); METEORS.push({ x: sx, y: -10, tx: EGG.cx + rand(-.5, .5) * EGG.A, ty: EGG.cy + rand(-.6, .4) * EGG.B, t: 0, sx, sy: -10 }); } }
  for (let i = METEORS.length - 1; i >= 0; i--) {
    const m = METEORS[i]; m.t += dt / 1.1; const k = easeIn(Math.min(1, m.t));
    m.x = lerp(m.sx, m.tx, k); m.y = lerp(m.sy, m.ty, k);
    spawn({ type: 'sq', x: m.x + rand(-1, 1), y: m.y + rand(-1, 1), vx: rand(-5, 5), vy: rand(-5, 5), life: .35, c: pick(['#ff9f1c', '#ffd34e', '#ff5a3a', '#8a8098']), s: 2 });
    if (m.t >= 1) {
      METEORS.splice(i, 1); boom(m.x, m.y, 8, 10); SFX.boom();
      const v = meteorDamage(); dealDamage(v);
      const uv = eggHitAt(m.x, m.y); if (uv) addCrack(uv[0], uv[1], 18);
    }
  }
  if (S.strike > 0) { S.strike -= dt; if (S.strike <= 0) endStrike(false); }
}

/* ---------- skills ---------- */
function useSkill(id) {
  if (typeof menuOpen === 'function' && menuOpen()) return false; // skills only work with the egg in view
  const s = SKILLS.find(s => s.id === id); if (!s || !skillReady(s)) return false;
  SFX.init(); SFX.gold();
  const dmg = skillEffect(id);
  if (id === 'banana') { const m = pickSpeaker(); if (m) say(m, pick(['BANANA RUSH!!!', 'I can taste colors!', 'POTASSIUM POWERRRR!']), 2.5); }
  if (id === 'gold') glitter(EGG.cx, EGG.cy, 30, EGG.B, ['#ffd34e', '#fff6b0']);
  if (id === 'bomb') {
    for (let i = 0; i < 5; i++) setTimeout(() => { boom(EGG.cx + rand(-EGG.A, EGG.A) * .8, EGG.cy + rand(-EGG.B, EGG.B) * .8, rand(7, 12), 10); SFX.boom(); }, i * 90);
    setTimeout(() => { dealDamage(dmg); floatText(EGG.cx, EGG.cy - EGG.B * .5, fmt(dmg * D.dustMul), '#ff9f1c', 2.2, -30); flash(.5); }, 300);
  }
  if (id === 'storm') { const owned = MONKEYS.map((_, i) => i).filter(i => S.monkeys[i] > 0); for (let i = 0; i < 14; i++) SWARM.push(newMonkey(pick(owned.length ? owned : [0]), true, true, Math.random() < .6)); }
  markDirty(); return true;
}

/* ---------- automation ---------- */
let autoT = 0, botVisT = 0, BOT = { hit: 0, up: 0, arm: 0 };
function updateAuto(dt) {
  if (D.botRate > 0) {
    dealDamage(D.botDps * dt);
    botVisT -= dt; if (botVisT <= 0) {
      botVisT = Math.max(.12, 1 / D.botRate); BOT.hit = .1; BOT.arm = ((BOT.arm || 0) + 1) % 3;
      const hx = EGG.cx - EGG.A * .78, hy = EGG.cy + EGG.bob - EGG.B * .1;
      spawn({ type: 'spark', x: hx, y: hy, life: .2, max: .2, c: BOT_LOOK[botTier(S.auto.bot)].fx });
      const uv = eggHitAt(hx + 1, hy); if (uv && Math.random() < .3) addCrack(uv[0], uv[1], 3);
    }
  }
  autoT -= dt; if (autoT > 0) return; autoT = .5;
  if (autoIsOn('hire')) {
    for (let k = 0; k < 5; k++) {
      let best = -1, bv = 0;
      MONKEYS.forEach((m, i) => { if (!monkeyKnown(i) || monkeyGated(i) || monkeyBlocked(i)) return; const c = monkeyCost(i); if (c <= S.dust) { const v = D.typeDps[i] / c; if (v > bv) { bv = v; best = i; } } });
      if (best < 0 || !buyMonkey(best, 1)) break;
    }
  }
  if (autoIsOn('cast')) SKILLS.forEach(s => { if (skillReady(s)) useSkill(s.id); });
  if (autoIsOn('smith')) {
    const nx = WEAPONS.findIndex(w => !S.weapons[w.id]);
    if (nx >= 0 && S.dust >= weaponCost(nx)) buyWeapon(nx);
  }
  if (autoIsOn('clerk')) { const u = upgradeAvailable()[0]; if (u && upgCost(u) <= S.dust * .5) buyUpgrade(u.id); }
  if (autoIsOn('disp') && featureOn('expeditions')) { if (S.exp && expLeft() <= 0) claimExp(); if (!S.exp && S.lastExp) sendExp(S.lastExp); }
  if (autoPrestigeReady()) prestigeNow();
}

/* ---------- achievements & secrets ---------- */
function unlockSecret(id) { if (S.secrets[id]) return; S.secrets[id] = 1; SFX.ach(); if (id === 'konami') buildSprites(); checkAchs(); }
function checkAchs() {
  const got = newAchievements();
  for (const a of got) {
    toast(`<b>${a.secret ? 'SECRET FOUND!' : 'Achievement!'}</b>${a.name}`, a.icon, a.secret ? 'secret' : '', { tab: 'codex', sub: a.secret ? 'sec' : 'ach', key: 'ach_' + a.id });
    if (a.secret) glitter(EGG.cx, EGG.cy, 40, EGG.B * 1.2, ['#ff4fd8', '#ff9af0', '#ffffff']);
  }
  if (got.length) { notifyTab('codex'); SFX.ach(); markDirty(); }
}
let upsideT = 0, topPokes = 0, keyBuf = '', konamiBuf = [];
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
function secretTick(dt) {
  // Dizzy Egg: watch the egg turn 50 full times without opening the menu
  if (document.body.classList.contains('menu-open')) upsideT = 0; else { upsideT += Math.abs(EGG.vyaw * dt); if (upsideT > 50 * TAU) unlockSecret('dizzy'); }
  if (GAME.t - lastTapAt > 300 && S.stats.taps > 0) unlockSecret('patience');
  const h = new Date().getHours(); if (h < 4) unlockSecret('night');
  if (S.dust >= Math.max(1e6, D.dustPS * 1000) && D.dustPS > 0) unlockSecret('hoard');
  S.seen['season_' + curSeason(true)] = 1; const hr = curHoliday(true); if (hr) S.seen['hol_' + hr] = 1;
}

/* ---------- unlocks, relic drops, expeditions, challenges ---------- */
function progressTick(dt) {
  for (const f of newUnlocks()) { const F = FEATURES[f], hasTab = f === 'infusion' || NAV_ITEMS.some(n => n[0] === f); toast(`<b>New feature unlocked!</b>${F.name} — ${F.blurb}`, F.icon, '', hasTab ? { tab: f === 'infusion' ? 'prestige' : f } : null); if (f === 'infusion') SUB.prestige = 'infuse'; if (hasTab) notifyTab(f === 'infusion' ? 'prestige' : f); buildNav(); showBanner('NEW FEATURE: ' + F.name.toUpperCase(), F.blurb); SFX.ach(); }
  while (DROPS.length) { const d = DROPS.shift(); if (d.type === 'relic') { const r = RELIC_BY_ID[d.id]; toast(`<b>Relic found${d.from === 'boss' ? ' in the boss shell' : ''}!</b>${r.name} (level ${S.relics[r.id]}): ${r.desc}`, r.icon, '', { tab: 'relics' }); notifyTab('relics'); glitter(EGG.cx, EGG.cy, 30, EGG.B, ['#ffd34e', '#6ff3ff', '#ffffff']); SFX.gold(); markDirty(); } }
  featuresTick();
  trackMonkeyDmg(1);
  for (const i of econDiscover()) {
    const M = MONKEYS[i]; markDirty(true);
    if (S.hall[i]) continue; // rediscovered after a prestige: just the Monkeys dot, no fanfare for a monkey you already know
    SFX.ach(); showBanner('NEW MONKEY DISCOVERED!', `${M.name} — ${M.desc}`); toast(`<b>New generation discovered!</b>${M.name} can now be hired.`, 'monkey:' + i, '', { tab: 'monkeys', key: 'm' + i }); notifyTab('monkeys');
  }
  if (autoIsOn('smith') && S.strike <= 0) { const wl = econAddWeaponXp(1); if (wl) weaponLevelUp(S.equip, wl); }
  const r = challengeTick(dt);
  if (r === 'done') { const C = CH_BY_ID[S.lastChDone]; showBanner('CHALLENGE COMPLETE!', C ? C.reward : ''); toast(`<b>Challenge complete!</b>${C ? C.name + ': ' + C.reward : ''}`, 'trophy', '', { tab: 'challenges' }); SFX.brk(); markDirty(true); }
  if (r === 'fail') { toast('<b>Challenge failed</b>Out of time. Keep playing this egg normally, or try again later.', 'clock'); markDirty(true); }
  if (S.exp && expLeft() <= 0 && !S.exp.told) { S.exp.told = 1; toast('<b>Expedition is back!</b>Claim the loot.', 'map', '', { tab: 'expeditions' }); notifyTab('expeditions'); }
}
function sendExp(id) { if (!econSendExp(id)) return false; SFX.buy(); const x = EXPEDITIONS.find(x => x.id === id); toast(`<b>Squad sent!</b>${x.name} — back in ${fmtTime(x.dur)}.`, 'map', '', { tab: 'expeditions' }); const m = pickSpeaker(); if (m) say(m, pick(['Adventure time! Bring snacks!', 'If I don\'t come back, I was never here.', 'Road trip! #@$% yeah!']), 3); markDirty(true); return true; }
function claimExp() { const o = econClaimExp(); if (!o) return false; SFX.gold(); glitter(EGG.cx, EGG.cy, 30, EGG.B, ['#ffd34e', '#fff6b0']); toast(`<b>${o.name}: loot!</b>+${fmt(o.dust)} dust${o.yolk ? `, +${o.yolk} Yolk${o.yolk > 1 ? 's' : ''}` : ''}${o.relic ? `, relic: ${RELIC_BY_ID[o.relic].name}!` : ''}`, o.relic ? RELIC_BY_ID[o.relic].icon : 'chest'); markDirty(true); return true; }
function startChallenge(id) {
  const C = CHALLENGES.find(c => c.id === id), g = econStartChallenge(id);
  SWARM.length = 0; BUBBLES.length = 0; GOLD = null; CHEST = null; METEORS = []; meteorLeft = 0; combo = 0; hideEventBar();
  setupEggLayer(1); rebuildSwarm(true); setCursor(); EGG.pop = 0; flash(1); shake(8); SFX.brk();
  showBanner('CHALLENGE: ' + C.name.toUpperCase(), `${C.desc} Goal: reach layer ${C.goal}.${g ? ` (+${g} Yolks)` : ''}`);
  save(); markDirty(true); closeMenu();
}
function abandonChallenge() { econAbandonChallenge(); toast('<b>Challenge abandoned</b>Normal rules are back for this egg.', 'trophy'); markDirty(true); }

/* ---------- prestige ---------- */
function prestigeNow() {
  const top = Math.max(S.runMaxLayer || 1, S.layer || 1), g = econPrestige(); if (g <= 0) return;
  SWARM.length = 0; BUBBLES.length = 0; GOLD = null; CHEST = null; METEORS = []; meteorLeft = 0; combo = 0; hideEventBar();
  setCursor(); closeMenu(); save();
  startRegrow(top, g); // the egg regrows every layer in a few seconds, then a big pop (4d-fun.js)
}

/* ---------- save / load / offline ---------- */
function save() { if (window.__noSave) return; try { S.last = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); if (window.CLOUD) CLOUD.changed(); } catch (e) { } }
function load() {
  let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { }
  S = freshState();
  if (raw) { try { deepMerge(S, JSON.parse(raw)); } catch (e) { console.warn('bad save', e); } }
  S.monkeys = MONKEYS.map((_, i) => S.monkeys[i] || 0);
}
function deepMerge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) deepMerge(a[k], b[k]); else a[k] = b[k]; } }
function exportSave() { save(); return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
function importSave(str) { const o = JSON.parse(decodeURIComponent(escape(atob(str.trim())))); const f = freshState(); deepMerge(f, o); S = f; S.monkeys = MONKEYS.map((_, i) => S.monkeys[i] || 0); afterLoad(); save(); }
function afterLoad() {
  migrateWeapons(); checkMasteries(); migrateDisc(); recalc(); setupEggLayer(S.layer); SWARM.length = 0; rebuildSwarm(false); buildSprites(); buildGoldSprite(); setCursor(); buildSkillBar(); markDirty(true);
  if (S.strike > 0) S.strike = 0;
}
function offlineAutoReport(R) {
  if (!R) return '';
  const g = v => `<b style="color:var(--gold)">${v}</b>`, pl = (n, w) => `${g(fmt(n))} ${w}${n === 1 ? '' : 's'}`, p = [];
  if (R.hired) p.push(`Hired ${pl(R.hired, 'monkey')}`);
  if (R.ups) p.push(`Bought ${pl(R.ups, 'upgrade')}`);
  if (R.weapons || R.wLv) p.push([R.weapons ? `Bought ${pl(R.weapons, 'weapon')}` : '', R.wLv ? `Weapon ${g('+' + R.wLv)} Lv` : ''].filter(Boolean).join(' · '));
  if (R.gold || R.chests) p.push(`Caught ${pl(R.gold, 'Golden Monkey')} · ${pl(R.chests, 'chest')}`);
  if (R.skills >= 1) p.push(`Cast ${pl(Math.floor(R.skills), 'skill')}`);
  if (R.exps) p.push(`Ran ${pl(R.exps, 'expedition')}`);
  if (R.prestiges) p.push(`Laid ${pl(R.prestiges, 'new egg')}`);
  if (R.yolks) p.push(`Found ${pl(R.yolks, 'Yolk')}`);
  return p.length ? `<p><span style="color:var(--cyan)">Your machines kept working:</span><br>${p.join('<br>')}</p>` : '';
}
function applyOffline(sec, show) {
  if (sec < 5) return;
  const full = sec < 120;
  const L0 = S.stats.layersBroken, d0 = S.allDust;
  for (const b of S.buffs) b.t -= sec; tickBuffs(0); recalc(); trackMonkeyDmg(sec * D.offEff);
  for (const k in S.skillCd) S.skillCd[k] -= sec;
  S.nextGold = Math.max(5, S.nextGold - sec); recalc();
  let R = null;
  if (full) dealDamage((D.dps + D.botDps) * sec, true);
  else { R = econOffline(sec, d => dealDamage(d, true)); setupEggLayer(S.layer); SWARM.length = 0; rebuildSwarm(false); buildSkillBar(); markDirty(true); }
  recalc();
  if (show && !full && ((S.allDust - d0) > 0 || S.stats.layersBroken > L0 || offlineAutoReport(R))) {
    showModal('Welcome back!', `<p>You were away for <b style="color:var(--gold)">${fmtTime(sec)}</b>.</p><p>With the game closed, monkeys work at ${Math.round(D.offEff * 100)}% for up to ${fmtTime(D.offCap)} (upgrade this in the Yolk Tree).</p><p>Dust earned: <b style="color:var(--gold)">${fmt(S.allDust - d0)}</b><br>Layers cracked: <b style="color:var(--gold)">${S.stats.layersBroken - L0}</b></p>${offlineAutoReport(R)}<p style="color:var(--dim)">Tip: leaving the tab open keeps them at 100%.</p>`, [['Nice!', null]]);
  }
}

/* ============================================================
   SOUND (tiny 8-bit synth)
   ============================================================ */
const SFX = {
  ctx: null, master: null, nb: null, lastTap: 0,
  init() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.master = this.ctx.createGain(); this.master.gain.value = .3; this.master.connect(this.ctx.destination); const n = this.ctx.sampleRate * .6; this.nb = this.ctx.createBuffer(1, n, this.ctx.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } catch (e) { } },
  ok() { return this.ctx && S && S.settings.sound; },
  tone(f, dur, type = 'square', vol = .07, slide = 1, delay = 0) { if (!this.ok()) return; const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .03); },
  noise(dur, vol = .1, freq = 1500, delay = 0) { if (!this.ok()) return; const t = this.ctx.currentTime + delay, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.nb; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(80, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + .03); },
  tap() { const n = performance.now(); if (n - this.lastTap < 40) return; this.lastTap = n; this.tone(rand(170, 250), .07, 'square', .045, .45); this.noise(.05, .05, 3000); },
  crit() { this.noise(.3, .14, 1200); this.tone(130, .25, 'square', .07, .3); },
  brk() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, .14, 'square', .045, 1, i * .055)); this.noise(.6, .16, 900); },
  buy() { this.tone(660, .06, 'square', .04); this.tone(990, .09, 'square', .04, 1, .05); },
  gold() { [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, .1, 'triangle', .06, 1, i * .05)); },
  ouch() { this.tone(700, .2, 'sawtooth', .04, .35); },
  boom() { this.noise(.45, .15, 600); this.tone(70, .35, 'square', .06, .5); },
  ach() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, .14, 'square', .04, 1, i * .08)); },
};


/* ============================================================
   INPUT — the egg always wins: a tap that lands on the egg is a tap,
   even if a monkey is flying in front of it.
   ============================================================ */
const PTRS = {};
let dragId = null, lastDragT = 0, celestial = { x: 0, y: 0, r: 6, pokes: 0 }, nestPokes = 0;
function toLow(e) { const r = GAME.fx.getBoundingClientRect(); return [(e.clientX - r.left) / GAME.scale, (e.clientY - r.top) / GAME.scale]; }
function hitMonkey(lx, ly) {
  let best = null, bd = 99;
  for (const m of SWARM) { if (m.z < 0 && Math.abs(m.x - EGG.cx) < EGG.A) continue; const d = Math.hypot(m.x - lx, m.y + (m.mini ? 0 : 2) - ly); if (d < (m.mini ? 6 : 9) && d < bd) { bd = d; best = m; } }
  return best;
}
// generous egg hit-test: also accept taps a couple of pixels outside the silhouette
function eggHitLoose(lx, ly) {
  let uv = eggHitAt(lx, ly); if (uv) return [uv, lx, ly];
  // anything inside the egg's resting outline (+ a small margin) counts, even mid-squash
  const dx = lx - EGG.cx, dy = ly - (EGG.cy + EGG.bob), e = (dx / (EGG.A * 1.1)) ** 2 + (dy / (EGG.B * 1.07)) ** 2;
  if (e > 1) return null;
  const d = Math.hypot(dx, dy) || 1;
  for (let s = 1.5; s < d; s += 1.5) { const x = lx - dx / d * s, y = ly - dy / d * s; uv = eggHitAt(x, y); if (uv) return [uv, x, y]; }
  return [[0, VC >> 1], EGG.cx, EGG.cy];
}
function onDown(e) {
  e.preventDefault(); SFX.init();
  const [lx, ly] = toLow(e);
  PTRS[e.pointerId] = { x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, drag: false, hist: [[performance.now() / 1000, lx, ly]], sx: lx, sy: ly };
  try { GAME.fx.setPointerCapture(e.pointerId); } catch (_) { }
  if (GOLD && Math.hypot(GOLD.x - lx, GOLD.y - ly) < 15) { catchGold(); return; }
  if (CHEST && CHEST.landed && !CHEST.open && Math.abs(CHEST.x - lx) < 10 && Math.abs(CHEST.y - 4 - ly) < 10) { openChest(); return; }
  if (funTap(lx, ly)) return;
  const hit = eggHitLoose(lx, ly);
  if (hit) { doTap(hit[1], hit[2], hit[0]); PTRS[e.pointerId].egg = true; PTRS[e.pointerId].hold = 0; return; }
  const m = hitMonkey(lx, ly); if (m) { grabMonkey(m, PTRS[e.pointerId]); return; }
  if (Math.hypot(celestial.x - lx, celestial.y - ly) < celestial.r + 4) { celestial.pokes++; glitter(lx, ly, 8, 4); SFX.tone(1200, .08, 'triangle', .05); if (celestial.pokes >= 10) unlockSecret('moon'); return; }
  for (const c of BG.clouds) { const cx = ((c.x % (GAME.W + 60)) + GAME.W + 60) % (GAME.W + 60) - 50; if (lx > cx && lx < cx + c.spr.width && ly > c.y && ly < c.y + c.spr.height) { c.pokes++; c.v += 6; glitter(lx, ly, 4, 4, ['#ffffff']); if (BG.clouds.reduce((s, c) => s + c.pokes, 0) >= 5) unlockSecret('cloud'); return; } }
  const ny = BG.groundY - 2; if (Math.abs(lx - EGG.cx) < BG.nestW / 2 && ly > ny - 6 && ly < ny + BG.nestH * .6) { nestPokes++; burstShards(lx, ly, 4, ['#8a5a2a', '#c89050'], 40); if (nestPokes >= 10) unlockSecret('nest'); }
}
// Sticky Finger: keep a finger on the egg and it keeps tapping
function updateHold(dt) {
  if (!autoIsOn('hold')) return;
  const rate = holdRate(S.auto.hold);
  for (const id in PTRS) {
    const p = PTRS[id]; if (!p.egg) continue;
    const h = p.hist[p.hist.length - 1], hit = eggHitLoose(h[1], h[2]);
    if (!hit) { p.hold = 0; continue; }
    p.hold += dt; if (p.hold < BAL.holdDelay) continue;
    if (!p.held) { p.held = true; p.acc = 1; spawn({ type: 'ring', x: hit[1], y: hit[2], life: .35, max: .35, s: 12, c: '#ffd34e' }); }
    p.acc += dt * rate;
    for (let n = 0; p.acc >= 1 && n < 4; n++) { p.acc--; doTap(hit[1] + rand(-2, 2), hit[2] + rand(-2, 2), hit[0], true); }
  }
}
function onMove(e) {
  const p = PTRS[e.pointerId]; if (!p) return;
  p.lx = e.clientX; p.ly = e.clientY;
  // the egg turns on its own; dragging/swiping no longer rotates it. Swipes grab, throw and swat monkeys instead.
  const [lx, ly] = toLow(e), now = performance.now() / 1000; p.hist.push([now, lx, ly]); while (p.hist.length > 2 && now - p.hist[0][0] > .1) p.hist.shift();
  if (p.mon) { const m = p.mon; if (!SWARM.includes(m) || m.st !== 'held') { p.mon = null; return; } m.x = lx; m.y = ly; }
  const [vx, vy] = ptrVel(p), pr = p.hist[p.hist.length - 2];
  if (Math.hypot(vx, vy) > 140 && pr) for (const m of SWARM) { // swat every monkey the swipe passes through
    if (m === p.mon || m.st === 'toss' || m.st === 'gone' || m.st === 'held' || (m.z < 0 && Math.abs(m.x - EGG.cx) < EGG.A)) continue;
    if (segDist(m.x, m.y + (m.mini ? 0 : 2), pr[1], pr[2], lx, ly) < (m.mini ? 8 : 12)) tossMonkey(m, vx * 1.2, vy * 1.2, true);
  }
}
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
function ptrVel(p) { const h = p.hist; if (h.length < 2) return [0, 0]; const a = h[0], b = h[h.length - 1], dt = Math.max(.016, b[0] - a[0]); return [(b[1] - a[1]) / dt, (b[2] - a[2]) / dt]; }
function onUp(e) {
  const p = PTRS[e.pointerId]; delete PTRS[e.pointerId]; if (!p || !p.mon) return;
  const m = p.mon; if (!SWARM.includes(m) || m.st !== 'held') return;
  const last = p.hist[p.hist.length - 1], [vx, vy] = ptrVel(p), moved = Math.hypot(last[1] - p.sx, last[2] - p.sy);
  if (moved < 4 && Math.hypot(vx, vy) < 80) { m.st = 'orbit'; pokeMonkey(m); return; } // a plain tap is still a poke
  tossMonkey(m, vx, vy, false);
}
function onKey(e) {
  if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  if (e.key === 'Escape') { if ($('#modal').classList.contains('on')) $('#modal').classList.remove('on'); else closeMenu(); return; }
  if (e.key === 'm' || e.key === 'M') { toggleMenu(); }
  konamiBuf.push(e.key.length === 1 ? e.key.toLowerCase() : e.key); if (konamiBuf.length > 10) konamiBuf.shift();
  if (konamiBuf.join(',') === KONAMI.join(',')) unlockSecret('konami');
  if (e.key.length === 1 && /[a-z]/i.test(e.key)) { keyBuf = (keyBuf + e.key.toLowerCase()).slice(-12); if (keyBuf.endsWith('banana')) { unlockSecret('banana'); glitter(EGG.cx, EGG.cy, 30, EGG.B, ['#ffe04a', '#fff6a0']); } if (keyBuf.endsWith('helloegg')) { unlockSecret('hello'); const m = pickSpeaker(); if (m) say(m, 'Did... did the egg just say hi back?!', 4); } }
  const n = parseInt(e.key, 10); if (n >= 1 && n <= SKILLS.length && !menuOpen() && !$('#modal').classList.contains('on')) useSkill(SKILLS[n - 1].id);
}

/* ============================================================
   LAYOUT, UPDATE & RENDER
   ============================================================ */
function resize() {
  const cw = Math.max(100, window.innerWidth), ch = Math.max(100, window.innerHeight);
  const sc = clamp(Math.round(Math.min(cw, ch * 1.1) / 225), 2, 6);
  GAME.scale = sc; GAME.W = Math.ceil(cw / sc); GAME.H = Math.ceil(ch / sc);
  GAME.px.width = GAME.W; GAME.px.height = GAME.H; GAME.px.style.width = GAME.W * sc + 'px'; GAME.px.style.height = GAME.H * sc + 'px';
  GAME.pctx = GAME.px.getContext('2d'); GAME.pctx.imageSmoothingEnabled = false;
  GAME.dpr = Math.min(2, window.devicePixelRatio || 1); GAME.fx.width = Math.round(cw * GAME.dpr); GAME.fx.height = Math.round(ch * GAME.dpr);
  const dockH = (cw <= 700 ? 72 : 84) / sc, topPad = (cw <= 700 ? 54 : 70) / sc;
  const portrait = GAME.W < GAME.H * .8;
  const gy = Math.round(Math.min(GAME.H * (portrait ? .7 : .8), GAME.H - dockH - 2));
  const B = Math.round(Math.min(GAME.W * (portrait ? .36 : .23), (gy - topPad) * .44));
  GAME.groundY = gy; EGG.B = B; EGG.A = B * .76; EGG.cx = Math.round(GAME.W / 2); EGG.cy = Math.round(gy - 2 - B * .72);
  BG.key = ''; EGG.size = 0; buildNest(EGG.A);
}
function ensureBG() {
  const tod = todNow(), se = curSeason(), key = `${GAME.W}x${GAME.H}:${se}:${tod}:${S.cos ? S.cos.sky : ''}`;
  if (BG.key === key) return; BG.key = key; BG.tod = tod;
  BG.sky = buildSky(GAME.W, GAME.H, tod); buildLayers(GAME.W, GAME.H, se, tod);
}
let hudT = 0, panelT = 0, achT = 0, saveT = 0, recalcT = 0, incT = 0, incLast = 0;
function update(dt) {
  GAME.t += dt; S.stats.time += dt;
  tickBuffs(dt);
  if ((recalcT -= dt) <= 0) { recalcT = 2; recalc(); }
  dealDamage(D.dps * dt);
  updateAuto(dt); updateHold(dt);
  combo = Math.max(0, combo - COMBO_DRAIN * dt);
  if (dragId === null) {
    EGG.idle += dt;
    EGG.vyaw = lerp(EGG.vyaw, .3, Math.min(1, dt * .8)); EGG.yaw += EGG.vyaw * dt;
    EGG.vpitch *= Math.pow(.05, dt); EGG.pitch += EGG.vpitch * dt;
    if (EGG.idle > 1.6) { let p = EGG.pitch % TAU; if (p > Math.PI) p -= TAU; if (p < -Math.PI) p += TAU; EGG.pitch = p + (-.18 - p) * Math.min(1, dt * 1.5); }
  }
  EGG.sqv += (-EGG.squash * 220 - EGG.sqv * 12) * dt; EGG.squash += EGG.sqv * dt * .1; EGG.squash = clamp(EGG.squash, -.06, .07);
  EGG.bob = Math.round(Math.sin(GAME.t * 1.6) * 1.5);
  if (EGG.pop < 1) EGG.pop = Math.min(1, EGG.pop + dt * 2.2);
  updateCracks();
  updateSwarm(dt); updateEvents(dt); featuresUpdate(dt); updateParts(dt); updateAmbient(dt, GAME.W, GAME.H);
  for (let i = SWINGS.length - 1; i >= 0; i--) { SWINGS[i].t += dt; if (SWINGS[i].t > .3) SWINGS.splice(i, 1); }
  if (SWINGS.length > 4) SWINGS.splice(0, SWINGS.length - 4);
  if (BOT.hit > 0) BOT.hit -= dt;
  if (SHAKE > 0) SHAKE = Math.max(0, SHAKE - dt * 30);
  for (const c of BG.clouds) { c.x += c.v * dt; c.v = lerp(c.v, 3, dt * .2); }
  // measured income (includes your tapping) for "time to afford" estimates
  if ((incT -= dt) <= 0) { const now = S.allDust; if (incLast) GAME.income = lerp(GAME.income, Math.max(0, now - incLast) / 1, GAME.income ? .25 : 1); incLast = now; incT = 1; }
  if ((hudT -= dt) <= 0) { hudT = .1; updateHUD(); updateSkillBar(); }
  if ((panelT -= dt) <= 0) { panelT = .25; updatePanel(); }
  if ((achT -= dt) <= 0) { achT = 1; checkAchs(); secretTick(1); progressTick(1); }
  if ((saveT -= dt) <= 0) { saveT = 15; save(); }
}
function drawCelestial(x, tod) {
  const night = tod === 'night' || tod === 'dusk', t = GAME.t;
  celestial.x = Math.round(GAME.W * .82 - EGG.yaw * GAME.W * .01 % GAME.W); celestial.y = Math.round(GAME.H * (tod === 'day' ? .17 : .25));
  const cx = ((celestial.x % GAME.W) + GAME.W) % GAME.W, cy = celestial.y, r = Math.max(5, Math.round(GAME.H / 32)); celestial.x = cx; celestial.r = r;
  if (night) {
    x.fillStyle = 'rgba(255,255,230,.08)'; fillCirc(x, cx, cy, r + 4); x.fillStyle = 'rgba(255,255,230,.12)'; fillCirc(x, cx, cy, r + 2);
    x.fillStyle = '#f4f0d8'; fillCirc(x, cx, cy, r); x.fillStyle = '#d8d0b0'; fillCirc(x, cx - r * .3, cy + r * .2, r * .25); fillCirc(x, cx + r * .35, cy - r * .3, r * .18); fillCirc(x, cx + r * .1, cy + r * .5, r * .15);
  } else {
    x.fillStyle = 'rgba(255,240,180,.18)'; fillCirc(x, cx, cy, r + 5 + Math.round(Math.sin(t * 2))); x.fillStyle = 'rgba(255,240,180,.3)'; fillCirc(x, cx, cy, r + 2);
    x.fillStyle = tod === 'day' ? '#fff2a0' : '#ffb060'; fillCirc(x, cx, cy, r); x.fillStyle = '#ffffff'; fillCirc(x, cx - r * .3, cy - r * .3, r * .3);
  }
}
function drawTiled(x, img, off, y) { const w = img.width; let o = ((off % w) + w) % w; x.drawImage(img, Math.round(o - w), y); x.drawImage(img, Math.round(o), y); }
function drawMonkey(x, m) {
  if (m.st === 'gone') return;
  if (m.rot || m.st === 'held') { x.save(); x.translate(Math.round(m.x), Math.round(m.y)); x.rotate((m.rot || 0) + (m.st === 'held' ? Math.sin(GAME.t * 18) * .25 : 0)); x.translate(-Math.round(m.x), -Math.round(m.y)); drawMonkeyBody(x, m); x.restore(); }
  else drawMonkeyBody(x, m);
  if (m.st === 'dazed' || ((m.st === 'ret' || m.st === 'enter' || m.st === 'orbit') && m.dizzy > 0)) for (let k = 0; k < 3; k++) { const a = GAME.t * 6 + k * 2.1; x.fillStyle = k % 2 ? '#ffd34e' : '#ffffff'; x.fillRect(Math.round(m.x + Math.cos(a) * 5), Math.round(m.y - (m.mini ? 6 : 10) + Math.sin(a) * 1.5), 1, 1); }
}
function drawMonkeyBody(x, m) {
  if (m.hero) { const H = HERO_SPR[m.hero]; if (!H) return; const set = H[Math.floor(GAME.t * 9 + m.ph * 3) % 2]; x.drawImage(m.z < -.05 ? set.d[m.flip] : set.n[m.flip], Math.round(m.x - SPR_W / 2), Math.round(m.y - SPR_H / 2 - 2)); return; }
  if (m.mini) { const fr = (Math.floor(GAME.t * 10 + m.ph * 3) % 2), img = MINI[m.t][fr][m.z < -.05 ? 1 : 0][m.flip]; x.drawImage(img, Math.round(m.x - 5), Math.round(m.y - 4)); return; }
  const fr = (Math.floor(GAME.t * 9 + m.ph * 3) % 2), set = SPR[m.t][fr];
  const img = m.ghost ? set.g[m.flip] : (m.z < -.05 ? set.d[m.flip] : set.n[m.flip]);
  if (m.ghost) x.globalAlpha = .55 + .2 * Math.sin(GAME.t * 8 + m.ph);
  x.drawImage(img, Math.round(m.x - SPR_W / 2), Math.round(m.y - SPR_H / 2 - 2));
  x.globalAlpha = 1;
}
function render() {
  const x = GAME.pctx, W = GAME.W, H = GAME.H, t = GAME.t;
  ensureBG();
  const tod = BG.tod;
  const sx = SHAKE > .3 ? Math.round(rand(-SHAKE, SHAKE)) : 0, sy = SHAKE > .3 ? Math.round(rand(-SHAKE, SHAKE)) : 0;
  x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(BG.sky, 0, 0);
  x.setTransform(1, 0, 0, 1, sx, sy);
  if (tod !== 'day') { x.fillStyle = '#ffffff'; for (const s of BG.stars) { const a = .5 + .5 * Math.sin(t * 2 + s[2]); if (a < .25) continue; const X = Math.round(((s[0] - EGG.yaw * W * .01) % W + W) % W), Y = Math.round(s[1]); x.globalAlpha = (tod === 'night' ? 1 : .45) * a; x.fillRect(X, Y, 1, 1); if (s[3] && a > .8) { x.fillRect(X - 1, Y, 3, 1); x.fillRect(X, Y - 1, 1, 3); } } x.globalAlpha = 1; }
  drawCelestial(x, tod);
  for (const c of BG.clouds) { const cx = ((c.x - EGG.yaw * W * .02) % (W + 60) + W + 60) % (W + 60) - 50; x.globalAlpha = tod === 'night' ? .5 : .95; x.drawImage(c.spr, Math.round(cx), Math.round(c.y)); }
  x.globalAlpha = 1;
  drawTiled(x, BG.far, -EGG.yaw * W * .04, 0);
  drawTiled(x, BG.near, -EGG.yaw * W * .09, 0);
  x.drawImage(BG.ground, 0, BG.groundY);
  for (const [tx, ty] of BG.tufts) { const X = Math.round(((tx - EGG.yaw * W * .15) % W + W) % W), Y = BG.groundY + ty + 2; x.fillStyle = BG.tuftCol2; x.fillRect(X, Y, 1, 2); x.fillRect(X + 2, Y, 1, 2); x.fillStyle = BG.tuftCol; x.fillRect(X + 1, Y - 1, 1, 3); }
  drawGroundDeco(x);
  drawAmbient(x, false, t);
  drawFunBack(x, t);
  drawRival(x, t);
  // nest back + shadow
  const nx = Math.round(Math.round(W / 2) - BG.nestW / 2), ny = Math.round(BG.groundY - 2 - BG.nestCY); // nest stays put even when the egg hops
  x.drawImage(BG.nestBack, nx, ny);
  for (const m of SWARM) if (m.z < 0) drawMonkey(x, m);
  // aura when nearly broken
  const hpR = 1 - S.layerDmg / layerHP(S.layer);
  if (hpR < .2) { x.globalAlpha = (.2 - hpR) * 2.2 * (.6 + .4 * Math.sin(t * 8)); x.fillStyle = EGG.next.hex ? EGG.next.hex[4] : '#fff'; fillCirc(x, EGG.cx, EGG.cy + EGG.bob, EGG.B * 1.08); x.globalAlpha = 1; }
  drawAura(x, t, false);
  renderEgg(x, t);
  drawWeakMarkers(x, t);
  drawFunEgg(x, t);
  x.drawImage(BG.nestFront, nx, ny);
  drawNestDeco(x, nx, ny, t);
  drawAura(x, t, true);
  if (CHEST) drawChest(x, CHEST, t);
  if (D.botRate > 0) drawBot(x, t);
  const front = SWARM.filter(m => m.z >= 0).sort((a, b) => a.z - b.z);
  for (const m of front) drawMonkey(x, m);
  drawParts(x, t);
  drawFeaturesFront(x, t);
  drawFunFront(x, t);
  drawWeaponShow(x, t);
  // the weapon swings in just above the tap point so a finger doesn't hide it
  for (const s of SWINGS) {
    const k = s.t / .3, a = k < .35 ? lerp(-1.2, .15, easeOut(k / .35)) : .15;
    x.save(); x.globalAlpha = k < .7 ? 1 : (1 - k) / .3; x.translate(Math.round(s.x - 9), Math.round(s.y - 16)); x.rotate(a); x.drawImage(s.img, -2, -14); x.restore();
  }
  for (const m of METEORS) { x.fillStyle = '#ffffff'; fillCirc(x, m.x, m.y, 2); x.fillStyle = '#ffd34e'; x.fillRect(Math.round(m.x) - 1, Math.round(m.y) - 1, 1, 1); }
  if (GOLD && GOLD_SPR) { const fr = Math.floor(t * 10) % 2; x.fillStyle = 'rgba(255,220,80,.25)'; fillCirc(x, GOLD.x, GOLD.y, 12 + Math.sin(t * 6) * 2); x.drawImage(GOLD_SPR[fr][GOLD.flip], Math.round(GOLD.x - SPR_W / 2), Math.round(GOLD.y - SPR_H / 2)); }
  drawAmbient(x, true, t);
  x.setTransform(1, 0, 0, 1, 0, 0);
}
function drawChest(x, c, t) {
  const X = Math.round(c.x) - 6, Y = Math.round(c.y) - 9, hol = curHoliday() === 'winterfest';
  if (c.life < 4 && !c.open && Math.floor(t * 8) % 2) return;
  const body = hol ? '#2aa84a' : '#8a5a2a', trim = hol ? '#e02a3a' : '#ffd34e';
  x.fillStyle = '#1a1030'; x.fillRect(X - 1, Y - 1, 14, 11);
  x.fillStyle = body; x.fillRect(X, Y + (c.open ? 0 : 0), 12, 9);
  x.fillStyle = trim; x.fillRect(X, Y + 3, 12, 1); x.fillRect(X + 5, Y, 2, 9);
  if (c.open) { x.fillStyle = '#fff6b0'; x.fillRect(X + 1, Y - 3, 10, 3); }
  if (!c.open && c.landed && Math.sin(t * 6) > .6) { x.fillStyle = '#ffffff'; x.fillRect(X + 10, Y - 2, 1, 1); }
}
const BOT_LOOK = [
  { w: 8, h: 6, body: '#9aa4b8', hi: '#c8d0e0', dark: '#6a7488', eye: '#6ff3ff', glove: '#ffd34e', fx: '#6ff3ff', arms: 1 },
  { w: 10, h: 8, body: '#3a7aff', hi: '#8ab8ff', dark: '#1a4aa8', eye: '#ffffff', glove: '#ffd34e', fx: '#8ab8ff', arms: 2, bulb: 1 },
  { w: 12, h: 9, body: '#d8a830', hi: '#fff0a0', dark: '#8a5a10', eye: '#ff3a3a', glove: '#ff3a3a', fx: '#ffd34e', arms: 2, jet: 1, bigGlove: 1 },
  { w: 13, h: 10, body: '#c02040', hi: '#ff6a7a', dark: '#6a0a1a', eye: '#6ff3ff', glove: '#c8d0e0', fx: '#ff6a7a', arms: 2, jet: 1, visor: 1, spikes: 1, drill: 1 },
  { w: 14, h: 11, body: '#2a1a5a', hi: '#6a4ab0', dark: '#120830', eye: '#ff9af0', glove: '#6ff3ff', fx: '#ff9af0', arms: 3, jet: 1, visor: 1, crown: 1, aura: 1, bigGlove: 1 },
];
function botPos() { const L = BOT_LOOK[botTier(S.auto.bot || 1)]; return [Math.round(EGG.cx - EGG.A * 1.05 - L.w + 2), Math.round(EGG.cy - EGG.B * .1 - L.h / 2 + Math.sin(GAME.t * 3) * 2)]; }
function drawBot(x, t) {
  const L = BOT_LOOK[botTier(S.auto.bot || 1)], [bx, by] = botPos(), { w, h } = L, O = '#1a1030';
  if (BOT.up > 0) BOT.up -= 1 / 60;
  // aura & upgrade glow
  if (L.aura || BOT.up > 0) { x.globalAlpha = BOT.up > 0 ? Math.min(.6, BOT.up * .5) : .18 + .08 * Math.sin(t * 4); x.fillStyle = BOT.up > 0 ? '#ffffff' : L.eye; x.fillRect(bx - 3, by - 3, w + 6, h + 6); x.globalAlpha = 1; }
  // jet flame
  if (L.jet) { const f = 2 + (Math.floor(t * 18) % 3); x.fillStyle = '#ff8a1c'; x.fillRect(bx + w / 2 - 2, by + h, 4, f); x.fillStyle = '#ffd34e'; x.fillRect(bx + w / 2 - 1, by + h, 2, f - 1); }
  // body
  x.fillStyle = O; x.fillRect(bx - 1, by - 1, w + 2, h + 2);
  x.fillStyle = L.body; x.fillRect(bx, by, w, h); x.fillStyle = L.hi; x.fillRect(bx, by, w, 1); x.fillRect(bx, by, 1, h - 1);
  x.fillStyle = L.dark; x.fillRect(bx, by + h - 1, w, 1); x.fillRect(bx + w - 1, by + 1, 1, h - 1);
  // face: eye or visor
  if (L.visor) { x.fillStyle = O; x.fillRect(bx + 2, by + 2, w - 4, 3); x.fillStyle = L.eye; x.fillRect(bx + 3 + (Math.floor(t * 6) % Math.max(1, w - 8)), by + 3, 3, 1); }
  else { x.fillStyle = L.eye; x.fillRect(bx + w - 4, by + 2, 2, 2); if (L.arms > 1) x.fillRect(bx + w - 7, by + 2, 2, 2); }
  // antenna / bulb / spikes / crown
  const blink = Math.floor(t * 20) % 2 ? '#ff5a6e' : '#ffd34e';
  if (L.crown) { x.fillStyle = '#ffd34e'; x.fillRect(bx + 2, by - 3, w - 4, 2); for (let k = 0; k < 3; k++) x.fillRect(bx + 2 + k * Math.floor((w - 5) / 2), by - 5, 1, 2); x.fillStyle = '#ff4fd8'; x.fillRect(bx + w / 2 - 1, by - 3, 2, 1); }
  else if (L.spikes) { x.fillStyle = L.dark; for (let k = 1; k < w - 1; k += 3) x.fillRect(bx + k, by - 2, 2, 2); }
  else { x.fillStyle = O; x.fillRect(bx + 3, by - 3, 1, 2); x.fillStyle = blink; x.fillRect(bx + (L.bulb ? 2 : 1 + (Math.floor(t * 20) % 2) * 3), by - (L.bulb ? 5 : 4), L.bulb ? 3 : 3, L.bulb ? 2 : 1); }
  // punching arms (they take turns)
  for (let a = 0; a < L.arms; a++) {
    const ay = by + 2 + Math.round(a * (h - 4) / Math.max(1, L.arms - 1 || 1)) - (L.arms === 1 ? -1 : 0), out = BOT.hit > 0 && BOT.arm % L.arms === a ? 3 : 0;
    x.fillStyle = L.dark; x.fillRect(bx + w, ay, 2 + out, 1);
    if (L.drill && a === 0) { x.fillStyle = L.glove; x.fillRect(bx + w + 2 + out, ay - 1, 3, 3); x.fillStyle = Math.floor(t * 30) % 2 ? '#6a7488' : '#ffffff'; x.fillRect(bx + w + 5 + out, ay, 2, 1); x.fillRect(bx + w + 3 + out, ay - 1 + (Math.floor(t * 30) % 3), 1, 1); }
    else { const gs = L.bigGlove ? 3 : 2; x.fillStyle = O; x.fillRect(bx + w + 2 + out - 1, ay - 2, gs + 2, gs + 2 + (L.bigGlove ? 0 : 1)); x.fillStyle = L.glove; x.fillRect(bx + w + 2 + out, ay - 1, gs, gs + (L.bigGlove ? 0 : 1)); }
  }
  // OMEGA sparkles
  if (L.aura) for (let k = 0; k < 4; k++) { const an = t * 2 + k * 1.57; if (Math.sin(t * 7 + k) > 0) { x.fillStyle = k % 2 ? '#6ff3ff' : '#ff9af0'; x.fillRect(Math.round(bx + w / 2 + Math.cos(an) * (w * .9)), Math.round(by + h / 2 + Math.sin(an) * (h * .9)), 1, 1); } }
}
function drawGroundDeco(x) {
  const h = curHoliday(), gy = BG.groundY;
  if (h === 'halloween') { [[.18, 0], [.78, 1], [.88, 2]].forEach(([fx, i]) => { const X = Math.round(GAME.W * fx), Y = gy + 4; x.fillStyle = '#1a1030'; x.fillRect(X - 4, Y - 6, 9, 7); x.fillStyle = '#ff8a1c'; x.fillRect(X - 3, Y - 5, 7, 5); x.fillStyle = '#c85a0a'; x.fillRect(X - 1, Y - 5, 1, 5); x.fillRect(X + 1, Y - 5, 1, 5); x.fillStyle = '#3a8a2a'; x.fillRect(X, Y - 7, 1, 2); if (Math.sin(GAME.t * 3 + i) > 0) { x.fillStyle = '#ffe04a'; x.fillRect(X - 2, Y - 4, 1, 1); x.fillRect(X + 2, Y - 4, 1, 1); x.fillRect(X - 1, Y - 2, 3, 1); } }); }
  if (h === 'eggfest') { [[.15, '#ffb3d9'], [.24, '#b3e6ff'], [.8, '#d9ffb3'], [.9, '#fff0a8']].forEach(([fx, c]) => { const X = Math.round(GAME.W * fx), Y = gy + 3; x.fillStyle = '#1a1030'; x.fillRect(X - 2, Y - 5, 5, 6); x.fillStyle = c; x.fillRect(X - 1, Y - 4, 3, 4); x.fillStyle = '#ffffff'; x.fillRect(X - 1, Y - 3, 3, 1); }); }
  if (h === 'winterfest') { [[.14], [.86]].forEach(([fx], i) => { const X = Math.round(GAME.W * fx), Y = gy + 2; for (let k = 0; k < 9; k++) { const w = Math.floor(k / 2) + 1; x.fillStyle = k % 3 === 2 ? '#ffffff' : '#2a7a4a'; x.fillRect(X - w + 1, Y - 12 + k, w * 2 - 1, 1); } x.fillStyle = '#ffd34e'; x.fillRect(X, Y - 13, 1, 1); x.fillStyle = '#6a3a1a'; x.fillRect(X, Y - 3, 1, 3); const cols = ['#ff4a4a', '#6ff3ff', '#ffd34e']; for (let k = 0; k < 4; k++) { if ((Math.floor(GAME.t * 3) + k + i) % 2) { x.fillStyle = cols[k % 3]; x.fillRect(X - 2 + (k % 3) * 2, Y - 9 + k * 2, 1, 1); } } }); }
  if (h === 'stpatrick') { const X = Math.round(GAME.W * .85), Y = gy + 3; x.fillStyle = '#1a1030'; x.fillRect(X - 4, Y - 5, 9, 6); x.fillStyle = '#3a3a3a'; x.fillRect(X - 3, Y - 4, 7, 4); x.fillStyle = '#ffd34e'; x.fillRect(X - 3, Y - 6, 7, 2); }
}
function drawNestDeco(x, nx, ny, t) {
  if (curHoliday() !== 'winterfest' && curHoliday() !== 'newyear') return;
  const cols = ['#ff4a4a', '#6ff3ff', '#ffd34e', '#7dff8a', '#ff4fd8'], n = 11, cx = nx + BG.nestW / 2, cy = ny + BG.nestCY + EGG.A * .2;
  for (let i = 0; i < n; i++) { const a = Math.PI * (.08 + .84 * i / (n - 1)), X = Math.round(cx - Math.cos(a) * EGG.A * 1.15), Y = Math.round(cy + Math.sin(a) * EGG.A * .26); x.fillStyle = '#1a3a1a'; x.fillRect(X, Y - 1, 1, 1); if ((Math.floor(t * 3) + i) % 3) { x.fillStyle = cols[i % cols.length]; x.fillRect(X, Y, 1, 2); x.globalAlpha = .3; x.fillRect(X - 1, Y - 1, 3, 4); x.globalAlpha = 1; } }
}
/* ---------- hi-res FX layer: numbers & speech bubbles ---------- */
function renderFx() {
  const f = GAME.fctx, k = GAME.scale * GAME.dpr, dpr = GAME.dpr; f.clearRect(0, 0, GAME.fx.width, GAME.fx.height);
  f.textAlign = 'center'; f.textBaseline = 'middle'; f.lineJoin = 'round';
  const base = GAME.scale >= 4 ? 16 : 8;
  for (const tx of TEXTS) {
    const a = Math.min(1, tx.life / tx.max * 2.2), sz = Math.round(base * tx.size * (tx.size < 1 ? 1.3 : 1)) * dpr, pop = tx.life > tx.max - .1 ? 1.3 : 1;
    f.globalAlpha = a; f.font = `${Math.round(sz * pop)}px "Press Start 2P"`; f.lineWidth = Math.max(3, sz / 3); f.strokeStyle = '#120a20';
    f.strokeText(tx.text, tx.x * k, tx.y * k); f.fillStyle = tx.color; f.fillText(tx.text, tx.x * k, tx.y * k);
  }
  f.globalAlpha = 1;
  if (combo > 8) {
    const m = comboMult(), cx = EGG.cx * k, cy = (EGG.cy - EGG.B - 8) * k, sz = Math.round(base * dpr);
    f.font = `${sz}px "Press Start 2P"`; f.lineWidth = sz / 2.5; f.strokeStyle = '#120a20'; const s = `COMBO ${Math.floor(combo)}  x${m.toFixed(2)}`;
    f.globalAlpha = Math.min(1, combo / 10); f.strokeText(s, cx, cy); f.fillStyle = `hsl(${(GAME.t * 200) % 360},100%,70%)`; f.fillText(s, cx, cy); f.globalAlpha = 1;
  }
  drawFunFx(f, k, dpr);
  for (const b of BUBBLES) drawBubble(f, b, k, dpr);
  // first-time hints
  const hint = S.stats.taps < 3 ? 'TAP THE EGG!' : (totalMonkeys() === 0 && S.dust >= monkeyCost(0) && !S.prestiges) ? 'OPEN THE MENU AND HIRE A MONKEY!' : '';
  $('#menuBtn').classList.toggle('hint', !!hint && hint[0] === 'O');
  if (hint && !$('#modal').classList.contains('on')) {
    const sz = Math.round((GAME.fx.width / dpr < 600 ? 10 : 14) * dpr), y = hint[0] === 'T' ? (EGG.cy - EGG.B - 14) * k : (GAME.groundY + 10) * k;
    f.font = `${sz}px "Press Start 2P", monospace`; f.lineWidth = sz / 2.5; f.strokeStyle = '#120a20'; f.globalAlpha = .65 + .35 * Math.sin(GAME.t * 5);
    f.strokeText(hint, EGG.cx * k, y); f.fillStyle = '#ffd34e'; f.fillText(hint, EGG.cx * k, y); f.globalAlpha = 1;
  }
  if (GOLD && GOLD.t < 3) { f.font = `${8 * dpr}px "Press Start 2P"`; f.fillStyle = '#ffd34e'; f.strokeStyle = '#120a20'; f.lineWidth = 3 * dpr; const y = (GOLD.y - 16) * k; f.strokeText('CATCH ME!', GOLD.x * k, y); f.fillText('CATCH ME!', GOLD.x * k, y); }
}
function wrapText(f, text, maxW) { const words = text.split(' '), lines = []; let cur = ''; for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (f.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; } if (cur) lines.push(cur); return lines; }
function drawBubble(f, b, k, dpr) {
  const m = b.m, a = Math.min(1, b.life * 3, (b.max - b.life) * 6);
  if (a <= 0) return;
  const mob = GAME.fx.width / dpr < 600, fs = Math.round((mob ? 16 : 19) * dpr), pad = (mob ? 5 : 7) * dpr, maxW = (mob ? 150 : 190) * dpr;
  f.font = `${fs}px VT323, monospace`; const lines = wrapText(f, b.text, maxW);
  const tw = Math.max(...lines.map(l => f.measureText(l).width), 40 * dpr);
  const nameH = 12 * dpr, w = tw + pad * 2, h = lines.length * fs * .92 + pad * 2 + nameH;
  const px = m.x * k, py = (m.y - 10) * k;
  let x0 = clamp(px - w / 2, 6 * dpr, GAME.fx.width - w - 6 * dpr), y0 = py - h - 10 * dpr, below = false;
  if (y0 < 66 * dpr) { y0 = py + 28 * dpr; below = true; }
  x0 = Math.round(x0); y0 = Math.round(y0 + (1 - Math.min(1, (b.max - b.life) * 5)) * 6 * dpr);
  const evil = (m.hero ? HERO_BY_ID[m.hero].align : MONKEYS[m.t].align) === 'evil', bg = evil ? '#2a1030' : '#fff8e8', fg = evil ? '#ffd0e0' : '#1a1030', bd = evil ? '#ff5a8a' : '#1a1030';
  f.globalAlpha = a; const B = 3 * dpr;
  f.fillStyle = bd; f.fillRect(x0 + B, y0, w - 2 * B, h); f.fillRect(x0, y0 + B, w, h - 2 * B);
  f.fillStyle = bg; f.fillRect(x0 + B, y0 + B, w - 2 * B, h - 2 * B);
  const tx = clamp(px, x0 + 12 * dpr, x0 + w - 12 * dpr);
  for (let i = 0; i < 4; i++) { const s = (4 - i) * 2 * dpr; f.fillStyle = bd; f.fillRect(tx - s / 2 - B / 2, below ? y0 - (i + 1) * 2 * dpr : y0 + h + i * 2 * dpr - B / 2, s + B, 2 * dpr + B / 2); f.fillStyle = bg; f.fillRect(tx - s / 2 + B / 2, below ? y0 - (i) * 2 * dpr : y0 + h - B + i * 2 * dpr, Math.max(0, s - B), 2 * dpr); }
  f.textAlign = 'left'; f.textBaseline = 'top';
  f.font = `${7 * dpr}px "Press Start 2P"`; f.fillStyle = evil ? '#ff5a8a' : '#b3461b'; f.fillText(m.name.toUpperCase() + (m.ghost ? ' (GHOST)' : '') + (m.hero ? ' ★ HERO' : ''), x0 + pad, y0 + pad - 1 * dpr);
  f.font = `${fs}px VT323, monospace`; f.fillStyle = fg; lines.forEach((l, i) => f.fillText(l, x0 + pad, y0 + pad + nameH + i * fs * .92));
  f.textAlign = 'center'; f.textBaseline = 'middle'; f.globalAlpha = 1;
}
function setCursor() {
  try { const g = iconCanvasFor('weapon:' + S.equip), c = mkCanvas(40, 40); c.x.imageSmoothingEnabled = true; c.x.drawImage(g, 0, 0, 40, 40); GAME.fx.style.cursor = `url(${c.toDataURL()}) 28 10, pointer`; } catch (e) { }
}
function flash(a) { const el = $('#flash'); el.style.transition = 'none'; el.style.opacity = a * .8; requestAnimationFrame(() => { el.style.transition = 'opacity .5s'; el.style.opacity = 0; }); }


/* ---------- main loop ---------- */
let lastFrame = performance.now();
function frame(now) {
  let dt = (now - lastFrame) / 1000; lastFrame = now;
  if (dt > 2) { applyOffline(dt, dt > 120); dt = 1 / 60; }
  dt = Math.min(dt, .05);
  try { update(dt); if (!document.body.classList.contains('menu-open') || GAME.t % .2 < dt) { render(); renderFx(); } } catch (e) { console.error(e); }
  requestAnimationFrame(frame);
}
function boot() {
  GAME.px = $('#px'); GAME.fx = $('#fx'); GAME.fctx = GAME.fx.getContext('2d');
  load(); recalc(); resize(); afterLoad();
  const away = (Date.now() - (S.last || Date.now())) / 1000; if (away > 5) applyOffline(away, true);
  buildUI();
  const st = GAME.fx;
  st.addEventListener('pointerdown', onDown); st.addEventListener('pointermove', onMove); st.addEventListener('pointerup', onUp); st.addEventListener('pointercancel', onUp);
  st.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', () => { resize(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('beforeunload', save);
  if (!S.intro) { S.intro = true; showModal('Welcome to SHELL SHOCK', `<p>A giant egg. Endless layers. Rewards, secrets and something <i>inside</i>.</p><p><b style="color:var(--gold)">Tap</b> the egg to crack it. It slowly turns in 3D on its own.</p><p>Earn dust, then open the <b style="color:var(--gold)">MENU</b> at the bottom to hire your first flying monkey, and many more after that. They swear. They tell jokes. Some are bad.</p><p style="color:var(--dim)">Catch the Golden Monkey when it flies by.</p>`, [['Let\'s crack!', null]]); }
  setTimeout(() => { $('#loading').style.opacity = 0; setTimeout(() => $('#loading').remove(), 500); }, 250);
  GAME.ready = true; requestAnimationFrame(t => { lastFrame = t; frame(t); });
}

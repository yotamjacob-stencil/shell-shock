/* ============================================================
   FUN — things that happen on the main screen while you tap:
   the egg waking up and fighting back, the dodgy egg, weather,
   napping monkeys, monkey conversations, fly-bys and monkey antics.
   Hooks: funUpdate (from featuresUpdate), funTap (from onDown),
   drawFunBack / drawFunEgg / drawFunFront (render), drawFunFx (renderFx).
   ============================================================ */
const FUN = { evT: rand(170, 300), wxT: rand(100, 200), napT: rand(70, 150), chatT: rand(18, 35), flyT: rand(12, 25), trickT: rand(8, 15), look: null, prest: -1 };
let AWAKE = null, DODGE = null, WEATHER = null, CONVO = null, SLEEPER = null, REGROW = null;
const FLYBYS = [], RAIN = [], BANANAS = [], HAIL = [];
const lowFx = () => S.settings.quality === 'low';
const busyEgg = () => AWAKE || DODGE || RIVAL || EVT || S.strike > 0;
const eggCX = () => Math.round(GAME.W / 2);

/* ---------- damage hooks ---------- */
// while the awakened egg's shield is up, everything hits it much softer
const _funDeal = dealDamage;
dealDamage = function (d, quiet) { if (REGROW) return 0; return _funDeal(d * (AWAKE && AWAKE.ph === 'fight' ? .35 : 1), quiet); }; // the dream bubble muffles every hit
const _funTapExtras = tapExtras;
tapExtras = function (dmg, lx, ly, uv) {
  dmg = _funTapExtras(dmg, lx, ly, uv);
  if (DODGE) { DODGE.hits++; dmg *= 3; if (DODGE.hits === DODGE.goal) floatText(EGG.cx, EGG.cy - EGG.B - 8, 'GOT IT!', '#7dff8a', 1.3, -24); }
  if (AWAKE && AWAKE.ph === 'fight' && Math.random() < .35) floatText(lx, ly - 8, pick(['muffled', 'boing', 'zzz']), '#c8d8ff', .8, -22);
  FUN.look = [lx, ly, GAME.t];
  return dmg;
};

/* =================== THE EGG WAKES UP (from a nap) =================== */
// It's groggy, not angry: nightcap, droopy eyelids, yawns. It pulls a dream bubble around itself (damage x0.35)
// and its snores blow monkeys away. Tap the glowing spots in order to wake it up for real before it dozes off.
// Tricky bits: spots drift, a wrong tap starts you over, and every few seconds it nods off (spots go dark).
const AWAKE_LINES = ['Mmmh... five more minutes...', '*yaaawn* ...who\'s there?', 'Shhh... I was napping...', 'Is it morning already?', 'Too early... way too early...'];
const AWAKE_TICKLE = ['hehe... tickles... zzz', 'Nope... wrong spot... *snore*', 'mmh... start over... zzz', 'Ha... ha... no...'];
const AWAKE_KO = ['OK OK! I\'M AWAKE!', '*ACHOO!* ...I\'m up, I\'m up!', 'Fine! Coffee! Bring coffee!', 'Who rang the alarm?!'];
function startAwake() {
  const n = Math.min(7, 4 + Math.floor(S.maxLayer / 60)), pts = [];
  // spots go around the face, never on it
  for (let k = 0; k < 400 && pts.length < n; k++) {
    const a = rand(0, TAU), r = rand(.42, .8), p = [Math.cos(a) * r, Math.sin(a) * r * 1.02 + .06];
    if (Math.abs(p[0]) < .62 && p[1] > -.42 && p[1] < .42) continue;
    if (p[1] < -.58) continue; // the nightcap
    if (pts.every(q => Math.hypot((q.bx - p[0]) * 1.25, q.by - p[1]) > .34)) pts.push({ bx: p[0], by: p[1], ph: rand(0, TAU), w: rand(.6, 1), amp: rand(.04, .07) });
  }
  const T = 6 + pts.length * 1.25;
  AWAKE = { ph: 'wake', t: 0, pts, idx: 0, left: T, max: T, snoreT: 2.6, dozeT: rand(2.6, 3.6), doze: 0, blinkT: 1.5, blink: 0, yawnT: .2, yawn: 0, stars: Array.from({ length: 9 }, () => [rand(-1.1, 1.1), rand(-1, 1), rand(0, TAU)]) };
  S.stats.awakes = (S.stats.awakes || 0) + 1;
  SFX.tone(220, .5, 'sine', .05, .6); EGG.sqv += 1.5;
  showBanner('THE EGG IS WAKING UP...', `Tap the glowing spots in order, 1 to ${pts.length}, before it dozes off. Wrong spot = start over!`);
  floatText(EGG.cx, EGG.cy - EGG.B * 1.35, pick(AWAKE_LINES), '#bfe0ff', 1, -12);
  const m = pickSpeaker(); if (m) setTimeout(() => say(m, pick(['Shhh! The egg is waking up!', 'Somebody\'s grumpy before breakfast.', 'Quick! Poke the glowy bits!', 'It wears a NIGHTCAP?! Adorable.']), 3), 1400);
}
function awakePos(p) {
  const t = GAME.t;
  return [EGG.cx + (p.bx + Math.cos(t * p.w + p.ph) * p.amp) * EGG.A, EGG.cy + EGG.bob + (p.by + Math.sin(t * p.w * 1.3 + p.ph) * p.amp) * EGG.B];
}
function updateAwake(dt) {
  const a = AWAKE; a.t += dt;
  if (a.ph === 'wake' && a.t > 1.5) { a.ph = 'fight'; a.t = 0; a.yawn = .01; }
  // face animation: blinks and yawns
  if (a.blink > 0) a.blink = Math.max(0, a.blink - dt); else if ((a.blinkT -= dt) <= 0) { a.blinkT = rand(2, 4); a.blink = .5; }
  if (a.yawn > 0) { a.yawn += dt; if (a.yawn > 1.6) a.yawn = 0; } else if (a.ph === 'fight' && (a.yawnT -= dt) <= 0) { a.yawnT = rand(4.5, 6.5); a.yawn = .01; SFX.tone(180, .6, 'sine', .04, .7); }
  if (a.ph === 'fight') {
    a.left -= dt;
    // it nods off now and then: spots go dark and can't be tapped
    if (a.doze > 0) { a.doze -= dt; if (a.doze <= 0) floatText(EGG.cx, EGG.cy - EGG.B * 1.35, pick(['*snort* huh?', 'I\'m awake! ...mostly.', 'wha—']), '#bfe0ff', .8, -12); }
    else if ((a.dozeT -= dt) <= 0) { a.dozeT = rand(2.8, 4.2); a.doze = .9; spawn({ type: 'zz', x: EGG.cx + EGG.A * .5, y: EGG.cy - EGG.B * .6, vx: 6, vy: -10, life: 1.4, max: 1.4, c: '#ffffff' }); }
    // snores blow a monkey away
    if ((a.snoreT -= dt) <= 0) {
      a.snoreT = rand(2.8, 4.2);
      const targets = SWARM.filter(m => m.st === 'orbit' && !m.ghost && m.z > -.2);
      if (targets.length) { const m = pick(targets), sx = EGG.cx, sy = EGG.cy + EGG.bob + EGG.B * .18; a.snore = { x: sx, y: sy, sx, sy, m, t: 0 }; SFX.tone(110, .35, 'sawtooth', .03, .8); }
    }
    if (a.left <= 0) { a.ph = 'sleep'; a.t = 0; a.snore = null; floatText(EGG.cx, EGG.cy - EGG.B * 1.35, pick(['Zzz... nice try...', 'Back to bed... zzz', 'Wake me next year...']), '#bfe0ff', 1, -12); toast('<b>The egg fell back asleep.</b>Tap the spots faster next time, and watch out when it nods off.', 'zzz'); }
  }
  if (a.snore) {
    const s = a.snore; s.t += dt / .6; const k = Math.min(1, s.t);
    s.x = lerp(s.sx, s.m.x, k); s.y = lerp(s.sy, s.m.y, k) - Math.sin(k * Math.PI) * 10;
    if (k >= 1) {
      a.snore = null; for (let i = 0; i < 6; i++) spawn({ type: 'zz', x: s.m.x, y: s.m.y, vx: rand(-20, 20), vy: rand(-25, -5), life: .8, max: .8, c: '#e8f0ff' });
      if (s.m.st === 'orbit') { tossMonkey(s.m, (s.m.x < EGG.cx ? -1 : 1) * rand(110, 180), -rand(70, 140), true); if (!s.m.mini) say(s.m, pick(['Ugh! Morning breath!', 'It SNORED me off!', 'So loud! So #@$% loud!', 'Whoa, that\'s a big snore!']), 2); }
    }
  }
  if (a.ph === 'ko' && a.t > 2.8) AWAKE = null;
  if (a.ph === 'sleep' && a.t > 2) AWAKE = null;
}
function tapAwake(lx, ly) {
  const a = AWAKE; if (!a || a.ph !== 'fight') return false;
  const R = Math.max(7, EGG.A * .18);
  for (let i = 0; i < a.pts.length; i++) {
    if (i < a.idx) continue;
    const [px, py] = awakePos(a.pts[i]); if (Math.hypot(px - lx, py - ly) > R) continue;
    if (a.doze > 0) { floatText(px, py - 6, 'zzz', '#bfe0ff', .7, -16); return true; } // asleep: spots don't count
    if (i === a.idx) {
      a.idx++; SFX.tone(520 + a.idx * 110, .09, 'triangle', .05); glitter(px, py, 10, 6, ['#ffe9a0', '#ffffff', '#ffd34e']);
      spawn({ type: 'ring', x: px, y: py, life: .35, max: .35, s: 11, c: '#ffe9a0' }); EGG.sqv += .8; a.blink = .3;
      if (a.idx >= a.pts.length) awakeKO();
    } else {
      a.idx = 0; a.left = Math.max(.5, a.left - .8); SFX.ouch(); EGG.sqv -= .8;
      floatText(px, py - 8, 'start over!', '#ff9aa2', .9, -18); floatText(EGG.cx, EGG.cy - EGG.B * 1.35, pick(AWAKE_TICKLE), '#bfe0ff', .9, -12);
    }
    return true;
  }
  return false;
}
function awakeKO() {
  const a = AWAKE; a.ph = 'ko'; a.t = 0; a.snore = null;
  const dmg = capHP(S.layer % 10 === 0 ? .07 : .17, 28), v = chestReward() * 2;
  _funDeal(dmg); gainDust(v); S.stats.eggKOs = (S.stats.eggKOs || 0) + 1;
  flash(.4); shake(6); SFX.brk(); setTimeout(() => SFX.gold(), 120);
  // the dream bubble pops
  for (let i = 0; i < 36; i++) { const an = i / 36 * TAU; spawn({ type: 'ring', x: EGG.cx + Math.cos(an) * EGG.A * 1.15, y: EGG.cy + Math.sin(an) * EGG.B * 1.1, life: rand(.3, .6), max: .6, s: rand(2, 4), c: '#d8e8ff' }); }
  spawn({ type: 'ring', x: EGG.cx, y: EGG.cy, life: .6, max: .6, s: EGG.B * 1.9, c: '#ffffff' });
  glitter(EGG.cx, EGG.cy, 46, EGG.B * 1.15, ['#ffe9a0', '#ffffff', '#ffd34e', '#bfe0ff']);
  floatText(EGG.cx, EGG.cy - EGG.B * 1.35, pick(AWAKE_KO), '#ffd34e', 1, -12);
  floatText(EGG.cx, EGG.cy, '+' + fmt(v), '#ffd34e', 1.6, -30);
  showBanner('WIDE AWAKE!', `Dream bubble popped: ${fmt(dmg * D.dustMul)} damage and +${fmt(v)} dust`);
  const m = pickSpeaker(); if (m) setTimeout(() => say(m, pick(['GOOD MORNING, EGG!', 'Rise and SHINE!', 'Look who\'s up!', 'Best alarm clock ever: me.']), 3), 800);
}

/* =================== THE DODGY EGG =================== */
function startDodge() {
  DODGE = { t: 0, dur: 12, hits: 0, goal: 10, hop: 0, fromX: 0, toX: 0, x: 0, next: .4 };
  S.stats.dodges = (S.stats.dodges || 0) + 1;
  showBanner('THE EGG IS DODGING!', `It hops around the nest. Land ${DODGE.goal} hits in ${DODGE.dur}s. Each hit does x3!`);
  floatText(EGG.cx, EGG.cy - EGG.B - 10, pick(['Catch me if you can!', 'Float like a butterfly...', 'Too slow, monkey-boy!', 'Can\'t touch this!']), '#ff9af0', 1, -14);
}
function updateDodge(dt) {
  const d = DODGE; d.t += dt; d.next -= dt;
  const maxX = Math.max(6, Math.min(EGG.A * 1.15, GAME.W / 2 - EGG.A - 6));
  if (d.next <= 0 && d.t < d.dur) {
    d.fromX = d.x; let to = rand(-maxX, maxX); if (Math.abs(to - d.x) < maxX * .5) to = d.x > 0 ? -rand(maxX * .4, maxX) : rand(maxX * .4, maxX);
    d.toX = to; d.hop = 0; d.next = rand(.55, .9) * (d.t > 7 ? .8 : 1); SFX.tone(300, .08, 'triangle', .04, 1.5);
  }
  if (d.hop < 1) { d.hop = Math.min(1, d.hop + dt / .22); d.x = lerp(d.fromX, d.toX, easeOut(d.hop)); }
  if (d.t >= d.dur) {
    d.x = lerp(d.x, 0, Math.min(1, dt * 8));
    if (Math.abs(d.x) < .5) {
      const won = d.hits >= d.goal; DODGE = null; EGG.cx = eggCX();
      if (won) { const v = chestReward() * 1.2; gainDust(v); S.stats.dodgeWins = (S.stats.dodgeWins || 0) + 1; SFX.gold(); glitter(EGG.cx, EGG.cy, 30, EGG.B, ['#ffd34e', '#fff6b0', '#7dff8a']); floatText(EGG.cx, EGG.cy - EGG.B - 10, pick(['ok ok I\'m dizzy', 'Fine. You\'re fast.', '*pant pant*']), '#ffd34e', 1, -14); toast(`<b>You out-dodged the egg!</b>${d.hits} hits · +${fmt(v)} dust.`, 'egg'); }
      else { floatText(EGG.cx, EGG.cy - EGG.B - 10, pick(['HA! Too slow!', 'Butterfly: 1. You: 0.', 'Better luck next time!']), '#ff9af0', 1, -14); toast(`<b>The egg wins this round.</b>${d.hits}/${d.goal} hits. It\'ll try again later.`, 'egg'); }
      return;
    }
  }
  EGG.cx = eggCX() + Math.round(d.x);
  if (d.hop < 1) EGG.bob -= Math.round(Math.sin(d.hop * Math.PI) * 9);
}

/* =================== WEATHER =================== */
const WEATHERS = [
  { id: 'storm', name: 'Thunderstorm', icon: 'storm', layer: 8, dur: 35, desc: 'Lightning bolts strike the egg for big hits.', tint: ['#101830', .28] },
  { id: 'bananas', name: 'Banana Rain', icon: 'banana', layer: 12, dur: 25, desc: 'Bananas fall from the sky. Tap them for dust!' },
  { id: 'heat', name: 'Heat Wave', icon: 'fire', layer: 18, dur: 30, desc: 'The shell goes soft: taps and monkeys x1.5.', tint: ['#ff7a1c', .12], buff: { tap: 1.5, dps: 1.5 } },
  { id: 'blizzard', name: 'Blizzard', icon: 'snowflake', layer: 22, dur: 30, desc: 'The shell freezes brittle: taps x2. Cold monkeys hit 25% softer.', tint: ['#dff2ff', .2], buff: { tap: 2, dps: .75 } },
  { id: 'rainbow', name: 'Double Rainbow', icon: 'rainbow', layer: 26, dur: 30, desc: 'All dust x2 while it lasts.', buff: { dust: 2 } },
  { id: 'hail', name: 'Hailstorm', icon: 'snowflake', layer: 32, dur: 25, desc: 'Hailstones pelt the egg (and some unlucky monkeys).', tint: ['#30405a', .16] },
  { id: 'tornado', name: 'Tornado', icon: 'tornado', layer: 38, dur: 25, desc: 'Monkeys whirl around x1.6 faster, and it blows in a Golden Monkey.', buff: { dps: 1.6 } },
  { id: 'eclipse', name: 'Solar Eclipse', icon: 'eclipse', layer: 45, dur: 30, desc: 'Evil monkeys go wild in the dark; cute ones hide behind the egg.', tint: ['#05030c', .42] },
  { id: 'aurora', name: 'Aurora', icon: 'star', layer: 55, dur: 35, desc: 'Night only. Dust x1.5 and a very pretty sky.', buff: { dust: 1.5 }, night: true },
];
const WX_BY_ID = {}; WEATHERS.forEach(w => WX_BY_ID[w.id] = w);
const WX_LINES = {
  storm: ['I\'m not scared of thunder. YOU\'RE scared of thunder.', 'Lightning never strikes the same egg twice! ...it does?', 'My fur is SO frizzy right now.'],
  bananas: ['IT\'S RAINING BANANAS! HALLELUJAH!', 'Is this heaven? Is this banana heaven?', 'Mine! Mine! MINE!'],
  heat: ['I\'m melting! MELTING!', 'Who turned up the sun?!', 'The egg is basically an omelette now.'],
  blizzard: ['C-c-c-cold!', 'I can\'t feel my wings.', 'Do you want to build a snow-monkey?'],
  rainbow: ['Double rainbow! What does it MEAN?!', 'So pretty I could cry.', 'Is there gold at the end? GOLD?!'],
  hail: ['OW! The sky is throwing rocks!', 'Hail no!', 'Who\'s throwing ice cubes?!'],
  tornado: ['WHEEEEEE!', 'We\'re not in Kansas anymore!', 'I\'m gonna be sick. Weeee!'],
  eclipse: ['MWAHAHA! The darkness is OURS!', 'Who turned off the sun?!', 'I\'m scared of the dark. Hold my tail.'],
  aurora: ['The sky is doing a disco!', 'Ooooh. Aaaah.', 'Space lasers! Pretty space lasers!'],
};
function canWeather(w) { return S.maxLayer >= w.layer && (!w.night || BG.tod === 'night' || BG.tod === 'dusk'); }
function startWeather(id) {
  const w = id ? WX_BY_ID[id] : pick(WEATHERS.filter(canWeather)); if (!w) return;
  WEATHER = { id: w.id, w, t: 0, dur: w.dur, boltT: 2.5, spawnT: 0 };
  RAIN.length = 0; BANANAS.length = 0; HAIL.length = 0;
  S.stats.weathers = (S.stats.weathers || 0) + 1; S.seen['wx_' + w.id] = 1;
  let eff = Object.assign({}, w.buff || {});
  if (w.id === 'eclipse') { // evil monkeys power up by their share of the swarm's damage
    let ev = 0, tot = 0; MONKEYS.forEach((m, i) => { const v = (D.typeDps[i] || 0) * S.monkeys[i]; tot += v; if (m.align === 'evil') ev += v; });
    eff.dps = 1 + 1.5 * (tot ? ev / tot : 0);
  }
  addBuff(Object.assign({ id: 'wx', name: w.name, icon: w.icon, dur: w.dur }, eff));
  toast(`<b>${w.name}!</b>${w.desc}`, w.icon);
  if (w.id === 'tornado') setTimeout(() => { if (!GOLD) { spawnGold(); toast('<b>The tornado blew in a Golden Monkey!</b>Catch it!', 'goldm'); } }, 2500);
  const m = pickSpeaker(); if (m) setTimeout(() => say(m, pick(WX_LINES[w.id]), 3.4), 1200);
}
function updateWeather(dt) {
  const W = WEATHER; W.t += dt; const live = W.t < W.dur, low = lowFx();
  // falling stuff
  if (live && (W.id === 'storm' || W.id === 'hail' || W.id === 'blizzard')) {
    const n = W.id === 'blizzard' ? (low ? 2 : 5) : W.id === 'storm' ? (low ? 2 : 6) : (low ? 1 : 2);
    for (let k = 0; k < n; k++) if (Math.random() < .9) RAIN.push({ x: rand(-20, GAME.W + 10), y: rand(-10, 0), vx: W.id === 'blizzard' ? rand(10, 40) : rand(8, 18), vy: W.id === 'blizzard' ? rand(20, 45) : W.id === 'hail' ? rand(110, 150) : rand(180, 240), k: W.id });
  }
  for (let i = RAIN.length - 1; i >= 0; i--) {
    const r = RAIN[i]; r.x += r.vx * dt; r.y += r.vy * dt;
    if (r.k === 'hail') {
      if (eggHitAt(r.x, r.y)) { RAIN.splice(i, 1); const v = meteorDamage() * .08; dealDamage(v); burstShards(r.x, r.y, 2, ['#e8f4ff', '#ffffff'], 30); const uv = eggHitAt(r.x, r.y); if (uv) addCrack(uv[0], uv[1], 3); S.stats.hail = (S.stats.hail || 0) + 1; continue; }
      const m = SWARM.find(m => m.st === 'orbit' && !m.mini && Math.hypot(m.x - r.x, m.y - r.y) < 5);
      if (m && Math.random() < .3) { RAIN.splice(i, 1); m.dizzy = 1.5; floatText(m.x, m.y - 10, pick(['OW!', 'ouch!', '#@$%!']), '#ffd0e0', .8, -18); continue; }
    }
    if (r.y > BG.groundY + 4) { if (r.k !== 'blizzard' && !low && Math.random() < .3) spawn({ x: r.x, y: BG.groundY + 3, vx: rand(-10, 10), vy: -rand(10, 25), g: 120, life: .25, c: r.k === 'hail' ? '#ffffff' : '#9ab8ff' }); RAIN.splice(i, 1); }
  }
  if (RAIN.length > 400) RAIN.splice(0, RAIN.length - 400);
  // lightning hits the egg
  if (live && W.id === 'storm' && (W.boltT -= dt) <= 0) {
    W.boltT = rand(3, 5.5); const ty = EGG.cy + EGG.bob + rand(-.5, .3) * EGG.B, tx = EGG.cx + rand(-.5, .5) * EGG.A;
    lightning(tx + rand(-30, 30), 0, tx, ty, '#ffffff'); lightning(tx + rand(-30, 30), 0, tx, ty, '#bfe0ff');
    flash(.35); shake(4); SFX.boom(); const v = meteorDamage() * 1.6; dealDamage(v); boom(tx, ty, 9, 12);
    floatText(tx, ty - 10, 'ZAP! ' + fmt(v * D.dustMul, true), '#bfe0ff', 1.1, -26); const uv = eggHitAt(tx, ty); if (uv) addCrack(uv[0], uv[1], 16);
    S.stats.bolts = (S.stats.bolts || 0) + 1;
  }
  // banana rain: tap them before they hit the ground
  if (W.id === 'bananas') {
    if (live && (W.spawnT -= dt) <= 0) { W.spawnT = rand(.3, .6); BANANAS.push({ x: rand(10, GAME.W - 10), y: -8, vy: rand(22, 34), r: rand(0, TAU), sp: rand(-3, 3) }); }
    for (let i = BANANAS.length - 1; i >= 0; i--) { const b = BANANAS[i]; b.y += b.vy * dt; b.r += b.sp * dt; if (b.y > BG.groundY + 2) { burstShards(b.x, BG.groundY + 1, 3, ['#ffe04a', '#c89a20'], 25); BANANAS.splice(i, 1); } }
  }
  if (!live && !RAIN.length && !BANANAS.length) { WEATHER = null; }
}
function tapBanana(lx, ly) {
  for (let i = BANANAS.length - 1; i >= 0; i--) {
    const b = BANANAS[i]; if (Math.hypot(b.x - lx, b.y - ly) > 9) continue;
    BANANAS.splice(i, 1); const v = chestReward() * .05; gainDust(v); S.stats.bananas = (S.stats.bananas || 0) + 1;
    glitter(b.x, b.y, 8, 5, ['#ffe04a', '#ffffff', '#fff6b0']); SFX.tone(900 + Math.random() * 300, .06, 'square', .04);
    floatText(b.x, b.y - 6, '+' + fmt(v, true), '#ffe04a', .9, -26); return true;
  }
  return false;
}

/* =================== NAPPING MONKEYS =================== */
const NAP_LINES = ['Five more minutes...', 'zzz... banana... zzz', 'Mmmph. Is it Saturday?', 'Snrk... I\'m awake... zzz'];
const WAKE_LINES = ['I\'M UP! I\'M UP!', 'I wasn\'t sleeping! I was resting my eyes!', 'Who? What? EGG!', 'Back to work! (ugh)', 'Did I miss anything?'];
function startNap() {
  const c = SWARM.filter(m => m.st === 'orbit' && !m.mini && !m.ghost && !m.hero); if (!c.length) return;
  const m = pick(c); m.st = 'sleep'; m.napX = rand(-.42, .42); m.napT = 0; m.taps = 0; m.rot = 0;
  SLEEPER = { m, t: 0, need: 3 };
  addBuff({ id: 'nap', name: `${m.name} is napping on the egg`, icon: 'zzz', dur: 90, dps: .85 });
  say(m, pick(['*yaaawn* ...just a quick nap...', 'This egg is so warm and cozy...', 'Wake me when it cracks.']), 3);
}
function napPos(m) { return [EGG.cx + m.napX * EGG.A, EGG.cy + EGG.bob - EGG.B * Math.sqrt(Math.max(0, 1 - m.napX * m.napX)) * .98 - 2]; }
function updateNap(dt) {
  const s = SLEEPER; s.t += dt;
  if (!SWARM.includes(s.m) || s.m.st !== 'sleep') return endNap(false, true);
  const [x, y] = napPos(s.m); s.m.x = x; s.m.y = y; s.m.z = 1; s.m.flip = s.m.napX > 0 ? 1 : 0;
  s.m.rot = Math.sin(GAME.t * 1.5) * .06 + (s.m.napX > 0 ? .25 : -.25);
  if (Math.random() < dt * 1.2) spawn({ type: 'zz', x: x + 4, y: y - 8, vx: rand(4, 8), vy: -rand(8, 12), life: 1.6, max: 1.6, c: '#bfe0ff' });
  if (s.t > 75) endNap(false);
}
function tapNap(lx, ly) {
  const s = SLEEPER; if (!s) return false;
  if (Math.hypot(s.m.x - lx, s.m.y - ly) > 10) return false;
  s.m.taps++; EGG.sqv += .4; SFX.tone(400 + s.m.taps * 150, .06, 'triangle', .05);
  for (let i = 0; i < 4; i++) spawn({ x: s.m.x, y: s.m.y, vx: rand(-25, 25), vy: rand(-35, -10), g: 60, life: .6, c: '#ffffff' });
  if (s.m.taps >= s.need) endNap(true);
  else floatText(s.m.x, s.m.y - 12, pick(NAP_LINES), '#bfe0ff', .8, -14);
  return true;
}
function endNap(woken, silent) {
  const s = SLEEPER; SLEEPER = null; S.buffs = S.buffs.filter(b => b.id !== 'nap'); recalc(); markDirty();
  if (!s || silent || !SWARM.includes(s.m)) return;
  const m = s.m; m.st = 'ret'; m.tt = 0; m.fx = m.x; m.fy = m.y - 4; m.rot = 0; m.dizzy = 1.2;
  if (woken) { const v = chestReward() * .2; gainDust(v); S.stats.wakeups = (S.stats.wakeups || 0) + 1; say(m, pick(WAKE_LINES), 2.6); floatText(m.x, m.y - 14, '+' + fmt(v, true), '#ffd34e', 1, -24); glitter(m.x, m.y, 10, 6); }
  else say(m, pick(['*stretch* ...ok, I\'m back.', 'Best. Nap. Ever.', 'Did someone say snacks?']), 2.6);
}

/* =================== MONKEY CONVERSATIONS =================== */
// A says, B answers (lines alternate between two monkeys). Short pop-culture riffs, never lyrics.
const CONVOS = [
  ['I am Mojo Jojo!', 'No, you\'re Gary.', '...I am Mojo GARY!'],
  ['I\'ll be back.', 'You literally never leave the egg.'],
  ['Winter is coming.', 'It\'s July, Brenda.'],
  ['May the force be with you.', 'May the BONK be with you.'],
  ['Pickles... I am your father.', 'You\'re my cousin.', 'Pickles... I am your COUSIN.'],
  ['To infinity...', '...and beyond!', 'We can\'t go beyond. There\'s an egg in the way.'],
  ['Houston, we have a problem.', 'What problem?', 'The egg. It\'s still an egg.'],
  ['You shall not pass!', 'I just wanted to go around you.'],
  ['I\'m the king of the world!', 'You\'re standing on an egg, Kevin.'],
  ['Why so serious?', 'Because the egg won\'t CRACK!'],
  ['Just keep tapping, just keep tapping...', 'That\'s not how that goes.', 'It is now.'],
  ['I see dead pixels.', 'That\'s just the egg\'s texture.'],
  ['One does not simply crack an egg.', 'I literally do it all day.'],
  ['Is it a bird? Is it a plane?', 'It\'s us. Monkeys. With wings. Always.'],
  ['It\'s over 9000!', 'It\'s 12.', '...it\'s over NINE!'],
  ['Gotta crack \'em all!', 'There\'s only one egg.', 'Gotta crack IT all!'],
  ['This is fine.', 'The egg is literally on fire.', 'This. Is. FINE.'],
  ['Hasta la vista, eggy.', 'You said that to the last layer.', 'And look where IT is now.'],
  ['Elementary, my dear Kevin.', 'What is?', 'I don\'t know. It sounded smart.'],
  ['Help me, Obi-Wan Bonk-obi!', 'Who are you talking to?', 'The egg. It\'s my only hope.'],
  ['Wax on...', '...wax off?', '...BONK on.'],
  ['Are you not entertained?!', 'Honestly? Very.'],
  ['Show me the bananas!', 'SHOW ME THE BANANAS!'],
  ['I\'m gonna make it an offer it can\'t refuse.', 'It\'s an egg. It can\'t talk.', 'That\'s what makes it scary.'],
  ['Do you know the muffin man?', 'The one on Drury Lane?', 'He owes me nine bananas.'],
  ['What\'s in the egg?', 'Another egg.', '...that\'s horrifying.'],
  ['I think the egg likes me.', 'It has no face.', 'It has a face in my HEART.'],
  ['What\'s the plan, boss?', 'Hit egg.', 'And then?', 'Hit egg HARDER.'],
  ['Knock knock.', 'Who\'s there?', 'Interrupting monkey.', 'Interrupting mon—', 'BONK!'],
  ['How many monkeys does it take to crack an egg?', 'Depends on the egg.', 'This egg?', 'All of us. Forever.'],
  ['Gary, why are you wearing a cape?', 'Not all heroes wear capes.', 'But you ARE wearing one.', 'Exactly.'],
  ['Did you eat my banana?', 'Define "eat".', '#@$% you, Gary.'],
  ['If the egg is a chicken\'s house...', 'Don\'t.', '...are we home invaders?', 'I SAID DON\'T.'],
  ['Monkey see...', '...monkey BONK!'],
  ['Nobody expects the monkey inquisition!', 'I did. You told me five minutes ago.'],
  ['We\'re gonna need a bigger hammer.', 'We have a hammer?', 'We have a SPOON.'],
  ['Life is like a box of bananas.', 'You never know what you\'re gonna get?', 'No. It\'s just bananas.'],
  ['Is this the real egg?', 'Or just a fantasy egg?', 'Kevin, stop.'],
  ['Say hello to my little friend!', 'That\'s a Baby Chimp.', 'Hello, little friend!'],
  ['Hey, have you ever tried NOT hitting the egg?', 'Once. Worst four seconds of my life.'],
  ['I had a dream about the egg.', 'Was it cracked?', 'It was SCRAMBLED.', 'Beautiful.'],
  ['Who\'s a good monkey?', 'Me?', 'No.', '...me?', 'Still no.'],
  ['Remember when this egg was layer one?', 'Good times.', 'Simpler times.', 'Squishier times.'],
  ['I\'m not lazy, I\'m on energy-saving mode.', 'You\'ve been on it since Tuesday.'],
  ['Let\'s unionize!', 'We tried that. They paid us in bananas.', '...worth it.'],
];
function startConvo() {
  const c = SWARM.filter(m => !m.ghost && !m.mini && (m.st === 'orbit' || m.st === 'ret'));
  if (c.length < 2 || BUBBLES.length) return;
  const side = c.filter(m => Math.abs(m.x - EGG.cx) > EGG.A * 1.05), a = pick(side.length ? side : c);
  const b = pick(c.filter(m => m !== a));
  CONVO = { lines: pick(CONVOS), i: 0, t: 0, who: [a, b] };
}
function updateConvo(dt) {
  const c = CONVO; c.t -= dt; if (c.t > 0) return;
  if (c.i >= c.lines.length) { CONVO = null; S.stats.convos = (S.stats.convos || 0) + 1; return; }
  const m = c.who[c.i % 2]; if (!SWARM.includes(m) || m.st === 'gone' || m.st === 'toss') { CONVO = null; return; }
  const txt = c.lines[c.i], dur = clamp(1.6 + txt.length * .045, 2, 4.2);
  say(m, txt, dur); c.t = dur + .25; c.i++;
}

/* =================== FLY-BYS & MONKEY ANTICS =================== */
const FLY_KINDS = ['birds', 'birds', 'plane', 'balloon', 'ufo'];
/* lowest edge of the top HUD (dust box, buffs, layer bar, event bar) in game pixels, so fly-bys never hide behind it */
let HUD_B = 0, HUD_T = -1;
function hudBottom() {
  const now = performance.now(); if (now - HUD_T < 400) return HUD_B; HUD_T = now;
  const fx = GAME.fx && GAME.fx.getBoundingClientRect(); if (!fx || !GAME.scale) return HUD_B = GAME.H * .12;
  let b = 0; for (const id of ['hudL', 'layerBox', 'eventBar']) { const el = document.getElementById(id); if (!el || !el.offsetParent) continue; const r = el.getBoundingClientRect(); if (r.height) b = Math.max(b, r.bottom); }
  return HUD_B = Math.max(0, (b - fx.top) / GAME.scale);
}
const FLY_HALF = { birds: 5, plane: 5, balloon: 19, ufo: 7 }; // how far each sprite reaches above its y, incl. bobbing
function startFlyby() {
  const tod = BG.tod; let k = pick(FLY_KINDS);
  if (k === 'ufo' && tod !== 'night') k = 'birds'; if (k === 'birds' && tod === 'night') k = Math.random() < .5 ? 'ufo' : 'plane';
  const dir = Math.random() < .5 ? 1 : -1, lo = hudBottom() + FLY_HALF[k] + 4, y = rand(lo, Math.max(lo + 6, EGG.cy - EGG.B - 18));
  FLYBYS.push({ k, dir, x: dir > 0 ? -24 : GAME.W + 24, y, by: y, t: 0, sp: { birds: 26, plane: 34, balloon: 9, ufo: 40 }[k] * (GAME.W / 300 * .5 + .5), n: randi(3, 6), ph: rand(0, TAU), msg: pick(['GO MONKEYS!', 'CRACK IT!', 'EGG-CELLENT!', 'I ♥ BONK']) });
}
function updateFlybys(dt) {
  for (let i = FLYBYS.length - 1; i >= 0; i--) {
    const f = FLYBYS[i]; f.t += dt; f.x += f.dir * f.sp * dt;
    f.by = Math.max(f.by, hudBottom() + FLY_HALF[f.k] + 4); // buffs row can grow the HUD mid-flight
    f.y = f.by + (f.k === 'balloon' ? Math.sin(f.t * .8) * 4 : f.k === 'ufo' ? Math.sin(f.t * 3) * 3 : Math.sin(f.t * 2 + f.ph) * 2);
    if (f.k === 'ufo' && !f.paused && Math.abs(f.x - GAME.W / 2) < 30 && f.t > 1) { f.paused = 1; f.sp *= .15; setTimeout(() => { f.sp /= .15; }, 1800); }
    if (f.x < -40 || f.x > GAME.W + 40) FLYBYS.splice(i, 1);
  }
}
function tapFlyby(lx, ly) {
  for (const f of FLYBYS) {
    if (f.k !== 'ufo' && f.k !== 'balloon') continue;
    if (Math.abs(f.x - lx) > 10 || Math.abs(f.y - ly) > (f.k === 'balloon' ? 12 : 6)) continue;
    if (f.tapped) return true; f.tapped = 1;
    const v = chestReward() * (f.k === 'ufo' ? .5 : .25); gainDust(v); glitter(f.x, f.y, 14, 8);
    floatText(f.x, f.y - 10, '+' + fmt(v, true), '#7dff8a', 1, -24);
    if (f.k === 'ufo') { S.stats.ufos = (S.stats.ufos || 0) + 1; toast(`<b>Close encounter!</b>The aliens dropped some space dust: +${fmt(v)}.`, 'eye'); f.sp *= 3; }
    else { S.stats.balloons = (S.stats.balloons || 0) + 1; toast(`<b>Pop!</b>The balloon monkey tossed you +${fmt(v)} dust.`, 'gift'); }
    SFX.gold(); return true;
  }
  return false;
}
const TRICK_TXT = { flip: ['WHEEE!', 'Backflip!', 'Ta-da!', 'Did you see that?!'], snack: ['nom nom', '*munch*', 'snack break!'], hi5: ['HIGH FIVE!', 'Up top!', 'Teamwork!'], wave: ['Hi!', 'o/', 'Hey you!'] };
function startTrick() {
  const c = SWARM.filter(m => m.st === 'orbit' && !m.ghost && !m.mini && m.z > -.1 && !m.trick); if (!c.length) return;
  const m = pick(c), k = pick(['flip', 'flip', 'snack', 'wave', 'hi5']);
  if (k === 'hi5') {
    const o = c.find(o => o !== m && Math.hypot(o.x - m.x, o.y - m.y) < 40);
    if (o) { const x = (m.x + o.x) / 2, y = (m.y + o.y) / 2; glitter(x, y, 10, 5); spawn({ type: 'ring', x, y, life: .3, max: .3, s: 8, c: '#ffd34e' }); floatText(x, y - 10, pick(TRICK_TXT.hi5), '#ffd34e', .9, -20); SFX.tone(1100, .06, 'square', .04); S.stats.hi5 = (S.stats.hi5 || 0) + 1; return; }
  }
  m.trick = { k: k === 'hi5' ? 'flip' : k, t: 0 };
  if (k !== 'flip' && k !== 'hi5') floatText(m.x, m.y - 12, pick(TRICK_TXT[k]), '#ffffff', .75, -16);
}
function updateTricks(dt) {
  for (const m of SWARM) {
    const tr = m.trick; if (!tr) continue; tr.t += dt;
    if (m.st !== 'orbit') { m.trick = null; continue; }
    if (tr.k === 'flip') { m.rot = (m.flip ? -1 : 1) * TAU * easeOut(Math.min(1, tr.t / .7)); if (tr.t >= .7) { m.rot = 0; m.trick = null; if (Math.random() < .5) floatText(m.x, m.y - 12, pick(TRICK_TXT.flip), '#ffffff', .75, -16); } }
    else if (tr.t > 3) m.trick = null;
  }
}

/* =================== PRESTIGE: the egg regrows every layer, then POP =================== */
// layers shown from the deepest one you reached back out to layer 1, speeding up, ~3.2s in all
function startRegrow(top, yolks) {
  EGG.grow = .3;
  const n = Math.max(1, Math.min(top - 1, 48)), steps = [];
  for (let i = 0; i <= n; i++) steps.push(Math.max(1, Math.round(top - (top - 1) * i / n)));
  REGROW = { t: 0, T: 3.2, steps: [...new Set(steps)], i: -1, yolks, top };
  AWAKE = null; if (DODGE) { DODGE = null; EGG.cx = eggCX(); } if (SLEEPER) endNap(false, true); CONVO = null;
  WEAK.length = 0; showBanner('THE EGG REGROWS...', `${top - 1} layers of shell grow back in seconds`);
}
function updateRegrow(dt) {
  const R = REGROW; R.t += dt; const n = R.steps.length - 1, k = Math.min(1, R.t / R.T);
  // accelerate: early layers take longer, the last ones flash by
  const want = Math.min(n, Math.floor(n * Math.pow(k, .62)));
  while (R.i < want) {
    R.i++; const L = R.steps[R.i]; setupEggLayer(L);
    const th = EGG.ramps, cols = [th[0].hex[2], th[0].hex[3], th[1].hex[2], '#ffffff'];
    spawn({ type: 'ring', x: EGG.cx, y: EGG.cy + EGG.bob, life: .35, max: .35, s: EGG.B * (1.6 - .5 * (R.i / n)), c: th[0].hex[3] });
    // shell bits fly IN from all around and stick to the egg
    const m = lowFx() ? 6 : 14;
    for (let j = 0; j < m; j++) { const a = rand(0, TAU), d = rand(EGG.B * 1.4, EGG.B * 2.6), sp = rand(120, 220), sx = EGG.cx + Math.cos(a) * d, sy = EGG.cy + Math.sin(a) * d; spawn({ x: sx, y: sy, vx: -Math.cos(a) * sp, vy: -Math.sin(a) * sp, life: (d - EGG.B * .7) / sp, c: pick(cols), s: Math.random() < .4 ? 2 : 1 }); }
    SFX.tone(160 + R.i * (900 / Math.max(1, n)), .05, 'square', .035); EGG.sqv += .5; R.bump = .06;
  }
  // the egg grows from a small yolk back to full size, with a little bump per layer
  R.bump = Math.max(0, (R.bump || 0) - dt * .4); EGG.pop = 1; EGG.grow = .3 + .7 * Math.pow(k, .75) + R.bump;
  if (k > .5) shake(1 + k * 2);
  if (R.t >= R.T) finishRegrow();
}
function finishRegrow() {
  const R = REGROW; REGROW = null;
  setupEggLayer(1); EGG.grow = 1; EGG.pop = 0; rebuildSwarm(true);
  flash(1); shake(12); SFX.brk(); setTimeout(() => SFX.ach(), 150);
  const gold = ['#ffd34e', '#fff6b0', '#ffffff', '#ff9f1c'], rainbow = ['#ff5a5a', '#ffa03a', '#ffe04a', '#6ee06e', '#4ab0ff', '#c77dff', '#ffffff'];
  glitter(EGG.cx, EGG.cy, lowFx() ? 50 : 120, EGG.B * 1.8, gold);
  for (let i = 0; i < 4; i++) setTimeout(() => spawn({ type: 'ring', x: EGG.cx, y: EGG.cy, life: .7, max: .7, s: EGG.B * (1.6 + i * .7), c: i % 2 ? '#ffffff' : '#ffd34e' }), i * 110);
  for (let i = 0; i < 6; i++) setTimeout(() => glitter(EGG.cx + rand(-1, 1) * EGG.A, EGG.cy + rand(-1, 1) * EGG.B, 14, 10, rainbow), 60 + i * 90);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; spawn({ type: 'beam', x: EGG.cx, y: EGG.cy, dx: Math.cos(a), dy: Math.sin(a), len: EGG.B * 1.9, s: 1, life: .45, max: .45, c: i % 2 ? '#fff6b0' : '#ffffff' }); }
  // confetti rain and lingering shine
  for (let i = 0; i < (lowFx() ? 40 : 110); i++) spawn({ type: 'sq', x: rand(0, GAME.W), y: rand(-60, -4), vx: rand(-20, 20), vy: rand(20, 70), g: 30, life: rand(2.5, 4.5), c: pick(rainbow), s: Math.random() < .5 ? 2 : 1 });
  for (let i = 0; i < (lowFx() ? 12 : 30); i++) setTimeout(() => spawn({ type: 'spark', x: EGG.cx + rand(-1.2, 1.2) * EGG.A, y: EGG.cy + rand(-1.1, 1.1) * EGG.B, life: rand(.8, 1.4), max: 1.4, c: pick(gold) }), rand(100, 1800));
  showBanner('A NEW EGG IS LAID!', `+${R.yolks} Yolks · prestige level ${S.prestigeLevel} (+${fmt(S.prestigeLevel * BAL.yolkPct * 100)}% to everything)`);
  setTimeout(() => { const m = pickSpeaker(); if (m) say(m, pick(['WE\'RE BACK, BABY!', 'New egg, who dis?', 'Again?! ...YES! AGAIN!', 'Fresh shell smell. I love it.', 'Round two. FIGHT!']), 3.2); }, 1600);
  checkAchs(); save(); markDirty(true);
}

/* =================== main tick, input, drawing =================== */
function funUpdate(dt) {
  if (FUN.prest !== S.prestiges) { FUN.prest = S.prestiges; if (DODGE) { DODGE = null; EGG.cx = eggCX(); } AWAKE = null; if (SLEEPER) endNap(false, true); CONVO = null; }
  if (REGROW) { updateRegrow(dt); return; }
  const idle = menuOpen() || document.hidden;
  if (AWAKE) updateAwake(dt);
  if (DODGE) updateDodge(dt);
  if (WEATHER) updateWeather(dt);
  if (SLEEPER) updateNap(dt);
  if (CONVO) updateConvo(dt);
  updateFlybys(dt); updateTricks(dt);
  if (idle) return;
  // egg events: the egg wakes up and fights, or dodges your taps
  if ((FUN.evT -= dt) <= 0) {
    FUN.evT = rand(240, 420);
    if (!busyEgg() && !SLEEPER && S.maxLayer >= 12 && !CHEST) { if (S.maxLayer >= 20 && Math.random() < .55) startAwake(); else startDodge(); }
  }
  if ((FUN.wxT -= dt) <= 0) { FUN.wxT = rand(240, 480); if (!WEATHER && S.maxLayer >= 8) startWeather(); }
  if ((FUN.napT -= dt) <= 0) { FUN.napT = rand(100, 220); if (!SLEEPER && !busyEgg() && S.maxLayer >= 10 && SWARM.filter(m => !m.mini).length >= 2) startNap(); }
  if ((FUN.chatT -= dt) <= 0) { FUN.chatT = rand(28, 55); if (!CONVO && !BUBBLES.length && !AWAKE) startConvo(); }
  if ((FUN.flyT -= dt) <= 0) { FUN.flyT = rand(18, 40); if (FLYBYS.length < 2) startFlyby(); }
  if ((FUN.trickT -= dt) <= 0) { FUN.trickT = rand(7, 14); startTrick(); }
}
function funTap(lx, ly) {
  if (REGROW) return true;
  if (tapBanana(lx, ly)) return true;
  if (tapNap(lx, ly)) return true;
  if (tapAwake(lx, ly)) return true;
  if (tapFlyby(lx, ly)) return true;
  if (DODGE && !eggHitLoose(lx, ly) && Math.abs(lx - eggCX()) < EGG.A * 2.4 && ly > EGG.cy - EGG.B * 1.3 && ly < BG.groundY) {
    floatText(lx, ly - 6, 'MISS!', '#ff9af0', .9, -22); if (Math.random() < .3) floatText(EGG.cx, EGG.cy - EGG.B - 10, pick(['Nope!', 'Too slow!', 'Missed me!', 'Whoosh!']), '#ff9af0', .8, -14); return true;
  }
  return false;
}
function drawFunBack(x, t) {
  const W = WEATHER;
  if (W && W.id === 'rainbow') { const k = Math.min(1, W.t / 2, (W.dur - W.t) / 2); if (k > 0) { x.globalAlpha = .55 * k; const cols = ['#ff5a5a', '#ffa03a', '#ffe04a', '#6ee06e', '#4ab0ff', '#9a6aff'], cx = eggCX(), cy = BG.groundY, R = Math.min(GAME.W * .62, GAME.H * .6); cols.forEach((c, j) => { x.strokeStyle = c; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, R - j * 2, Math.PI, TAU); x.stroke(); }); x.globalAlpha = 1; } }
  if (W && W.id === 'aurora') { const k = Math.min(1, W.t / 3, (W.dur - W.t) / 3); for (let j = 0; j < 3; j++) { x.globalAlpha = .22 * k; x.fillStyle = ['#7dff8a', '#6ff3ff', '#c77dff'][j]; for (let X = 0; X < GAME.W; X += 2) { const Y = GAME.H * (.12 + j * .05) + Math.sin(X * .05 + t * .8 + j) * 6 + Math.sin(X * .013 + t * .3) * 8; x.fillRect(X, Y, 2, 10 + Math.sin(X * .1 + t) * 4); } } x.globalAlpha = 1; }
  if (W && W.id === 'eclipse') { const k = Math.min(1, W.t / 3, (W.dur - W.t) / 3); x.globalAlpha = k; const cx = celestial.x || GAME.W * .78, cy = celestial.y || GAME.H * .12, r = Math.max(7, (celestial.r || 6) + 1); x.fillStyle = '#ffd34e'; fillCirc(x, cx, cy, r + 3); x.fillStyle = '#fff6b0'; fillCirc(x, cx, cy, r + 1); x.fillStyle = '#05030c'; fillCirc(x, cx + 1, cy, r); x.globalAlpha = 1; }
  if (W && W.id === 'tornado') { const k = Math.min(1, W.t / 2, (W.dur - W.t) / 2), side = W.side || (W.side = Math.random() < .5 ? -1 : 1), bx = eggCX() + side * Math.min(GAME.W * .4, EGG.A * 2.6); x.globalAlpha = .7 * k; for (let y = 0; y < BG.groundY - 4; y += 3) { const w = 3 + (BG.groundY - y) * .12, off = Math.sin(y * .15 + t * 9) * 4 + Math.sin(t * 2) * 6 * (1 - y / BG.groundY); x.fillStyle = (y >> 2) % 2 ? '#8a8aa0' : '#b4b4c8'; x.fillRect(Math.round(bx + off - w / 2), y, Math.round(w), 3); } x.globalAlpha = 1; }
  for (const f of FLYBYS) drawFlyby(x, f, t);
}
function drawFlyby(x, f, t) {
  const X = Math.round(f.x), Y = Math.round(f.y), d = f.dir;
  if (f.k === 'birds') { x.fillStyle = BG.tod === 'day' ? '#3a3050' : '#c8c8e0'; for (let j = 0; j < f.n; j++) { const bx = X - d * j * 7, by = Y + (j % 2) * 4 + Math.abs(j - f.n / 2) * 2, w = Math.sin(t * 10 + j) > 0 ? 1 : 0; x.fillRect(bx - 2, by - w, 2, 1); x.fillRect(bx + 1, by - w, 2, 1); x.fillRect(bx, by, 1, 1); } }
  if (f.k === 'plane') { x.fillStyle = '#ffffff'; x.fillRect(X - 4, Y, 9, 1); x.fillRect(X - d * 2, Y - 2, 3, 2); x.fillStyle = '#c8d0e0'; x.fillRect(X - d * 3, Y + 1, 5, 1); x.globalAlpha = .4; x.fillStyle = '#ffffff'; for (let j = 1; j < 8; j++) x.fillRect(X - d * (6 + j * 4), Y + Math.round(Math.sin(t * 2 + j) * .6), 2, 1); x.globalAlpha = 1; }
  if (f.k === 'balloon') {
    if (f.tapped) return; x.fillStyle = '#ff5a6e'; fillCirc(x, X, Y - 8, 6); x.fillStyle = '#ffd34e'; x.fillRect(X - 1, Y - 14, 2, 12); x.fillStyle = '#ff9aa2'; x.fillRect(X - 3, Y - 12, 1, 3);
    x.fillStyle = '#5a3a1a'; x.fillRect(X - 1, Y - 2, 1, 4); x.fillRect(X + 1, Y - 2, 1, 4); x.fillStyle = '#8a5a2a'; x.fillRect(X - 2, Y + 2, 5, 3); x.fillStyle = '#c87a3a'; x.fillRect(X - 1, Y + 1, 3, 1);
    const bx = d > 0 ? X - 26 : X + 4; x.fillStyle = '#5a3a1a'; x.fillRect(d > 0 ? bx + 22 : bx - 1, Y + 3, 4, 1); for (let j = 0; j < 22; j++) { x.fillStyle = ['#ffd34e', '#ff5a6e', '#6ff3ff', '#7dff8a'][j >> 2 & 3]; x.fillRect(bx + j, Y + 2 + Math.round(Math.sin(t * 6 + j * .5)), 1, 3); }
  }
  if (f.k === 'ufo') { const g = .5 + .5 * Math.sin(t * 8); x.fillStyle = '#9aa4b8'; x.fillRect(X - 6, Y, 13, 2); x.fillStyle = '#6ff3ff'; x.fillRect(X - 2, Y - 3, 5, 3); x.fillStyle = g > .5 ? '#ffd34e' : '#ff5a6e'; x.fillRect(X - 5, Y + 2, 1, 1); x.fillRect(X, Y + 2, 1, 1); x.fillRect(X + 5, Y + 2, 1, 1); if (f.paused && !f.tapped) { x.globalAlpha = .18; x.fillStyle = '#7dff8a'; x.beginPath(); x.moveTo(X - 3, Y + 2); x.lineTo(X + 4, Y + 2); x.lineTo(X + 12, BG.groundY); x.lineTo(X - 11, BG.groundY); x.fill(); x.globalAlpha = 1; } }
}
// ---- sleepy-egg drawing: everything in whole pixels so it reads clearly ----
const FACE_INK = '#2a1838';
function pxEllipse(x, cx, cy, rx, ry, col) { x.fillStyle = col; for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) * (dy / ry)))); if (w > 0 || Math.abs(dy) < ry) x.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1); } }
function pxPoly(x, pts, colFn) {
  const ys = pts.map(p => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y <= y1; y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y + .5 && by > y + .5) || (by <= y + .5 && ay > y + .5)) xs.push(ax + (y + .5 - ay) / (by - ay) * (bx - ax)); }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let X = Math.round(xs[i]); X < Math.round(xs[i + 1]); X++) { const c = colFn(X, y, y0, y1); if (c) { x.fillStyle = c; x.fillRect(X, y, 1, 1); } }
  }
}
function drawZ(x, X, Y, s, col) { X = Math.round(X); Y = Math.round(Y); s = Math.max(3, Math.round(s)); for (const [c, o] of [[FACE_INK, 1], [col, 0]]) { x.fillStyle = c; x.fillRect(X - o, Y - o, s + 2 * o, 1 + 2 * o); x.fillRect(X - o, Y + s - 1 - o, s + 2 * o, 1 + 2 * o); for (let i = 0; i < s; i++) x.fillRect(X + s - 1 - i - o, Y + i - o, 1 + 2 * o, 1 + 2 * o); } }
function drawNightcap(x, t, fade) {
  const A = EGG.A, B = EGG.B, cx = EGG.cx, cy = EGG.cy + EGG.bob, sway = Math.sin(t * 1.4) * .05;
  const P = (u, v) => [cx + u * A, cy + v * B];
  const pts = [P(-.7, -.6), P(-.5, -.86), P(-.14, -1.04), P(.28, -1.08), P(.62, -1.0), P(.9 + sway, -.84), P(1.08 + sway, -.6), P(1.0 + sway, -.56), P(.86 + sway, -.7), P(.66, -.76), P(.7, -.6)];
  const base = cy - B * .6, stripe = Math.max(3, Math.round(A * .12));
  x.globalAlpha = fade;
  pxPoly(x, pts, (X, Y) => {
    if (Y >= base - Math.max(2, Math.round(B * .07)) && Math.abs(X - cx) <= A * .74) return null; // brim drawn separately
    return Math.floor((X - Y * .6) / stripe) % 2 ? '#5a6ae0' : '#8ea0ff';
  });
  // fluffy brim following the crown
  const bw = Math.round(A * .74), bh = Math.max(3, Math.round(B * .09));
  for (let i = -bw; i <= bw; i++) { const u = i / A, h = bh + (Math.sin(i * 1.3) > .4 ? 1 : 0), y = Math.round(base - h + Math.abs(u) * B * .06); x.fillStyle = FACE_INK; x.fillRect(cx + i, y - 1, 1, h + 2); }
  for (let i = -bw + 1; i < bw; i++) { const u = i / A, h = bh + (Math.sin(i * 1.3) > .4 ? 1 : 0), y = Math.round(base - h + Math.abs(u) * B * .06); x.fillStyle = (i + Math.round(t * 2)) % 5 ? '#ffffff' : '#dfe6ff'; x.fillRect(cx + i, y, 1, h); }
  const [px, py] = P(1.05 + sway, -.55), pr = Math.max(3, Math.round(A * .1));
  x.fillStyle = FACE_INK; fillCirc(x, px, py, pr + 1); x.fillStyle = '#ffffff'; fillCirc(x, px, py, pr); x.fillStyle = '#dfe6ff'; fillCirc(x, px + 1, py + 1, Math.max(1, pr - 2));
  x.globalAlpha = 1;
}
function drawSleepyEye(x, ex, ey, rx, ry, close, look, ko, t, side, lid) {
  ex = Math.round(ex); ey = Math.round(ey);
  if (ko) { // dizzy swirl
    pxEllipse(x, ex, ey, rx + 1, ry + 1, FACE_INK); pxEllipse(x, ex, ey, rx, ry, '#ffffff'); x.fillStyle = FACE_INK;
    for (let k = 0; k < 40; k++) { const an = k * .5 + t * 8 * side, r = k / 40 * Math.min(rx, ry) * .95; x.fillRect(Math.round(ex + Math.cos(an) * r * rx / Math.min(rx, ry)), Math.round(ey + Math.sin(an) * r), 1, 1); }
    return;
  }
  const lidY = ey - ry + 2 * ry * close; // everything above the lid line is eyelid
  for (let dy = -Math.ceil(ry) - 1; dy <= Math.ceil(ry) + 1; dy++) for (let dx = -Math.ceil(rx) - 1; dx <= Math.ceil(rx) + 1; dx++) {
    const e = (dx / (rx + .5)) ** 2 + (dy / (ry + .5)) ** 2, X = ex + dx, Y = ey + dy;
    if (e > 1.28) continue;
    const sag = (1 - (dx / rx) ** 2) * ry * .22, lineY = lidY + sag;
    let c;
    if (e > 1) c = FACE_INK; // outline
    else if (Y < lineY - .5) c = lid;
    else if (Y < lineY + .9) c = FACE_INK; // lid edge
    else {
      c = '#ffffff';
      const ix = ex + look[0] * rx * .3, iy = ey + ry * .25 + look[1] * ry * .2, ir = ry * .78;
      const d = Math.hypot(X - ix, Y - iy);
      if (d <= ir) c = d <= ir * .55 ? '#120a20' : '#4a3a7a';
      if (Math.round(X - (ix - ir * .35)) === 0 && Math.round(Y - (iy - ir * .35)) === 0) c = '#ffffff';
    }
    x.fillStyle = c; x.fillRect(X, Y, 1, 1);
  }
  // sleepy lashes at the outer corner and soft bags underneath
  x.fillStyle = FACE_INK; const ly = Math.round(lidY + 1), ox = ex + side * Math.round(rx);
  x.fillRect(ox, ly, side, 1); x.fillRect(ox + side, ly + 1, side, 1);
  x.globalAlpha = .35; x.fillStyle = FACE_INK; for (let dx = -Math.round(rx * .55); dx <= Math.round(rx * .55); dx++) x.fillRect(ex + dx, ey + Math.round(ry) + 2 + (Math.abs(dx) > rx * .35 ? -1 : 0), 1, 1); x.globalAlpha = 1;
}
function drawAwakeFace(x, t) {
  const a = AWAKE, A = EGG.A, B = EGG.B, cx = EGG.cx, cy = EGG.cy + EGG.bob, lid = EGG.ramps ? EGG.ramps[0].hex[3] : '#d0c0a0';
  const rx = Math.max(4, A * .14), ry = Math.max(3, A * .11), ey = cy - B * .1, dx = A * .32;
  const yawnK = a.yawn > 0 ? Math.sin(Math.min(1, a.yawn / 1.6) * Math.PI) : 0;
  let close = .55;
  if (a.ph === 'wake') close = a.t < .9 ? 1 : 1 - .45 * Math.min(1, (a.t - .9) / .5);
  if (a.ph === 'sleep') close = .55 + .45 * Math.min(1, a.t / .8);
  if (a.ph === 'fight') { if (a.doze > 0) close = 1; else if (a.blink > 0) close = Math.max(close, Math.sin(Math.min(1, (.5 - a.blink) / .5) * Math.PI)); if (yawnK > .3) close = 1; }
  const look = FUN.look && GAME.t - FUN.look[2] < 2 ? [clamp((FUN.look[0] - cx) / (A * .8), -1, 1), clamp((FUN.look[1] - ey) / (B * .8), -1, 1)] : [Math.sin(t * .7) * .4, .3];
  const ko = a.ph === 'ko';
  // rosy cheeks
  x.globalAlpha = .45; for (const s of [-1, 1]) pxEllipse(x, cx + s * (dx + rx * .45), ey + ry + B * .07, Math.max(2, rx * .6), Math.max(1.5, ry * .45), '#ff7aa0'); x.globalAlpha = 1;
  for (const s of [-1, 1]) drawSleepyEye(x, cx + s * dx, ey, rx, ry, close, look, ko, t, s, lid);
  // happy tear while yawning
  if (yawnK > .5) { x.fillStyle = '#8fd8ff'; x.fillRect(Math.round(cx + dx + rx), Math.round(ey + ry * .4), 1, 2); }
  // mouth
  const my = Math.round(cy + B * .2), mx = Math.round(cx);
  if (ko) { pxEllipse(x, mx, my + 1, Math.max(3, A * .07) + 1, Math.max(3, A * .08) + 1, FACE_INK); pxEllipse(x, mx, my + 1, Math.max(3, A * .07), Math.max(3, A * .08), '#5a1830'); pxEllipse(x, mx + 2, my + Math.max(3, A * .08) + 1, 2, 2, '#ff7aa0'); }
  else if (yawnK > .05) { const yr = Math.max(2, A * .1 * yawnK), yh = Math.max(2, A * .13 * yawnK); pxEllipse(x, mx, my + yh * .3, yr + 1, yh + 1, FACE_INK); pxEllipse(x, mx, my + yh * .3, yr, yh, '#5a1830'); pxEllipse(x, mx, my + yh * .8, yr * .7, yh * .35, '#ff7aa0'); }
  else { x.fillStyle = FACE_INK; const w = Math.max(2, Math.round(A * .06)); for (let i = -w; i <= w; i++) x.fillRect(mx + i, my + (Math.abs(i) === w ? -1 : 0), 1, 1); }
  // snot bubble while it's still asleep
  if (a.ph === 'wake' || a.ph === 'sleep') {
    const k = a.ph === 'wake' ? (a.t < .85 ? 1 : 0) : Math.min(1, a.t / 1.2), br = (2 + Math.sin(t * 3) * 1.2 + 2) * k * Math.max(1, A / 60);
    if (br > .5) { const bx = mx + Math.round(A * .1), by = my - 2; x.globalAlpha = .55; pxEllipse(x, bx, by, br, br, '#cfeaff'); x.globalAlpha = 1; x.fillStyle = '#ffffff'; ringCirc(x, bx, by, br); x.fillRect(Math.round(bx - br * .4), Math.round(by - br * .4), 1, 1); }
    if (a.ph === 'wake' && a.t > .85 && a.t < .9 + 1 / 60 && !a.popped) { a.popped = 1; SFX.tone(1200, .05, 'square', .04); for (let i = 0; i < 6; i++) spawn({ x: mx + A * .1, y: my - 2, vx: rand(-30, 30), vy: rand(-30, 10), g: 80, life: .4, c: '#cfeaff' }); }
  }
  // Z's drift up while it sleeps or dozes
  if ((a.ph !== 'fight' || a.doze > 0) && !ko && Math.random() < .06) spawn({ type: 'zz', x: cx + A * .55, y: cy - B * .7, vx: rand(4, 9), vy: -rand(8, 13), life: 1.6, max: 1.6, c: '#ffffff' });
  // KO: little stars circle the nightcap
  if (ko) for (let i = 0; i < 3; i++) { const an = t * 4 + i * TAU / 3, sx = Math.round(cx + Math.cos(an) * A * .55), sy = Math.round(cy - B * .78 + Math.sin(an) * B * .1); x.fillStyle = FACE_INK; x.fillRect(sx - 2, sy - 1, 5, 3); x.fillRect(sx - 1, sy - 2, 3, 5); x.fillStyle = '#ffe04a'; x.fillRect(sx - 1, sy, 3, 1); x.fillRect(sx, sy - 1, 1, 3); }
}
function drawDreamBubble(x, t, a) {
  const A = EGG.A, B = EGG.B, cx = EGG.cx, cy = EGG.cy + EGG.bob, br = 1 + Math.sin(t * 2.2) * .02, rx = A * 1.2 * br, ry = B * 1.13 * br, dim = a.doze > 0 ? 1.4 : 1;
  x.globalAlpha = .1 * dim; pxEllipse(x, cx, cy, rx, ry, '#c8d8ff'); x.globalAlpha = 1;
  x.globalAlpha = .55 * dim; x.strokeStyle = '#e8f0ff'; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.stroke(); x.globalAlpha = 1;
  x.globalAlpha = .7; x.strokeStyle = '#ffffff'; x.beginPath(); x.ellipse(cx, cy, rx - 3, ry - 3, 0, Math.PI * 1.08, Math.PI * 1.38); x.stroke(); x.globalAlpha = 1;
  for (const [u, v, ph] of a.stars) { const k = .5 + .5 * Math.sin(t * 3 + ph); if (k < .35 || Math.abs(u) < .9 && Math.abs(v) < .9 && (u * u + v * v) < .85) continue; x.globalAlpha = k * .9; x.fillStyle = '#ffffff'; const X = Math.round(cx + u * rx * .95), Y = Math.round(cy + v * ry * .95); x.fillRect(X, Y - 1, 1, 3); x.fillRect(X - 1, Y, 3, 1); } x.globalAlpha = 1;
}
function drawAwakeSpots(x, t, a) {
  a.pts.forEach((p, i) => {
    if (i < a.idx) return;
    const [px, py] = awakePos(p), r = Math.max(5, Math.round(EGG.A * .14)), next = i === a.idx, dz = a.doze > 0;
    const glow = dz ? .25 : next ? .9 + .1 * Math.sin(t * 9) : .7;
    x.globalAlpha = glow;
    if (next && !dz) { x.globalAlpha = .3; x.fillStyle = '#fff3b0'; fillCirc(x, px, py, r + 3 + Math.sin(t * 9)); x.globalAlpha = glow; }
    x.fillStyle = FACE_INK; fillCirc(x, px, py, r + 1);
    x.fillStyle = dz ? '#5a5a7a' : next ? '#ffd34e' : '#c8a040'; fillCirc(x, px, py, r);
    x.fillStyle = dz ? '#3a3a50' : next ? '#fff3b0' : '#e8d080'; fillCirc(x, px - 1, py - 1, r - 2);
    x.globalAlpha = 1;
  });
}
function drawFunEgg(x, t) {
  const a = AWAKE;
  if (a) {
    if (a.ph === 'fight') drawDreamBubble(x, t, a);
    drawAwakeFace(x, t);
    drawNightcap(x, t, a.ph === 'ko' ? Math.max(0, 1 - Math.max(0, a.t - 2) / .8) : a.ph === 'sleep' ? 1 : 1);
    if (a.ph === 'fight') drawAwakeSpots(x, t, a);
    if (a.snore) { const s = a.snore, k = Math.min(1, s.t); drawZ(x, s.x - 3, s.y - 3, 4 + k * 4, '#ffffff'); }
    if (a.ph === 'fight') { // sleep meter: the moon fills toward sleep
      const w = Math.round(EGG.A * 1.6), bx = EGG.cx - w / 2, by = Math.round(EGG.cy + EGG.bob + EGG.B + 5), k = Math.max(0, a.left / a.max);
      x.fillStyle = FACE_INK; x.fillRect(bx - 1, by - 1, w + 2, 5); x.fillStyle = '#2a2450'; x.fillRect(bx, by, w, 3); x.fillStyle = k < .3 ? '#ff9aa2' : '#ffd34e'; x.fillRect(bx, by, Math.round(w * k), 3);
      for (let i = 0; i < a.pts.length; i++) { x.fillStyle = i < a.idx ? '#ffd34e' : '#4a4a6a'; x.fillRect(Math.round(EGG.cx - a.pts.length * 3 + i * 6), by + 5, 4, 2); }
    }
  }
  if (DODGE) { // smug face while it hops
    const ew = Math.max(5, Math.round(EGG.A * .2)) | 1, eh = Math.max(3, Math.round(EGG.A * .09)), ey = Math.round(EGG.cy + EGG.bob - EGG.B * .16), dx = Math.round(EGG.A * .3);
    for (const s of [-1, 1]) { const ex = EGG.cx + s * dx, hw = ew >> 1; x.fillStyle = FACE_INK; x.fillRect(ex - hw - 1, ey - 1, ew + 2, eh + 2); x.fillStyle = '#ffffff'; x.fillRect(ex - hw, ey, ew, eh); x.fillStyle = FACE_INK; x.fillRect(ex - 1 + s, ey + eh - 2, 2, 2); }
    const mx = EGG.cx, my = ey + eh + 4, mw = Math.max(4, Math.round(EGG.A * .2)); x.fillStyle = FACE_INK; x.fillRect(mx - mw, my + 2, mw * 2 + 1, 2); x.fillRect(mx - mw - 2, my, 2, 2); x.fillRect(mx + mw + 1, my, 2, 2);
    const d = DODGE, w = Math.round(EGG.A * 1.6), bx = eggCX() - w / 2, by = Math.round(BG.groundY + 6); x.fillStyle = '#120a20'; x.fillRect(bx - 1, by - 1, w + 2, 4); x.fillStyle = '#ff9af0'; x.fillRect(bx, by, Math.round(w * Math.min(1, d.hits / d.goal)), 2);
  }
}
function drawFunFront(x, t) {
  const W = WEATHER;
  // napping monkey's nightcap
  if (SLEEPER) { const m = SLEEPER.m, X = Math.round(m.x), Y = Math.round(m.y - 9); x.fillStyle = '#4a6aff'; x.fillRect(X - 3, Y, 7, 2); x.fillRect(X - 2, Y - 2, 5, 2); x.fillRect(X - 1 + (m.flip ? -2 : 2), Y - 3, 2, 2); x.fillStyle = '#ffffff'; x.fillRect(X + (m.flip ? -4 : 4), Y - 4, 2, 2); x.fillRect(X - 3, Y + 1, 7, 1); }
  // snack bananas
  for (const m of SWARM) if (m.trick && m.trick.k === 'snack') { const X = Math.round(m.x + (m.flip ? -5 : 5)), Y = Math.round(m.y + 1); x.fillStyle = '#ffe04a'; x.fillRect(X, Y, 1, 3); x.fillRect(X + (m.flip ? -1 : 1), Y + 2, 1, 1); }
  for (const m of SWARM) if (m.trick && m.trick.k === 'wave') { const X = Math.round(m.x + (m.flip ? -6 : 6)), Y = Math.round(m.y - 4 + Math.sin(t * 14) * 1.5); x.fillStyle = MONKEYS[m.t] ? MONKEYS[m.t].pal.f : '#ffd0b0'; x.fillRect(X, Y, 2, 2); }
  if (!W) return;
  for (const r of RAIN) {
    if (r.k === 'storm') { x.fillStyle = 'rgba(215,230,255,.85)'; x.fillRect(Math.round(r.x), Math.round(r.y), 1, 5); }
    else if (r.k === 'blizzard') { x.fillStyle = '#ffffff'; x.fillRect(Math.round(r.x), Math.round(r.y), 1, 1); }
    else { x.fillStyle = '#e8f4ff'; x.fillRect(Math.round(r.x), Math.round(r.y), 2, 2); }
  }
  for (const b of BANANAS) { const X = Math.round(b.x), Y = Math.round(b.y), s = Math.cos(b.r) > 0 ? 1 : -1; x.fillStyle = '#120a20'; x.fillRect(X - 3, Y - 2, 7, 5); x.fillStyle = '#ffe04a'; x.fillRect(X - 2, Y - 1 + (s > 0 ? 0 : 1), 5, 2); x.fillRect(X - 2 * s, Y - 1, 1, 1); x.fillStyle = '#8a5a2a'; x.fillRect(X + 2 * s, Y - 2 + (s > 0 ? 1 : 0), 1, 1); }
  if (W.w.tint) { const k = Math.min(1, W.t / 2, Math.max(0, W.dur - W.t) / 2); if (k > 0) { x.globalAlpha = W.w.tint[1] * k; x.fillStyle = W.w.tint[0]; x.fillRect(0, 0, GAME.W, GAME.H); x.globalAlpha = 1; } }
  if (W.id === 'heat' && !lowFx()) { x.globalAlpha = .12; x.fillStyle = '#fff0c0'; for (let k = 0; k < 6; k++) { const y = (t * 20 + k * 37) % GAME.H; x.fillRect(0, Math.round(GAME.H - y), GAME.W, 1); } x.globalAlpha = 1; }
  if (W.id === 'eclipse') { const k = Math.min(1, W.t / 3, Math.max(0, W.dur - W.t) / 3); x.globalAlpha = .28 * k; x.fillStyle = '#ff2a4a'; for (const m of SWARM) if (!m.mini && MONKEYS[m.t] && MONKEYS[m.t].align === 'evil' && m.z >= 0) { x.fillRect(Math.round(m.x) - 3, Math.round(m.y) - 4, 2, 1); x.fillRect(Math.round(m.x) + 2, Math.round(m.y) - 4, 2, 1); } x.globalAlpha = 1; }
}
function drawFunFx(f, k, dpr) {
  const a = AWAKE; if (!a || a.ph !== 'fight' || a.doze > 0) return;
  const sz = Math.round(Math.max(10, EGG.A * .15 * GAME.scale) * dpr);
  f.font = `${sz}px "Press Start 2P"`; f.lineWidth = Math.max(3, sz / 3); f.strokeStyle = '#2a1838'; f.lineJoin = 'round';
  a.pts.forEach((p, i) => { if (i < a.idx) return; const [px, py] = awakePos(p); f.globalAlpha = i === a.idx ? 1 : .75; f.strokeText(String(i + 1), px * k, (py + .5) * k); f.fillStyle = i === a.idx ? '#5a2a00' : '#6a4a20'; f.fillText(String(i + 1), px * k, (py + .5) * k); });
  f.globalAlpha = 1;
}

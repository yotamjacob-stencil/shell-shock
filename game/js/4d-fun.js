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
dealDamage = function (d, quiet) { if (REGROW) return 0; return _funDeal(d * (AWAKE && AWAKE.ph === 'fight' ? .35 : 1), quiet); };
const _funTapExtras = tapExtras;
tapExtras = function (dmg, lx, ly, uv) {
  dmg = _funTapExtras(dmg, lx, ly, uv);
  if (DODGE) { DODGE.hits++; dmg *= 3; if (DODGE.hits === DODGE.goal) floatText(EGG.cx, EGG.cy - EGG.B - 8, 'GOT IT!', '#7dff8a', 1.3, -24); }
  if (AWAKE && AWAKE.ph === 'fight' && Math.random() < .35) floatText(lx, ly - 8, 'BLOCKED', '#6ff3ff', .8, -22);
  FUN.look = [lx, ly, GAME.t];
  return dmg;
};

/* =================== THE EGG WAKES UP =================== */
const AWAKE_LINES = ['WHO KEEPS POKING ME?!', 'I was having a LOVELY dream.', 'Oh, it\'s ON now.', 'You woke the wrong egg, pal.', 'Shield UP! Ha!', 'Fine. FIGHT ME.'];
const AWAKE_TAUNTS = ['Missed me!', 'Wrong spot, genius!', 'Is that all you got?', 'Tickles!', 'Nyeh nyeh!'];
const AWAKE_KO = ['ow... ok... you win...', 'I yield! I YIELD!', 'Tell my yolk I loved it...', 'Nap time. Forever. ...ish.'];
function startAwake() {
  const n = Math.min(6, 3 + Math.floor(S.maxLayer / 70)), pts = [];
  for (let k = 0; k < 60 && pts.length < n; k++) {
    const a = rand(0, TAU), r = Math.sqrt(rand(.05, 1)) * .62, p = [Math.cos(a) * r, Math.sin(a) * r * 1.05 - .05];
    if (pts.every(q => Math.hypot((q[0] - p[0]) * 1.3, q[1] - p[1]) > .38)) pts.push(p);
  }
  AWAKE = { ph: 'wake', t: 0, pts, idx: 0, left: 8 + n * 1.6, spitT: 2.2, max: 8 + n * 1.6 };
  S.stats.awakes = (S.stats.awakes || 0) + 1;
  shake(5); SFX.boom(); EGG.sqv += 2;
  showBanner('THE EGG WOKE UP!', `Tap the glowing spots in order, 1 to ${pts.length}, to break its shield!`);
  floatText(EGG.cx, EGG.cy - EGG.B - 10, pick(AWAKE_LINES), '#ff5a6e', 1, -14);
  const m = pickSpeaker(); if (m) setTimeout(() => say(m, pick(['IT\'S ALIVE!!', 'Uh oh. It has EYES now.', 'Nobody told me eggs could get MAD.', 'RUN! ...no wait, BONK!']), 3), 900);
}
function awakePos(p) { return [EGG.cx + p[0] * EGG.A, EGG.cy + EGG.bob + p[1] * EGG.B]; }
function updateAwake(dt) {
  const a = AWAKE; a.t += dt;
  if (a.ph === 'wake' && a.t > .9) { a.ph = 'fight'; a.t = 0; }
  if (a.ph === 'fight') {
    a.left -= dt;
    // it fights back: spits yolk at a monkey and knocks it flying
    if ((a.spitT -= dt) <= 0) {
      a.spitT = rand(2.2, 3.6);
      const targets = SWARM.filter(m => m.st === 'orbit' && !m.ghost && m.z > -.2);
      if (targets.length) {
        const m = pick(targets); a.blob = { x: EGG.cx, y: EGG.cy + EGG.bob - EGG.B * .2, m, t: 0, sx: EGG.cx, sy: EGG.cy + EGG.bob - EGG.B * .2 };
        SFX.tone(160, .2, 'square', .05, 2); EGG.sqv -= 1.2;
      }
    }
    if (a.left <= 0) { a.ph = 'sleep'; a.t = 0; floatText(EGG.cx, EGG.cy - EGG.B - 10, pick(['Too slow! *yawn*', 'Boring. Back to sleep.', 'Zzz... losers...']), '#bfe0ff', 1, -14); toast('<b>The egg went back to sleep.</b>Its shield is down. Next time, tap the spots faster!', 'egg'); }
  }
  if (a.blob) {
    const b = a.blob; b.t += dt / .45; const k = Math.min(1, b.t);
    b.x = lerp(b.sx, b.m.x, k); b.y = lerp(b.sy, b.m.y, k) - Math.sin(k * Math.PI) * 14;
    if (!lowFx() && Math.random() < .6) spawn({ x: b.x, y: b.y, vx: rand(-8, 8), vy: rand(-4, 8), g: 60, life: .4, c: pick(['#ffd34e', '#ffb02e']) });
    if (k >= 1) {
      a.blob = null; burstShards(b.m.x, b.m.y, 6, ['#ffd34e', '#ffb02e', '#ffffff'], 50);
      if (b.m.st === 'orbit') { tossMonkey(b.m, (b.m.x < EGG.cx ? -1 : 1) * rand(120, 200), -rand(80, 160), true); if (!b.m.mini) say(b.m, pick(['YOLK IN MY EYE!', 'It SPAT on me!', '#@$%, that\'s warm!', 'Ew ew EW!']), 2); }
    }
  }
  if (a.ph === 'ko' && a.t > 2.4) AWAKE = null;
  if (a.ph === 'sleep' && a.t > 1.6) AWAKE = null;
}
function tapAwake(lx, ly) {
  const a = AWAKE; if (!a || a.ph !== 'fight') return false;
  const R = Math.max(8, EGG.A * .22);
  for (let i = 0; i < a.pts.length; i++) {
    if (i < a.idx) continue;
    const [px, py] = awakePos(a.pts[i]); if (Math.hypot(px - lx, py - ly) > R) continue;
    if (i === a.idx) {
      a.idx++; SFX.tone(500 + a.idx * 120, .1, 'square', .05); glitter(px, py, 8, 5, ['#6ff3ff', '#ffffff', '#ffd34e']);
      spawn({ type: 'ring', x: px, y: py, life: .3, max: .3, s: 10, c: '#6ff3ff' }); EGG.sqv += 1;
      if (a.idx >= a.pts.length) awakeKO();
    } else {
      a.left = Math.max(.5, a.left - 1.5); SFX.ouch(); shake(2);
      floatText(px, py - 8, `#${a.idx + 1} first!`, '#ff5a6e', .9, -20); floatText(EGG.cx, EGG.cy - EGG.B - 10, pick(AWAKE_TAUNTS), '#ff5a6e', .9, -14);
    }
    return true;
  }
  return false;
}
function awakeKO() {
  const a = AWAKE; a.ph = 'ko'; a.t = 0; a.blob = null;
  const dmg = capHP(S.layer % 10 === 0 ? .06 : .15, 25), v = chestReward() * 1.5;
  _funDeal(dmg); gainDust(v); S.stats.eggKOs = (S.stats.eggKOs || 0) + 1;
  flash(.5); shake(7); SFX.brk(); boom(EGG.cx, EGG.cy, 14, 18); glitter(EGG.cx, EGG.cy, 40, EGG.B * 1.1, ['#6ff3ff', '#ffffff', '#ffd34e']);
  spawn({ type: 'ring', x: EGG.cx, y: EGG.cy, life: .6, max: .6, s: EGG.B * 1.9, c: '#6ff3ff' });
  floatText(EGG.cx, EGG.cy - EGG.B - 10, pick(AWAKE_KO), '#ffd34e', 1, -14);
  floatText(EGG.cx, EGG.cy, '+' + fmt(v), '#ffd34e', 1.6, -30);
  showBanner('K.O.!', `Shield shattered: ${fmt(dmg * D.dustMul)} damage and +${fmt(v)} dust`);
  const m = pickSpeaker(); if (m) setTimeout(() => say(m, pick(['FLAWLESS VICTORY!', 'Who\'s the egg now?! ...still you.', 'And STAY down!', 'Did you see that combo?!']), 3), 700);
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
function startFlyby() {
  const tod = BG.tod; let k = pick(FLY_KINDS);
  if (k === 'ufo' && tod !== 'night') k = 'birds'; if (k === 'birds' && tod === 'night') k = Math.random() < .5 ? 'ufo' : 'plane';
  const dir = Math.random() < .5 ? 1 : -1, y = rand(GAME.H * .06, Math.max(GAME.H * .08, EGG.cy - EGG.B - 18));
  FLYBYS.push({ k, dir, x: dir > 0 ? -24 : GAME.W + 24, y, by: y, t: 0, sp: { birds: 26, plane: 34, balloon: 9, ufo: 40 }[k] * (GAME.W / 300 * .5 + .5), n: randi(3, 6), ph: rand(0, TAU), msg: pick(['GO MONKEYS!', 'CRACK IT!', 'EGG-CELLENT!', 'I ♥ BONK']) });
}
function updateFlybys(dt) {
  for (let i = FLYBYS.length - 1; i >= 0; i--) {
    const f = FLYBYS[i]; f.t += dt; f.x += f.dir * f.sp * dt;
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
function drawFunEgg(x, t) {
  // eyes on the awakened egg (and a smug face while it dodges), sized to the egg
  const a = AWAKE;
  if (a || DODGE) {
    const ew = Math.max(5, Math.round(EGG.A * .2)) | 1, eh0 = Math.max(4, Math.round(EGG.A * .16)), ps = Math.max(2, Math.round(ew * .38));
    const ey = Math.round(EGG.cy + EGG.bob - EGG.B * .16), dx = Math.round(EGG.A * .3), look = FUN.look && GAME.t - FUN.look[2] < 2 ? FUN.look : null;
    for (const s of [-1, 1]) {
      const ex = EGG.cx + s * dx, hw = ew >> 1;
      if (a && a.ph === 'ko') { x.fillStyle = '#120a20'; for (let k = -hw; k <= hw; k++) { x.fillRect(ex + k - 1, ey + k - 1, 2, 2); x.fillRect(ex + k - 1, ey - k - 1, 2, 2); } continue; }
      const open = a ? (a.ph === 'wake' ? Math.min(1, a.t / .6) : a.ph === 'sleep' ? Math.max(0, 1 - a.t / .8) : 1) : (DODGE ? .55 : 1), h = Math.max(1, Math.round(eh0 * open));
      x.fillStyle = '#120a20'; x.fillRect(ex - hw - 1, ey - (h >> 1) - 1, ew + 2, h + 2); x.fillStyle = '#ffffff'; x.fillRect(ex - hw, ey - (h >> 1), ew, h);
      if (h > 1) {
        let px = 0, py = 0; if (look) { px = clamp(Math.round((look[0] - ex) / 10), -1, 1) * Math.max(1, hw - ps + 1); py = clamp(Math.round((look[1] - ey) / 10), -1, 1) * Math.max(0, (h - ps) >> 1); }
        x.fillStyle = a ? '#ff2a4a' : '#120a20'; x.fillRect(ex + px - (ps >> 1), ey + py - (ps >> 1), ps, Math.min(ps, h));
      }
      if (a && a.ph === 'fight') { x.fillStyle = '#120a20'; const bw = ew + 2; for (let k = 0; k < bw; k++) { const by = ey - (h >> 1) - 3 - Math.round((s > 0 ? k : bw - 1 - k) * .45); x.fillRect(ex - hw - 1 + k, by, 1, 2); } }
    }
    const mx = EGG.cx, my = ey + eh0 + 3, mw = Math.max(4, Math.round(EGG.A * .2));
    x.fillStyle = '#120a20';
    if (a && a.ph === 'fight') { x.fillRect(mx - mw, my + 1, mw * 2 + 1, 2); x.fillRect(mx - mw - 1, my + 3, 2, 2); x.fillRect(mx + mw, my + 3, 2, 2); }
    else if (a && a.ph === 'ko') { x.fillRect(mx - 2, my, 5, 4); x.fillStyle = '#ff7aa0'; x.fillRect(mx - 1, my + 3, 3, 3); }
    else if (DODGE) { x.fillRect(mx - mw, my + 2, mw * 2 + 1, 2); x.fillRect(mx - mw - 2, my, 2, 2); x.fillRect(mx + mw + 1, my, 2, 2); }
  }
  if (a && a.ph === 'fight') {
    // shield bubble + the numbered weak points
    x.globalAlpha = .3 + .15 * Math.sin(t * 6); x.strokeStyle = '#6ff3ff'; x.lineWidth = 1; for (const g of [1.16, 1.2]) { x.beginPath(); x.ellipse(EGG.cx, EGG.cy + EGG.bob, EGG.A * g, EGG.B * g * .96, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1;
    a.pts.forEach((p, i) => {
      if (i < a.idx) return; const [px, py] = awakePos(p), r = Math.max(5, Math.round(EGG.A * .15)), next = i === a.idx;
      x.globalAlpha = next ? .85 + .15 * Math.sin(t * 10) : .7; x.fillStyle = '#120a20'; fillCirc(x, px, py, r + 2); x.fillStyle = next ? '#6ff3ff' : '#4a8ac0'; fillCirc(x, px, py, r + 1); x.fillStyle = next ? '#0a3a5a' : '#14243a'; fillCirc(x, px, py, r - 1); x.globalAlpha = 1;
    });
    if (a.blob) { x.fillStyle = '#120a20'; fillCirc(x, a.blob.x, a.blob.y, 3); x.fillStyle = '#ffb02e'; fillCirc(x, a.blob.x, a.blob.y, 2); x.fillStyle = '#fff6b0'; x.fillRect(Math.round(a.blob.x) - 1, Math.round(a.blob.y) - 1, 1, 1); }
    const w = Math.round(EGG.A * 1.6), bx = EGG.cx - w / 2, by = Math.round(EGG.cy + EGG.bob + EGG.B + 4);
    x.fillStyle = '#120a20'; x.fillRect(bx - 1, by - 1, w + 2, 4); x.fillStyle = a.left / a.max < .3 ? '#ff5a6e' : '#6ff3ff'; x.fillRect(bx, by, Math.round(w * Math.max(0, a.left / a.max)), 2);
  }
  if (DODGE) { const d = DODGE, w = Math.round(EGG.A * 1.6), bx = eggCX() - w / 2, by = Math.round(BG.groundY + 6); x.fillStyle = '#120a20'; x.fillRect(bx - 1, by - 1, w + 2, 4); x.fillStyle = '#ff9af0'; x.fillRect(bx, by, Math.round(w * Math.min(1, d.hits / d.goal)), 2); }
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
  const a = AWAKE; if (!a || a.ph !== 'fight') return;
  const sz = Math.round(Math.max(10, EGG.A * .16 * GAME.scale) * dpr);
  f.font = `${sz}px "Press Start 2P"`; f.lineWidth = Math.max(3, sz / 3); f.strokeStyle = '#120a20';
  a.pts.forEach((p, i) => { if (i < a.idx) return; const [px, py] = awakePos(p); f.globalAlpha = i === a.idx ? 1 : .6; f.strokeText(String(i + 1), px * k, (py + .5) * k); f.fillStyle = i === a.idx ? '#ffffff' : '#bfe0ff'; f.fillText(String(i + 1), px * k, (py + .5) * k); });
  f.globalAlpha = 1;
}

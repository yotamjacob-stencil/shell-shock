/* ============================================================
   GAME (part 2) — heroes, daily egg, market, weak spots, cosmetics,
   and the choice events (talking egg, rival egg, strike negotiations)
   ============================================================ */

/* ---------- hero sprites & swarm ---------- */
let HERO_SPR = {};
function goldRim(src) {
  const c = mkCanvas(src.width, src.height), x = c.x, d = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, w = src.width, h = src.height;
  x.fillStyle = 'rgba(255,211,78,.75)';
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
    if (d[(X + y * w) * 4 + 3]) continue;
    const a = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && d[(xx + yy * w) * 4 + 3];
    if (a(X - 1, y) || a(X + 1, y) || a(X, y - 1) || a(X, y + 1)) x.fillRect(X, y, 1, 1);
  }
  x.drawImage(src, 0, 0); return c;
}
function buildHeroSprites() {
  HERO_SPR = {};
  for (const h of HEROES) {
    MONKEYS.push(h); const t = MONKEYS.length - 1;
    HERO_SPR[h.id] = [0, 1].map(f => { const n = goldRim(buildMonkeyFrame(t, f, null, false)), d = tintCanvas(n, .55, 10, 8, 30); return { n: [n, flipCanvas(n)], d: [d, flipCanvas(d)] }; });
    MONKEYS.pop();
  }
  // the market merchant: a shady monkey with a cap
  MONKEYS.push(Object.assign({}, MONKEYS[0], { pal: { o: '#1a1408', b: '#5a6a2a', l: '#7a8a3a', f: '#e8d0a0', e: '#1a1408', w: '#ffffff', p: '#ff9aa2', m: '#4a2a1a' }, acc: 'cap', wc: '#e0e0c0', wc2: '#a0a080' }));
  const mt = MONKEYS.length - 1; MERCH_SPR = [0, 1].map(f => { const c = buildMonkeyFrame(mt, f, null, false); return [c, flipCanvas(c)]; }); MONKEYS.pop();
}
let MERCH_SPR = null;
const _buildSprites = buildSprites;
buildSprites = function () { _buildSprites(); buildHeroSprites(); };
const HERO_SHOW = 3; // at most 3 heroes fly at once (the highest levels)
function syncHeroSwarm(fromEdge) {
  const shown = HEROES.filter(h => heroLv(h.id)).sort((a, b) => heroLv(b.id) - heroLv(a.id)).slice(0, HERO_SHOW).map(h => h.id);
  for (const h of HEROES) {
    const has = SWARM.find(m => m.hero === h.id), want = shown.includes(h.id);
    if (want && !has) { const m = newMonkey(0, fromEdge, false, false); m.hero = h.id; m.name = h.name; m.r = rand(1.5, 2.1); SWARM.push(m); if (fromEdge) glitter(m.x, m.y, 8, 6, ['#ffd34e', '#fff6b0']); }
    if (!want && has) SWARM.splice(SWARM.indexOf(has), 1);
  }
}
function heroSay(id, text, dur) { const m = SWARM.find(m => m.hero === id); if (m) say(m, text || pick(HERO_BY_ID[id].lines), dur || 4); }
function recruitHero(id) {
  if (!econRecruitHero(id)) return false; const h = HERO_BY_ID[id];
  SFX.ach(); rebuildSwarm(true); heroSay(id, h.lines[0], 5);
  showBanner('HERO RECRUITED: ' + h.name.toUpperCase(), `${h.title} — ${h.desc(1)}`);
  glitter(EGG.cx, EGG.cy, 50, EGG.B * 1.3, ['#ffd34e', '#fff6b0', '#ffffff']); markDirty(true); return true;
}
function trainHero(id) {
  if (!econTrainHero(id)) return false; const h = HERO_BY_ID[id];
  SFX.buy(); toast(`<b>Training started!</b>${h.name} reaches level ${heroLv(id) + 1} in ${fmtTime(trainLeft())}. It keeps going while the game is closed.`, 'hero:' + id, '', { tab: 'heroes' });
  markDirty(true); return true;
}

/* ---------- daily egg ---------- */
let dailyToldDay = -1;
function claimDaily() {
  const o = econClaimDaily(); if (!o) return false; S.stats.dailies++;
  SFX.brk(); flash(.6); shake(5); glitter(EGG.cx, EGG.cy, 60, EGG.B * 1.3, ['#ffd34e', '#fff6b0', '#ffffff', '#ff9af0', '#6ff3ff']);
  if (o.gold && !GOLD) spawnGold();
  const bits = [`+${fmt(o.dust)} dust`];
  if (o.yolk) bits.push(`+${o.yolk} Yolk${o.yolk > 1 ? 's' : ''}`);
  if (o.chest) bits.push(`a chest worth ${fmt(o.chest)}`);
  if (o.frenzy) bits.push('Daily Frenzy for 2 min');
  if (o.gold) bits.push('a Golden Monkey!');
  if (o.relic) { const r = RELIC_BY_ID[o.relic]; bits.push(`relic: ${r.name} (level ${S.relics[r.id]})`); notifyTab('relics'); }
  showBanner(`DAILY EGG · DAY ${o.streak} STREAK`, `Today: ${o.mod.name} — ${o.mod.desc}`);
  toast(`<b>Daily Egg cracked!</b>${bits.join(', ')}.`, 'calendar', '', { tab: 'daily' });
  if (o.usedFreeze) toast('<b>Streak Freeze used!</b>Your streak survived a missed day.', 'clock');
  markDirty(true); save(); return true;
}

/* ---------- egg market ---------- */
let MERCH = null;
function marketTick() {
  if (!marketDue()) return;
  econRestock(); notifyTab('market');
  if (GAME.t > 5) { MERCH = { t: 0, dir: Math.random() < .5 ? 1 : -1 }; toast('<b>The Egg Market restocked!</b>3 fresh deals from a very legitimate monkey.', 'market', '', { tab: 'market' }); }
}
function buyDeal(i) {
  const it = S.market.stock[i]; if (!it) return false;
  const d = DEAL_BY_ID[it.id], o = econBuyDeal(i); if (!o) return false;
  S.stats.deals++; SFX.gold(); glitter(EGG.cx, EGG.cy, 24, EGG.B, ['#ffd34e', '#fff6b0']);
  let extra = '';
  if (o.gold && !GOLD) spawnGold();
  if (o.yolk) extra = `+${o.yolk} Yolk${o.yolk > 1 ? 's' : ''}. Delicious.`;
  if (o.relic) { const r = RELIC_BY_ID[o.relic]; extra = `${r.name} (level ${S.relics[r.id]}): ${r.desc}`; notifyTab('relics'); }
  if (o.skin) { const [slot, id] = o.skin.split(':'), c = COSMETICS[slot].find(c => c.id === id); extra = `${c.name} — equip it in the Wardrobe.`; S.cosSeen[o.skin] = 1; notifyTab('wardrobe'); }
  toast(`<b>Bought: ${d.name}</b>${extra || d.desc}`, o.skin ? 'cos:' + o.skin : d.icon, '', o.skin ? { tab: 'wardrobe', sub: o.skin.split(':')[0] } : o.relic ? { tab: 'relics' } : { tab: 'market' }); markDirty(true); return true;
}

/* ---------- boss weak spots ---------- */
let weakT = 0;
function updateWeak(dt) {
  if (!weakLayer(S.layer)) { if (WEAK.length) WEAK.length = 0; return; }
  for (let i = WEAK.length - 1; i >= 0; i--) { const s = WEAK[i]; s.t += dt; s.k = Math.min(1, s.t * 3) * (s.t > s.life - .5 ? Math.max(0, (s.life - s.t) / .5) : 1); if (s.t > s.life) WEAK.splice(i, 1); }
  weakT -= dt;
  if (weakT <= 0 && WEAK.length < 2) {
    weakT = rand(1.5, 3.5); const f = frontUV();
    WEAK.push({ U: ((f[0] + randi(-28, 28)) % UC + UC) % UC, V: clamp(f[1] + randi(-22, 22), 18, 78), r: 6, k: 0, t: 0, life: rand(9, 14), hp: BAL.weakHits, seed: randi(1, 999) });
  }
}
function hitWeak(uv) {
  if (!uv || !WEAK.length) return null;
  for (const s of WEAK) { let du = Math.abs(uv[0] - s.U); if (du > UC / 2) du = UC - du; const dv = uv[1] - s.V; if ((du * du) / (s.r * s.r) + (dv * dv) / (s.r * s.r * .7) < 2.2) return s; }
  return null;
}
// project a weak spot (uv) to the screen; null when it's on the far side of the egg
function weakScreen(s) {
  const M = EGG.M; if (!M) return null;
  const phi = (s.U / UC - .5) * TAU, oy = (2 * (VC - 1 - s.V + .5) / VC - 1) * EGG.B, g = eggG(oy);
  const ox = g * Math.cos(phi), oz = g * Math.sin(phi), vz = M[6] * ox + M[7] * oy + M[8] * oz; if (vz < g * .25) return null;
  const sc = eggScale(), vx = M[0] * ox + M[1] * oy + M[2] * oz, vy = M[3] * ox + M[4] * oy + M[5] * oz;
  return [EGG.cx + vx * (1 + EGG.squash) * sc, EGG.cy + EGG.bob - vy * (1 - EGG.squash) * sc];
}
function drawWeakMarkers(x, t) {
  for (const s of WEAK) {
    const p = weakScreen(s); if (!p || s.k < .3) continue;
    const X = Math.round(p[0]), Y = Math.round(p[1]), r = Math.round(8 + Math.sin(t * 7) * 1.5);
    x.globalAlpha = s.k * (.55 + .35 * Math.sin(t * 7)); x.fillStyle = '#ffffff';
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.fillRect(X + dx * r - (dx < 0 ? 0 : 2), Y + dy * r - (dy < 0 ? 0 : 0), 3, 1); x.fillRect(X + dx * r - (dx < 0 ? 0 : 0), Y + dy * r - (dy < 0 ? 0 : 2), 1, 3); }
    x.globalAlpha = s.k; x.fillStyle = '#120820'; for (let k = 0; k < s.hp; k++) x.fillRect(X - s.hp * 2 + k * 4, Y - r - 5, 3, 3);
    x.fillStyle = '#ff4a6e'; for (let k = 0; k < s.hp; k++) x.fillRect(X - s.hp * 2 + k * 4 + 1, Y - r - 4, 1, 1);
    x.globalAlpha = 1;
  }
}
// extra damage rules for a tap: weak spots and Captain Bonk's MEGA BONK
function tapExtras(dmg, lx, ly, uv) {
  const s = weakLayer(S.layer) && hitWeak(uv);
  if (s) {
    dmg *= D.weakMul; S.stats.weakHits++; s.hp--; EGG.sqv += 1.5;
    spawn({ type: 'ring', x: lx, y: ly, life: .35, max: .35, s: 16, c: '#ff8a1c' });
    floatText(lx, ly - 12, `WEAK SPOT x${fmt(D.weakMul, true)}`, '#ff9f1c', 1.1, -34); SFX.crit();
    if (s.hp <= 0) { WEAK.splice(WEAK.indexOf(s), 1); boom(lx, ly, 10, 12); glitter(lx, ly, 14, 8, ['#ffd34e', '#ff8a1c', '#ffffff']); shake(3); weakT = Math.min(weakT, 1.2); }
  }
  if (D.mega && S.stats.taps % BAL.megaEvery === 0) {
    dmg *= BAL.megaMul; S.stats.megas++; boom(lx, ly, 12, 14); shake(5); SFX.boom();
    floatText(lx, ly - 20, 'MEGA BONK!', '#6ff3ff', 1.6, -42);
    if (Math.random() < .25) heroSay('captain', pick(['THAT\'S how it\'s DONE, soldier!', 'MEGA BONK! Somebody write that down!', 'Textbook. Absolutely #@$%ing textbook.']), 2.6);
  }
  return dmg;
}

/* ---------- Sir Fling's banana bombs ---------- */
let flingT = 8; const BOMBS = [];
function updateFling(dt) {
  if (D.fling && S.strike <= 0) {
    flingT -= dt;
    if (flingT <= 0) {
      flingT = BAL.flingEvery; const m = SWARM.find(m => m.hero === 'fling');
      BOMBS.push({ sx: m ? m.x : -10, sy: m ? m.y : 20, tx: EGG.cx + rand(-.4, .4) * EGG.A, ty: EGG.cy + rand(-.4, .3) * EGG.B, t: 0, dmg: D.dpsNoBuff * D.fling });
      if (m && Math.random() < .3) say(m, pick(HERO_BY_ID.fling.lines), 2.6);
    }
  }
  for (let i = BOMBS.length - 1; i >= 0; i--) {
    const b = BOMBS[i]; b.t += dt / .9; const k = Math.min(1, b.t);
    b.x = lerp(b.sx, b.tx, k); b.y = lerp(b.sy, b.ty, k) - Math.sin(k * Math.PI) * 30;
    if (Math.random() < .5) spawn({ type: 'spark', x: b.x, y: b.y - 2, vy: -10, life: .25, c: pick(['#ffd34e', '#ff8a1c']) });
    if (b.t >= 1) { BOMBS.splice(i, 1); boom(b.x, b.y, 10, 12); SFX.boom(); shake(3); dealDamage(b.dmg); floatText(b.x, b.y - 8, fmt(b.dmg * D.dustMul), '#ffd34e', 1.2, -30); const uv = eggHitAt(b.x, b.y); if (uv) addCrack(uv[0], uv[1], 14); }
  }
}

/* ---------- cosmetics ---------- */
function equipCos(slot, id) {
  const c = COSMETICS[slot].find(c => c.id === id); if (!c || !cosOwned(slot, c)) return false;
  S.cos[slot] = id; buildNest(EGG.A); BG.key = ''; SFX.buy(); glitter(EGG.cx, EGG.cy, 20, EGG.B, AURA_COL[id] || ['#ffffff', '#fff6b0']); markDirty(true); save(); return true;
}
function fillEll(x, cx, cy, rx, ry) { for (let dy = -Math.ceil(ry); dy <= ry; dy++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2))); x.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1); } }
function drawAura(x, t, front) {
  const id = cosDef('aura').id; if (id === 'none') return;
  const cx = EGG.cx, cy = EGG.cy + EGG.bob, A = EGG.A, B = EGG.B, cols = AURA_COL[id];
  if (!front) {
    if (id === 'fire') for (let k = 0; k < 90; k++) { const a = k / 90 * TAU, fl = (Math.sin(t * 9 + k * 1.7) + 1) * 2 + (k % 3); x.fillStyle = cols[(k + Math.floor(t * 12)) % cols.length]; x.fillRect(Math.round(cx + Math.cos(a) * A * 1.07), Math.round(cy + Math.sin(a) * B * 1.03 - fl), 1, 2 + Math.round(fl / 2)); }
    else if (id === 'rainbow') { x.globalAlpha = .45; cols.forEach((c, j) => { x.fillStyle = c; for (let k = 0; k < 140; k++) { const a = k / 140 * TAU; x.fillRect(Math.round(cx + Math.cos(a) * (A * 1.1 + j * 1.6)), Math.round(cy + Math.sin(a) * (B * 1.06 + j * 1.6)), 1, 1); } }); x.globalAlpha = 1; }
    else { x.globalAlpha = .13 + .05 * Math.sin(t * 3); x.fillStyle = cols[0]; fillEll(x, cx, cy, A * 1.2, B * 1.12); x.globalAlpha *= .8; fillEll(x, cx, cy, A * 1.1, B * 1.05); x.globalAlpha = 1; }
  }
  const n = { sparkle: 10, snowy: 16, hearts: 7, bats: 6, stars: 12, confetti: 16, heroic: 8, crown: 7, bubbles: 9, fire: 6 }[id] || 0;
  for (let k = 0; k < n; k++) {
    let X, Y, z;
    if (id === 'snowy') { X = cx + (((k * 37) % 100) / 100 - .5) * A * 2.3; Y = cy - B * 1.15 + ((t * 9 + k * 13) % (B * 2.1)); z = k % 2 === 0; }
    else if (id === 'fire' || id === 'bubbles') { X = cx + (((k * 53) % 100) / 100 - .5) * A * 2; Y = cy + B * .9 - ((t * (id === 'fire' ? 14 : 8) + k * 17) % (B * 2.2)); z = k % 2 === 0; }
    else { const sp = id === 'bats' ? 1.2 : .45, a = t * sp + k / n * TAU; X = cx + Math.cos(a) * A * 1.38; Y = cy + Math.sin(a) * B * .32 + Math.sin(t * 1.3 + k * 2.1) * B * .55; z = Math.sin(a) >= 0; }
    if (z !== front) continue;
    X = Math.round(X); Y = Math.round(Y); const c = cols[k % cols.length], tw = Math.sin(t * 5 + k * 1.9);
    switch (id) {
      case 'sparkle': case 'heroic': case 'crown': case 'stars': if (tw > -.3) { x.fillStyle = c; x.fillRect(X, Y, 1, 1); if (tw > .6 && id !== 'stars') { x.fillRect(X - 1, Y, 3, 1); x.fillRect(X, Y - 1, 1, 3); } } break;
      case 'snowy': x.fillStyle = '#ffffff'; x.fillRect(X, Y, 1, 1); break;
      case 'hearts': x.fillStyle = c; x.fillRect(X, Y, 1, 1); x.fillRect(X + 2, Y, 1, 1); x.fillRect(X, Y + 1, 3, 1); x.fillRect(X + 1, Y + 2, 1, 1); break;
      case 'bats': { x.fillStyle = '#1a1028'; const f = Math.sin(t * 14 + k) > 0; x.fillRect(X, Y, 3, 1); x.fillRect(X - 2, Y + (f ? -1 : 1), 2, 1); x.fillRect(X + 3, Y + (f ? -1 : 1), 2, 1); x.fillStyle = '#ff3030'; x.fillRect(X + 1, Y, 1, 1); break; }
      case 'confetti': x.fillStyle = c; x.fillRect(X, Y, tw > 0 ? 2 : 1, 1); break;
      case 'bubbles': x.fillStyle = 'rgba(190,240,255,.8)'; ringCirc(x, X, Y, 2); x.fillStyle = '#ffffff'; x.fillRect(X - 1, Y - 1, 1, 1); break;
      case 'fire': x.fillStyle = tw > 0 ? '#ffd34e' : '#ff8a1c'; x.fillRect(X, Y, 1, 1); break;
    }
  }
}

/* ---------- choice events (shown in the event bar; the egg stays tappable) ---------- */
let EVT = null; // { t, onExpire }
function eventTimeout(sec, fn) { EVT = { t: sec, fn }; }
function closeEvent() { EVT = null; hideEventBar(); }
let TALK = null;
function startTalk() {
  TALK = pick(EGG_TALK); S.stats.talks++;
  showEventBar(`<b>THE EGG SPEAKS!</b>"${TALK.q}"<div class="btns">${TALK.a.map(([t], i) => `<button class="btn sec" data-act="talk" data-i="${i}">${t}</button>`).join('')}</div>`);
  eventTimeout(25, () => { const m = pickSpeaker(); if (m) say(m, 'The egg got ghosted. Brutal.', 3); });
  floatText(EGG.cx, EGG.cy - EGG.B - 4, '!?', '#ffffff', 1.4, -12); SFX.tone(300, .2, 'triangle', .05, 1.6);
}
function answerTalk(i) {
  if (!TALK) return; const [t, k] = TALK.a[i]; closeEvent(); TALK = null;
  if (k === 'soft') addBuff({ id: 'eggsoft', name: 'Touched Egg', icon: 'egg', dur: 30, tap: 2 });
  if (k === 'cheer') addBuff({ id: 'cheer', name: 'Fired Up', icon: 'fire', dur: 45, dps: 1.5 });
  if (k === 'evil') addBuff({ id: 'fear', name: 'Smell of Fear', icon: 'eye', dur: 30, crit: .1 });
  toast(`<b>You: "${t}"</b>${pick(EGG_REPLY[k])}`, 'talk'); SFX.gold();
  const m = pickSpeaker(); if (m) say(m, k === 'evil' ? 'Oooh, savage. I love it. #@$% yeah.' : k === 'soft' ? 'Aww. Now hit it.' : 'HAHAHA! Get rekt, egg!', 3);
}
let RIVAL = null;
function startRival() {
  S.stats.rivals++; const side = EGG.cx > GAME.W / 2 ? -1 : Math.random() < .5 ? -1 : 1;
  RIVAL = { side, t: 0, st: 'in', shake: 0, splats: [] };
  const tc = incomeRate() * 30;
  showEventBar(`<b>A RIVAL EGG APPEARS!</b>"${pick(RIVAL_TAUNTS)}"<div class="btns"><button class="btn" data-act="rival" data-id="sab">Sabotage it!</button><button class="btn sec" data-act="rival" data-id="tom" data-cost="${Math.ceil(tc)}">Tomatoes (${fmt(tc)})</button><button class="btn sec" data-act="rival" data-id="ign">Ignore it</button></div>`);
  eventTimeout(25, () => rivalLeave());
}
function rivalLeave() { if (RIVAL) RIVAL.st = 'out'; }
function rivalAct(kind, cost) {
  if (!RIVAL || RIVAL.st !== 'in' && RIVAL.st !== 'idle') return;
  if (kind === 'tom') { if (S.dust < cost) return nope(); S.dust -= cost; }
  closeEvent();
  if (kind === 'ign') { const m = pickSpeaker(); if (m) say(m, pick(['Coward egg. Wait... that\'s us?', 'Ignore it. It\'s just jealous of our shell.', 'I\'ll remember your face, egg. You have no face. Still.']), 3); rivalLeave(); return; }
  if (kind === 'tom') { RIVAL.tom = 1; RIVAL.hitT = 1.2; for (let k = 0; k < 6; k++) setTimeout(() => { if (RIVAL) { RIVAL.shake = 4; RIVAL.splats.push([rand(-.6, .6), rand(-.6, .6)]); SFX.tone(160, .08, 'square', .05, .5); } }, 150 * k); setTimeout(() => { toast('<b>SPLAT!</b>The rival egg drops a treasure chest as it flees.', 'chest'); if (!CHEST) spawnChest(); rivalLeave(); }, 1200); return; }
  // sabotage: part of the swarm flies off for 20s
  addBuff({ id: 'sabotage', name: 'Sabotage Mission', icon: 'bomb', dur: 20, dps: .5 }); RIVAL.sab = 20; RIVAL.st = 'idle';
  toast('<b>Sabotage mission!</b>Half your swarm sneaks off for 20s...', 'bomb');
}
function updateRival(dt) {
  if (EVT) { EVT.t -= dt; if (EVT.t <= 0) { const f = EVT.fn; closeEvent(); if (f) f(); } }
  if (!RIVAL) return; const R = RIVAL; R.t += dt; R.shake = Math.max(0, R.shake - dt * 20);
  if (R.sab !== undefined) {
    R.sab -= dt; if (Math.random() < dt * 3) R.shake = 3;
    if (R.sab <= 0) { delete R.sab; if (Math.random() < .7) { const v = incomeRate() * 180; gainDust(v); toast(`<b>Sabotage success! +${fmt(v)} dust</b>${pick(RIVAL_WIN)}`, 'bomb'); R.cracked = 1; SFX.gold(); } else toast(`<b>Sabotage failed</b>${pick(RIVAL_LOSE)}`, 'bomb'); R.st = 'out'; R.outT = 0; }
  }
  if (R.st === 'out') { R.outT = (R.outT || 0) + dt; if (R.outT > 2.5) RIVAL = null; }
}
function drawRival(x, t) {
  const R = RIVAL; if (!R) return;
  const rb = Math.max(9, Math.round(EGG.B * .3)), ra = Math.round(rb * .78);
  let X = clamp(EGG.cx + R.side * (EGG.A * 1.75 + ra + 6), ra + 3, GAME.W - ra - 3), base = BG.groundY - rb + 2;
  const rise = R.st === 'in' || R.st === 'idle' ? Math.min(1, R.t * 1.5) : 1;
  if (R.st === 'out') X += R.side * R.outT * 70;
  const Y = Math.round(base + (1 - rise) * rb * 2 + Math.sin(t * 4) * 1) + (R.shake > 0 ? Math.round(rand(-R.shake, R.shake)) : 0);
  x.fillStyle = 'rgba(0,0,0,.25)'; fillEll(x, X, BG.groundY + 2, ra, 2);
  x.fillStyle = '#120820'; fillEll(x, X, Y, ra + 1, rb + 1);
  x.fillStyle = '#4a1a6a'; fillEll(x, X, Y, ra, rb);
  x.fillStyle = '#6a2a8a'; fillEll(x, X - ra * .25, Y - rb * .3, ra * .45, rb * .35);
  x.fillStyle = '#ffffff'; x.fillRect(X - ra * .4 | 0, Y - rb * .55 | 0, 2, 1);
  // angry face
  const ey = Y - Math.round(rb * .15);
  x.fillStyle = '#ffd34e'; x.fillRect(X - 4, ey, 2, 2); x.fillRect(X + 2, ey, 2, 2);
  x.fillStyle = '#120820'; x.fillRect(X - 5, ey - 2, 3, 1); x.fillRect(X - 3, ey - 1, 1, 1); x.fillRect(X + 2, ey - 2, 3, 1); x.fillRect(X + 2, ey - 1, 1, 1);
  if (R.cracked) { x.fillStyle = '#120820'; for (let k = 0; k < 6; k++) x.fillRect(X - 2 + (k % 3), Y + 1 + k, 1, 1); }
  x.fillRect(X - 3, ey + 5, 6, 1); if (Math.sin(t * 6) > 0) { x.fillStyle = '#ff5a8a'; x.fillRect(X - 1, ey + 6, 2, 1); }
  x.fillStyle = '#e02a2a'; for (const [a, b] of R.splats) { x.fillRect(Math.round(X + a * ra), Math.round(Y + b * rb), 3, 2); x.fillRect(Math.round(X + a * ra) + 1, Math.round(Y + b * rb) + 2, 1, 2); }
  if (R.sab !== undefined) for (let k = 0; k < 3; k++) { const a = t * 3 + k * 2.1; x.drawImage(MINI[0][Math.floor(t * 10) % 2][0][0], Math.round(X + Math.cos(a) * (ra + 6) - 5), Math.round(Y + Math.sin(a) * rb * .7 - 4)); }
}

/* ---------- strike negotiations (replaces the old pay-or-wait bar) ---------- */
let strikeOpts = null;
function strikeBar() {
  const cost = strikeCost(), o = strikeOpts;
  showEventBar(`<b>MONKEY UNION STRIKE!</b>Your monkeys put down their tools. Negotiate!<div class="btns"><button class="btn" data-act="payStrike" data-cost="${Math.ceil(cost)}">Pay ${fmt(cost)}</button>${o.banana ? `<button class="btn sec" data-act="strikeBanana" data-cost="${Math.ceil(cost * .4)}" ${S.dust < cost * .4 ? 'disabled' : ''}>Bananas (${fmt(cost * .4)})</button>` : ''}${o.speech ? '<button class="btn sec" data-act="strikeSpeech">Give a speech</button>' : ''}<button class="btn sec" data-act="ignoreStrike">Wait it out</button></div>`);
}
startStrike = function () {
  S.strike = 30; recalc(); strikeOpts = { banana: true, speech: true }; strikeBar();
  const m = pickSpeaker(); if (m) say(m, pick(LINES.strike), 5);
};
function strikeBanana(cost) {
  if (S.dust < cost || S.strike <= 0) return false; S.dust -= cost; strikeOpts.banana = false;
  if (Math.random() < .65) { toast('<b>Deal!</b>They accept the bananas. Grudgingly. No bonus.', 'banana'); endStrike(false); }
  else { toast('<b>No deal!</b>They ate the bananas and kept striking. Rude.', 'banana'); const m = pickSpeaker(); if (m) say(m, 'Mmm, bananas. Still on strike though. #@$% the egg.', 3); strikeBar(); }
  return true;
}
function strikeSpeech() {
  if (S.strike <= 0) return; strikeOpts.speech = false; const r = Math.random();
  if (r < .35) { toast(`<b>Inspiring!</b>${pick(STRIKE_SPEECH_OK)}`, 'talk'); S.strike = 0; hideEventBar(); S.stats.strikes++; addBuff({ id: 'motivated', name: 'Motivated', icon: 'banana', dur: 30, dps: 2 }); recalc(); return; }
  if (r < .8) toast(`<b>Booed!</b>${pick(STRIKE_SPEECH_BAD)}`, 'talk');
  else { S.strike += 15; toast(`<b>Oh no.</b>${pick(STRIKE_SPEECH_WORSE)}`, 'talk'); }
  strikeBar();
}

/* ---------- per-frame & per-second hooks ---------- */
function featuresUpdate(dt) {
  updateWeaponShow(dt);
  updateWeak(dt); updateFling(dt); updateRival(dt); funUpdate(dt);
  if (MERCH) { MERCH.t += dt; if (!MERCH.said && MERCH.t > 3) { MERCH.said = 1; const X = MERCH.dir > 0 ? lerp(-20, GAME.W + 20, 3 / 7) : lerp(GAME.W + 20, -20, 3 / 7); floatText(X, GAME.H * .22 - 14, 'FRESH DEALS!', '#ffd34e', 1, -14); } if (MERCH.t > 7) MERCH = null; }
}
function featuresTick() {
  const lv = heroTick();
  if (lv) { const h = HERO_BY_ID[lv]; SFX.ach(); rebuildSwarm(false); showBanner(`${h.name.toUpperCase()} → LEVEL ${heroLv(lv)}!`, h.desc(heroLv(lv))); toast(`<b>Hero level up!</b>${h.name} is now level ${heroLv(lv)}. Start the next training!`, 'hero:' + lv, '', { tab: 'heroes', key: 'h' + lv }); heroSay(lv, pick(['I feel STRONGER. And a little sore.', 'Training complete. Point me at the egg.', 'Level up! Do I get a raise? No? #@$%.']), 3.5); notifyTab('heroes'); markDirty(true); }
  if (featureOn('market')) marketTick();
  if (featureOn('daily') && dailyReady() && dailyToldDay !== dayNum()) { dailyToldDay = dayNum(); notifyTab('daily'); if (GAME.t > 3) toast('<b>The Daily Egg is ready!</b>Crack it for dust and today\'s modifier.', 'calendar', '', { tab: 'daily' }); }
  for (const [slot, c] of newCosmetics()) { toast(`<b>New cosmetic: ${c.name}</b>Equip it in the Wardrobe (${slot}).`, 'cos:' + slot + ':' + c.id, '', { tab: 'wardrobe', sub: slot, key: `cos_${slot}_${c.id}` }); notifyTab('wardrobe'); }
  S.monkeys.forEach((n, i) => { if (n > (S.hall[i] || 0)) S.hall[i] = n; });
}
function drawFeaturesFront(x, t) {
  for (const b of BOMBS) { const X = Math.round(b.x), Y = Math.round(b.y); x.fillStyle = '#120820'; x.fillRect(X - 2, Y - 1, 5, 4); x.fillStyle = '#ffe04a'; x.fillRect(X - 1, Y, 3, 2); x.fillStyle = '#8a5a2a'; x.fillRect(X + 2, Y - 1, 1, 1); }
  if (MERCH && MERCH_SPR) {
    const k = MERCH.t / 7, X = MERCH.dir > 0 ? lerp(-20, GAME.W + 20, k) : lerp(GAME.W + 20, -20, k), Y = GAME.H * .22 + Math.sin(t * 3) * 4;
    x.drawImage(MERCH_SPR[Math.floor(t * 9) % 2][MERCH.dir > 0 ? 0 : 1], Math.round(X - SPR_W / 2), Math.round(Y - SPR_H / 2));
    x.fillStyle = '#120820'; x.fillRect(Math.round(X - MERCH.dir * 9 - 3), Math.round(Y - 2), 7, 8); x.fillStyle = '#a87438'; x.fillRect(Math.round(X - MERCH.dir * 9 - 2), Math.round(Y - 1), 5, 6); x.fillStyle = '#ffd34e'; x.fillRect(Math.round(X - MERCH.dir * 9), Math.round(Y + 1), 1, 1);
  }
}

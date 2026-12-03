/* ============================================================
   WEAPON MASTERY — weapons level up from use, with a show
   ============================================================ */
const WSHOW = []; // active level-up shows

function weaponLevelUp(i, lv) {
  const W = WEAPONS[i], big = lv % 5 === 0;
  if (lv >= wMax(i)) return weaponMasteredShow(i);
  weaponShowoff(i, lv, false);
  if (i === 0) showBanner(`${W.name.toUpperCase()} · LEVEL ${lv}!`, `Fist power +${fmt(weaponPower(0), true)}. Buy a real weapon for big gains!`);
  else showBanner(`${W.name.toUpperCase()} · LEVEL ${lv}!`, `Weapon power x${fmt(weaponLvlMul(i), true)} (+${Math.round((BAL.wLvlMul - 1) * 100)}% per level)`);
  if (big) { const m = pickSpeaker(); if (m) say(m, pick([`LEVEL ${lv}! That ${W.name.toLowerCase()} is SINGING now!`, 'MASTERY! Bonk harder, boss!', `Level ${lv}?! #@$%, that's a LOT of bonks.`, 'The egg just whispered "please no". Beautiful.']), 3.5); }
  setCursor(); markDirty();
}
// the big one: a weapon reaches its max level and unlocks its mastery bonus for good
function weaponMasteredShow(i) {
  const W = WEAPONS[i], M = W_MASTERY[W.id];
  weaponShowoff(i, wMax(i), false, true);
  showBanner(`WEAPON MASTERED: ${W.name.toUpperCase()}!`, `Mastery unlocked — ${M.name}: ${M.desc}. Always active, even when this weapon isn't equipped.`);
  toast(`<b>Weapon mastered: ${W.name}!</b>${M.name}: ${M.desc} Always active, even when not equipped.`, 'weapon:' + i, 'secret', { tab: 'weapons', key: 'wm' + i });
  for (let k = 0; k < 3; k++) setTimeout(() => { glitter(EGG.cx + rand(-1, 1) * EGG.A, EGG.cy - EGG.B * rand(.2, .9), 40, 26, ['#ffd34e', '#ff9af0', '#6ff3ff', '#ffffff']); shake(4); SFX.boom(); }, 600 + k * 350);
  const m = pickSpeaker(); if (m) say(m, pick([`${W.name.toUpperCase()} MASTERED! I'm literally crying. #@$%.`, 'A true master of bonk. Teach me, sensei.', 'The egg felt that one in its SOUL.']), 4);
  setCursor(); markDirty(true);
}
// big animated weapon: flies up from the egg spinning, light rays, burst, then drifts away
function weaponShowoff(i, lv, isNew, master) {
  const big = isNew || master || lv % 5 === 0, W = WEAPONS[i];
  WSHOW.length = 0;
  WSHOW.push({ i, lv, t: master ? -.2 : 0, big, isNew, master, burst: false, x0: EGG.cx + EGG.A * .8, y0: EGG.cy + EGG.B * .5, col: master ? '#ffd34e' : W.fx });
  const notes = master ? [392, 523, 659, 784, 1047, 1319, 1568, 2093] : big ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
  notes.forEach((f, k) => SFX.tone(f, .16, 'square', .05, 1, k * .07));
  SFX.tone(big ? 196 : 262, .5, 'triangle', .06, 1, notes.length * .07);
}
function updateWeaponShow(dt) {
  for (let k = WSHOW.length - 1; k >= 0; k--) {
    const a = WSHOW[k]; a.t += dt;
    const p = showPos(a);
    if (!a.burst && a.t >= .55) {
      a.burst = true; flash(a.big ? .45 : .25); shake(a.big ? 6 : 3);
      glitter(p[0], p[1], a.big ? 60 : 30, a.big ? 26 : 16, [a.col, '#ffffff', '#fff6b0', '#ffd34e']);
      spawn({ type: 'ring', x: p[0], y: p[1], life: .5, max: .5, s: a.big ? 34 : 22, c: a.col });
      spawn({ type: 'ring', x: p[0], y: p[1], life: .7, max: .7, s: a.big ? 48 : 30, c: '#ffffff' });
      for (let j = 0; j < (a.big ? 14 : 8); j++) { const ang = j / (a.big ? 14 : 8) * TAU; spawn({ type: 'spark', x: p[0], y: p[1], vx: Math.cos(ang) * 70, vy: Math.sin(ang) * 70, drag: 2.5, life: .6, c: j % 2 ? a.col : '#ffffff' }); }
      floatText(p[0], p[1] - 22, a.master ? 'MASTERED!' : a.isNew ? 'NEW WEAPON!' : `LEVEL ${a.lv}!`, a.big ? '#ffd34e' : '#ffffff', a.master ? 3.4 : a.big ? 2.8 : 2.2, -22);
      if (a.master) floatText(p[0], p[1] - 44, W_MASTERY[WEAPONS[a.i].id].name.toUpperCase(), '#ff9af0', 2.2, -30);
      else if (a.big && !a.isNew) floatText(p[0], p[1] - 40, 'MILESTONE!', '#ff9af0', 2, -30);
    }
    if (a.t > (a.master ? 3.4 : 2.3)) WSHOW.splice(k, 1);
  }
}
function showPos(a) {
  const tx = EGG.cx, ty = EGG.cy - EGG.B * .35, e = Math.min(1, a.t / .55), ease = 1 - Math.pow(1 - e, 3);
  const hold = a.master ? 2.8 : 1.7; let x = lerp(a.x0, tx, ease), y = lerp(a.y0, ty, ease) - Math.sin(e * Math.PI) * 18;
  if (a.t > hold) y -= (a.t - hold) * 60;
  return [x, y + (a.t > .55 && a.t < 1.7 ? Math.sin(a.t * 6) * 2 : 0)];
}
function drawWeaponShow(x, t) {
  for (const a of WSHOW) {
    if (a.t < 0) continue; const hold = a.master ? 2.8 : 1.7, [px, py] = showPos(a), fade = a.t > hold ? Math.max(0, 1 - (a.t - hold) / .6) : 1;
    // rotating light rays behind the weapon
    if (a.t > .4) {
      const n = a.master ? 24 : a.big ? 16 : 10, R = (a.master ? 58 : a.big ? 42 : 30) * Math.min(1, (a.t - .4) * 4), rot = t * (a.master ? 2.2 : 1.4);
      x.globalAlpha = .28 * fade; x.fillStyle = a.col;
      for (let j = 0; j < n; j++) { const a0 = rot + j / n * TAU, a1 = a0 + TAU / n * .45; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a0) * R, py + Math.sin(a0) * R); x.lineTo(px + Math.cos(a1) * R, py + Math.sin(a1) * R); x.closePath(); x.fill(); }
      x.globalAlpha = .35 * fade; x.fillStyle = '#ffffff'; fillCirc(x, px, py, Math.round(R * .28));
      x.globalAlpha = 1;
    }
    // the weapon itself: spins in, then wobbles proudly
    const g = glyph('weapon:' + a.i), sc = (a.master ? 3.6 : a.big ? 3 : 2.4) * (a.t < .55 ? .6 + .4 * (a.t / .55) : 1 + .12 * Math.sin(a.t * 10) * Math.max(0, 1 - (a.t - .55) * 1.5));
    const spin = a.t < .55 ? (1 - a.t / .55) * TAU * 2 : Math.sin(a.t * 5) * .15;
    x.save(); x.globalAlpha = fade; x.translate(Math.round(px), Math.round(py)); x.rotate(spin); x.scale(sc, sc); x.drawImage(g, -g.width / 2, -g.height / 2); x.restore();
    // sparkles orbiting
    if (a.t > .55) for (let j = 0; j < 6; j++) { const ang = t * 3 + j / 6 * TAU, r = 20 + Math.sin(t * 4 + j) * 3; if (Math.sin(t * 9 + j * 2) > -.2) { x.fillStyle = j % 2 ? a.col : '#ffffff'; x.globalAlpha = fade; x.fillRect(Math.round(px + Math.cos(ang) * r), Math.round(py + Math.sin(ang) * r * .7), 1, 1); x.globalAlpha = 1; } }
  }
}

/* ---------- HUD: equipped weapon + XP bar ---------- */
let wHudSig = '';
function updateWeaponHUD() {
  const el = $('#wpnBox'); if (!el) return;
  const i = S.equip, W = WEAPONS[i], L = weaponLevel(i), xp = weaponXp(i), a = wXpFor(L), b = wXpFor(L + 1);
  const sig = i + '|' + L; if (sig !== wHudSig) { wHudSig = sig; $('#wpnIcon').src = glyphURL('weapon:' + i); $('#wpnName').textContent = W.name; $('#wpnLv').textContent = L >= wMax(i) ? 'MAX' : 'Lv ' + L; $('#wpnBox').classList.toggle('mast', L >= wMax(i)); }
  $('#wpnFill').style.width = (L >= wMax(i) ? 100 : clamp((xp - a) / (b - a) * 100, 0, 100)).toFixed(1) + '%';
}

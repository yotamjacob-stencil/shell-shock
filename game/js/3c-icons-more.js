/* ---------- v1.17 icon pass: one distinct icon per menu, skill, machine, tree node, relic, trip and trial ----------
   Pixel-artist review of the old set: half the buttons shared art (fist x12, banana x11, scroll for both
   Upgrades and Encyclopedia, the Settings button was a speaker, Monkey Storm reused the Thunderstorm cloud,
   upgrade tiers were literally the monkey's own portrait). Rules for this set:
   - every clickable thing gets its own silhouette; families (tap upgrades, dust upgrades...) share a motif
     but sit on a coloured tier plate (bronze -> prism) so no two tiles in a list look alike
   - all art is snapped to a 32px grid and the shared palette by pixelize() in 3b-icons.js */

// draw any icon spec into a context (used by the cache and by composites)
function drawSpecInto(x, name) {
  if (name.startsWith('tier:')) { const p = name.split(':'), k = +p[1]; drawTierPlate(x, k); subIcon(x, p.slice(2).join(':'), .74, 0, -.4); return; }
  if (name.startsWith('monkey:')) drawMonkeyPortrait(x, MONKEYS[+name.split(':')[1]] || MONKEYS[0]);
  else if (name.startsWith('hero:')) drawMonkeyPortrait(x, HERO_BY_ID[name.split(':')[1]] || HEROES[0]);
  else if (name.startsWith('cos:')) drawCosIcon(x, name.split(':')[1], name.split(':')[2]);
  else if (name.startsWith('weapon:')) drawWeaponIcon(x, WEAPONS[+name.split(':')[1]] || WEAPONS[0]);
  else if (name === 'monkey') drawMonkeyPortrait(x, MONKEYS[0]);
  else (ICONS[name] || ICONS.star)(x);
}
function subIcon(x, name, s = 1, dx = 0, dy = 0, rot = 0) { x.save(); x.translate(12 + dx, 12 + dy); if (rot) x.rotate(rot); x.scale(s, s); x.translate(-12, -12); drawSpecInto(x, name); x.restore(); }
function burst(x, cx, cy, R, r, n, col, rot = 0) { shape(x, pPoly(starPts(cx, cy, R, r, n, rot)), col, { shade: false, lw: 1 }); }
function speedLines(x, lines, col = '#ffffff') { for (const [a, b, c, d] of lines) oline(x, [[a, b], [c, d]], col, .9); }
const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const RAMP = { steel: ['#262b44', '#5a6988', '#c0cbdc', '#ffffff'], gold: ['#733e39', '#f77622', '#feae34', '#fee761'], stone: ['#3e2731', '#8b9bb4', '#c28569', '#ead4aa'], gloom: ['#262b44', '#3a4466', '#5a6988', '#8b9bb4'], bone: ['#3e2731', '#c28569', '#ead4aa', '#ffffff'], dusk: ['#3e2731', '#733e39', '#b86f50', '#e4a672'] };
// redraw an existing icon in a material ramp (steel fist, golden monkey, stone banana); outlines stay dark
function recolor(x, spec, ramp, s = 1, dx = 0, dy = 0) {
  const c = document.createElement('canvas'); c.width = c.height = 96; const t = c.getContext('2d', { willReadFrequently: true }); t.scale(4, 4); t.lineJoin = 'round'; t.lineCap = 'round';
  subIcon(t, spec, s, dx, dy);
  const im = t.getImageData(0, 0, 96, 96), d = im.data, R = RAMP[ramp].map(hexRGB);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue; const L = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; if (L < .17) continue;
    const f = Math.min(.999, (L - .17) / .83) * (R.length - 1), k = Math.floor(f), u = f - k;
    for (let j = 0; j < 3; j++) d[i + j] = R[k][j] + (R[k + 1][j] - R[k][j]) * u;
  }
  t.putImageData(im, 0, 0); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(c, 0, 0); x.restore();
}
const TIER_COL = ['#b86f50', '#c0cbdc', '#fee761', '#63c74d', '#0099db', '#b55088', '#e43b44', '#3a4466', '#2ce8f5', '#ffffff'];
function drawTierPlate(x, k) {
  k = Math.max(0, Math.min(9, k | 0)); const col = TIER_COL[k];
  shape(x, pRect(1, 1, 22, 22, 5), col, { sd: .25, hl: .55, after: k === 9 ? x => { const g = x.createLinearGradient(1, 1, 23, 23); ['#e43b44', '#feae34', '#fee761', '#63c74d', '#2ce8f5', '#b55088'].forEach((c, i) => g.addColorStop(i / 5, c)); x.fillStyle = g; x.fillRect(0, 0, 24, 24); } : null });
  shape(x, pRect(3.2, 3.2, 17.6, 17.6, 3.4), k === 9 ? '#262b44' : darken(col, k === 2 ? .62 : k === 8 ? .7 : .55), { shade: false, lw: .7 });
  if (k >= 7) { sparkle(x, 3.4, 3.4, 2.2, k === 9 ? '#2ce8f5' : '#fee761'); sparkle(x, 20.6, 20.6, 1.8, k === 9 ? '#f6757a' : '#fee761'); }
}

Object.assign(ICONS, {
  /* ---- menu ---- */
  troop(x) { recolor(x, 'monkey', 'dusk', .52, -6.6, -3.6); recolor(x, 'monkey', 'dusk', .52, 6.6, -3.6); subIcon(x, 'monkey:0', .7, 0, 3.4); },
  levelup(x) {
    shape(x, pRect(4.5, 18.8, 15, 3.4, 1.2), '#feae34');
    const chev = dy => pPoly([[12, 2.5 + dy], [21, 11 + dy], [16.6, 11 + dy], [12, 6.8 + dy], [7.4, 11 + dy], [3, 11 + dy]]);
    shape(x, chev(6.6), '#3e8948'); shape(x, chev(0), '#63c74d', { gloss: [9, 6.6, 1.8, .7] });
    sparkle(x, 20.4, 3.4, 2.6, '#fee761');
  },
  book(x) {
    shape(x, pPoly([[1, 6.5], [12, 8.8], [23, 6.5], [23, 20.6], [12, 22.8], [1, 20.6]]), '#68386c');
    shape(x, pPoly([[2.4, 4.4], [11.6, 6.6], [11.6, 20.6], [2.4, 18.6]]), '#fff8ec', { sd: .12 });
    shape(x, pPoly([[21.6, 4.4], [12.4, 6.6], [12.4, 20.6], [21.6, 18.6]]), '#ead4aa', { sd: .12 });
    x.strokeStyle = 'rgba(90,60,40,.7)'; x.lineWidth = .7; x.beginPath();
    for (let k = 0; k < 4; k++) { x.moveTo(4, 7.8 + k * 2.7); x.lineTo(10, 9.2 + k * 2.7); x.moveTo(14, 9.2 + k * 2.7); x.lineTo(19, 8 + k * 2.7); } x.stroke();
    shape(x, pPoly([[16, 7.6], [18.2, 7.1], [18.2, 23], [17.1, 21.6], [16, 23]]), '#e43b44', { lw: .9, shade: false });
  },
  tools(x) {
    oline(x, [[6, 6], [13.6, 13.6]], '#c0cbdc', 1.2);
    oline(x, [[14, 14], [19.4, 19.4]], '#e43b44', 3.4); x.strokeStyle = '#f6757a'; x.lineWidth = .9; x.beginPath(); x.moveTo(14.8, 13.4); x.lineTo(18.8, 17.4); x.stroke();
    oline(x, [[4.6, 19.4], [15, 9]], '#8b9bb4', 2.6);
    shape(x, pCirc(16.8, 7.2, 4.4), '#c0cbdc', { gloss: [15.4, 5.8, 1.1, .7] });
    x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); pPoly([[15.8, 6.2], [17.8, 8.2], [23.4, 2.6], [21.4, .6]])(x); x.fill(); x.restore();
    x.strokeStyle = ICON.OUT; x.lineWidth = 1; x.beginPath(); x.moveTo(20.4, 1.8); x.lineTo(15.8, 6.2); x.lineTo(17.8, 8.2); x.lineTo(22.2, 3.8); x.stroke();
    shape(x, pCirc(4.8, 19.2, 1.3), '#181425', { shade: false, lw: .7 });
  },
  ytree(x) {
    shape(x, pEll(12, 21.6, 8.4, 1.8), '#265c42', { shade: false, lw: 1 });
    shape(x, pPoly([[10.2, 21.5], [13.8, 21.5], [13, 14], [15.8, 11], [14.6, 10.2], [12, 12.6], [9.4, 10], [8.2, 10.8], [11, 14]]), '#733e39', { sd: .25 });
    shape(x, pMany(pCirc(12, 7.4, 5.8), pCirc(6.4, 10.4, 4.1), pCirc(17.6, 10.4, 4.1)), '#63c74d', { outlineFirst: true, gloss: [9.6, 4.8, 1.8, 1] });
    for (const [a, b] of [[7.2, 10.8], [12.6, 6.2], [16.8, 11.4]]) { shape(x, pCirc(a, b, 2.2), '#ffffff', { lw: .8, shade: false }); shape(x, pCirc(a + .2, b + .1, 1.05), '#feae34', { lw: 0, shade: false }); }
    sparkle(x, 20.8, 3.2, 2.3, '#fee761');
  },
  herocape(x) {
    shape(x, x => { x.moveTo(7, 3.5); x.lineTo(17, 3.5); x.quadraticCurveTo(19, 13, 22, 21.5); x.quadraticCurveTo(18, 19.5, 16, 21.8); x.quadraticCurveTo(14, 19.6, 12, 22); x.quadraticCurveTo(10, 19.6, 8, 21.8); x.quadraticCurveTo(6, 19.5, 2, 21.5); x.quadraticCurveTo(5, 13, 7, 3.5); x.closePath(); }, '#e43b44', { gloss: [8.4, 9, 1, 3.4] });
    x.strokeStyle = 'rgba(80,10,30,.55)'; x.lineWidth = .8; x.beginPath(); x.moveTo(9.4, 8); x.quadraticCurveTo(8.8, 15, 7.6, 20.6); x.moveTo(14.6, 8); x.quadraticCurveTo(15.2, 15, 16.4, 20.6); x.stroke();
    shape(x, pRect(5.4, 2, 13.2, 3.4, 1.6), '#feae34');
    shape(x, pCirc(12, 12.4, 3.9), '#feae34', { lw: .9 }); shape(x, pPoly(starPts(12, 12.6, 2.9, 1.2)), '#fff6b0', { lw: .6, shade: false });
  },
  amulet(x) {
    x.strokeStyle = ICON.OUT; x.lineWidth = 2.8; x.beginPath(); x.moveTo(4, 1.6); x.quadraticCurveTo(5, 11, 12, 11.5); x.quadraticCurveTo(19, 11, 20, 1.6); x.stroke();
    x.strokeStyle = '#feae34'; x.lineWidth = 1.2; x.setLineDash([1.4, .8]); x.stroke(); x.setLineDash([]);
    shape(x, pPoly([[12, 9.4], [18.6, 14.6], [12, 22.6], [5.4, 14.6]]), '#feae34', { gloss: [9.4, 13, 1, 1.5] });
    shape(x, pPoly([[12, 12], [15.6, 14.8], [12, 19.4], [8.4, 14.8]]), '#b55088', { lw: .8, gloss: [11, 14, .7, 1.1] });
    sparkle(x, 19, 19.6, 2.2);
  },
  satchel(x) {
    x.strokeStyle = ICON.OUT; x.lineWidth = 3; x.beginPath(); x.moveTo(6.5, 9); x.quadraticCurveTo(6.5, 2, 12, 2); x.quadraticCurveTo(17.5, 2, 17.5, 9); x.stroke();
    x.strokeStyle = '#733e39'; x.lineWidth = 1.3; x.stroke();
    shape(x, pRect(3, 7.5, 18, 14.5, 3), '#b86f50', { gloss: [6.4, 10, 1.6, 1] });
    shape(x, x => { x.moveTo(3, 10.5); x.quadraticCurveTo(3, 7.5, 6, 7.5); x.lineTo(18, 7.5); x.quadraticCurveTo(21, 7.5, 21, 10.5); x.lineTo(21, 13); x.quadraticCurveTo(12, 16.4, 3, 13); x.closePath(); }, '#d77643');
    shape(x, pRect(10.2, 12.2, 3.6, 3.6, .8), '#feae34', { lw: .9 });
    subIcon(x, 'banana', .32, 5, 5.6);
  },
  /* ---- skills ---- */
  frenzy(x) {
    burst(x, 13, 12, 11.6, 7, 10, '#e43b44', .2); burst(x, 13, 12, 8.4, 5.4, 10, '#f77622', .5);
    subIcon(x, 'fist', .76, 1.2, .2);
    speedLines(x, [[1.4, 7, 4.8, 7], [.8, 12, 4.2, 12], [1.4, 17, 4.8, 17]]);
  },
  bananarush(x) {
    shape(x, pPoly([[14.6, 1], [8.6, 10.6], [12.2, 10.6], [9.6, 18], [17.6, 7.6], [13.8, 7.6], [16.6, 1]]), '#2ce8f5', { lw: 1, shade: false });
    subIcon(x, 'banana', .78, 2.4, 1.6, -.12);
    speedLines(x, [[1.2, 9.6, 5, 9.6], [.8, 13.8, 4.6, 13.8], [1.6, 18, 5.4, 18]], '#fee761');
  },
  fever(x) {
    shape(x, x => { x.moveTo(3.6, 20); x.quadraticCurveTo(1.6, 12, 6.2, 7.6); x.quadraticCurveTo(6.4, 11.6, 9, 12.4); x.quadraticCurveTo(8.4, 5.6, 13, 1.6); x.quadraticCurveTo(13, 7.6, 16, 9.4); x.quadraticCurveTo(16.8, 6.4, 18.2, 5.2); x.quadraticCurveTo(22.8, 12, 20.4, 20); x.closePath(); }, '#e43b44', { shade: false, after: x => { x.fillStyle = '#f77622'; x.beginPath(); x.moveTo(6, 21); x.quadraticCurveTo(5, 14, 9, 11); x.quadraticCurveTo(10, 14, 12.6, 9); x.quadraticCurveTo(15, 13, 16.6, 11.6); x.quadraticCurveTo(19.4, 15, 18.4, 21); x.closePath(); x.fill(); } });
    shape(x, pEll(12, 20.6, 7.4, 2.3), '#f77622', { shade: false, lw: 1 }); shape(x, pEll(12, 18.4, 7.4, 2.3), '#feae34', { shade: false, lw: 1 });
    shape(x, pCirc(12, 12, 5.8), '#feae34', { gloss: [9.8, 10, 1.5, .9], after: x => { x.strokeStyle = 'rgba(150,70,0,.6)'; x.lineWidth = .7; x.beginPath(); x.arc(12, 12, 3.9, 0, TAU); x.stroke(); } });
    sparkle(x, 19.6, 3.4, 2.4, '#fee761');
  },
  megabomb(x) {
    burst(x, 18.6, 4.6, 5.6, 2.4, 8, '#feae34'); burst(x, 18.6, 4.6, 3, 1.4, 8, '#ffffff');
    subIcon(x, 'bomb', 1.06, -.6, .9);
    shape(x, pMany(pCirc(11.2, 14.8, 3.2), pRect(9.4, 16.4, 3.6, 2.8, .6)), '#ffffff', { lw: .8, shade: false });
    x.fillStyle = '#181425'; x.fillRect(9.7, 14.2, 1.3, 1.4); x.fillRect(11.5, 14.2, 1.3, 1.4); x.fillRect(10.6, 17.4, .6, 1.4);
  },
  mstorm(x) {
    const bolt = (ox, oy) => shape(x, pPoly([[9 + ox, 13 + oy], [5.6 + ox, 19.4 + oy], [8.6 + ox, 19.4 + oy], [6.6 + ox, 23.2 + oy], [12.6 + ox, 16.6 + oy], [9.6 + ox, 16.6 + oy], [11.8 + ox, 13 + oy]]), '#fee761', { lw: 1, shade: false });
    bolt(0, -.2); bolt(8.4, -1.6);
    shape(x, pMany(pCirc(7, 10.4, 4.6), pCirc(12.4, 7.2, 6), pCirc(17.6, 10.6, 4.4), pRect(6.4, 9.6, 11.6, 5.4, 1.6)), '#68386c', { outlineFirst: true, sd: .2, hl: .28 });
    x.globalAlpha = .9; shape(x, pMany(pCirc(8.6, 8.6, 1.4), pCirc(15.8, 8.6, 1.4), pEll(12.2, 9.8, 3.4, 3)), '#c0cbdc', { lw: .7, shade: false }); x.globalAlpha = 1;
    x.fillStyle = '#181425'; x.fillRect(10.6, 9, 1, 1.2); x.fillRect(13, 9, 1, 1.2); x.fillRect(11.4, 11.2, 1.6, .7);
  },
  /* ---- machines ---- */
  robot(x) {
    oline(x, [[12, 4.6], [12, 2]], '#8b9bb4', 1); shape(x, pCirc(12, 2, 1.5), '#e43b44', { lw: .8, shade: false });
    shape(x, pRect(2.4, 8, 2.4, 4.8, 1), '#8b9bb4', { lw: .8 }); shape(x, pRect(19.2, 8, 2.4, 4.8, 1), '#8b9bb4', { lw: .8 });
    shape(x, pRect(4.5, 4.6, 15, 11.4, 2.4), '#c0cbdc', { gloss: [7.6, 7, 1.6, .8] });
    shape(x, pRect(6.6, 7.2, 10.8, 5, 1.6), '#181425', { shade: false, lw: .8 });
    x.fillStyle = '#2ce8f5'; x.fillRect(8, 8.6, 2.6, 2.2); x.fillRect(13.4, 8.6, 2.6, 2.2);
    shape(x, pRect(8.4, 15.6, 7.2, 2.6, .8), '#8b9bb4');
    shape(x, pRect(10.5, 17.6, 3, 5, 1.4), '#c0cbdc');
    x.fillStyle = '#fee761'; x.fillRect(7, 21.4, 2, 1); x.fillRect(15, 21.4, 2, 1);
  },
  contract(x) {
    shape(x, pRect(3.6, 2.4, 14.6, 19.4, 1), '#fff8ec', { sd: .12 });
    x.strokeStyle = 'rgba(90,60,40,.65)'; x.lineWidth = .7; x.beginPath(); for (const y of [5.6, 8, 10.4, 12.8]) { x.moveTo(6, y); x.lineTo(y === 12.8 ? 11.6 : 15.8, y); } x.stroke();
    x.strokeStyle = '#124e89'; x.lineWidth = .8; x.beginPath(); x.moveTo(5.6, 17.6); x.bezierCurveTo(7, 14.6, 8, 19.6, 9.4, 16.6); x.bezierCurveTo(10.2, 15.4, 10.6, 18.4, 12, 17); x.stroke();
    shape(x, pPoly(starPts(17, 17.6, 5, 3.9, 12)), '#e43b44', { lw: 1 });
    subIcon(x, 'banana', .34, 5, 5.6);
  },
  wand(x) {
    oline(x, [[3.6, 20.4], [14.4, 9.6]], '#3a4466', 2.2); oline(x, [[12.4, 11.6], [14.4, 9.6]], '#ffffff', 2.2);
    shape(x, pPoly(starPts(16.8, 7.2, 5.8, 2.5)), '#fee761', { gloss: [15.2, 5.4, 1, .6] });
    sparkle(x, 21.2, 14.4, 2.2, '#2ce8f5'); sparkle(x, 8.6, 3.6, 1.9, '#b55088'); sparkle(x, 20.4, 20.4, 1.4, '#fee761');
  },
  anvil(x) {
    shape(x, pPoly([[1.6, 9], [20.6, 9], [20.6, 11.4], [16, 13.4], [16, 16], [18.6, 19.2], [6.4, 19.2], [9, 16], [9, 13.4], [6.4, 12.6], [1.6, 10.6]]), '#5a6988', { gloss: [12, 10, 4, .6] });
    shape(x, pRect(5.4, 19, 14.2, 3.4, .8), '#3a4466');
    sparkle(x, 8, 5, 2.6, '#feae34'); sparkle(x, 13.6, 3.4, 2, '#fee761'); sparkle(x, 19, 5.6, 1.6, '#f77622');
  },
  clipboard(x) {
    shape(x, pRect(4, 3.4, 16, 19.2, 1.6), '#b86f50');
    shape(x, pRect(6, 6, 12, 15, .6), '#fff8ec', { sd: .1, lw: .8 });
    shape(x, pRect(8.4, 1.6, 7.2, 3.8, 1.2), '#c0cbdc');
    for (let k = 0; k < 3; k++) { const y = 9.4 + k * 4; x.strokeStyle = '#3e8948'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(7.4, y); x.lineTo(8.4, y + 1); x.lineTo(10.2, y - 1.2); x.stroke(); x.strokeStyle = 'rgba(90,60,40,.65)'; x.lineWidth = .7; x.beginPath(); x.moveTo(11.4, y); x.lineTo(16.4, y); x.stroke(); }
  },
  flag(x) {
    shape(x, pEll(7, 21.8, 5, 1.6), '#3e8948', { lw: 1, shade: false });
    oline(x, [[6, 21.6], [6, 2.4]], '#733e39', 1.5);
    shape(x, x => { x.moveTo(6.8, 3); x.quadraticCurveTo(11, 1.4, 14, 3.4); x.quadraticCurveTo(17, 5.4, 21.4, 3.6); x.lineTo(21.4, 12.2); x.quadraticCurveTo(17, 14, 14, 12); x.quadraticCurveTo(11, 10, 6.8, 11.6); x.closePath(); }, '#0099db', { gloss: [10, 5, 1.6, .6] });
    shape(x, pMany(pEll(14, 8.6, 1.9, 1.6), pCirc(11.6, 6, .8), pCirc(13.4, 5.2, .8), pCirc(15.4, 5.4, .8), pCirc(17, 6.6, .8)), '#ffffff', { lw: 0, shade: false });
  },
  nest(x) {
    shape(x, pEll(12, 12.4, 9.4, 2.8), '#3e2731', { shade: false, lw: 1 });
    shape(x, pEll(12, 8.8, 4.6, 6), '#fbf8f0', { gloss: [10.2, 5.8, 1.1, 1.7] });
    shape(x, x => { x.moveTo(21.8, 12.4); x.ellipse(12, 12.4, 9.8, 8.6, 0, 0, Math.PI); x.quadraticCurveTo(12, 16.4, 21.8, 12.4); x.closePath(); }, '#b86f50', { sd: .22, after: x => {
      x.lineWidth = .7; for (const [c, o] of [['#733e39', 0], ['#e4a672', 1.3]]) { x.strokeStyle = c; x.beginPath(); for (let k = 0; k < 4; k++) { const y = 15.6 + k * 1.7 + o * .6; x.moveTo(3 + k * 1.4, y - 1); x.quadraticCurveTo(12, y + 2.6, 21 - k * 1.4, y - 1); } x.stroke(); } } });
    oline(x, [[3.4, 12.6], [.6, 10.6]], '#b86f50', .9); oline(x, [[20.4, 13.4], [23.4, 11.2]], '#b86f50', .9); oline(x, [[9, 15], [6.6, 12.2]], '#e4a672', .7);
  },

  /* ---- yolk tree ---- */
  awaken(x) {
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; oline(x, [[12 + Math.cos(a) * 8.6, 12 + Math.sin(a) * 8.6], [12 + Math.cos(a) * 11, 12 + Math.sin(a) * 11]], '#fee761', 1.2); }
    subIcon(x, 'yolk', .78);
  },
  ironfist(x) { recolor(x, 'fist', 'steel', .96); x.fillStyle = '#ffffff'; for (const [a, b] of [[7, 6.6], [10.4, 6.6], [13.8, 6.6], [17.2, 6.6]]) x.fillRect(a, b, .9, .9); sparkle(x, 20.6, 4, 2); },
  crack(x) {
    shape(x, pEll(12, 13, 7.8, 9.8), '#fbf8f0', { gloss: [9, 8, 1.6, 2.4] });
    const pts = [[13.2, 3.4], [10.6, 8], [14.2, 10.6], [10, 14.6], [13.4, 17.2], [11, 22.6]];
    x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.strokeStyle = ICON.OUT; x.lineWidth = 2.2; x.stroke(); x.strokeStyle = '#feae34'; x.lineWidth = .8; x.stroke();
    shape(x, pPoly([[19.4, 3.6], [22.6, 5], [20.6, 7.4]]), '#fbf8f0', { lw: .8, shade: false }); shape(x, pPoly([[1.6, 7.4], [4.4, 6.2], [3.6, 9.6]]), '#fbf8f0', { lw: .8, shade: false });
  },
  rage(x) {
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) oline(x, [[12 + sx * 2.4, 12 + sy * 9.4], [12 + sx * 9.4, 12 + sy * 2.4]], '#e43b44', 2.4, [12 + sx * 2.6, 12 + sy * 2.6]);
    sparkle(x, 12, 12, 2.6, '#f77622');
  },
  gauntlet(x) { recolor(x, 'fist', 'gold', .84, 0, 2.4); subIcon(x, 'crown', .46, 0, -8.2); sparkle(x, 3, 13, 1.8, '#fee761'); },
  briefcase(x) {
    x.strokeStyle = ICON.OUT; x.lineWidth = 3; x.strokeRect(8.6, 3.4, 6.8, 4.6); x.strokeStyle = '#733e39'; x.lineWidth = 1.2; x.strokeRect(8.6, 3.4, 6.8, 4.6);
    shape(x, pRect(2.4, 7, 19.2, 13.8, 1.8), '#b86f50', { gloss: [6, 9.4, 2, .7] });
    shape(x, pRect(2.4, 11.8, 19.2, 1.4, 0), '#733e39', { shade: false, lw: .7 });
    shape(x, pRect(10.3, 10.6, 3.4, 3.6, .6), '#feae34', { lw: .9 });
    subIcon(x, 'banana', .3, 5.4, 4.4);
  },
  rocket(x) {
    shape(x, pPoly([[6.6, 14.8], [1.2, 22.8], [9.2, 17.4]]), '#f77622', { shade: false, lw: 1 }); shape(x, pPoly([[6.8, 15.8], [3.6, 20.6], [8.4, 17.2]]), '#fee761', { shade: false, lw: 0 });
    shape(x, pPoly([[8.4, 12.4], [3.8, 12.2], [6.2, 15.8]]), '#e43b44', { lw: .9 }); shape(x, pPoly([[11.6, 15.6], [11.8, 20.2], [8.2, 17.8]]), '#e43b44', { lw: .9 });
    shape(x, pEll(13, 11, 8.6, 3.8, -Math.PI / 4), '#ffffff', { gloss: [12, 9, 1, 2.4], after: x => { x.fillStyle = '#e43b44'; x.beginPath(); x.arc(20.4, 3.6, 4.4, 0, TAU); x.fill(); } });
    shape(x, pCirc(14.2, 9.8, 2), '#0099db', { lw: .9, gloss: [13.6, 9.2, .6, .4] });
  },
  brain(x) {
    shape(x, pMany(pCirc(7.6, 10, 5), pCirc(12.4, 7.4, 5.4), pCirc(16.6, 10.4, 5), pCirc(9.4, 14.6, 4.6), pCirc(15, 14.8, 4.6)), '#f6757a', { outlineFirst: true, gloss: [9, 6.2, 1.6, .8] });
    x.strokeStyle = '#b55088'; x.lineWidth = .8; x.beginPath(); x.moveTo(12.4, 3.4); x.quadraticCurveTo(11.2, 11, 12.4, 19);
    x.moveTo(5, 9); x.quadraticCurveTo(7.6, 8, 8.4, 11); x.moveTo(15.6, 6); x.quadraticCurveTo(17, 9, 19.6, 9); x.moveTo(8, 15); x.quadraticCurveTo(10, 13.4, 10.4, 16.6); x.moveTo(14.4, 13.4); x.quadraticCurveTo(16.4, 16.4, 18.4, 14.4); x.stroke();
    sparkle(x, 2.4, 3, 1.8, '#2ce8f5'); sparkle(x, 21.6, 20.4, 1.8, '#2ce8f5'); sparkle(x, 3, 20.8, 1.4, '#fee761');
  },
  pricetag(x) {
    oline(x, [[16.6, 7], [22.4, 1.2]], '#ead4aa', .8, [21, 5.6]);
    shape(x, pPoly([[2.4, 11.4], [11, 2.8], [20.8, 3], [21, 12.8], [12.4, 21.4]]), '#feae34', { gloss: [12, 6, 2, .8] });
    shape(x, pCirc(16.6, 7.2, 1.7), '#181425', { shade: false, lw: .8 });
    oline(x, [[8.8, 15.2], [14, 10]], '#e43b44', .9);
    shape(x, pCirc(9.6, 10.8, 1.3), '#e43b44', { lw: .7, shade: false }); shape(x, pCirc(13.4, 14.4, 1.3), '#e43b44', { lw: .7, shade: false });
  },
  clover(x) {
    oline(x, [[12, 13], [15.4, 22.4]], '#3e8948', 1.3, [12.4, 19]);
    const L = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; L.push(pCirc(12 + Math.cos(a) * 4.6, 10.6 + Math.sin(a) * 4.6, 3.9)); }
    shape(x, pMany(...L), '#63c74d', { outlineFirst: true, gloss: [8.4, 6.8, 1.6, .9] });
    x.strokeStyle = '#265c42'; x.lineWidth = .7; x.beginPath(); x.moveTo(6.4, 5); x.lineTo(17.6, 16.2); x.moveTo(17.6, 5); x.lineTo(6.4, 16.2); x.stroke();
    sparkle(x, 20.6, 3, 2.2, '#fee761');
  },
  sunset(x) {
    for (let i = 0; i < 7; i++) { const a = Math.PI + (i + .5) * Math.PI / 7; oline(x, [[12 + Math.cos(a) * 10, 14.6 + Math.sin(a) * 10], [12 + Math.cos(a) * 11.8, 14.6 + Math.sin(a) * 11.8]], '#fee761', .9); }
    shape(x, x => { x.moveTo(3, 14.6); x.arc(12, 14.6, 9, Math.PI, 0); x.closePath(); }, '#f77622', { after: x => { x.fillStyle = '#feae34'; x.beginPath(); x.arc(12, 14.6, 6.2, Math.PI, 0); x.fill(); } });
    x.strokeStyle = ICON.OUT; x.lineWidth = 1; x.beginPath(); x.moveTo(12, 14.4); x.lineTo(12, 9); x.moveTo(12, 14.4); x.lineTo(15.8, 12); x.stroke();
    shape(x, pRect(1.6, 14.6, 20.8, 2.2, .4), '#124e89', { shade: false, lw: .9 });
    shape(x, pRect(4.6, 18, 14.8, 1.8, .4), '#0099db', { shade: false, lw: .9 }); shape(x, pRect(7.8, 20.8, 8.4, 1.6, .4), '#0099db', { shade: false, lw: .9 });
    x.fillStyle = '#fee761'; x.fillRect(9.4, 15.2, 5.2, .8); x.fillRect(10.4, 18.5, 3.2, .7);
  },
  vortex(x) {
    const pts = []; for (let t = 0; t <= Math.PI * 3.4; t += .12) { const r = 1 + t * 1.02; pts.push([12 + Math.cos(t) * r, 12 + Math.sin(t) * r * .92]); }
    const path = () => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); };
    path(); x.strokeStyle = ICON.OUT; x.lineWidth = 3.6; x.stroke(); path(); x.strokeStyle = '#b55088'; x.lineWidth = 1.9; x.stroke(); path(); x.strokeStyle = '#f6757a'; x.lineWidth = .7; x.stroke();
    for (const k of [18, 36, 58, 80]) { const p = pts[Math.min(k, pts.length - 1)]; shape(x, pPoly([[p[0], p[1] - 1.8], [p[0] + 1.4, p[1]], [p[0], p[1] + 1.8], [p[0] - 1.4, p[1]]]), '#feae34', { lw: .7, shade: false }); }
    sparkle(x, 12, 12, 2.4);
  },
  midas(x) { recolor(x, 'monkey', 'gold', .92, 0, .6); sparkle(x, 3, 3.6, 2.2, '#fee761'); sparkle(x, 21, 19.6, 1.8, '#ffffff'); },
  pillow(x) {
    shape(x, x => { x.moveTo(2.6, 11.6); x.quadraticCurveTo(12, 8, 21.4, 11.6); x.quadraticCurveTo(23, 16.4, 21.4, 21.2); x.quadraticCurveTo(12, 23.4, 2.6, 21.2); x.quadraticCurveTo(1, 16.4, 2.6, 11.6); x.closePath(); }, '#c0cbdc', { gloss: [6.6, 13.4, 1.8, .8], after: x => { x.strokeStyle = 'rgba(90,105,136,.6)'; x.lineWidth = .7; x.beginPath(); x.moveTo(7, 16); x.quadraticCurveTo(12, 18.4, 17, 16); x.stroke(); } });
    x.font = 'bold 7px "Pixelify Sans", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 2; x.strokeStyle = ICON.OUT;
    for (const [s, a, b] of [['Z', 9, 5.4], ['z', 15, 3.6], ['z', 19.6, 1.8]]) { x.font = `bold ${s === 'Z' ? 7.4 : 5.4}px "Pixelify Sans", Arial, sans-serif`; x.strokeText(s, a, b); x.fillStyle = '#2ce8f5'; x.fillText(s, a, b); }
  },
  blueprint(x) {
    shape(x, pRect(3, 4, 18.6, 16, 1), '#124e89', { sd: .1, after: x => { x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = .4; x.beginPath(); for (let k = 5.5; k < 22; k += 2.6) { x.moveTo(k, 4); x.lineTo(k, 20); } for (let k = 6; k < 20; k += 2.6) { x.moveTo(3, k); x.lineTo(21.6, k); } x.stroke(); } });
    shape(x, pRect(1.6, 3, 2.8, 18, 1.3), '#0099db');
    const g = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + .1, r = i % 2 ? 4.4 : 6, w = .18; g.push([13 + Math.cos(a - w) * r, 12 + Math.sin(a - w) * r], [13 + Math.cos(a + w) * r, 12 + Math.sin(a + w) * r]); }
    x.beginPath(); pPoly(g)(x); x.moveTo(15, 12); x.arc(13, 12, 2, 0, TAU); x.strokeStyle = '#ffffff'; x.lineWidth = .9; x.stroke();
  },
  battery(x) {
    shape(x, pRect(3.4, 6.4, 15.6, 11.4, 1.8), '#3a4466', { gloss: [6, 8, 1.6, .6] });
    shape(x, pRect(18.8, 9.4, 2.6, 5.2, .8), '#8b9bb4', { lw: .9 });
    for (let k = 0; k < 3; k++) shape(x, pRect(5.4 + k * 4.4, 8.4, 3.4, 7.4, .6), k < 2 ? '#63c74d' : '#3e8948', { lw: .7, shade: false });
    shape(x, pPoly([[13, 1.4], [9.2, 7.6], [11.8, 7.6], [10.2, 12.4], [15.4, 5.6], [12.8, 5.6], [14.6, 1.4]]), '#fee761', { lw: .9, shade: false });
  },
  infinity(x) {
    const path = () => { x.beginPath(); for (let i = 0; i <= 64; i++) { const t = i / 64 * TAU, d = 1 + Math.sin(t) ** 2, px = 12 + 9 * Math.cos(t) / d, py = 12.4 + 9 * Math.sin(t) * Math.cos(t) / d; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); };
    path(); x.strokeStyle = ICON.OUT; x.lineWidth = 4.6; x.stroke(); path(); x.strokeStyle = '#0099db'; x.lineWidth = 2.6; x.stroke(); path(); x.strokeStyle = '#2ce8f5'; x.lineWidth = 1; x.stroke();
    sparkle(x, 19.6, 4.6, 2.4); sparkle(x, 4.6, 19.4, 1.6, '#2ce8f5');
  },
  /* ---- relics ---- */
  fossil(x) {
    shape(x, pRect(1.6, 2.6, 20.8, 19.6, 4), '#8b9bb4', { sd: .25, after: x => { x.fillStyle = 'rgba(58,68,102,.5)'; for (const [a, b] of [[4, 6], [18, 18], [17, 5], [5, 19]]) x.fillRect(a, b, 1.2, 1.2); } });
    recolor(x, 'banana', 'bone', .8, .2, .2);
    x.strokeStyle = 'rgba(62,39,49,.75)'; x.lineWidth = .6; x.beginPath(); x.moveTo(7.8, 9.6); x.lineTo(9.2, 11); x.moveTo(11.4, 15.6); x.lineTo(12.6, 14.4); x.moveTo(15.4, 16.4); x.lineTo(16.6, 15.6); x.stroke();
  },

  knuckle(x) {
    shape(x, pPoly([[4.6, 12.4], [19.4, 12.4], [16.8, 20.4], [7.2, 20.4]]), '#e4a672', { gloss: [8, 14, 2, .6] });
    shape(x, pRect(1.8, 5.6, 20.4, 8.4, 3.6), '#feae34', { gloss: [5, 7.4, 2, .7] });
    x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); for (const cx of [5.8, 10, 14.2, 18.4]) pCirc(cx, 9.8, 1.6)(x); x.fill(); x.restore();
    x.strokeStyle = ICON.OUT; x.lineWidth = .9; x.beginPath(); for (const cx of [5.8, 10, 14.2, 18.4]) pCirc(cx, 9.8, 1.6)(x); x.stroke();
    sparkle(x, 20.4, 3, 2.2);
  },
  /* ---- trips ---- */
  palm(x) {
    shape(x, pEll(12, 22, 9, 1.8), '#e4a672', { shade: false, lw: 1 });
    oline(x, [[10.6, 21.6], [13.6, 8.6]], '#b86f50', 2.2, [10, 14]);
    x.strokeStyle = '#733e39'; x.lineWidth = .6; x.beginPath(); for (const t of [.25, .45, .65]) { const px = lerp(10.6, 13.6, t) - 1, py = lerp(21.6, 8.6, t); x.moveTo(px - 1, py); x.lineTo(px + 1.4, py - .4); } x.stroke();
    const L = []; for (const a of [-2.9, -2.2, -1.55, -.9, -.2]) L.push(pEll(13.6 + Math.cos(a) * 4.8, 8.4 + Math.sin(a) * 4.2 + 1.6, 5.2, 1.8, a + (a < -1.55 ? -.4 : .4)));
    shape(x, pMany(...L), '#63c74d', { outlineFirst: true, gloss: [11, 5, 1.6, .6] });
    shape(x, pMany(pEll(12.4, 10.8, 1.1, 1.9, .4), pEll(14.6, 11, 1.1, 1.9, -.4)), '#fee761', { lw: .7, shade: false });
  },
  pillar(x) {
    shape(x, pRect(1.8, 19.4, 20.4, 3, .6), '#c0cbdc');
    const col = (x0, top, broken) => {
      shape(x, broken ? pPoly([[x0, top + 1], [x0 + 2, top], [x0 + 3.4, top + 1.6], [x0 + 5.4, top + .4], [x0 + 5.4, 19.4], [x0, 19.4]]) : pRect(x0, top, 5.4, 19.4 - top, 0), '#ead4aa', { sd: .2 });
      x.strokeStyle = 'rgba(115,62,57,.5)'; x.lineWidth = .55; x.beginPath(); for (const d of [1.8, 3.6]) { x.moveTo(x0 + d, top + 2); x.lineTo(x0 + d, 18.8); } x.stroke();
    };
    col(4, 5.6, false); shape(x, pRect(2.6, 3, 8.2, 2.8, .6), '#c0cbdc');
    col(14, 11.4, true);
    shape(x, pPoly([[11.4, 2.4], [21.4, 4.4], [20.8, 6.8], [11, 5]]), '#c0cbdc', { lw: 1 });
    oline(x, [[5, 18.6], [7.4, 14], [5.4, 10.4]], '#3e8948', .8); x.fillStyle = '#63c74d'; x.fillRect(7, 13, 1.4, 1.2); x.fillRect(4.6, 9.6, 1.4, 1.2);
    shape(x, pPoly([[11, 21.2], [13.4, 18.6], [15.6, 19.8], [14.6, 22.2]]), '#ead4aa', { lw: .9 });
  },

  volcano(x) {
    shape(x, pMany(pCirc(10, 3.6, 2.4), pCirc(13.4, 2.6, 2), pCirc(15.4, 4.6, 1.8)), '#8b9bb4', { outlineFirst: true, shade: false });
    shape(x, pPoly([[1.2, 22.4], [8.4, 9], [15.6, 9], [22.8, 22.4]]), '#733e39', { after: x => { x.fillStyle = '#f77622'; x.beginPath(); x.moveTo(9, 9); x.lineTo(15, 9); x.lineTo(16.4, 14); x.lineTo(14.6, 13); x.lineTo(13.6, 18); x.lineTo(12, 12.6); x.lineTo(10.4, 16); x.lineTo(10, 11.6); x.lineTo(8, 13.4); x.closePath(); x.fill(); } });
    shape(x, pEll(12, 9, 3.6, 1.4), '#e43b44', { lw: .9, shade: false });
    shape(x, pEll(12, 6.8, 2, 2.6), '#fbf8f0', { lw: .8 });
    for (const [a, b] of [[5.4, 7], [18.8, 7.4], [17.4, 2]]) shape(x, pCirc(a, b, 1.1), '#f77622', { lw: .7, shade: false });
  },
  portal(x) {
    shape(x, pEll(12, 12, 8.8, 10.4), '#68386c', { after: x => { for (const [r, c] of [[7, '#b55088'], [5.2, '#3a4466'], [3.4, '#262b44'], [1.8, '#181425']]) { x.fillStyle = c; x.beginPath(); x.ellipse(12, 12.4, r * .85, r, 0, 0, TAU); x.fill(); } } });
    x.strokeStyle = '#2ce8f5'; x.lineWidth = .8; x.beginPath(); x.arc(12, 12, 10.6, -2.4, -1.2); x.moveTo(12 + 10.6 * Math.cos(.8), 12 + 10.6 * Math.sin(.8)); x.arc(12, 12, 10.6, .8, 2); x.stroke();
    sparkle(x, 3, 3.4, 1.8, '#fee761'); sparkle(x, 21, 20, 1.6); sparkle(x, 12.4, 12.4, 1.2, '#f6757a');
  },
  /* ---- trials ---- */
  nohands(x) {
    subIcon(x, 'fist', .78, 0, .6);
    x.strokeStyle = ICON.OUT; x.lineWidth = 4.4; x.beginPath(); x.arc(12, 12, 9.8, 0, TAU); x.moveTo(5.1, 5.1); x.lineTo(18.9, 18.9); x.stroke();
    x.strokeStyle = '#e43b44'; x.lineWidth = 2.4; x.beginPath(); x.arc(12, 12, 9.8, 0, TAU); x.moveTo(5.1, 5.1); x.lineTo(18.9, 18.9); x.stroke();
  },
  lonely(x) {
    recolor(x, 'monkey', 'gloom', .74, 0, 4.4);
    shape(x, pMany(pCirc(8.6, 5, 2.8), pCirc(12.4, 3.6, 3.4), pCirc(16, 5.2, 2.6), pRect(8.4, 4.4, 7.8, 3.2, 1)), '#8b9bb4', { outlineFirst: true, shade: false });
    x.fillStyle = '#0099db'; for (const [a, b] of [[9, 9.6], [12.4, 10.6], [15.6, 9.4]]) x.fillRect(a, b, .9, 1.8);
    x.fillStyle = '#2ce8f5'; x.fillRect(9.4, 18.4, .9, 1.6);
  },
  villain(x) {
    shape(x, pRect(7, 1.6, 10, 9, .6), '#5a6988', { gloss: [9, 4, .8, 2] });
    shape(x, pRect(7, 7.6, 10, 1.8, 0), '#e43b44', { lw: .7, shade: false });
    shape(x, pRect(3.2, 10, 17.6, 2.6, 1.2), '#5a6988');
    shape(x, pRect(5.6, 12.4, 12.8, 5.6, 2.4), '#3a4466', { shade: false, lw: .8 });
    x.fillStyle = '#e43b44'; x.fillRect(7.8, 14, 2.6, 1.2); x.fillRect(13.6, 14, 2.6, 1.2); x.fillStyle = '#fee761'; x.fillRect(8.6, 14.2, .8, .8); x.fillRect(14.4, 14.2, .8, .8);
    shape(x, x => { x.moveTo(12, 18.6); x.quadraticCurveTo(8, 17, 6, 19.4); x.quadraticCurveTo(4, 21.6, 3, 19); x.quadraticCurveTo(4, 22.8, 7, 21.4); x.quadraticCurveTo(9.6, 20.4, 12, 20.6); x.quadraticCurveTo(14.4, 20.4, 17, 21.4); x.quadraticCurveTo(20, 22.8, 21, 19); x.quadraticCurveTo(20, 21.6, 18, 19.4); x.quadraticCurveTo(16, 17, 12, 18.6); x.closePath(); }, '#c28569', { lw: .9, gloss: [8, 19.4, 1.2, .5] });
  },
  heart(x) {
    const hp = (cx, cy, s) => x => { x.moveTo(cx, cy + 6.6 * s); x.bezierCurveTo(cx - 9 * s, cy + .4 * s, cx - 6 * s, cy - 6.6 * s, cx, cy - 2.6 * s); x.bezierCurveTo(cx + 6 * s, cy - 6.6 * s, cx + 9 * s, cy + .4 * s, cx, cy + 6.6 * s); x.closePath(); };
    shape(x, hp(11.4, 12.6, 1.18), '#f6757a', { gloss: [7.6, 9, 1.6, 1.1] });
    shape(x, hp(19, 5, .42), '#ff0044', { lw: .8 }); shape(x, hp(4, 19.4, .34), '#b55088', { lw: .7 });
    sparkle(x, 20.6, 18.4, 2); sparkle(x, 3.4, 4, 1.6, '#fee761');
  },
  inflate(x) {
    subIcon(x, 'coin', .66, -3.4, 3.6);
    shape(x, pPoly([[17.4, 1.6], [23, 8.4], [19.6, 8.4], [19.6, 18], [15.2, 18], [15.2, 8.4], [11.8, 8.4]]), '#e43b44', { gloss: [16.4, 6, .8, 1.4] });
  },
  stopwatch(x) {
    shape(x, pRect(10.2, 1.2, 3.6, 2.8, .6), '#8b9bb4', { lw: .9 }); shape(x, pRect(17.6, 4.4, 2.6, 2.2, .5), '#8b9bb4', { lw: .8 });
    shape(x, pCirc(12.6, 13.6, 8.6), '#c0cbdc', { gloss: [9.6, 9.6, 1.6, 1] });
    shape(x, pCirc(12.6, 13.6, 6.4), '#ffffff', { lw: .8, sd: .1 });
    x.strokeStyle = 'rgba(58,68,102,.8)'; x.lineWidth = .7; x.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; x.moveTo(12.6 + Math.cos(a) * 5, 13.6 + Math.sin(a) * 5); x.lineTo(12.6 + Math.cos(a) * 6, 13.6 + Math.sin(a) * 6); } x.stroke();
    x.strokeStyle = '#e43b44'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(12.6, 13.6); x.lineTo(15.8, 9.6); x.stroke();
    speedLines(x, [[.6, 10.6, 2.8, 10.6], [.4, 14, 2.6, 14], [.8, 17.4, 3, 17.4]]);
  },
  lotus(x) {
    shape(x, pEll(12, 20, 9.6, 2.4), '#3e8948', { lw: 1, gloss: [8, 19.4, 2, .5] });
    shape(x, pEll(6.6, 14.4, 2.6, 5.6, -1), '#b55088', { lw: .9 }); shape(x, pEll(17.4, 14.4, 2.6, 5.6, 1), '#b55088', { lw: .9 });
    shape(x, pEll(9, 13.2, 2.6, 6, -.45), '#f6757a', { lw: .9 }); shape(x, pEll(15, 13.2, 2.6, 6, .45), '#f6757a', { lw: .9 });
    shape(x, pEll(12, 12, 2.8, 6.6), '#f6757a', { lw: .9, gloss: [11.2, 9.6, .7, 1.8] });
    x.strokeStyle = ICON.OUT; x.lineWidth = 2; x.beginPath(); x.arc(12, 3.2, 2.4, 0, TAU); x.stroke(); x.strokeStyle = '#fee761'; x.lineWidth = .9; x.stroke();
  },
  /* ---- small action-button glyphs ---- */
  floppy(x) {
    shape(x, pPoly([[3, 3], [17.6, 3], [21, 6.4], [21, 21], [3, 21]]), '#124e89', { gloss: [6, 6, 1.4, .7] });
    shape(x, pRect(6.6, 3, 9.6, 6.4, .4), '#c0cbdc', { lw: .9 }); shape(x, pRect(12.6, 4, 2.2, 4.2, 0), '#3a4466', { lw: 0, shade: false });
    shape(x, pRect(5.6, 12.4, 12.8, 8.6, .6), '#fff8ec', { lw: .9, sd: .1 });
    x.strokeStyle = 'rgba(58,68,102,.6)'; x.lineWidth = .7; x.beginPath(); for (const y of [15, 17.6]) { x.moveTo(7.4, y); x.lineTo(16.6, y); } x.stroke();
  },
  boxout(x) {
    shape(x, pPoly([[2.6, 12], [7, 12], [7, 17.4], [17, 17.4], [17, 12], [21.4, 12], [21.4, 21.6], [2.6, 21.6]]), '#8b9bb4');
    shape(x, pPoly([[12, 1.6], [18.6, 8.4], [14.4, 8.4], [14.4, 15], [9.6, 15], [9.6, 8.4], [5.4, 8.4]]), '#63c74d', { gloss: [11, 5, .8, 1.2] });
  },
  boxin(x) {
    shape(x, pPoly([[2.6, 12], [7, 12], [7, 17.4], [17, 17.4], [17, 12], [21.4, 12], [21.4, 21.6], [2.6, 21.6]]), '#8b9bb4');
    shape(x, pPoly([[12, 16], [18.6, 9.2], [14.4, 9.2], [14.4, 1.6], [9.6, 1.6], [9.6, 9.2], [5.4, 9.2]]), '#0099db', { gloss: [11, 5, .8, 1.2] });
  },
  cloudkey(x) {
    shape(x, pMany(pCirc(7, 12, 4.6), pCirc(12.6, 8.6, 6), pCirc(17.8, 12.4, 4.4), pRect(6.4, 11, 11.8, 5.6, 1.6)), '#c0cbdc', { outlineFirst: true, sd: .18 });
    shape(x, pCirc(9.4, 18.4, 3), '#feae34', { lw: 1 }); shape(x, pCirc(9.4, 18.4, 1.1), '#181425', { lw: 0, shade: false });
    shape(x, pPoly([[12, 17.4], [21, 17.4], [21, 19.4], [19.6, 19.4], [19.6, 21.4], [17.8, 21.4], [17.8, 19.4], [12, 19.4]]), '#feae34', { lw: .9 });
  },
  clouddown(x) {
    shape(x, pMany(pCirc(7, 10.6, 4.6), pCirc(12.6, 7.2, 6), pCirc(17.8, 11, 4.4), pRect(6.4, 9.6, 11.8, 5.6, 1.6)), '#c0cbdc', { outlineFirst: true, sd: .18 });
    shape(x, pPoly([[12, 22.4], [17.6, 16.6], [14.2, 16.6], [14.2, 11], [9.8, 11], [9.8, 16.6], [6.4, 16.6]]), '#0099db', { gloss: [11, 13, .6, 1] });
  },
  warn(x) {
    shape(x, pPoly([[12, 2], [22.4, 21], [1.6, 21]]), '#fee761', { gloss: [10.6, 8, .9, 1.6] });
    shape(x, pPoly([[10.8, 8], [13.2, 8], [12.7, 15], [11.3, 15]]), '#181425', { lw: 0, shade: false }); shape(x, pCirc(12, 17.8, 1.3), '#181425', { lw: 0, shade: false });
  },
  whiteflag(x) {
    oline(x, [[5.6, 22], [5.6, 2.4]], '#733e39', 1.5);
    shape(x, x => { x.moveTo(6.4, 3); x.quadraticCurveTo(11, 1.4, 14, 3.4); x.quadraticCurveTo(17, 5.4, 21, 3.6); x.lineTo(21, 12.2); x.quadraticCurveTo(17, 14, 14, 12); x.quadraticCurveTo(11, 10, 6.4, 11.6); x.closePath(); }, '#ffffff', { sd: .2 });
  },
  /* ---- upgrade family motif (was the Baby Chimp portrait) ---- */
  paw(x) {
    shape(x, pEll(12, 15.4, 6.4, 5.4), '#b86f50', { gloss: [9.6, 13.4, 1.6, .9] });
    for (const [a, b] of [[4.6, 9.4], [8.8, 5.2], [15.2, 5.2], [19.4, 9.4]]) shape(x, pEll(a, b, 2.4, 2.8), '#b86f50', { lw: 1 });
    shape(x, pEll(12, 16, 3.6, 2.8), '#e4a672', { lw: 0, shade: false });
    for (const [a, b] of [[4.6, 9.6], [8.8, 5.4], [15.2, 5.4], [19.4, 9.6]]) shape(x, pCirc(a, b + .3, 1.1), '#e4a672', { lw: 0, shade: false });
  },
});

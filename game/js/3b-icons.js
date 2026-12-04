/* ============================================================
   ICONS — crisp, hand-shaded vector icons for the UI
   (drawn on a 24-unit grid into 96px canvases, cached as images)
   In-world sprites stay pixel-art; menus get these.
   ============================================================ */
const ICON = { OUT: '#1b1230', cache: {} };
function icCanvas() { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.scale(4, 4); x.lineJoin = 'round'; x.lineCap = 'round'; return [c, x]; }
const pCirc = (cx, cy, r) => x => { x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, TAU); };
const pEll = (cx, cy, rx, ry, rot = 0) => x => { x.moveTo(cx + rx * Math.cos(rot), cy + rx * Math.sin(rot)); x.ellipse(cx, cy, rx, ry, rot, 0, TAU); };
const pRect = (x0, y0, w, h, r = 0) => x => { r = Math.min(r, w / 2, h / 2); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); };
const pPoly = pts => x => { x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); };
const pMany = (...ps) => x => ps.forEach(p => p(x));
const pFn = fn => fn;
function lighten(hex, t) { return mixHex(hex, '#ffffff', t); }
function darken(hex, t) { return mixHex(hex, '#000000', t); }
/* filled shape with cel shading: dark rim bottom-right, light rim top-left, optional gloss, outline */
function shape(x, path, fill, o = {}) {
  const so = o.so ?? 1, lw = o.lw ?? 1.25;
  if (o.outlineFirst && lw > 0) { x.beginPath(); path(x); x.lineWidth = lw * 2; x.strokeStyle = o.out || ICON.OUT; x.stroke(); }
  x.save(); x.beginPath(); path(x); x.clip();
  x.fillStyle = fill; x.fillRect(-12, -12, 48, 48);
  if (o.shade !== false) {
    x.fillStyle = `rgba(25,10,45,${o.sd ?? .3})`; x.fillRect(-12, -12, 48, 48);
    x.save(); x.translate(-so, -so); x.beginPath(); path(x); x.restore(); x.fillStyle = fill; x.fill();
    x.save(); x.beginPath(); x.rect(-12, -12, 48, 48); x.translate(so * .65, so * .65); path(x); x.restore(); x.fillStyle = `rgba(255,255,255,${o.hl ?? .4})`; x.fill('evenodd');
  }
  if (o.gloss) { const [gx, gy, rx, ry] = o.gloss; x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(gx, gy, rx, ry, -.6, 0, TAU); x.fill(); }
  if (o.after) o.after(x);
  x.restore();
  if (!o.outlineFirst && lw > 0) { x.beginPath(); path(x); x.lineWidth = lw; x.strokeStyle = o.out || ICON.OUT; x.stroke(); }
}
function oline(x, pts, col, w = 1.6, curve) { // outlined stroke (handles, quills, fuses)
  const draw = () => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); if (curve) x.quadraticCurveTo(curve[0], curve[1], pts[1][0], pts[1][1]); else for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); };
  draw(); x.lineWidth = w + 2.2; x.strokeStyle = ICON.OUT; x.stroke(); draw(); x.lineWidth = w; x.strokeStyle = col; x.stroke();
}
function sparkle(x, cx, cy, r, col = '#ffffff') { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .3 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
function starPts(cx, cy, R, r, n = 5, rot = -Math.PI / 2) { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } return p; }
function crescentPath(cx, cy, r, ox, oy, r2) {
  const dx = ox - cx, dy = oy - cy, d = Math.hypot(dx, dy), a = (r * r - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
  const mx = cx + a * dx / d, my = cy + a * dy / d, p1 = [mx + h * dy / d, my - h * dx / d], p2 = [mx - h * dy / d, my + h * dx / d];
  const t1 = Math.atan2(p1[1] - cy, p1[0] - cx), t2 = Math.atan2(p2[1] - cy, p2[0] - cx), f1 = Math.atan2(p1[1] - oy, p1[0] - ox), f2 = Math.atan2(p2[1] - oy, p2[0] - ox);
  const midOK = (ccx, ccy, rr, s, e, ccw, test) => { let span = ccw ? (s - e) : (e - s); span = ((span % TAU) + TAU) % TAU; const m = s + (ccw ? -span / 2 : span / 2); return test(ccx + Math.cos(m) * rr, ccy + Math.sin(m) * rr); };
  const c1 = midOK(cx, cy, r, t1, t2, false, (px, py) => Math.hypot(px - ox, py - oy) > r2) ? false : true;
  const c2 = midOK(ox, oy, r2, f2, f1, false, (px, py) => Math.hypot(px - cx, py - cy) < r) ? false : true;
  return x => { x.moveTo(p1[0], p1[1]); x.arc(cx, cy, r, t1, t2, c1); x.arc(ox, oy, r2, f2, f1, c2); x.closePath(); };
}
function mirror(x, fn) { fn(); x.save(); x.translate(24, 0); x.scale(-1, 1); fn(); x.restore(); }

/* ---------- glyph icons ---------- */
const ICONS = {
  gem(x) {
    shape(x, pPoly([[12, 2.5], [19.8, 8.5], [12, 21.5], [4.2, 8.5]]), '#ffc93a', { after: x => {
      x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.moveTo(12, 2.5); x.lineTo(19.8, 8.5); x.lineTo(4.2, 8.5); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(140,70,0,.55)'; x.lineWidth = .6; x.beginPath(); x.moveTo(4.2, 8.5); x.lineTo(19.8, 8.5); x.moveTo(8.4, 8.5); x.lineTo(12, 21.5); x.lineTo(15.6, 8.5); x.moveTo(8.4, 8.5); x.lineTo(12, 2.5); x.lineTo(15.6, 8.5); x.stroke(); } });
    sparkle(x, 19, 4, 2.6);
  },
  coin(x) {
    shape(x, pCirc(12, 12, 9.2), '#ffc93a', { gloss: [8.5, 8, 2.4, 1.3], after: x => { x.strokeStyle = 'rgba(150,80,0,.55)'; x.lineWidth = .8; x.beginPath(); x.arc(12, 12, 6.6, 0, TAU); x.stroke(); x.fillStyle = 'rgba(170,90,0,.5)'; x.beginPath(); x.ellipse(12, 12.4, 2.6, 3.4, 0, 0, TAU); x.fill(); } });
  },
  fist(x) {
    const skin = '#f6c99a';
    shape(x, pRect(5, 9, 14.5, 12, 4), skin);
    for (let i = 0; i < 4; i++) shape(x, pRect(5.4 + i * 3.45, 5, 3.6, 7.2, 1.8), skin, { sd: .2 });
    shape(x, pEll(6.4, 15.2, 2.5, 3.8, -.6), skin, { sd: .2 });
    x.strokeStyle = 'rgba(120,60,30,.5)'; x.lineWidth = .6; x.beginPath(); x.moveTo(9, 16.5); x.lineTo(17.5, 16.5); x.stroke();
  },
  // a hand pressing down with one finger, for Sticky Finger
  finger(x) {
    const skin = '#f6c99a';
    shape(x, pRect(9.6, 1.4, 4.4, 11, 2.2), skin, { sd: .2 });
    shape(x, pRect(6, 10.4, 12.6, 9.6, 3.6), skin);
    for (let i = 0; i < 3; i++) shape(x, pRect(13 + i * 2.2 - 2.6 * (i === 0 ? 0 : 0), 11 + i * .4, 3.2, 5.6, 1.5), skin, { sd: .2 });
    shape(x, pEll(6.8, 15.6, 2.3, 3.4, -.5), skin, { sd: .2 });
    x.fillStyle = '#ffd34e'; for (const [a, b] of [[4.6, 3], [19.4, 3], [4, 7.4], [20, 7.4]]) x.fillRect(a, b, 1.4, 1.4);
    x.fillStyle = 'rgba(120,200,255,.85)'; x.fillRect(10.4, .6, 2.8, 1);
  },
  star(x) { shape(x, pPoly(starPts(12, 12.8, 10.5, 4.6)), '#ffd34e', { gloss: [9.5, 9, 1.8, 1] }); },
  banana(x) {
    const p = x => { x.moveTo(4.4, 5.2); x.quadraticCurveTo(4.2, 20.5, 20, 19.4); x.quadraticCurveTo(21.6, 17.4, 19.8, 15.2); x.quadraticCurveTo(10.6, 14.6, 10, 4.4); x.closePath(); };
    shape(x, p, '#ffe04a', { gloss: [8, 12, .8, 3] });
    shape(x, pCirc(7.2, 4.8, 1.5), '#6a4a1a', { shade: false, lw: .9 }); shape(x, pCirc(20.4, 17.4, 1.3), '#6a4a1a', { shade: false, lw: .9 });
  },
  bomb(x) {
    oline(x, [[14.5, 6], [18.5, 2.8]], '#c89050', 1.3, [17.5, 5.5]);
    shape(x, pRect(9.2, 5.2, 6, 3.4, .8), '#8a90a4');
    shape(x, pCirc(11.8, 14.6, 7.6), '#3a3f5a', { hl: .25, gloss: [8.8, 11, 2.2, 1.4] });
    sparkle(x, 19, 2.6, 3, '#ffb020'); sparkle(x, 19, 2.6, 1.6, '#ffffff');
  },
  bolt(x) { shape(x, pPoly([[13.8, 1.5], [4.8, 13.2], [11, 13.2], [9, 22.5], [19.4, 9.6], [13, 9.6], [16, 1.5]]), '#ffe040', { gloss: [11.5, 6, .8, 2] }); },
  eye(x) {
    shape(x, x => { x.moveTo(2.2, 12); x.quadraticCurveTo(12, 1.8, 21.8, 12); x.quadraticCurveTo(12, 22.2, 2.2, 12); x.closePath(); }, '#ffffff', { sd: .15 });
    shape(x, pCirc(12, 12, 4.6), '#3a8ae0', { lw: .9 });
    x.fillStyle = '#101020'; x.beginPath(); x.arc(12, 12, 2.1, 0, TAU); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(13.6, 10.4, 1.1, 0, TAU); x.fill();
  },
  fire(x) {
    const outer = x => { x.moveTo(12, 1.8); x.bezierCurveTo(15, 6.5, 20.5, 9.5, 19.3, 15.3); x.bezierCurveTo(18.3, 20.8, 5.7, 20.8, 4.7, 15.3); x.bezierCurveTo(4, 11, 7.6, 10, 8.2, 6.2); x.bezierCurveTo(9.8, 8, 10.8, 9, 11.2, 10.3); x.bezierCurveTo(12.5, 7.5, 12.6, 4.5, 12, 1.8); x.closePath(); };
    shape(x, outer, '#ff6a20');
    shape(x, x => { x.moveTo(12, 9.5); x.bezierCurveTo(15, 12.5, 16.3, 14.5, 15.6, 16.8); x.bezierCurveTo(15, 19.5, 9, 19.5, 8.4, 16.8); x.bezierCurveTo(8, 14.6, 10.2, 13.4, 12, 9.5); x.closePath(); }, '#ffd040', { lw: 0, shade: false });
  },
  hammer(x) {
    x.save(); x.translate(12, 12.5); x.rotate(-.75);
    shape(x, pRect(-1.6, -2.5, 3.2, 13, 1.3), '#a8703a');
    shape(x, pRect(-6.8, -9, 13.6, 6.4, 1.5), '#a4aec2', { gloss: [-3.5, -7.6, 2, .6] });
    x.restore();
  },
  gear(x) {
    const pts = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + .1, r = (i % 2) ? 7.6 : 10.2, w = .17; pts.push([12 + Math.cos(a - w) * r, 12 + Math.sin(a - w) * r], [12 + Math.cos(a + w) * r, 12 + Math.sin(a + w) * r]); }
    shape(x, pPoly(pts), '#a4aec2', { gloss: [8.5, 7.5, 2, 1] });
    shape(x, pCirc(12, 12, 3.2), '#3a3550', { shade: false, lw: 1 });
  },
  clock(x) {
    shape(x, pCirc(12, 12, 10), '#ffc93a');
    shape(x, pCirc(12, 12, 7.6), '#fbf6ea', { lw: .8, sd: .12 });
    x.strokeStyle = ICON.OUT; x.lineWidth = 1.2; x.beginPath(); x.moveTo(12, 12); x.lineTo(12, 7); x.moveTo(12, 12); x.lineTo(15.4, 13.6); x.stroke();
    x.fillStyle = '#d04040'; x.beginPath(); x.arc(12, 12, 1, 0, TAU); x.fill();
  },
  moon(x) { shape(x, crescentPath(12, 12, 9.5, 16.5, 8.5, 7.8), '#fff0a8', { gloss: [6.5, 10, .9, 2.4] }); sparkle(x, 18.5, 17, 2.2, '#fff6b0'); },
  crown(x) {
    shape(x, pPoly([[4, 18.5], [2.8, 7.5], [8, 12], [12, 4], [16, 12], [21.2, 7.5], [20, 18.5]]), '#ffc93a');
    shape(x, pRect(3.6, 16.2, 16.8, 4, 1.2), '#e0a020');
    shape(x, pCirc(12, 18.2, 1.4), '#e03050', { lw: .7, shade: false }); shape(x, pCirc(7.3, 18.2, 1), '#40a0ff', { lw: .7, shade: false }); shape(x, pCirc(16.7, 18.2, 1), '#40d080', { lw: .7, shade: false });
    for (const [a, b] of [[2.8, 7.5], [12, 4], [21.2, 7.5]]) shape(x, pCirc(a, b, 1.3), '#fff0a0', { lw: .8, shade: false });
  },
  chest(x) {
    shape(x, pRect(3, 10, 18, 10.5, 1.5), '#a8642a');
    shape(x, x => { x.moveTo(3, 11); x.lineTo(3, 8); x.quadraticCurveTo(3, 4, 7, 4); x.lineTo(17, 4); x.quadraticCurveTo(21, 4, 21, 8); x.lineTo(21, 11); x.closePath(); }, '#c88040');
    shape(x, pRect(3, 9.6, 18, 2, .4), '#ffc93a', { lw: .9, shade: false }); shape(x, pRect(10.3, 4, 3.4, 16.5, .4), '#ffc93a', { lw: .9 });
    shape(x, pRect(10.6, 9.3, 2.8, 3.8, .8), '#fff0a0', { lw: .8 });
  },
  // Golden Monkey (things that are about Golden Monkeys used to borrow the feather)
  goldm(x) {
    drawMonkeyPortrait(x, { align: 'cute', wing: 'feather', wc: '#fff4b0', wc2: '#ffc830', acc: 'none', pal: { o: '#3a2400', b: '#ffc830', l: '#fff080', f: '#fff4c0', e: '#3a2000', w: '#ffffff', p: '#ffa0a0', m: '#8a3a00' } });
    sparkle(x, 20.4, 4, 2.2, '#ffffff');
  },
  net(x) {
    oline(x, [[3.4, 21.4], [10.4, 14.2]], '#a8743a', 1.3);
    x.save(); x.beginPath(); x.arc(15, 9.2, 6.4, 0, TAU); x.clip();
    x.fillStyle = 'rgba(255,211,78,.18)'; x.fillRect(0, 0, 24, 24); x.strokeStyle = '#e8dcc0'; x.lineWidth = .6; x.beginPath();
    for (let k = -14; k <= 14; k += 2.6) { x.moveTo(15 + k - 8, 1); x.lineTo(15 + k + 8, 17.4); x.moveTo(15 + k + 8, 1); x.lineTo(15 + k - 8, 17.4); }
    x.stroke(); x.restore();
    x.lineWidth = 3; x.strokeStyle = ICON.OUT; x.beginPath(); x.arc(15, 9.2, 6.4, 0, TAU); x.stroke(); x.lineWidth = 1.5; x.strokeStyle = '#ffd34e'; x.stroke();
    sparkle(x, 20.6, 17.4, 2, '#ffd34e');
  },
  feather(x) {
    shape(x, x => { x.moveTo(20, 2.2); x.quadraticCurveTo(22.5, 11, 9.5, 18.2); x.quadraticCurveTo(6.5, 19.6, 5.6, 18.5); x.quadraticCurveTo(5.5, 14.5, 10.5, 9); x.quadraticCurveTo(14.5, 4.5, 20, 2.2); x.closePath(); }, '#f4f0ff', { sd: .2 });
    oline(x, [[3.8, 21.2], [18.5, 4.2]], '#c89060', .9);
    x.strokeStyle = 'rgba(120,100,160,.5)'; x.lineWidth = .5; x.beginPath(); for (let i = 0; i < 5; i++) { const t = .3 + i * .12, px = lerp(3.8, 18.5, t), py = lerp(21.2, 4.2, t); x.moveTo(px, py); x.lineTo(px + 3, py + 1.2); } x.stroke();
  },
  yolk(x) {
    const p = x => { for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 9.6 + Math.sin(a * 5) * .9 + Math.sin(a * 3 + 1) * .5; const px = 12 + Math.cos(a) * r, py = 12.5 + Math.sin(a) * r * .9; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); };
    shape(x, p, '#fbf8f0', { sd: .15 });
    shape(x, pCirc(12.5, 11.6, 4.8), '#ffb020', { gloss: [10.8, 9.8, 1.4, .9] });
  },
  egg(x) {
    const p = x => { x.moveTo(12, 2); x.bezierCurveTo(17.6, 2, 19.8, 12, 19.8, 14.6); x.bezierCurveTo(19.8, 19.2, 16.2, 22, 12, 22); x.bezierCurveTo(7.8, 22, 4.2, 19.2, 4.2, 14.6); x.bezierCurveTo(4.2, 12, 6.4, 2, 12, 2); x.closePath(); };
    shape(x, p, '#f4ecd8', { gloss: [8.8, 8, 1.4, 2.4], after: x => { x.fillStyle = '#b08850'; for (const [a, b, r] of [[14, 10, .9], [10, 15, .7], [15.5, 16, 1], [9, 11, .6], [12.5, 19, .7]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } } });
  },
  leaf(x) {
    shape(x, x => { x.moveTo(4, 20.5); x.quadraticCurveTo(2.5, 6, 20.5, 3.2); x.quadraticCurveTo(19.5, 19.5, 4, 20.5); x.closePath(); }, '#e08a2a');
    x.strokeStyle = 'rgba(100,40,0,.6)'; x.lineWidth = .7; x.beginPath(); x.moveTo(4.5, 20); x.quadraticCurveTo(11, 11, 18.5, 5); x.stroke();
  },
  gift(x) {
    shape(x, pRect(4, 10.5, 16, 10.5, 1.2), '#e04050');
    shape(x, pRect(3, 7.4, 18, 4.4, 1.2), '#f05a68');
    shape(x, pRect(10.4, 7.4, 3.2, 13.6, .3), '#ffd34e', { lw: .9 });
    shape(x, pEll(8.6, 5.4, 3, 2, .4), '#ffd34e', { lw: .9 }); shape(x, pEll(15.4, 5.4, 3, 2, -.4), '#ffd34e', { lw: .9 });
  },
  scroll(x) {
    shape(x, pRect(5, 4, 14, 16, 1), '#f4e4c0', { sd: .15 });
    x.strokeStyle = 'rgba(120,80,40,.6)'; x.lineWidth = .8; x.beginPath(); for (const y of [8, 10.8, 13.6, 16.4]) { x.moveTo(7.5, y); x.lineTo(y === 16.4 ? 13 : 16.5, y); } x.stroke();
    shape(x, pRect(3.4, 2.4, 17.2, 3.6, 1.8), '#d8b070'); shape(x, pRect(3.4, 18, 17.2, 3.6, 1.8), '#d8b070');
  },
  storm(x) {
    shape(x, pMany(pCirc(7.6, 11.5, 4.4), pCirc(12.5, 8.6, 5.6), pCirc(17.2, 11.8, 4.2), pRect(7.6, 10, 9.6, 6, 1)), '#c8d0e8', { outlineFirst: true, sd: .2 });
    shape(x, pPoly([[13, 13], [9, 18.5], [12, 18.5], [10.5, 23], [16, 16.5], [13, 16.5], [14.6, 13]]), '#ffe040', { lw: 1 });
  },
  snowflake(x) {
    x.save(); x.lineCap = 'round';
    for (const [w, c] of [[3.6, ICON.OUT], [1.8, '#e8f6ff']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, cx = 12 + Math.cos(a) * 9, cy = 12 + Math.sin(a) * 9; x.moveTo(12, 12); x.lineTo(cx, cy); const mx = 12 + Math.cos(a) * 5.5, my = 12 + Math.sin(a) * 5.5; x.moveTo(mx, my); x.lineTo(mx + Math.cos(a + .8) * 3, my + Math.sin(a + .8) * 3); x.moveTo(mx, my); x.lineTo(mx + Math.cos(a - .8) * 3, my + Math.sin(a - .8) * 3); } x.stroke(); }
    x.restore(); x.fillStyle = '#ffffff'; x.fillRect(11, 11, 2, 2);
  },
  rainbow(x) {
    x.save(); const cols = ['#ff5a5a', '#ffa03a', '#ffe04a', '#6ee06e', '#4ab0ff', '#9a6aff'];
    x.lineWidth = 15.5; x.strokeStyle = ICON.OUT; x.beginPath(); x.arc(12, 19, 7.4, Math.PI, TAU); x.stroke();
    cols.forEach((c, j) => { x.lineWidth = 1.7; x.strokeStyle = c; x.beginPath(); x.arc(12, 19, 13.4 - j * 1.6, Math.PI, TAU); x.stroke(); });
    x.restore(); shape(x, pMany(pCirc(4, 19, 3), pCirc(7.5, 19.6, 2.6)), '#ffffff', { lw: 1, shade: false }); shape(x, pMany(pCirc(20, 19, 3), pCirc(16.5, 19.6, 2.6)), '#ffffff', { lw: 1, shade: false });
  },
  tornado(x) {
    const rows = [[3, 18], [5, 15], [7, 12.5], [9, 10], [11, 8], [13, 6.4], [15, 5], [17, 4]];
    shape(x, pPoly([[3, 3], [21, 3], [14, 12], [13.5, 18], [11, 21.5], [10.8, 18], [10, 12]]), '#b4b4c8', { sd: .25 });
    x.strokeStyle = '#7a7a90'; x.lineWidth = 1; rows.forEach(([y, w], i) => { if (i % 2) { x.beginPath(); x.moveTo(12 - w / 2 + (i % 4 ? 1 : -1), y + 1); x.lineTo(12 + w / 2 + (i % 4 ? 1 : -1), y + 1); x.stroke(); } });
  },
  eclipse(x) {
    const g = x.createRadialGradient(12, 12, 6, 12, 12, 12); g.addColorStop(0, 'rgba(255,211,78,.9)'); g.addColorStop(1, 'rgba(255,211,78,0)'); x.fillStyle = g; x.fillRect(0, 0, 24, 24);
    shape(x, pCirc(12, 12, 7.6), '#ffd34e', { shade: false }); shape(x, pCirc(13.4, 11.4, 7), '#1a1030', { shade: false, lw: 1 });
  },
  zzz(x) {
    shape(x, pCirc(9.5, 14.5, 7.5), '#bfe0ff', { sd: .25 }); shape(x, pCirc(12, 12.2, 6.4), '#2a2450', { shade: false, lw: 0 });
    x.fillStyle = '#ffffff'; x.font = 'bold 8px monospace'; x.fillText('z', 15, 9); x.font = 'bold 6px monospace'; x.fillText('z', 19.5, 5);
  },
  qmark(x) {
    const q = () => { x.beginPath(); x.arc(12, 8.4, 4.6, Math.PI * 1.05, Math.PI * 2.5); x.lineTo(12, 15.4); };
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    q(); x.lineWidth = 5.4; x.strokeStyle = ICON.OUT; x.stroke(); q(); x.lineWidth = 2.8; x.strokeStyle = '#ffd34e'; x.stroke();
    x.restore(); shape(x, pCirc(12, 19.8, 1.9), '#ffd34e', { lw: 1.1, shade: false });
  },
  lock(x) {
    x.lineWidth = 4.6; x.strokeStyle = ICON.OUT; x.beginPath(); x.arc(12, 10, 4.6, Math.PI, 0); x.lineTo(16.6, 12); x.moveTo(7.4, 12); x.lineTo(7.4, 10); x.stroke();
    x.lineWidth = 2.2; x.strokeStyle = '#b8c0d0'; x.beginPath(); x.arc(12, 10, 4.6, Math.PI, 0); x.lineTo(16.6, 12); x.moveTo(7.4, 12); x.lineTo(7.4, 10); x.stroke();
    shape(x, pRect(5, 11, 14, 10.5, 2), '#ffc93a', { gloss: [8, 13, 1.6, .8] });
    x.fillStyle = ICON.OUT; x.beginPath(); x.arc(12, 15.2, 1.4, 0, TAU); x.fill(); x.fillRect(11.4, 15.2, 1.2, 3);
  },
  sword(x) {
    x.save(); x.translate(12, 12); x.rotate(Math.PI / 4);
    shape(x, pPoly([[-1.8, -2], [-1.8, -10], [0, -12], [1.8, -10], [1.8, -2]]), '#dfe6f0', { gloss: [-.6, -7, .4, 2.5] });
    shape(x, pRect(-5, -2.6, 10, 2.4, 1), '#ffc93a'); shape(x, pRect(-1.2, -.4, 2.4, 7, .8), '#8a5a2a'); shape(x, pCirc(0, 7.6, 1.6), '#ffc93a', { lw: .9 });
    x.restore();
  },
  map(x) {
    shape(x, pPoly([[2.5, 5], [8.5, 3], [15.5, 5], [21.5, 3], [21.5, 19], [15.5, 21], [8.5, 19], [2.5, 21]]), '#f4e4c0', { sd: .15, after: x => { x.fillStyle = 'rgba(120,80,40,.18)'; x.fillRect(8.5, 0, 7, 24); } });
    x.strokeStyle = 'rgba(120,80,40,.6)'; x.lineWidth = .6; x.beginPath(); x.moveTo(8.5, 3); x.lineTo(8.5, 19); x.moveTo(15.5, 5); x.lineTo(15.5, 21); x.stroke();
    x.setLineDash([1.2, 1.2]); x.strokeStyle = '#c04040'; x.lineWidth = .9; x.beginPath(); x.moveTo(5, 17); x.quadraticCurveTo(9, 9, 13, 13); x.quadraticCurveTo(16, 15, 17.5, 8.5); x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#d02030'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(16.2, 6.2); x.lineTo(19.2, 9.2); x.moveTo(19.2, 6.2); x.lineTo(16.2, 9.2); x.stroke();
  },
  trophy(x) {
    x.lineWidth = 3.4; x.strokeStyle = ICON.OUT; x.beginPath(); x.arc(5.6, 8.6, 3, Math.PI * .5, Math.PI * 1.5); x.moveTo(18.4, 5.6); x.arc(18.4, 8.6, 3, -Math.PI * .5, Math.PI * .5); x.stroke();
    x.lineWidth = 1.4; x.strokeStyle = '#ffc93a'; x.stroke();
    shape(x, x => { x.moveTo(5.5, 3.5); x.lineTo(18.5, 3.5); x.lineTo(17.6, 10); x.quadraticCurveTo(16.5, 14.5, 12, 14.8); x.quadraticCurveTo(7.5, 14.5, 6.4, 10); x.closePath(); }, '#ffc93a', { gloss: [8.6, 6.4, 1, 2] });
    shape(x, pRect(10.6, 14.4, 2.8, 3.4, .4), '#e0a020', { lw: 1 }); shape(x, pRect(7, 17.6, 10, 3.6, 1), '#a8642a');
    sparkle(x, 12, 8.6, 2.2, '#fff6c0');
  },
  sock(x) {
    shape(x, x => { x.moveTo(8, 2.5); x.lineTo(15, 2.5); x.lineTo(15, 13); x.quadraticCurveTo(15, 15, 17, 16); x.quadraticCurveTo(21, 18, 19.5, 21); x.quadraticCurveTo(18, 22.5, 13, 21); x.lineTo(9.5, 19.5); x.quadraticCurveTo(7.5, 18.5, 8, 15); x.closePath(); }, '#e04050', { after: x => { x.fillStyle = '#fff'; x.fillRect(7, 2, 9, 3.2); x.fillRect(7, 8, 9, 1.6); x.fillStyle = '#ffd34e'; x.beginPath(); x.arc(18, 19.2, 1.6, 0, TAU); x.fill(); } });
    sparkle(x, 19.5, 6, 2.4, '#ffd34e');
  },
  lens(x) {
    x.lineWidth = 2.6; x.strokeStyle = ICON.OUT; x.beginPath(); x.moveTo(16.5, 16); x.quadraticCurveTo(19, 20, 17, 22.5); x.stroke(); x.lineWidth = 1; x.strokeStyle = '#ffc93a'; x.stroke();
    shape(x, pCirc(11, 10, 7.6), '#ffc93a'); shape(x, pCirc(11, 10, 5.6), '#bfeaff', { lw: .8, gloss: [8.6, 7.6, 1.8, 1] });
  },
  magnet(x) {
    const p = x => { x.moveTo(4, 3); x.lineTo(9.5, 3); x.lineTo(9.5, 12); x.quadraticCurveTo(9.5, 15, 12, 15); x.quadraticCurveTo(14.5, 15, 14.5, 12); x.lineTo(14.5, 3); x.lineTo(20, 3); x.lineTo(20, 12); x.quadraticCurveTo(20, 21, 12, 21); x.quadraticCurveTo(4, 21, 4, 12); x.closePath(); };
    shape(x, p, '#e03040', { after: x => { x.fillStyle = '#dfe6f0'; x.fillRect(3, 2, 7.5, 4.4); x.fillRect(13.5, 2, 7.5, 4.4); } });
    sparkle(x, 12, 6.5, 2, '#ffd34e');
  },
  compass(x) {
    shape(x, pCirc(12, 12, 9.6), '#ffc93a'); shape(x, pCirc(12, 12, 7.4), '#fbf6ea', { lw: .8, sd: .12 });
    shape(x, pPoly([[12, 5.4], [14, 12], [10, 12]]), '#e03040', { lw: .7, shade: false }); shape(x, pPoly([[12, 18.6], [14, 12], [10, 12]]), '#5a6488', { lw: .7, shade: false });
    x.fillStyle = ICON.OUT; x.beginPath(); x.arc(12, 12, .9, 0, TAU); x.fill();
  },
  hourglass(x) {
    shape(x, x => { x.moveTo(6.5, 4); x.lineTo(17.5, 4); x.quadraticCurveTo(17.5, 10, 12.8, 12); x.quadraticCurveTo(17.5, 14, 17.5, 20); x.lineTo(6.5, 20); x.quadraticCurveTo(6.5, 14, 11.2, 12); x.quadraticCurveTo(6.5, 10, 6.5, 4); x.closePath(); }, '#d8f0ff', { sd: .12, after: x => { x.fillStyle = '#f0b040'; x.beginPath(); x.moveTo(8, 20); x.quadraticCurveTo(12, 14.5, 16, 20); x.fill(); x.beginPath(); x.moveTo(9, 7.5); x.lineTo(15, 7.5); x.quadraticCurveTo(13.5, 10.5, 12, 11); x.quadraticCurveTo(10.5, 10.5, 9, 7.5); x.fill(); } });
    shape(x, pRect(4.5, 2.2, 15, 2.8, 1), '#a8642a', { lw: 1 }); shape(x, pRect(4.5, 19, 15, 2.8, 1), '#a8642a', { lw: 1 });
  },
  shard(x) {
    shape(x, pPoly([[11, 1.8], [18.5, 9], [15, 21.5], [6, 18], [5, 8]]), '#fff3d6', { gloss: [9, 7, 1.2, 2.6], after: x => { x.strokeStyle = 'rgba(180,140,80,.6)'; x.lineWidth = .6; x.beginPath(); x.moveTo(11, 1.8); x.lineTo(11.5, 12); x.lineTo(15, 21.5); x.moveTo(11.5, 12); x.lineTo(5, 8); x.moveTo(11.5, 12); x.lineTo(18.5, 9); x.stroke(); } });
    sparkle(x, 19.5, 4, 2.6, '#ffd34e'); sparkle(x, 4, 21, 1.8, '#6ff3ff');
  },
  target(x) {
    shape(x, pCirc(12, 12, 10), '#ff4a4a', { gloss: [8, 7, 2, 1] }); shape(x, pCirc(12, 12, 6.8), '#fff6e0', { lw: 1, shade: false }); shape(x, pCirc(12, 12, 3.6), '#ff4a4a', { lw: 1, shade: false });
    oline(x, [[12, 12], [19, 5.5]], '#ffd34e', 1.1); shape(x, pPoly([[19, 5.5], [21.8, 4.6], [20.4, 2.2]]), '#ffd34e', { lw: .8 });
  },
  calendar(x) {
    shape(x, pRect(3, 4.4, 18, 17, 2.6), '#fff8ec'); shape(x, pRect(3, 4.4, 18, 5.6, 2.6), '#ff5a6e', { gloss: [7, 6, 2, .6] });
    for (const cx of [8, 16]) oline(x, [[cx, 2.2], [cx, 6.4]], '#c8d0e8', 1);
    x.fillStyle = '#ffd34e'; x.strokeStyle = ICON.OUT; x.lineWidth = .9; const st = starPts(12, 15.6, 4.6, 2); x.beginPath(); st.forEach((p, k) => k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); x.stroke();
  },
  hero(x) {
    shape(x, pPoly([[6, 1.5], [11, 1.5], [13, 10], [9, 12]]), '#3a7aff', { lw: 1 }); shape(x, pPoly([[18, 1.5], [13, 1.5], [11, 10], [15, 12]]), '#ff4a4a', { lw: 1 });
    shape(x, pCirc(12, 15.4, 7), '#ffc93a', { gloss: [9.6, 12.6, 2, 1] }); shape(x, pPoly(starPts(12, 15.6, 4.2, 1.8)), '#fff6b0', { lw: .8, shade: false });
  },
  market(x) {
    shape(x, pRect(4, 9.5, 16, 11.5, 1.5), '#a87438', { gloss: [7, 11.5, 1.6, .5] });
    shape(x, pPoly([[1.5, 10], [4.5, 3], [19.5, 3], [22.5, 10]]), '#ff5a6e', { lw: 1.1, after: x => { x.fillStyle = '#fff8ec'; for (const k of [0, 2, 4]) { x.beginPath(); x.moveTo(4.5 + k * 3, 3); x.lineTo(7.5 + k * 3, 3); x.lineTo(1.5 + (k + 1) * 4.2, 10); x.lineTo(1.5 + k * 4.2, 10); x.closePath(); x.fill(); } } });
    shape(x, pCirc(9, 14.6, 2.4), '#ffd34e', { lw: .9 }); shape(x, pPoly([[14.2, 12], [17.4, 12], [18.6, 14], [15.8, 17.4], [13, 14]]), '#6ff3ff', { lw: .9 });
  },
  brush(x) {
    shape(x, x => { x.moveTo(12, 2.5); x.bezierCurveTo(21.5, 2.5, 23, 11, 20.5, 15.5); x.bezierCurveTo(18.6, 19, 15.6, 17, 14.6, 19.4); x.bezierCurveTo(13.6, 21.8, 10, 21.6, 7.6, 20.6); x.bezierCurveTo(2.4, 18.6, 1, 11, 4.2, 6.6); x.bezierCurveTo(6, 4, 8.8, 2.5, 12, 2.5); x.closePath(); }, '#f0d6a0', { gloss: [8, 6, 2.4, 1] });
    [[8, 7.4, '#ff4a4a'], [13.4, 6.6, '#ffd34e'], [17.8, 9.6, '#3a7aff'], [6.6, 12.4, '#7dff8a'], [17.4, 14.2, '#ff4fd8']].forEach(([a, b, c]) => shape(x, pCirc(a, b, 1.9), c, { lw: .8, shade: false }));
    shape(x, pCirc(11.4, 15.6, 2), '#5a3a20', { lw: .8, shade: false });
  },
  talk(x) {
    shape(x, x => { x.moveTo(5, 3); x.lineTo(19, 3); x.arcTo(22, 3, 22, 6, 3); x.lineTo(22, 13); x.arcTo(22, 16, 19, 16, 3); x.lineTo(10, 16); x.lineTo(5, 21); x.lineTo(6, 16); x.lineTo(5, 16); x.arcTo(2, 16, 2, 13, 3); x.lineTo(2, 6); x.arcTo(2, 3, 5, 3, 3); x.closePath(); }, '#fff8ec', { gloss: [6, 6, 2, .8] });
    x.fillStyle = ICON.OUT; x.font = 'bold 7px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('#@$', 12, 9.8);
  },
  sound(x) {
    shape(x, pPoly([[3.5, 9], [8, 9], [13, 4.5], [13, 19.5], [8, 15], [3.5, 15]]), '#c8d0e8');
    x.strokeStyle = ICON.OUT; x.lineWidth = 2.6; x.beginPath(); x.arc(13, 12, 4.5, -.8, .8); x.moveTo(13 + 7.5 * Math.cos(-.8), 12 + 7.5 * Math.sin(-.8)); x.arc(13, 12, 7.5, -.8, .8); x.stroke();
    x.strokeStyle = '#ffd34e'; x.lineWidth = 1.2; x.beginPath(); x.arc(13, 12, 4.5, -.8, .8); x.moveTo(13 + 7.5 * Math.cos(-.8), 12 + 7.5 * Math.sin(-.8)); x.arc(13, 12, 7.5, -.8, .8); x.stroke();
  },
};

/* ---------- monkey portraits ---------- */
function drawWing(x, M) {
  if (M.wing === 'bat') shape(x, pPoly([[6.4, 9.5], [1.2, 1.5], [1.6, 5.4], [.4, 7.6], [2.2, 8.4], [1.4, 11], [5.4, 11.8]]), M.wc, { lw: 1 });
  else if (M.wing === 'mech') { shape(x, pPoly([[6.4, 8.5], [.8, 2.5], [1, 9.5], [5.4, 11.5]]), M.wc, { lw: 1, gloss: [2.6, 5.5, .5, 1.6] }); x.fillStyle = ICON.OUT; x.beginPath(); x.arc(2.6, 8.2, .5, 0, TAU); x.fill(); }
  else { shape(x, x => { x.moveTo(7.2, 9.2); x.quadraticCurveTo(3.6, 2.4, .4, 1.6); x.lineTo(1.4, 4.2); x.lineTo(.1, 5.2); x.lineTo(1.7, 7.2); x.lineTo(.6, 8.6); x.lineTo(3.2, 10.6); x.closePath(); }, M.wc, { lw: 1, sd: .2 }); x.strokeStyle = darken(M.wc2, .1); x.lineWidth = .5; x.beginPath(); x.moveTo(6, 9.3); x.lineTo(2.4, 4.6); x.moveTo(6.2, 9.8); x.lineTo(2, 7.6); x.stroke(); }
}
function drawMonkeyPortrait(x, M) {
  const p = M.pal, evil = M.align === 'evil';
  if (M.acc === 'void' || M.acc === 'disk') { const rgb = M.acc === 'disk' ? '255,120,0' : '192,75,255', g = x.createRadialGradient(12, 12.5, 4, 12, 12.5, 12); g.addColorStop(0, `rgba(${rgb},.7)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 24, 24); }
  if (M.acc === 'disk') { x.lineWidth = 3; x.strokeStyle = ICON.OUT; x.beginPath(); x.ellipse(12, 13.4, 11.2, 3, -.18, Math.PI * .95, Math.PI * 2.05); x.stroke(); x.lineWidth = 1.5; x.strokeStyle = '#ff8000'; x.stroke(); }
  if (M.acc === 'tentacles') mirror(x, () => { x.lineCap = 'round'; for (const [w, c] of [[3.2, ICON.OUT], [1.8, '#e05aa8']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(6, 17); x.quadraticCurveTo(1.2, 18.6, 2.4, 22.4); x.quadraticCurveTo(3.4, 23.6, 4.4, 22); x.stroke(); } x.fillStyle = '#ffb0d8'; x.fillRect(2.4, 19.8, .9, .9); x.lineCap = 'butt'; });
  mirror(x, () => drawWing(x, M));
  if (M.acc === 'demon') mirror(x, () => shape(x, x => { x.moveTo(7.6, 6.4); x.quadraticCurveTo(3.4, 4.6, 3.8, .8); x.quadraticCurveTo(6, 3.4, 9.8, 5); x.closePath(); }, '#ffe0a0', { lw: 1 }));
  if (M.acc === 'horns') mirror(x, () => shape(x, pPoly([[7.4, 6.2], [6.2, 1.6], [9.8, 5]]), '#ff5050', { lw: 1 }));
  mirror(x, () => { shape(x, pCirc(4.4, 12.6, 3.3), p.b, { lw: 1.1 }); x.fillStyle = p.f; x.beginPath(); x.arc(4.6, 12.8, 1.8, 0, TAU); x.fill(); });
  shape(x, pCirc(12, 13, 8.3), p.b, { gloss: [8.4, 7.6, 2.2, 1.1] });
  shape(x, pMany(pCirc(9.6, 12.4, 3.5), pCirc(14.4, 12.4, 3.5), pEll(12, 16.3, 5.4, 3.8)), p.f, { outlineFirst: true, lw: .55, shade: false });
  // eyes
  const eye = M.acc === 'void' ? '#ff40ff' : p.e;
  if (M.acc === 'void') { x.shadowColor = '#ff40ff'; x.shadowBlur = 3; }
  for (const ex of [9.7, 14.3]) { x.fillStyle = eye; x.beginPath(); x.ellipse(ex, 12.5, 1.35, 1.8, 0, 0, TAU); x.fill(); }
  x.shadowBlur = 0;
  x.fillStyle = '#fff'; for (const ex of [10.15, 14.75]) { x.beginPath(); x.arc(ex, 11.8, .55, 0, TAU); x.fill(); }
  if (evil) { x.strokeStyle = ICON.OUT; x.lineWidth = .9; x.beginPath(); x.moveTo(7.8, 9.6); x.lineTo(11, 10.7); x.moveTo(16.2, 9.6); x.lineTo(13, 10.7); x.stroke(); }
  x.fillStyle = 'rgba(255,110,140,.55)'; x.beginPath(); x.ellipse(7.6, 15.3, 1.3, .8, 0, 0, TAU); x.ellipse(16.4, 15.3, 1.3, .8, 0, 0, TAU); x.fill();
  x.fillStyle = ICON.OUT; x.beginPath(); x.arc(11.3, 14.9, .38, 0, TAU); x.arc(12.7, 14.9, .38, 0, TAU); x.fill();
  if (evil) { x.fillStyle = '#4a0a1a'; x.beginPath(); x.moveTo(9.6, 16.6); x.quadraticCurveTo(12, 18.8, 14.4, 16.6); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(10.4, 16.9); x.lineTo(11, 18); x.lineTo(11.4, 17.1); x.fill(); }
  else { x.strokeStyle = ICON.OUT; x.lineWidth = .7; x.beginPath(); x.arc(12, 16, 1.9, .25 * Math.PI, .75 * Math.PI); x.stroke(); }
  if (M.acc === 'disk') { x.lineWidth = 3; x.strokeStyle = ICON.OUT; x.beginPath(); x.ellipse(12, 13.4, 11.2, 3, -.18, Math.PI * .02, Math.PI * .98); x.stroke(); x.lineWidth = 1.5; x.strokeStyle = '#ffb040'; x.stroke(); }
  switch (M.acc) {
    case 'headband': shape(x, pRect(3.8, 7.3, 16.4, 2.6, 1), '#e03030', { lw: .9 }); shape(x, pPoly([[19.4, 8], [23, 6.4], [22.4, 10]]), '#e03030', { lw: .9 }); break;
    case 'wizard': shape(x, pPoly([[5.2, 7.8], [18.8, 7.8], [14, -.6]]), '#5a36b0', { lw: 1 }); shape(x, pEll(12, 7.9, 8.8, 1.6), '#3a1f80', { lw: .9, shade: false }); sparkle(x, 11.6, 4.4, 1.8, '#ffd34e'); break;
    case 'robot': oline(x, [[12, 5], [12, 2]], '#8090a0', .9); shape(x, pCirc(12, 1.8, 1.2), '#ff3030', { lw: .7, shade: false }); shape(x, pRect(6, 10.3, 12, 4, 1.8), '#40ffd0', { lw: .9, gloss: [8.5, 11.3, 1.6, .5] }); break;
    case 'pirate': shape(x, x => { x.moveTo(3.6, 11); x.arc(12, 12.6, 8.5, Math.PI * 1.05, Math.PI * 1.95); x.lineTo(20.2, 10.4); x.quadraticCurveTo(12, 8.6, 3.6, 11); x.closePath(); }, '#d02030', { lw: 1 }); x.fillStyle = '#fff'; for (const [a, b] of [[9, 7], [13.5, 6], [16.5, 8]]) { x.beginPath(); x.arc(a, b, .6, 0, TAU); x.fill(); } oline(x, [[5, 10.2], [18.6, 9.2]], '#101010', .5); shape(x, pCirc(9.7, 12.5, 2.2), '#101010', { lw: .5, shade: false }); break;
    case 'astro': x.fillStyle = 'rgba(190,240,255,.16)'; x.beginPath(); x.arc(12, 12.5, 11, 0, TAU); x.fill(); x.lineWidth = 2.4; x.strokeStyle = ICON.OUT; x.stroke(); x.lineWidth = 1.1; x.strokeStyle = '#bfefff'; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = .9; x.beginPath(); x.arc(12, 12.5, 9, 3.6, 4.4); x.stroke(); break;
    case 'crown': shape(x, pPoly([[7.4, 5.6], [7, 1.4], [9.6, 3.4], [12, .6], [14.4, 3.4], [17, 1.4], [16.6, 5.6]]), '#ffc93a', { lw: .9 }); break;
    case 'goggles': shape(x, pRect(3.6, 10.6, 16.8, 2, 1), '#5a3a1a', { lw: .7, shade: false }); for (const ex of [9.6, 14.4]) shape(x, pCirc(ex, 12.4, 2.5), '#60ffe0', { lw: 1, gloss: [ex - .8, 11.6, .7, .4] }); break;
    case 'halo': x.lineWidth = 2.6; x.strokeStyle = ICON.OUT; x.beginPath(); x.ellipse(12, 2.8, 5.6, 1.6, 0, 0, TAU); x.stroke(); x.lineWidth = 1.2; x.strokeStyle = '#fff080'; x.stroke(); break;
    case 'cap': shape(x, pRect(5.2, 2.2, 13.6, 5.2, 2.2), '#2a3a8a', { lw: 1, gloss: [8.5, 3.6, 1.8, .6] }); shape(x, pRect(4, 6.4, 17.6, 2, 1), '#101a4a', { lw: .9, shade: false }); sparkle(x, 12, 4.6, 1.8, '#ffd34e'); break;
    case 'bow': shape(x, pPoly([[15, 4.2], [11, 1.2], [11, 7.2]]), '#ff4f9a', { lw: .9 }); shape(x, pPoly([[15, 4.2], [19, 1.2], [19, 7.2]]), '#ff4f9a', { lw: .9 }); shape(x, pCirc(15, 4.2, 1.4), '#c0206a', { lw: .8, shade: false }); break;
    case 'tiara': shape(x, pPoly([[7.2, 6.2], [8.2, 2.6], [10.2, 4.6], [12, 1.2], [13.8, 4.6], [15.8, 2.6], [16.8, 6.2]]), '#ffd34e', { lw: .9 }); shape(x, pCirc(12, 4.6, 1.1), '#ff4fd8', { lw: .6, shade: false }); break;
    case 'bun': shape(x, pCirc(12, 3.4, 3.4), '#d8d8e8', { lw: .9, gloss: [10.8, 2.4, 1, .6] }); x.lineWidth = .8; x.strokeStyle = '#b8b8d0'; for (const ex of [9.7, 14.3]) { x.beginPath(); x.arc(ex, 12.5, 2.5, 0, TAU); x.stroke(); } x.beginPath(); x.moveTo(12.2, 12.4); x.lineTo(11.8, 12.4); x.stroke(); break;
    case 'specs': shape(x, pRect(4.6, 4.6, 14.8, 3, 1.3), '#30c060', { lw: .9 }); x.lineWidth = .9; x.strokeStyle = '#101010'; for (const ex of [9.7, 14.3]) { x.beginPath(); x.rect(ex - 2.3, 10.8, 4.6, 3.4); x.stroke(); } break;
    case 'mortar': shape(x, pRect(7.6, 4, 8.8, 3.4, .8), '#1a1a2a', { lw: .9, shade: false }); shape(x, pPoly([[2.6, 4.2], [12, 1], [21.4, 4.2], [12, 7.2]]), '#2a2a3a', { lw: .9 }); oline(x, [[19.6, 4.4], [20.6, 9.4]], '#ffd34e', .8); break;
  }
}

/* ---------- weapon icons ---------- */
function drawWeaponIcon(x, W) {
  if (W.head === 'fist') return ICONS.fist(x);
  x.save(); x.translate(11, 13); x.rotate(Math.PI / 4);
  shape(x, pRect(-1.3, -2.5, 2.6, 12.5, 1.2), W.c2);
  const c1 = W.c1;
  switch (W.head) {
    case 'spoon': shape(x, pEll(0, -6.8, 3.8, 5), c1, { gloss: [-1.4, -8.4, .8, 1.6], after: x => { x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.ellipse(.3, -6.4, 2.4, 3.5, 0, 0, TAU); x.fill(); } }); break;
    case 'hammer': shape(x, pRect(-5.8, -9.6, 11.6, 5.4, 1.4), c1, { gloss: [-3, -8.4, 1.6, .5] }); break;
    case 'bighammer': shape(x, pRect(-6.6, -11, 13.2, 7.2, 1.6), c1, { gloss: [-3.6, -9.6, 1.8, .6], after: x => { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(-4.6, -11, 1.4, 7.2); x.fillRect(3.2, -11, 1.4, 7.2); } }); break;
    case 'pick': shape(x, x => { x.moveTo(-10, -2.6); x.quadraticCurveTo(0, -15, 10, -2.6); x.quadraticCurveTo(0, -7.4, -10, -2.6); x.closePath(); }, lighten(c1, .2), { lw: 1.2, gloss: [-3, -8.4, 1.8, .5] }); shape(x, pRect(-2, -8.4, 4, 4, 1), '#6a7488', { lw: .9 }); break;
    case 'blade': shape(x, pRect(-2.2, -4.4, 4.4, 3, .8), '#6a7488'); x.shadowColor = c1; x.shadowBlur = 4; shape(x, pRect(-1.4, -12.5, 2.8, 8.6, 1.4), c1, { lw: .9, shade: false, after: x => { x.fillStyle = '#fff'; x.fillRect(-.45, -12, .9, 7.6); } }); x.shadowBlur = 0; break;
    case 'drill': shape(x, pRect(-3.2, -4, 6.4, 2.6, .8), '#6a7488'); shape(x, pPoly([[-3.6, -3.6], [3.6, -3.6], [0, -12.5]]), c1, { after: x => { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = .7; x.beginPath(); for (const y of [-5.5, -8, -10.3]) { x.moveTo(-3, y + 1); x.lineTo(3, y - .6); } x.stroke(); } }); break;
    case 'star': shape(x, pPoly(starPts(0, -7.4, 5.4, 2.4)), c1, { gloss: [-1.4, -8.6, .9, .5] }); break;
  }
  x.restore();
  if (W.id === 'thunder') shape(x, pPoly([[19, 1.5], [15.5, 7], [18, 7], [16.5, 11], [21.5, 5.4], [19, 5.4], [20.8, 1.5]]), '#ffe040', { lw: .8 });
  if (W.id === 'star' || W.id === 'spork') sparkle(x, 19.5, 4, 2.4);
}

/* ---------- cosmetic previews ---------- */
const AURA_COL = { none: ['#6a6290'], sparkle: ['#fff6b0', '#ffffff'], fire: ['#ff8a1c', '#ffd34e', '#ff4a2a'], snowy: ['#ffffff', '#cfe3ff'], hearts: ['#ff4f8a', '#ff9ad0'], bats: ['#3a1a4a', '#ff3030'], stars: ['#ffffff', '#fff6b0'], confetti: ['#ff4fd8', '#6ff3ff', '#ffd34e', '#7dff8a'], heroic: ['#6ff3ff', '#bfefff'], rainbow: ['#ff4a4a', '#ffd34e', '#7dff8a', '#6ff3ff', '#b06aff'], crown: ['#ffd34e', '#fff6b0'], bubbles: ['#9adfff', '#ffffff'] };
function drawCosIcon(x, slot, id) {
  const c = (COSMETICS[slot] || []).find(c => c.id === id) || {};
  if (slot === 'sky') {
    const cols = c.cols || SKIES.day, g = x.createLinearGradient(0, 2, 0, 22); g.addColorStop(0, cols[0]); g.addColorStop(.6, cols[1]); g.addColorStop(1, cols[2]);
    shape(x, pRect(2, 2, 20, 20, 3.5), '#000', { shade: false, after: x => { x.fillStyle = g; x.fillRect(0, 0, 24, 24); x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(16.5, 7.5, 2.4, 0, TAU); x.fill(); x.fillStyle = 'rgba(40,30,80,.35)'; x.beginPath(); x.moveTo(2, 22); x.lineTo(8, 15); x.lineTo(12, 18); x.lineTo(17, 13); x.lineTo(22, 19); x.lineTo(22, 22); x.fill(); } });
    return;
  }
  if (slot === 'nest') {
    const cols = c.cols || ['#4a2a14', '#6b4220', '#8a5a2a', '#a87438', '#c89050'];
    shape(x, pEll(12, 8.4, 4.4, 5.8), '#fff8ec', { gloss: [10.6, 6, 1.2, 1.8] });
    shape(x, x => { x.moveTo(.8, 10.5); x.quadraticCurveTo(12, 29, 23.2, 10.5); x.quadraticCurveTo(12, 15.5, .8, 10.5); x.closePath(); }, cols[2], { lw: 1.1, after: x => { x.lineWidth = 1.1; for (let k = 0; k < 8; k++) { x.strokeStyle = cols[k % 2 ? 4 : 3]; x.beginPath(); x.moveTo(1.5 + k * 2.8, 12.4 + (k % 3)); x.lineTo(4.5 + k * 2.6, 19.5 - (k % 2) * 2); x.stroke(); } x.strokeStyle = cols[0]; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(4 + k * 3.2, 20); x.lineTo(6.4 + k * 2.8, 14.5); x.stroke(); } } });
    return;
  }
  const ac = AURA_COL[id] || AURA_COL.none;
  if (id === 'fire') for (let k = 0; k < 28; k++) { const a = k / 28 * TAU, r = 10.4 + (k % 3) * .7; x.fillStyle = ['#ff4a1c', '#ff8a1c', '#ffd34e'][k % 3]; x.fillRect(12 + Math.cos(a) * r * .8 - .6, 12.6 + Math.sin(a) * r - .6, 1.3, 1.3); }
  if (id === 'rainbow') ac.forEach((k, j) => { x.strokeStyle = k; x.lineWidth = 1.3; x.beginPath(); x.ellipse(12, 12.4, 10.6 - j * 1.1, 11.4 - j * 1.1, 0, 0, TAU); x.stroke(); });
  else if (id !== 'none') { const gr = x.createRadialGradient(12, 12.4, 4, 12, 12.4, 12); gr.addColorStop(0, ac[0] + 'cc'); gr.addColorStop(1, ac[0] + '00'); x.fillStyle = gr; x.fillRect(0, 0, 24, 24); }
  shape(x, pEll(12, 12.6, 6.2, 8.2), '#fff8ec', { gloss: [10, 9, 1.6, 2.4] });
  if (id !== 'none' && id !== 'rainbow') for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3, px = 12 + Math.cos(a) * 9.4, py = 12.6 + Math.sin(a) * 10; if (id === 'bats') { x.fillStyle = '#1a1028'; x.fillRect(px - 1.5, py - .5, 3, 1.4); x.fillRect(px - 3.4, py - 1.6, 1.9, 1); x.fillRect(px + 1.5, py - 1.6, 1.9, 1); x.fillStyle = '#ff3030'; x.fillRect(px - .6, py - .4, .5, .5); x.fillRect(px + .3, py - .4, .5, .5); } else if (id === 'bubbles') { x.lineWidth = .8; x.strokeStyle = '#bff0ff'; x.beginPath(); x.arc(px, py, 1.7, 0, TAU); x.stroke(); x.fillStyle = '#fff'; x.fillRect(px - .9, py - .9, .7, .7); } else if (id === 'snowy') { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(px, py, 1, 0, TAU); x.fill(); } else if (id === 'confetti') { x.fillStyle = ac[k % ac.length]; x.fillRect(px - 1, py - .5, 2.2, 1.1); } else if (id === 'hearts') shape(x, x => { x.moveTo(px, py + 1.4); x.bezierCurveTo(px - 2.6, py - .6, px - 1, py - 2.6, px, py - 1); x.bezierCurveTo(px + 1, py - 2.6, px + 2.6, py - .6, px, py + 1.4); }, ac[k % ac.length], { lw: .5, shade: false }); else sparkle(x, px, py, 1.9, ac[k % ac.length]); }
}

/* ---------- badges & public API ---------- */
function drawBadge(x, text) {
  x.font = `bold 6.6px "Pixelify Sans", "Arial Black", Arial, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'center';
  const w = Math.max(7.5, x.measureText(text).width + 3.2), h = 7.2, bx = 24 - w - .4, by = 24 - h - .4;
  shape(x, pRect(bx, by, w, h, 2.4), '#ffd34e', { lw: 1, shade: false });
  x.fillStyle = '#2a1600'; x.fillText(text, bx + w / 2, by + h / 2 + .3);
}
/* ---- pixel-art pass: every icon is drawn as vector art, then snapped to a 32x32 grid,
   hard alpha, and a shared 32-colour palette (Endesga 32), so all icons match the game's pixel look ---- */
const PIX_PAL = ['be4a2f', 'd77643', 'ead4aa', 'e4a672', 'b86f50', '733e39', '3e2731', 'a22633', 'e43b44', 'f77622', 'feae34', 'fee761', '63c74d', '3e8948', '265c42', '193c3e', '124e89', '0099db', '2ce8f5', 'ffffff', 'c0cbdc', '8b9bb4', '5a6988', '3a4466', '262b44', '181425', 'ff0044', '68386c', 'b55088', 'f6757a', 'e8b796', 'c28569']
  .map(h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
const PIX_MEMO = new Map();
function pixNearest(r, g, b) {
  const key = (r >> 2) << 12 | (g >> 2) << 6 | (b >> 2); let c = PIX_MEMO.get(key); if (c) return c;
  let best = 1e9; for (const p of PIX_PAL) { const dr = r - p[0], dg = g - p[1], db = b - p[2], d = dr * dr * .3 + dg * dg * .59 + db * db * .11; if (d < best) { best = d; c = p; } }
  PIX_MEMO.set(key, c); return c;
}
function pixelize(src, G = 32) {
  const s = document.createElement('canvas'); s.width = s.height = G; const sx = s.getContext('2d', { willReadFrequently: true });
  sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high'; sx.drawImage(src, 0, 0, G, G);
  const im = sx.getImageData(0, 0, G, G), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 110) { d[i + 3] = 0; continue; }
    const a = d[i + 3] / 255, [r, g, b] = pixNearest(d[i] / a, d[i + 1] / a, d[i + 2] / a); d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
  }
  sx.putImageData(im, 0, 0);
  const out = document.createElement('canvas'); out.width = out.height = src.width; const ox = out.getContext('2d'); ox.imageSmoothingEnabled = false; ox.drawImage(s, 0, 0, src.width, src.height);
  return out;
}
function iconCanvasFor(spec) {
  if (ICON.cache[spec]) return ICON.cache[spec].c;
  const [name, badge] = spec.split('|');
  const [c, x] = icCanvas();
  try {
    drawSpecInto(x, name); // in 3c-icons-more.js
  } catch (e) { console.warn('icon', spec, e); }
  // badges (UP, x2, ?) stay crisp on top of the pixel art
  const px = pixelize(c); if (badge) { const bx = px.getContext('2d'); bx.save(); bx.scale(4, 4); bx.lineJoin = 'round'; bx.lineCap = 'round'; drawBadge(bx, badge); bx.restore(); }
  ICON.cache[spec] = { c: px, url: null }; return px;
}
function glyphURL(spec) { iconCanvasFor(spec); const e = ICON.cache[spec]; if (!e.url) e.url = e.c.toDataURL(); return e.url; }

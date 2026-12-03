/* ============================================================
   GRAPHICS — sprites, glyphs, 3D egg ray-caster, background
   ============================================================ */
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; c.x = x; return c; }

/* ---------- 8x8 glyph icons ---------- */
const GP = { o: '#1a1030', w: '#ffffff', y: '#ffd34e', d: '#c88a10', g: '#9aa4b8', b: '#8b5a2b', k: '#1a1a2a', r: '#ff4a4a', p: '#5ab0ff', c: '#6ff3ff', s: '#d8d0e8', f: '#ff9f1c', n: '#5bd16a', m: '#c04bff', h: '#f6c99a' };
const GLYPHS = {
  fist: [['.oooooo.', 'ohhhhhho', 'ohohohoo', 'ohhhhhho', 'ohhhhhho', '.ohhhho.', '..ohho..', '..oooo..'], {}],
  star: [['...yy...', '...yy...', 'yyyyyyyy', '.yywyyy.', '..yyyy..', '.yyyyyy.', '.yy..yy.', 'y......y'], {}],
  gem: [['..oooo..', '.oywyyo.', 'oywyyyyo', 'oooooooo', '.oyyydo.', '..oydo..', '...oo...', '........'], {}],
  banana: [['......o.', '.....oyo', '....oyyo', '...oyydo', '..oyyydo', 'ooyyydo.', 'oyyddo..', '.ooo....'], {}],
  coin: [['..oooo..', '.oyyyyo.', 'oyywyyyo', 'oywyyyyo', 'oyyyyydo', 'oyyyyydo', '.oyyddo.', '..oooo..'], {}],
  bomb: [['......y.', '.....f..', '...oob..', '..okkko.', '.okwkkko', '.okkkkko', '.okkkkko', '..okkko.'], { b: '#8a6a4a' }],
  bolt: [['....oyy.', '...oyyo.', '..oyyo..', '.oyyyyyo', '.oooyyo.', '...oyo..', '..oyo...', '..oo....'], {}],
  eye: [['........', '..oooo..', '.owwwwo.', 'owwppwwo', 'owwpkwwo', '.owwwwo.', '..oooo..', '........'], {}],
  fire: [['...r....', '..rr..r.', '..ryr.rr', '.rryyrrr', '.ryyyyr.', 'ryywyyyr', 'ryywwyyr', '.rrrrrr.'], {}],
  hammer: [['.oooooo.', '.ogggwo.', '.oggggo.', '.oooooo.', '...obo..', '...obo..', '...obo..', '...ooo..'], {}],
  gear: [['..o..o..', '.oggggo.', 'ogg..ggo', 'og....go', 'og....go', 'ogg..ggo', '.oggggo.', '..o..o..'], {}],
  clock: [['..oooo..', '.owwwwo.', 'owwkwwwo', 'owwkwwwo', 'owwkkkwo', 'owwwwwwo', '.owwwwo.', '..oooo..'], {}],
  moon: [['...yyy..', '..yyd...', '.yyd....', '.yyd....', '.yyd....', '.yyyd...', '..yyyy..', '...yyy..'], {}],
  crown: [['........', 'y..y..y.', 'yy.yy.yy', 'yyyyyyyy', 'yryyyryy', 'yyyyyyyy', 'dddddddd', '........'], {}],
  chest: [['........', '.oooooo.', 'obbbbbbo', 'oyyyyyyo', 'obbyybbo', 'obbbbbbo', 'oooooooo', '........'], {}],
  feather: [['......wo', '.....wwo', '....wwso', '...wwso.', '..wwso..', '.wwso...', 'oos.....', 'o.......'], {}],
  yolk: [['..wwww..', '.wwwwww.', 'wwyyyyww', 'wyyyywyw', 'wyyyyyyw', 'wwyyyyww', '.wwwwww.', '..wwww..'], {}],
  egg: [['...oo...', '..owwo..', '.owwwwo.', '.owwwwo.', 'owwwwwwo', 'owwwwwso', '.owwsso.', '..oooo..'], {}],
  leaf: [['.....nno', '...nnnno', '..nnnnno', '.nnnnno.', '.nnnno..', '.nnno...', 'o.oo....', 'o.......'], {}],
  gift: [['..r..r..', '...rr...', 'oooooooo', 'onnnrnno', 'oooooooo', 'onnnrnno', 'onnnrnno', 'oooooooo'], {}],
  scroll: [['.oooooo.', 'owwwwwwo', 'owkkkkwo', 'owwwwwwo', 'owkkkwwo', 'owwwwwwo', 'owkkkkwo', '.oooooo.'], { w: '#f4e4c0' }],
  storm: [['..oooo..', '.osssso.', 'osssssso', 'oooooooo', '...yy...', '..yy....', '...yy...', '..y.....'], {}],
  lock: [['..oooo..', '.o....o.', '.o....o.', 'oooooooo', 'oyyyyyyo', 'oyyooyyo', 'oyyyyyyo', 'oooooooo'], {}],
  monkey: [['.oooooo.', 'obbbbbbo', 'bbhhhhbb', 'bhkhhkhb', 'obhhhhbo', '.ohrrho.', '..oooo..', '........'], {}],
  sword: [['......wo', '.....wwo', '....wwo.', '.o.wwo..', '..owo...', '..bo....', '.b.o....', 'b.......'], {}],
  sound: [['...o....', '..oo..o.', 'oooo.o.o', 'oyyo.o.o', 'oyyo.o.o', 'oooo.o.o', '..oo..o.', '...o....'], {}],
};
const _glyphCache = {};
function glyph(name, outline) {
  const key = name + (outline ? '+' : '');
  if (_glyphCache[key]) return _glyphCache[key];
  let c;
  if (name.startsWith('monkey:')) { const i = +name.split(':')[1]; c = monkeyIcon(i); }
  else if (name.startsWith('weapon:')) { c = weaponSprite(+name.split(':')[1]); }
  else {
    const g = GLYPHS[name] || GLYPHS.star, pal = Object.assign({}, GP, g[1]);
    c = mkCanvas(8, 8);
    g[0].forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { c.x.fillStyle = pal[ch]; c.x.fillRect(x, y, 1, 1); } }));
  }
  _glyphCache[key] = c; return c;
}
function putGlyph(canvas, name) { const g = glyph(name); canvas.width = g.width; canvas.height = g.height; const x = canvas.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(g, 0, 0); }

/* ---------- monkey sprites ---------- */
const MBODY = [
  '....oooooo....', '...obbbbbbo...', '..oblbbbbbbo..', '.oobffbbffboo.', 'olbffffffffblo', 'olbfweffwefblo', 'oobfeeffeefboo',
  '.obpffffffpbo.', '..obffmmffbo..', '...obffffbo...', '...obbbbbbo...', '..obbllllbbo..', '...oo....oo...'];
const MWING = {
  feather: [['oo....', 'owoo..', 'owwwoo', 'ovwwwo', '.ovvwo', '..oooo'], ['..oooo', '.ovvwo', 'ovwwwo', 'owwwoo', 'owoo..', 'oo....']],
  bat: [['o.....', 'oo....', 'owo.oo', 'owwowo', 'ovwwwo', 'o.o.oo'], ['o.oooo', 'ovwwwo', 'owwowo', 'owo.oo', 'oo....', 'o.....']],
  mech: [['ooo...', 'owwo..', 'ovwwoo', 'owvwwo', '.owwvo', '..oooo'], ['..oooo', '.owwvo', 'owvwwo', 'ovwwoo', 'owwo..', 'ooo...']],
};
const SPR_W = 26, SPR_H = 19, BOX = 6, BOY = 6;
function drawAccessory(px, acc) {
  const P = (pts, c) => pts.forEach(([x, y]) => px(x, y, c));
  const row = (y, x0, x1, c) => { for (let x = x0; x <= x1; x++) px(x, y, c); };
  switch (acc) {
    case 'horns': P([[3, 0], [2, -1], [10, 0], [11, -1]], '#ff5050'); P([[2, -2], [11, -2]], '#ffb0b0'); break;
    case 'headband': row(2, 2, 11, '#e03030'); P([[12, 2], [13, 3], [12, 4]], '#e03030'); P([[5, 2], [8, 2]], '#ff8080'); break;
    case 'wizard': row(0, 1, 12, '#3a1f80'); row(-1, 3, 10, '#4a2a9a'); row(-2, 4, 9, '#4a2a9a'); row(-3, 5, 8, '#5a36b0'); row(-4, 6, 7, '#5a36b0'); P([[8, -5], [9, -5]], '#5a36b0'); P([[5, -1], [8, -3], [7, -2]], '#ffd34e'); break;
    case 'robot': row(5, 3, 10, '#40ffd0'); row(6, 3, 10, '#20a080'); P([[4, 5], [9, 5]], '#ffffff'); P([[7, -1], [7, 0]], '#8090a0'); P([[7, -2]], '#ff3030'); P([[0, 5], [13, 5]], '#c0c8d8'); break;
    case 'pirate': row(0, 3, 10, '#d02030'); row(1, 2, 11, '#d02030'); row(2, 2, 11, '#a01020'); P([[5, 1], [8, 0], [10, 1]], '#ffffff'); P([[12, 1], [13, 2], [12, 3]], '#d02030');
      P([[4, 5], [5, 5], [4, 6], [5, 6]], '#101010'); P([[3, 4], [6, 4], [7, 3], [8, 3]], '#101010'); break;
    case 'demon': P([[3, 0], [2, -1], [2, -2], [1, -3], [10, 0], [11, -1], [11, -2], [12, -3]], '#ffe0a0'); P([[1, -4], [12, -4]], '#ffffff'); break;
    case 'astro': for (let y = -3; y <= 13; y++) for (let x = -3; x <= 16; x++) { const d = Math.hypot(x - 6.5, (y - 5.5) * 1.05); if (Math.abs(d - 8.2) < .6) px(x, y, '#bfefff'); } P([[1, 1], [2, 0], [0, 2]], '#ffffff'); break;
    case 'void': P([[-1, 2], [14, 8], [0, 11], [13, 0]], '#c04bff'); break;
    case 'tentacles': P([[0, 7], [-1, 8], [-1, 9], [0, 10], [0, 11], [-1, 12], [13, 7], [14, 8], [14, 9], [13, 10], [13, 11], [14, 12], [3, 11], [3, 12], [10, 11], [10, 12]], '#e05aa8'); P([[-1, 9], [0, 11], [14, 9], [13, 11], [3, 12], [10, 12]], '#ffb0d8'); break;
    case 'disk': for (let x = -3; x <= 16; x++) for (let y = 3; y <= 9; y++) { const d = Math.hypot((x - 6.5) / 9.4, (y - 6.2) / 2.3); if (Math.abs(d - 1) < .17 && (y >= 6 || x < 1 || x > 12)) px(x, y, (x + y) % 3 ? '#ff8000' : '#ffd040'); } break;
    case 'crown': row(-1, 3, 10, '#ffd34e'); P([[3, -2], [6, -2], [7, -2], [10, -2], [3, -3], [10, -3], [6, -3], [7, -3]], '#ffd34e'); P([[5, -1], [8, -1]], '#ff3050'); P([[6, -3]], '#ffffff'); break;
    case 'goggles': row(4, 2, 11, '#5a3a1a'); P([[3, 5], [4, 5], [5, 5], [8, 5], [9, 5], [10, 5], [3, 6], [4, 6], [5, 6], [8, 6], [9, 6], [10, 6]], '#60ffe0'); P([[3, 5], [8, 5]], '#ffffff'); break;
    case 'halo': row(-3, 4, 9, '#fff080'); P([[3, -2], [10, -2]], '#fff080'); row(-1, 4, 9, '#ffd34e'); break;
    case 'cap': row(-2, 4, 9, '#2a3a8a'); row(-1, 3, 10, '#2a3a8a'); row(0, 2, 13, '#101a4a'); P([[6, -1], [7, -1]], '#ffd34e'); P([[6, -2], [7, -2]], '#ffe88a'); break;
    case 'bow': P([[7, -2], [7, -1], [8, -1], [11, -2], [11, -1], [10, -1], [7, 0], [11, 0]], '#ff4f9a'); P([[9, -1]], '#c0206a'); P([[7, -2], [11, -2]], '#ff9ad0'); break;
    case 'tiara': row(-1, 4, 9, '#ffd34e'); P([[4, -2], [9, -2], [6, -3], [7, -3]], '#ffd34e'); P([[6, -2], [7, -2]], '#ff4fd8'); break;
    case 'bun': P([[6, -3], [7, -3], [5, -2], [6, -2], [7, -2], [8, -2]], '#d8d8e8'); row(-1, 4, 9, '#a8a8b8'); row(4, 3, 10, '#c0c0d8'); P([[3, 5], [6, 5], [7, 5], [10, 5]], '#c0c0d8'); break;
    case 'specs': row(-1, 3, 10, '#30c060'); row(0, 2, 11, '#20a050'); row(4, 3, 10, '#101010'); P([[3, 5], [6, 5], [7, 5], [10, 5]], '#101010'); break;
    case 'mortar': row(0, 3, 10, '#1a1a2a'); row(-1, 1, 12, '#2a2a3a'); row(-2, 4, 9, '#2a2a3a'); P([[12, 0], [12, 1], [12, 2], [13, 3]], '#ffd34e'); break;
  }
}
function drawHat(px, hat) {
  const row = (y, x0, x1, c) => { for (let x = x0; x <= x1; x++) px(x, y, c); };
  const P = (pts, c) => pts.forEach(([x, y]) => px(x, y, c));
  switch (hat) {
    case 'santa': row(-1, 3, 10, '#e02a3a'); row(-2, 4, 9, '#e02a3a'); row(-3, 6, 9, '#c01a2a'); row(-4, 8, 10, '#c01a2a'); row(0, 2, 11, '#ffffff'); P([[11, -4], [11, -5], [12, -4]], '#ffffff'); break;
    case 'witch': row(0, 1, 12, '#2a1a3a'); row(-1, 4, 9, '#ff8a1c'); row(-2, 5, 8, '#2a1a3a'); row(-3, 6, 8, '#2a1a3a'); row(-4, 7, 8, '#2a1a3a'); P([[9, -5]], '#2a1a3a'); break;
    case 'bunny': for (let y = -5; y <= 0; y++) { P([[3, y], [4, y], [9, y], [10, y]], '#ffffff'); } for (let y = -4; y <= -1; y++) P([[4, y], [9, y]], '#ffb0d0'); break;
    case 'party': row(-1, 5, 8, '#ff4fd8'); row(-2, 6, 7, '#6ff3ff'); row(-3, 6, 7, '#ff4fd8'); P([[6, -4]], '#6ff3ff'); P([[6, -5], [7, -5]], '#ffd34e'); break;
    case 'clover': row(0, 2, 11, '#1a7a3a'); for (let y = -3; y <= -1; y++) row(y, 4, 9, '#2aa84a'); row(-1, 4, 9, '#101010'); P([[6, -1], [7, -1]], '#ffd34e'); break;
    case 'hearts': P([[2, -3], [4, -3], [3, -2], [9, -3], [11, -3], [10, -2]], '#ff4f8a'); P([[3, -1], [10, -1], [3, 0], [10, 0]], '#ff9ad0'); break;
    case 'shades': row(5, 3, 10, '#101010'); row(6, 3, 5, '#101010'); row(6, 8, 10, '#101010'); P([[4, 5], [9, 5]], '#6060ff'); break;
  }
}
function holidayHat() { const h = curHoliday(); return { winterfest: 'santa', halloween: 'witch', eggfest: 'bunny', newyear: 'party', stpatrick: 'clover', valentine: 'hearts' }[h] || null; }
function buildMonkeyFrame(t, frame, hat, shades) {
  const M = MONKEYS[t], pal = M.pal, c = mkCanvas(SPR_W, SPR_H), x = c.x;
  const px = (X, Y, col) => { const ax = X + BOX, ay = Y + BOY; if (ax < 0 || ay < 0 || ax >= SPR_W || ay >= SPR_H) return; x.fillStyle = col; x.fillRect(ax, ay, 1, 1); };
  // wings
  const W = MWING[M.wing][frame], wy = frame === 0 ? 0 : 3;
  const wp = { o: pal.o, w: M.wc, v: M.wc2 };
  W.forEach((r, y) => [...r].forEach((ch, xx) => { if (ch === '.') return; x.fillStyle = wp[ch]; x.fillRect(xx, BOY + wy + y, 1, 1); x.fillRect(SPR_W - 1 - xx, BOY + wy + y, 1, 1); }));
  // tail
  [[11, 10], [12, 10], [13, 9], [13, 8], [12, 7]].forEach(([a, b]) => px(a + 3, b, pal.o));
  MBODY.forEach((r, y) => [...r].forEach((ch, xx) => { if (ch !== '.') px(xx, y, pal[ch]); }));
  // blink frame: eyes closed occasionally handled by frame 2
  if (frame === 2) { /* unused */ }
  drawAccessory(px, M.acc);
  if (hat && !(M.acc === 'wizard' || M.acc === 'astro')) drawHat(px, hat);
  if (shades) drawHat(px, 'shades');
  return c;
}
function tintCanvas(src, f, tr, tg, tb) {
  const c = mkCanvas(src.width, src.height); c.x.drawImage(src, 0, 0);
  const d = c.x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { a[i] = a[i] * f + tr; a[i + 1] = a[i + 1] * f + tg; a[i + 2] = a[i + 2] * f + tb; }
  c.x.putImageData(d, 0, 0); return c;
}
function flipCanvas(src) { const c = mkCanvas(src.width, src.height); c.x.translate(src.width, 0); c.x.scale(-1, 1); c.x.drawImage(src, 0, 0); return c; }
let SPR = [];
function buildSprites() {
  const hat = holidayHat(), shades = !!(S && S.secrets && S.secrets.konami);
  SPR = MONKEYS.map((m, t) => [0, 1].map(f => {
    const n = buildMonkeyFrame(t, f, hat, shades), d = tintCanvas(n, .55, 10, 8, 30);
    return { n: [n, flipCanvas(n)], d: [d, flipCanvas(d)], g: [tintCanvas(n, .3, 150, 160, 220), null] };
  }));
  SPR.forEach(s => s.forEach(f => f.g[1] = flipCanvas(f.g[0])));
  buildMini();
}
function monkeyIcon(i) { const c = mkCanvas(SPR_W, SPR_H); c.x.drawImage(buildMonkeyFrame(i, 0, null, false), 0, 0); return c; }
/* mini swarm monkeys 10x8 */
const MINI_MAP = [['...oooo...', '..obbbbo..', 'wobeffebow', 'wwbffffbww', '.wobffbow.', '...obbo...', '...o..o...', '..........'],
  ['...oooo...', '..obbbbo..', '.obeffebo.', 'wobffffbow', 'wwobffbo w', '.w.obbo.w.', '...o..o...', '..........']];
let MINI = [];
function buildMini() {
  const hatCol = { santa: '#e02a3a', witch: '#2a1a3a', bunny: '#ffffff', party: '#ff4fd8', clover: '#2aa84a', hearts: '#ff4f8a' }[holidayHat()];
  MINI = MONKEYS.map(M => [0, 1].map(f => {
    const c = mkCanvas(10, 9), pal = Object.assign({}, M.pal, { w: M.wc, ' ': null });
    MINI_MAP[f].forEach((r, y) => [...r].forEach((ch, xx) => { if (ch === '.' || ch === ' ' || !pal[ch]) return; c.x.fillStyle = pal[ch]; c.x.fillRect(xx, y + 1, 1, 1); }));
    if (hatCol) { c.x.fillStyle = hatCol; c.x.fillRect(3, 0, 4, 1); if (holidayHat() === 'santa') { c.x.fillStyle = '#fff'; c.x.fillRect(7, 0, 1, 1); } }
    else if (M.acc === 'horns' || M.acc === 'demon') { c.x.fillStyle = '#ff5050'; c.x.fillRect(3, 0, 1, 1); c.x.fillRect(6, 0, 1, 1); }
    else if (M.acc === 'crown' || M.acc === 'halo') { c.x.fillStyle = '#ffd34e'; c.x.fillRect(3, 0, 4, 1); }
    const d = tintCanvas(c, .55, 10, 8, 30);
    return [[c, flipCanvas(c)], [d, flipCanvas(d)]];
  }));
}
/* golden monkey: palette swap */
let GOLD_SPR = null;
function buildGoldSprite() {
  const base = MONKEYS[0];
  const fake = Object.assign({}, base, { pal: { o: '#5a3200', b: '#ffc830', l: '#fff080', f: '#fff8d0', e: '#5a3200', w: '#ffffff', p: '#ff9a40', m: '#8a3a00' }, wc: '#ffffff', wc2: '#fff080', acc: 'halo' });
  MONKEYS.push(fake); const t = MONKEYS.length - 1;
  GOLD_SPR = [0, 1].map(f => { const c = buildMonkeyFrame(t, f, holidayHat(), false); return [c, flipCanvas(c)]; });
  MONKEYS.pop();
}

/* ---------- weapon sprites 16x16 ---------- */
function weaponSprite(i) {
  const W = WEAPONS[i], c = mkCanvas(16, 16), x = c.x;
  const set = (X, Y, col) => { if (X < 0 || Y < 0 || X > 15 || Y > 15) return; x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
  const dark = mixHex(W.c1, '#000000', .35), light = mixHex(W.c1, '#ffffff', .5);
  if (W.head !== 'fist') for (let k = 0; k < 8; k++) { set(2 + k, 13 - k, W.c2); set(2 + k, 14 - k, mixHex(W.c2, '#000', .4)); }
  const inShape = (fn) => { for (let Y = 0; Y < 16; Y++) for (let X = 0; X < 16; X++) { const v = fn(X + .5, Y + .5); if (v) set(X, Y, v); } };
  const rot = (X, Y, cx, cy) => { const dx = X - cx, dy = Y - cy; return [(dx - dy) / Math.SQRT2, (dx + dy) / Math.SQRT2]; }; // a: along handle(up-right), b: perpendicular
  switch (W.head) {
    case 'fist': inShape((X, Y) => { const d = Math.hypot((X - 8) / 5, (Y - 8) / 4.3); if (d > 1) return 0; if (Y < 6.5 && (X | 0) % 2 === 0) return dark; return Y < 7 ? light : d > .75 ? dark : W.c1; }); break;
    case 'spoon': inShape((X, Y) => { const [a, b] = rot(X, Y, 11, 4.5); const d = (a * a) / 10 + (b * b) / 5; return d < 1 ? (d < .25 && b < 0 ? light : d > .7 ? dark : W.c1) : 0; }); break;
    case 'hammer': inShape((X, Y) => { const [a, b] = rot(X, Y, 10.5, 5.5); return Math.abs(a) < 1.8 && Math.abs(b) < 4 ? (a > 1 ? light : a < -1 ? dark : W.c1) : 0; }); break;
    case 'bighammer': inShape((X, Y) => { const [a, b] = rot(X, Y, 10.5, 5.5); return Math.abs(a) < 2.6 && Math.abs(b) < 5 ? (a > 1.6 ? light : a < -1.6 ? dark : Math.abs(b) > 4 ? dark : W.c1) : 0; }); break;
    case 'pick': inShape((X, Y) => { const d = Math.hypot(X - 6, Y - 10), ang = Math.atan2(Y - 10, X - 6); return Math.abs(d - 7.5) < 1.1 && ang < -.15 && ang > -1.95 ? (d > 7.6 ? light : W.c1) : 0; }); break;
    case 'blade': inShape((X, Y) => { const [a, b] = rot(X, Y, 12, 4); return a > -3 && a < 3.5 && Math.abs(b) < 1.3 ? (Math.abs(b) < .5 ? '#ffffff' : W.c1) : 0; }); break;
    case 'drill': inShape((X, Y) => { const [a, b] = rot(X, Y, 10, 6); const w = (4 - a) * .55; return a > -1 && a < 4.5 && Math.abs(b) < w ? (((a * 2) | 0) % 2 ? W.c1 : light) : 0; }); break;
    case 'star': inShape((X, Y) => { const dx = X - 11, dy = Y - 4.5, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx); const R = 2 + 2.6 * Math.pow(Math.abs(Math.cos(an * 2.5)), 3); return r < R ? (r < 1.5 ? '#ffffff' : W.c1) : 0; }); break;
  }
  // outline
  const d = x.getImageData(0, 0, 16, 16), a = d.data, op = new Uint8Array(256);
  for (let k = 0; k < 256; k++) op[k] = a[k * 4 + 3] > 0;
  x.fillStyle = '#1a1030';
  for (let Y = 0; Y < 16; Y++) for (let X = 0; X < 16; X++) { if (op[Y * 16 + X]) continue; if ((X > 0 && op[Y * 16 + X - 1]) || (X < 15 && op[Y * 16 + X + 1]) || (Y > 0 && op[(Y - 1) * 16 + X]) || (Y < 15 && op[(Y + 1) * 16 + X])) x.fillRect(X, Y, 1, 1); }
  return c;
}

/* ============================================================
   3D EGG RAY-CASTER
   ============================================================ */
const UC = 160, VC = 96;
const WEAK = []; // boss weak spots in uv space {U, V, r, hp, t}
const WEAK_COL = ['#fffbe0', '#ffd34e', '#ff8a1c', '#c01830'].map(packHex);
const EGG = {
  yaw: 0.6, pitch: -0.18, vyaw: 0.3, vpitch: 0, squash: 0, sqv: 0, pop: 1, bob: 0, idle: 0,
  pattern: new Uint8Array(UC * VC), crack: new Uint8Array(UC * VC), crackCells: 0, deepCells: 0,
  ramps: null, next: null, canvas: null, img: null, buf: null, mask: null, size: 0,
  cx: 0, cy: 0, A: 40, B: 54, k: 0.13, M: null, spin: 0,
};
function buildPattern(th, seed) {
  const P = EGG.pattern;
  for (let V = 0; V < VC; V++) for (let U = 0; U < UC; U++) {
    let v = 0; const h = hash2(U, V, seed);
    switch (th.pat) {
      case 'plain': v = h < .004 ? 1 : (vnoise(U / 18, V / 14, seed) > .82 ? 2 : 0); break;
      case 'pitted': v = h < .07 ? 1 : h < .085 ? 2 : 0; break;
      case 'hazard': v = ((U + V) % 18) < 9 ? 1 : 0; break;
      case 'grid': { const gu = U % 12 === 0, gv = V % 10 === 0; v = gu && gv ? 2 : (gu || gv) ? 1 : 0; break; }
      case 'weave': { const blk = ((U >> 2) + (V >> 2)) & 1; v = blk ? (V % 2 === 0 ? 1 : 0) : (U % 2 === 0 ? 1 : 0); if (!v && h < .01) v = 2; break; }
      case 'speckle': v = h < .045 ? 1 : h < .055 ? 2 : 0; if (!v && hash2(U >> 1, V >> 1, seed + 3) < .025) v = 1; break;
      case 'blotch': { const n = vnoise(U / 9, V / 7, seed); v = n > .72 ? 2 : n > .58 ? 1 : 0; break; }
      case 'stripes': { const w = Math.floor(vnoise(U / 14, V / 10, seed) * 6); const q = (V + w) % 12; v = q < 2 ? 1 : q === 2 ? 2 : 0; break; }
      case 'crystal': { const a = Math.floor((U + V * 1.3) / 9), b = Math.floor((U - V * 1.3) / 9); const r = hash2(a, b, seed); v = r < .33 ? 0 : r < .7 ? 1 : 2; break; }
      case 'rivets': { const pv = V % 16, pu = U % 20; v = (pv === 0 || pu === 0) ? 1 : ((pv === 8 || pv === 9) && (pu === 10 || pu === 11)) ? 2 : 0; break; }
      case 'swirl': { const n = vnoise(U / 12, V / 12, seed) * 7; const s = Math.sin(U * .11 + V * .07 + n); v = s > .93 ? 1 : s > .9 ? 2 : 0; break; }
      case 'zigzag': { const q = (V + Math.abs((U % 14) - 7)) % 14; v = q < 3 ? 1 : q === 3 ? 2 : 0; break; }
      case 'lava': { const n = vnoise(U / 8, V / 8, seed); v = Math.abs(n - .5) < .035 ? 2 : Math.abs(n - .5) < .07 ? 1 : 0; break; }
      case 'scales': { const r = Math.floor(V / 6), lx = ((U + (r % 2) * 5) % 10) - 5, ly = V % 6; const d = Math.hypot(lx, (ly - 6) * 1.1); v = d > 4.3 && d < 5.6 ? 1 : d < 2 ? 2 : 0; break; }
      case 'bubbles': { const gx = Math.floor(U / 12), gy = Math.floor(V / 12); const cx = gx * 12 + 3 + hash2(gx, gy, seed) * 6, cy = gy * 12 + 3 + hash2(gx, gy, seed + 1) * 6, rr = 1.5 + hash2(gx, gy, seed + 2) * 3; const d = Math.hypot(U - cx, V - cy); v = d < rr - .9 ? (d < rr * .45 ? 2 : 0) : d < rr ? 1 : 0; break; }
      case 'circuit': { if (V % 8 === 0 && hash2(Math.floor(U / 7), V, seed) > .45) v = 1; if (U % 8 === 0 && hash2(U, Math.floor(V / 7), seed) > .55) v = 1; if (U % 8 === 0 && V % 8 === 0 && hash2(U, V, seed + 9) > .5) v = 2; break; }
      case 'stars': { v = h < .018 ? 2 : h < .03 ? 1 : 0; if (!v && vnoise(U / 16, V / 12, seed) > .7) v = 1; break; }
      case 'glitch': { const row = V >> 1, seg = Math.floor((U + hash2(row, 1, seed) * 40) / 9); const r = hash2(seg, row, seed + 5); v = hash2(row, 2, seed) < .45 ? (r < .5 ? 1 : r < .8 ? 2 : 0) : (h < .02 ? 1 : 0); break; }
      case 'bands': { const q = V % 10; v = q < 2 ? 1 : q === 2 ? 2 : 0; break; }
      case 'hex': { const r = Math.floor(V / 5), ox = (r % 2) * 4, q = (U + ox) % 8; v = (V % 5 === 0 || q === 0) ? 1 : (q === 4 && V % 5 === 2) ? 2 : 0; break; }
      case 'bigspots': { const gx = Math.floor(U / 20), gy = Math.floor(V / 16); const cx = gx * 20 + 6 + hash2(gx, gy, seed) * 8, cy = gy * 16 + 5 + hash2(gx, gy, seed + 1) * 6; const d = Math.hypot(U - cx, (V - cy) * 1.2); v = d < 4.2 ? 1 : 0; break; }
    }
    P[U + V * UC] = v;
  }
}
function setupEggLayer(L) {
  const th = layerTheme(L), nt = layerTheme(L + 1);
  const hol = curHoliday();
  let base = th.base, acc = th.acc;
  if (hol === 'eggfest' && !th.boss) { const hues = ['#ffb3d9', '#b3e6ff', '#d9ffb3', '#fff0a8', '#d6b3ff']; base = hues[L % 5]; acc = mixHex(base, '#ffffff', .7); th.pat = ['stripes', 'zigzag', 'bigspots', 'speckle', 'bands'][L % 5]; }
  EGG.ramps = [makeRamp(base, th.hue), makeRamp(acc, th.hue), makeRamp(mixHex(acc, '#ffffff', .35), th.hue)];
  EGG.next = makeRamp(nt.acc, nt.hue);
  EGG.nextGlow = [packHex(mixHex(nt.acc, '#ffffff', .1)), packHex(mixHex(nt.acc, '#ffffff', .55)), packHex('#ffffff')];
  EGG.outline = packHex(mixHex(th.base, '#120820', .85));
  EGG.crackCol = packHex(mixHex(th.base, '#120820', .78));
  EGG.crackEdge = packHex(mixHex(th.base, '#ffffff', .25));
  buildPattern(th, L * 31 + 7);
  EGG.crack.fill(0); EGG.crackCells = 0; EGG.deepCells = 0;
  EGG.theme = th;
}
function eggG(y) { // y in object space, up positive
  const B = EGG.B, t = y / B; if (t <= -1 || t >= 1) return 0;
  return EGG.A * Math.sqrt(1 - t * t) * (1 - EGG.k * t);
}
function rotMatrix() {
  const c = Math.cos(EGG.yaw), s = Math.sin(EGG.yaw), cp = Math.cos(EGG.pitch), sp = Math.sin(EGG.pitch);
  // view = M * obj ; M = Rx(pitch)*Ry(yaw)
  return [c, 0, s, sp * s, cp, -sp * c, -cp * s, sp, cp * c];
}
/* cast one view-space ray; returns object point or null */
function castRay(X, Y, M, Rb) {
  const d2 = X * X + Y * Y; if (d2 >= Rb * Rb) return null;
  const h = Math.sqrt(Rb * Rb - d2);
  const bx = M[0] * X + M[3] * Y, by = M[1] * X + M[4] * Y, bz = M[2] * X + M[5] * Y;
  const dx = M[6], dy = M[7], dz = M[8];
  const N = 14, st = 2 * h / N; let prevZ = h, hit = -1;
  for (let i = 1; i <= N; i++) {
    const Z = h - i * st, ox = bx + dx * Z, oy = by + dy * Z, oz = bz + dz * Z;
    const g = eggG(oy);
    if (g > 0 && ox * ox + oz * oz < g * g) { hit = Z; break; }
    prevZ = Z;
  }
  if (hit === -1) return null;
  let lo = hit, hi = prevZ; // lo inside, hi outside
  for (let j = 0; j < 6; j++) {
    const m = (lo + hi) / 2, ox = bx + dx * m, oy = by + dy * m, oz = bz + dz * m, g = eggG(oy);
    if (g > 0 && ox * ox + oz * oz < g * g) lo = m; else hi = m;
  }
  return [bx + dx * lo, by + dy * lo, bz + dz * lo];
}
function uvOf(p) {
  const U = Math.floor((Math.atan2(p[2], p[0]) / TAU + .5) * UC) % UC;
  const V = clamp(Math.floor((p[1] / EGG.B * .5 + .5) * VC), 0, VC - 1);
  return [U, VC - 1 - V];
}
function eggScale() { const p = EGG.pop; const s = p >= 1 ? 1 : 1 - Math.pow(1 - p, 3) * Math.cos(p * 9) * .7; return s * (EGG.grow || 1); }
/* screen (lowres) -> egg uv */
function eggHitAt(sx, sy) {
  const sc = eggScale(), sqx = (1 + EGG.squash) * sc, sqy = (1 - EGG.squash) * sc;
  const X = (sx - EGG.cx) / sqx, Y = -(sy - (EGG.cy + EGG.bob)) / sqy;
  const p = castRay(X, Y, EGG.M || rotMatrix(), EGG.B * 1.02);
  return p ? uvOf(p) : null;
}
function renderEgg(ctx, t) {
  const B = EGG.B, A = EGG.A, Rb = B * 1.02;
  const sc = eggScale(), sqx = (1 + EGG.squash) * sc, sqy = (1 - EGG.squash) * sc;
  const size = Math.ceil(Rb * 2 * 1.2) + 4;
  if (EGG.size !== size) {
    EGG.size = size; EGG.canvas = mkCanvas(size, size);
    EGG.img = EGG.canvas.x.createImageData(size, size); EGG.buf = new Uint32Array(EGG.img.data.buffer); EGG.mask = new Uint8Array(size * size);
  }
  const buf = EGG.buf, mask = EGG.mask, half = size / 2;
  buf.fill(0); mask.fill(0);
  const M = EGG.M = rotMatrix();
  const Lx = -.5, Ly = .62, Lz = .6, Ln = Math.hypot(Lx, Ly, Lz), lx = Lx / Ln, ly = Ly / Ln, lz = Lz / Ln;
  const hx0 = lx, hy0 = ly, hz0 = lz + 1, hn = Math.hypot(hx0, hy0, hz0), hx = hx0 / hn, hy = hy0 / hn, hz = hz0 / hn;
  const R = EGG.ramps, P = EGG.pattern, C = EGG.crack;
  const hpR = S ? clamp(1 - S.layerDmg / layerHP(S.layer), 0, 1) : 1;
  const glowPulse = .5 + .5 * Math.sin(t * 6);
  const glowIdx = glowPulse > .66 ? 2 : glowPulse > .2 ? 1 : 0;
  const cracked = EGG.crackCells > 0, gl = (EGG.theme && EGG.theme.gloss) || 0;
  const lim = Math.ceil(Rb * Math.max(sqx, sqy)) + 1;
  for (let py = -lim; py <= lim; py++) {
    const yy = Math.round(half) + py; if (yy < 0 || yy >= size) continue;
    const Y = -(py + .5) / sqy;
    for (let pxx = -lim; pxx <= lim; pxx++) {
      const xx = Math.round(half) + pxx; if (xx < 0 || xx >= size) continue;
      const X = (pxx + .5) / sqx;
      const p = castRay(X, Y, M, Rb); if (!p) continue;
      const ox = p[0], oy = p[1], oz = p[2];
      // normal (object): grad of x^2+z^2-g(y)^2
      const e = .5, g = eggG(oy), gp = (eggG(oy + e) - eggG(oy - e)) / (2 * e);
      let nx = ox, ny = -g * gp, nz = oz; const nn = Math.hypot(nx, ny, nz) || 1; nx /= nn; ny /= nn; nz /= nn;
      const vx = M[0] * nx + M[1] * ny + M[2] * nz, vy = M[3] * nx + M[4] * ny + M[5] * nz, vz = M[6] * nx + M[7] * ny + M[8] * nz;
      let lam = vx * lx + vy * ly + vz * lz; lam = lam < 0 ? 0 : lam;
      const rim = Math.pow(1 - Math.max(0, vz), 3) * (vx > .1 ? .55 : .12);
      let light = .16 + .84 * lam + rim * .5;
      const bay = BAYER[(xx & 3) + ((yy & 3) << 2)];
      let idx = Math.floor(light * 4.3 + bay - .55); idx = idx < 0 ? 0 : idx > 4 ? 4 : idx;
      const U = Math.floor((Math.atan2(oz, ox) / TAU + .5) * UC) % UC;
      const V = VC - 1 - clamp(Math.floor((oy / B * .5 + .5) * VC), 0, VC - 1);
      const ci = U + V * UC;
      let col;
      const cv = cracked ? C[ci] : 0;
      if (cv === 2) col = EGG.nextGlow[(glowIdx + (idx > 2 ? 1 : 0)) > 2 ? 2 : glowIdx + (idx > 2 ? 1 : 0)];
      else if (cv === 1) col = EGG.crackCol;
      else if (cv === 3) col = R[0][Math.max(0, idx - 2)];
      else {
        col = R[P[ci]][idx];
        const sp = vx * hx + vy * hy + vz * hz;
        if (sp > .985 - .007 * gl) col = 0xffffffff; else if (sp > .965 - .025 * gl && idx >= 2) col = R[P[ci]][4];
        else if (gl >= 2 && Math.abs(vy - .35) < .05 && vz > .2) col = R[P[ci]][Math.min(4, idx + 2)];
      }
      if (WEAK.length) for (let w = 0; w < WEAK.length; w++) {
        const s = WEAK[w]; let du = Math.abs(U - s.U); if (du > UC / 2) du = UC - du; const dv = V - s.V, r = s.r * s.k;
        const q = (du * du) / (r * r) + (dv * dv) / (r * r * .7);
        if (q < 1 && !(q > .72 && hash2(U, V, s.seed) > .55)) col = WEAK_COL[q < .2 ? (glowPulse > .5 ? 0 : 1) : q < .45 ? 1 : q < .72 ? 2 : 3];
      }
      const bi = xx + yy * size; buf[bi] = col; mask[bi] = 1;
    }
  }
  // outline pass
  const glowOutline = hpR < .18 && S && S.layerDmg > 0;
  const oc = glowOutline ? EGG.nextGlow[glowIdx] : EGG.outline;
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) {
    const i = x + y * size; if (mask[i]) continue;
    if (mask[i - 1] || mask[i + 1] || mask[i - size] || mask[i + size]) buf[i] = oc;
  }
  EGG.canvas.x.putImageData(EGG.img, 0, 0);
  ctx.drawImage(EGG.canvas, Math.round(EGG.cx - half), Math.round(EGG.cy + EGG.bob - half));
}
/* cracks: random walk in uv space */
function addCrack(U, V, len, depth = 0) {
  let u = U, v = V, ang = Math.random() * TAU; const C = EGG.crack;
  for (let i = 0; i < len; i++) {
    ang += rand(-.75, .75); u += Math.cos(ang); v += Math.sin(ang) * .75;
    if (v < 2 || v > VC - 3) break;
    const iu = ((Math.round(u) % UC) + UC) % UC, iv = Math.round(v), ci = iu + iv * UC;
    if (C[ci] === 0 || C[ci] === 3) { C[ci] = 1; EGG.crackCells++; const below = iu + (iv + 1) * UC; if (C[below] === 0) C[below] = 3; }
    else if (C[ci] === 1 && Math.random() < .25) { C[ci] = 2; EGG.deepCells++; }
    if (depth < 2 && Math.random() < .09) addCrack(u, v, len * .5, depth + 1);
  }
}
function deepen(n) {
  const C = EGG.crack;
  for (let k = 0; k < n * 6 && n > 0; k++) {
    const i = (Math.random() * C.length) | 0; if (C[i] !== 1) continue;
    C[i] = 2; EGG.deepCells++; n--;
    const j = i + (Math.random() < .5 ? 1 : UC); if (j < C.length && C[j] !== 2) { if (C[j] === 0) EGG.crackCells++; C[j] = 2; EGG.deepCells++; }
  }
}
function frontUV() { // uv facing the camera
  const M = EGG.M || rotMatrix();
  const p = [M[6] * EGG.A, M[7] * EGG.B * .9, M[8] * EGG.A];
  return uvOf(p);
}
function updateCracks() {
  if (!S) return;
  const hpR = clamp(1 - S.layerDmg / layerHP(S.layer), 0, 1);
  const target = Math.pow(1 - hpR, .85) * 1500;
  let guard = 0;
  while (EGG.crackCells < target && guard++ < 6) {
    let U, V;
    if (Math.random() < .7) { [U, V] = frontUV(); U = (U + randi(-28, 28) + UC) % UC; V = clamp(V + randi(-30, 30), 4, VC - 5); }
    else { U = randi(0, UC - 1); V = randi(6, VC - 7); }
    addCrack(U, V, randi(8, 22));
  }
  const deepT = Math.max(0, (.55 - hpR) / .55) * 520;
  if (EGG.deepCells < deepT) deepen(Math.min(12, Math.ceil(deepT - EGG.deepCells)));
}

/* ============================================================
   BACKGROUND
   ============================================================ */
const BG = { w: 0, h: 0, sky: null, skyKey: '', far: null, near: null, ground: null, nestBack: null, nestFront: null, clouds: [], stars: [], key: '' };
const SKIES = {
  day: ['#3d8bff', '#7fc4ff', '#cdeeff'], dawn: ['#3a3f8f', '#c86fa0', '#ffc48a'],
  dusk: ['#24195a', '#a8407a', '#ff9a5a'], night: ['#050920', '#121845', '#2c2a63'],
};
const SEASON_COL = {
  spring: { g1: '#6ee07a', g2: '#3aa64f', g3: '#2a7a3e', dirt: '#6b4a32', hill: '#4fbf6a', hill2: '#3a9a55', mt: '#7a8acc', tree: ['#ff9ad0', '#ffc0e0', '#5bd16a'] },
  summer: { g1: '#8fe04a', g2: '#56a830', g3: '#3a7a22', dirt: '#6b4a32', hill: '#5cb84a', hill2: '#3f9038', mt: '#6a7ac0', tree: ['#3aa64f', '#5bd16a', '#2a8a3e'] },
  autumn: { g1: '#d9b84a', g2: '#a8822a', g3: '#7a5a22', dirt: '#5a3a28', hill: '#c88a3a', hill2: '#9a6430', mt: '#8a78b0', tree: ['#ff8a2a', '#e04a2a', '#ffc040'] },
  winter: { g1: '#ffffff', g2: '#d6e4f8', g3: '#a8bce0', dirt: '#8a9cc0', hill: '#e8f0ff', hill2: '#c0d0ec', mt: '#8a9ad0', tree: ['#2a6a5a', '#3a8a6a', '#ffffff'] },
};
function todNow() {
  if (S && S.settings.tod !== 'auto') return S.settings.tod;
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  return h < 5 ? 'night' : h < 7.5 ? 'dawn' : h < 17.5 ? 'day' : h < 19.5 ? 'dusk' : 'night';
}
function nightAmt(tod) { return { day: 0, dawn: .25, dusk: .3, night: .58 }[tod]; }
function shade(hex, tod) { return mixHex(hex, '#141040', nightAmt(tod)); }
function buildSky(w, h, tod) {
  const sk = (S && typeof cosDef === 'function') ? cosDef('sky') : null;
  const c = mkCanvas(w, h), x = c.x, cols = sk && sk.cols ? sk.cols.map(k => mixHex(k, '#0a0820', nightAmt(tod) * .6)) : SKIES[tod];
  const levels = 9, pal = [];
  for (let i = 0; i < levels; i++) { const t = i / (levels - 1); pal.push(t < .6 ? mixHex(cols[0], cols[1], t / .6) : mixHex(cols[1], cols[2], (t - .6) / .4)); }
  const img = x.createImageData(w, h), b = new Uint32Array(img.data.buffer), pk = pal.map(packHex);
  for (let y = 0; y < h; y++) { const t = Math.pow(y / (h * .82), 1.1); for (let xx = 0; xx < w; xx++) { let l = Math.floor(clamp(t, 0, 1) * (levels - 1) + BAYER[(xx & 3) + ((y & 3) << 2)] - .5); b[xx + y * w] = pk[clamp(l, 0, levels - 1)]; } }
  x.putImageData(img, 0, 0); return c;
}
function ridge(w, amps, seed) {
  const fr = [1, 2, 3, 5, 8, 13, 21], ph = fr.map((_, i) => hash2(i, seed, 7) * TAU);
  return x => fr.reduce((s, f, i) => s + (amps[i] || 0) * Math.sin(TAU * f * x / w + ph[i]), 0);
}
function buildLayers(w, h, season, tod) {
  const SC = SEASON_COL[season], gy = GAME.groundY || Math.round(h * .8);
  BG.groundY = gy;
  // far mountains
  const far = mkCanvas(w, h), fx = far.x, rf = ridge(w, [10, 6, 4, 2, 1.2, .6], 3);
  const mtc = shade(SC.mt, tod), mtd = shade(mixHex(SC.mt, '#202050', .3), tod), snow = shade('#f4f8ff', tod);
  for (let x = 0; x < w; x++) {
    const top = Math.round(gy - h * .26 + rf(x) * (h / 200));
    for (let y = top; y < gy; y++) { const sh = (rf(x + 1) - rf(x)) > 0; fx.fillStyle = (y - top < 3 && (season === 'winter' || top < gy - h * .3)) ? snow : sh ? mtd : mtc; fx.fillRect(x, y, 1, 1); }
  }
  BG.far = far;
  // near hills + trees
  const near = mkCanvas(w, h), nx = near.x, rn = ridge(w, [5, 4, 2.5, 1.5, .5], 11);
  const hc = shade(SC.hill, tod), hc2 = shade(SC.hill2, tod);
  for (let x = 0; x < w; x++) {
    const top = Math.round(gy - h * .1 + rn(x) * (h / 260));
    for (let y = top; y < gy; y++) { nx.fillStyle = (y - top < 2) ? shade(mixHex(SC.hill, '#ffffff', .25), tod) : ((x + y) % 7 === 0 ? hc2 : hc); nx.fillRect(x, y, 1, 1); }
  }
  const nTrees = Math.round(w / 28);
  for (let i = 0; i < nTrees; i++) {
    const tx = Math.round(hash2(i, 5, 9) * w), top = Math.round(gy - h * .1 + rn(tx) * (h / 260));
    drawTree(nx, tx, top + 2, season, tod, i, Math.max(3, Math.round(h / 60)));
  }
  BG.near = near;
  // ground
  const gr = mkCanvas(w, h - gy), gx = gr.x;
  for (let y = 0; y < h - gy; y++) for (let x = 0; x < w; x++) {
    const r = hash2(x, y, 99);
    let c = y < 2 ? SC.g1 : y < 5 ? (r < .3 ? SC.g1 : SC.g2) : y < 9 ? (r < .3 ? SC.g2 : SC.g3) : (r < .05 ? SC.g3 : r < .12 ? mixHex(SC.dirt, '#000', .2) : SC.dirt);
    gx.fillStyle = shade(c, tod); gx.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < w / 5; i++) { const x = Math.round(hash2(i, 2, 4) * w); gx.fillStyle = shade(SC.g1, tod); gx.fillRect(x, -0, 1, 1); gx.fillRect(x, 0, 1, 1); }
  BG.ground = gr;
  // tufts drawn into ground top as sprites on main canvas each frame? keep static:
  BG.tufts = []; for (let i = 0; i < w / 9; i++) BG.tufts.push([Math.round(hash2(i, 8, 2) * w), Math.round(hash2(i, 9, 2) * 8)]);
  BG.tuftCol = shade(season === 'winter' ? '#ffffff' : mixHex(SC.g1, '#ffffff', .2), tod);
  BG.tuftCol2 = shade(SC.g3, tod);
  // stars
  BG.stars = []; for (let i = 0; i < w * h / 260; i++) BG.stars.push([Math.random() * w, Math.random() * gy * .75, Math.random() * TAU, Math.random() < .15]);
  // clouds
  BG.clouds = []; const nC = Math.max(4, Math.round(w / 70));
  for (let i = 0; i < nC; i++) BG.clouds.push({ x: Math.random() * w, y: rand(h * .12, h * .45), v: rand(1.5, 4.5), spr: cloudSprite(randi(18, 40), tod), pokes: 0 });
}
function drawTree(x, tx, base, season, tod, i, s) {
  const SC = SEASON_COL[season];
  x.fillStyle = shade('#5a3a22', tod); x.fillRect(tx, base - s, 1, s + 2);
  if (season === 'winter') { // pine with snow
    for (let k = 0; k < s * 2; k++) { const w = Math.floor(k / 2) + 1; x.fillStyle = shade(k % 3 === 0 ? '#ffffff' : SC.tree[k % 2], tod); x.fillRect(tx - w + 1, base - s * 2 - 1 + k, w * 2 - 1, 1); }
  } else {
    const c = SC.tree[i % SC.tree.length], r = s;
    for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); for (let dx = -w; dx <= w; dx++) { x.fillStyle = shade(dy < -r / 3 && dx < 0 ? mixHex(c, '#ffffff', .3) : dy > r / 3 ? mixHex(c, '#000000', .25) : c, tod); x.fillRect(tx + dx, base - s - r + dy, 1, 1); } }
  }
}
function cloudSprite(w, tod) {
  const h = Math.round(w * .45), c = mkCanvas(w, h + 2), x = c.x;
  const blobs = []; for (let i = 0; i < 5; i++) blobs.push([rand(w * .2, w * .8), rand(h * .4, h * .8), rand(h * .3, h * .55)]);
  blobs.push([w * .5, h * .7, h * .45]);
  const top = shade(tod === 'night' ? '#6a6ab0' : tod === 'dusk' ? '#ffb0c0' : tod === 'dawn' ? '#ffd0e0' : '#ffffff', tod === 'night' ? 'day' : tod);
  const bot = mixHex(top, '#6070b0', .35);
  for (let y = 0; y < h + 2; y++) for (let xx = 0; xx < w; xx++) {
    let inside = false; for (const [bx, by, br] of blobs) if ((xx - bx) ** 2 + ((y - by) * 1.3) ** 2 < br * br) { inside = true; break; }
    if (inside && y < h) { x.fillStyle = y > h * .72 ? bot : top; x.fillRect(xx, y, 1, 1); }
  }
  return c;
}
function buildNest(A) {
  const W = Math.ceil(A * 2.7), H = Math.ceil(A * .95), back = mkCanvas(W, H), front = mkCanvas(W, H);
  const cx = W / 2, cy = H * .42, rxo = A * 1.3, ryo = A * .42, rxi = A * .86, ryi = A * .2;
  const nd = (S && typeof cosDef === 'function') ? cosDef('nest') : null;
  const cols = nd ? nd.cols : ['#4a2a14', '#6b4220', '#8a5a2a', '#a87438', '#c89050'], inner = nd ? nd.inner : '#2a1608';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + .5 - cx, dy = y + .5 - cy;
    const oe = (dx * dx) / (rxo * rxo) + ((dy - A * .07) ** 2) / ((ryo * 1.15) ** 2);
    const ie = (dx * dx) / (rxi * rxi) + ((dy + A * .02) ** 2) / (ryi * ryi);
    if (oe > 1) continue;
    const ang = Math.atan2(dy, dx), n = vnoise(ang * 9 + dy * .3, (dx + dy) * .35, 5);
    let ci = clamp(Math.floor(n * 5), 0, 4);
    if (dy > A * .1) ci = Math.max(0, ci - 1);
    if (oe > .85) ci = Math.max(0, ci - 1);
    if (ie < 1) { back.x.fillStyle = mixHex(inner, cols[0], (dy + ryi) / (2 * ryi) * .5); back.x.fillRect(x, y, 1, 1); continue; }
    const tgt = (dy > -A * .02) ? front : back; tgt.x.fillStyle = cols[ci]; tgt.x.fillRect(x, y, 1, 1);
  }
  // stray twigs
  for (let i = 0; i < 16; i++) {
    const a = rand(0, Math.PI), sx = cx + Math.cos(a) * rxo * rand(.8, 1), sy = cy + Math.sin(a) * ryo + A * .07, len = rand(3, 7), d = rand(-1, 1);
    for (let k = 0; k < len; k++) { front.x.fillStyle = cols[i % 3 + 1]; front.x.fillRect(Math.round(sx + k * Math.sign(Math.cos(a) || 1)), Math.round(sy + k * d * .4), 1, 1); }
  }
  BG.nestBack = back; BG.nestFront = front; BG.nestW = W; BG.nestH = H; BG.nestCY = cy;
}

/* ============================================================
   PARTICLES (lowres) & FLOATING TEXT (hi-res)
   ============================================================ */
const PARTS = [], TEXTS = [], AMBIENT = [];
function fillCirc(x, X, Y, r) { r = Math.max(0, Math.round(r)); for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); x.fillRect(Math.round(X - w), Math.round(Y + dy), 2 * w + 1, 1); } }
function ringCirc(x, X, Y, r) { const n = Math.max(8, Math.round(r * 7)); for (let i = 0; i < n; i++) { const a = i / n * TAU; x.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r), 1, 1); } }
function spawn(o) { if (PARTS.length > (S && S.settings.quality === 'low' ? 200 : 600)) PARTS.shift(); PARTS.push(Object.assign({ vx: 0, vy: 0, g: 0, life: 1, max: 1, s: 1, c: '#fff', type: 'sq', bounce: 0, drag: 0 }, o)); }
function burstShards(x, y, n, cols, spd = 60) {
  for (let i = 0; i < n; i++) { const a = rand(-Math.PI, 0) + rand(-.3, .3), v = rand(spd * .3, spd); spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160, life: rand(.5, 1.2), c: pick(cols), s: Math.random() < .3 ? 2 : 1, bounce: .4, drag: .5 }); }
}
function glitter(x, y, n, spread = 14, cols = ['#ffffff', '#fff6b0', '#ffd34e', '#ff9af0', '#6ff3ff']) {
  for (let i = 0; i < n; i++) spawn({ type: 'spark', x: x + rand(-spread, spread), y: y + rand(-spread, spread), vx: rand(-12, 12), vy: rand(-28, -4), g: 10, life: rand(.5, 1.3), c: pick(cols), drag: 1.5 });
}
function boom(x, y, r = 8, debris = 10) {
  spawn({ type: 'boom', x, y, life: .45, max: .45, s: r });
  spawn({ type: 'ring', x, y, life: .4, max: .4, s: r * 2.2, c: '#fff6b0' });
  for (let i = 0; i < 4; i++) spawn({ type: 'smoke', x: x + rand(-r / 2, r / 2), y: y + rand(-r / 2, r / 2), vy: rand(-14, -6), vx: rand(-6, 6), life: rand(.8, 1.4), s: rand(r * .3, r * .6) });
  burstShards(x, y, debris, ['#ffd34e', '#ff9f1c', '#ff5a3a', '#ffffff', '#3a2a2a'], 90);
  shake(Math.min(6, r * .45));
}
function floatText(x, y, text, color = '#fff', size = 1, vy = -30) { if (TEXTS.length > 24) TEXTS.shift(); const t = { x, y, text, color, size, vy, life: 1.1, max: 1.1, vx: rand(-8, 8) }; TEXTS.push(t); return t; }
let SHAKE = 0;
function shake(a) { if (S && !S.settings.shake) return; SHAKE = Math.max(SHAKE, a); }
function updateParts(dt) {
  const gy = BG.groundY;
  for (let i = PARTS.length - 1; i >= 0; i--) {
    const p = PARTS[i]; p.life -= dt; if (p.life <= 0) { PARTS.splice(i, 1); continue; }
    p.vy += p.g * dt; if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt * .3; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.bounce && p.y > gy + 2 && p.vy > 0) { p.y = gy + 2; p.vy *= -p.bounce; p.vx *= .6; if (Math.abs(p.vy) < 8) { p.bounce = 0; p.g = 0; p.vy = 0; p.vx = 0; } }
  }
  for (let i = TEXTS.length - 1; i >= 0; i--) { const t = TEXTS[i]; t.life -= dt; if (t.life <= 0) { TEXTS.splice(i, 1); continue; } t.y += t.vy * dt; t.x += t.vx * dt; t.vy *= 1 - 2 * dt; }
}
function drawParts(x, t) {
  for (const p of PARTS) {
    const k = p.life / p.max;
    switch (p.type) {
      case 'sq': x.globalAlpha = Math.min(1, k * 2.5); x.fillStyle = p.c; x.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); break;
      case 'spark': {
        x.globalAlpha = Math.min(1, k * 2); x.fillStyle = p.c; const X = Math.round(p.x), Y = Math.round(p.y);
        const ph = (Math.sin(t * 18 + p.x) + 1) / 2, big = k > .4 && ph > .5;
        x.fillRect(X, Y, 1, 1); if (big) { x.fillRect(X - 1, Y, 3, 1); x.fillRect(X, Y - 1, 1, 3); if (k > .75) { x.globalAlpha *= .6; x.fillRect(X - 2, Y, 5, 1); x.fillRect(X, Y - 2, 1, 5); } }
        break;
      }
      case 'ring': x.globalAlpha = k; x.fillStyle = p.c; ringCirc(x, p.x, p.y, p.s * (1 - k * k) + 1); break;
      case 'boom': { const r = p.s * (k > .7 ? (1 - k) / .3 : 1) * (.6 + .4 * k); x.globalAlpha = 1; x.fillStyle = k > .8 ? '#ffffff' : k > .55 ? '#fff6b0' : k > .35 ? '#ffb02a' : k > .18 ? '#ff5a2a' : '#6a3a3a'; fillCirc(x, p.x, p.y, r); if (k > .35) { x.fillStyle = '#ffffff'; fillCirc(x, p.x, p.y, r * .45); } break; }
      case 'smoke': x.globalAlpha = k * .6; x.fillStyle = '#8a8098'; fillCirc(x, p.x, p.y, p.s * (1.6 - k * .6)); break;
      case 'bolt': { x.globalAlpha = k > .5 ? 1 : k * 2; x.fillStyle = p.c; for (const [a, b] of p.pts) x.fillRect(a, b, 1, 1); break; }
      case 'beam': { x.globalAlpha = k; x.fillStyle = p.c; for (let i = 0; i < p.len; i++) x.fillRect(Math.round(p.x + p.dx * i), Math.round(p.y + p.dy * i), p.s, p.s); break; }
      case 'zz': { x.globalAlpha = Math.min(1, k * 2); x.fillStyle = p.c; const X = Math.round(p.x), Y = Math.round(p.y); x.fillRect(X, Y, 3, 1); x.fillRect(X + 1, Y + 1, 1, 1); x.fillRect(X, Y + 2, 3, 1); break; }
      case 'img': { x.globalAlpha = Math.min(1, k * 3); x.drawImage(p.img, Math.round(p.x - p.img.width / 2), Math.round(p.y - p.img.height / 2)); break; }
    }
  }
  x.globalAlpha = 1;
}
function lightning(x0, y0, x1, y1, col) {
  const pts = []; let x = x0, y = y0; const steps = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) / 3));
  for (let i = 0; i <= steps; i++) { const t = i / steps; const tx = lerp(x0, x1, t) + (i < steps ? rand(-3, 3) : 0), ty = lerp(y0, y1, t); while (Math.abs(x - tx) > .5 || Math.abs(y - ty) > .5) { x += Math.sign(tx - x) * Math.min(1, Math.abs(tx - x)); y += Math.sign(ty - y) * Math.min(1, Math.abs(ty - y)); pts.push([Math.round(x), Math.round(y)]); } }
  spawn({ type: 'bolt', pts, life: .25, max: .25, c: col });
  spawn({ type: 'bolt', pts: pts.map(([a, b]) => [a + 1, b]), life: .15, max: .15, c: '#ffffff' });
}
/* ambient season / holiday particles */
function ambientKinds() {
  const s = curSeason(), h = curHoliday(), k = [];
  if (s === 'winter' || h === 'winterfest') k.push('snow');
  if (s === 'autumn') k.push('leaf');
  if (s === 'spring') k.push('petal');
  if (s === 'summer') k.push(todNow() === 'night' || todNow() === 'dusk' ? 'firefly' : 'pollen');
  if (h === 'valentine') k.push('heart');
  if (h === 'stpatrick') k.push('clover');
  if (h === 'halloween') k.push('bat');
  if (h === 'newyear') k.push('confetti');
  if (h === 'eggfest') k.push('petal');
  return k;
}
let ambAcc = 0, fireworkT = 3;
function updateAmbient(dt, W, H) {
  const kinds = ambientKinds(); const rate = (S.settings.quality === 'low' ? 4 : 9) * W / 300;
  ambAcc += dt * rate;
  while (ambAcc > 1 && kinds.length) {
    ambAcc--; const k = pick(kinds);
    const base = { k, x: rand(-10, W + 10), y: -4, vx: rand(-4, 4), vy: rand(6, 14), ph: rand(0, TAU), life: 30, z: Math.random() < .3 };
    if (k === 'snow') base.vy = rand(5, 12);
    if (k === 'leaf') { base.c = pick(['#ff8a2a', '#e04a2a', '#ffc040', '#c86a2a']); base.vy = rand(8, 16); }
    if (k === 'petal') base.c = pick(['#ffb7d0', '#ffd0e4', '#ffffff']);
    if (k === 'firefly' || k === 'pollen') { base.y = rand(H * .3, BG.groundY); base.vy = rand(-2, 2); base.life = rand(4, 9); }
    if (k === 'heart') { base.y = BG.groundY; base.vy = rand(-10, -5); base.life = 14; }
    if (k === 'clover') base.c = '#3ac85a';
    if (k === 'bat') { base.y = rand(H * .1, H * .4); base.x = -10; base.vx = rand(15, 30); base.vy = 0; base.life = 20; if (Math.random() < .6) continue; }
    if (k === 'confetti') base.c = pick(['#ff4fd8', '#6ff3ff', '#ffd34e', '#7dff8a']);
    if (AMBIENT.length < 220) AMBIENT.push(base);
  }
  for (let i = AMBIENT.length - 1; i >= 0; i--) {
    const a = AMBIENT[i]; a.life -= dt; a.ph += dt * 2.4;
    a.x += (a.vx + Math.sin(a.ph) * (a.k === 'leaf' || a.k === 'petal' ? 10 : a.k === 'firefly' ? 6 : 3)) * dt; a.y += a.vy * dt;
    if (a.life <= 0 || a.y > BG.groundY + 14 || a.x > W + 20 || a.y < -20) AMBIENT.splice(i, 1);
  }
  if (curHoliday() === 'newyear' || curHoliday() === 'winterfest' && todNow() === 'night') {
    fireworkT -= dt; if (fireworkT < 0) { fireworkT = rand(2, 6); const x = rand(W * .1, W * .9), y = rand(H * .1, H * .35), c = pick(['#ff4fd8', '#6ff3ff', '#ffd34e', '#7dff8a', '#ff5a3a']); for (let i = 0; i < 26; i++) { const an = i / 26 * TAU; spawn({ type: 'spark', x, y, vx: Math.cos(an) * 30, vy: Math.sin(an) * 30, g: 14, life: 1.3, c, drag: 1.2 }); } }
  }
}
function drawAmbient(x, front, t) {
  for (const a of AMBIENT) {
    if (a.z !== front) continue;
    const X = Math.round(a.x), Y = Math.round(a.y);
    switch (a.k) {
      case 'snow': x.fillStyle = '#ffffff'; x.fillRect(X, Y, 1, 1); if (a.z) x.fillRect(X + 1, Y, 1, 1); break;
      case 'leaf': x.fillStyle = a.c; x.fillRect(X, Y, 2, 1); x.fillRect(X + (Math.sin(a.ph) > 0 ? 1 : 0), Y + 1, 1, 1); break;
      case 'petal': x.fillStyle = a.c; x.fillRect(X, Y, Math.sin(a.ph) > 0 ? 2 : 1, 1); break;
      case 'firefly': { const on = Math.sin(a.ph * 2) > .2; if (on) { x.fillStyle = '#fff6a0'; x.fillRect(X, Y, 1, 1); x.globalAlpha = .35; x.fillRect(X - 1, Y, 3, 1); x.fillRect(X, Y - 1, 1, 3); x.globalAlpha = 1; } break; }
      case 'pollen': x.fillStyle = '#fff6c0'; x.globalAlpha = .7; x.fillRect(X, Y, 1, 1); x.globalAlpha = 1; break;
      case 'heart': x.fillStyle = '#ff4f8a'; x.fillRect(X, Y, 1, 1); x.fillRect(X + 2, Y, 1, 1); x.fillRect(X, Y + 1, 3, 1); x.fillRect(X + 1, Y + 2, 1, 1); break;
      case 'clover': x.fillStyle = a.c; x.fillRect(X, Y, 1, 1); x.fillRect(X + 2, Y, 1, 1); x.fillRect(X + 1, Y + 1, 1, 1); x.fillRect(X + 1, Y - 1, 1, 1); break;
      case 'bat': { x.fillStyle = '#1a1028'; const f = Math.sin(a.ph * 5) > 0; x.fillRect(X, Y, 3, 1); if (f) { x.fillRect(X - 2, Y - 1, 2, 1); x.fillRect(X + 3, Y - 1, 2, 1); } else { x.fillRect(X - 2, Y + 1, 2, 1); x.fillRect(X + 3, Y + 1, 2, 1); } x.fillStyle = '#ff3030'; x.fillRect(X + 1, Y, 1, 1); break; }
      case 'confetti': x.fillStyle = a.c; x.fillRect(X, Y, Math.sin(a.ph * 3) > 0 ? 2 : 1, 1); break;
    }
  }
}

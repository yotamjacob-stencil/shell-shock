'use strict';
/* ============================================================
   SHELL SHOCK — core utilities & game data
   ============================================================ */
const $ = s => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd', 'Nod', 'Vg', 'Uvg', 'Dvg', 'Tvg'];
function fmt(n, dec) {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n, dec);
  if (n < 1000) return (dec && n < 100) ? (Math.floor(n * 10) / 10).toString() : Math.floor(n).toString();
  const e = Math.floor(Math.log10(n) / 3);
  if (e < SUF.length) {
    const v = n / Math.pow(1000, e);
    return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + SUF[e];
  }
  return n.toExponential(2).replace('+', '');
}
function fmtTime(s) {
  s = Math.max(0, Math.floor(s));
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm ' + (s % 60) + 's';
  if (s < 86400) return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm';
  return Math.floor(s / 86400) + 'd ' + Math.floor((s % 86400) / 3600) + 'h';
}
function hash2(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + (s | 0) * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
/* ---------- colour ---------- */
function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6;
  }
  return [h, s, l];
}
function hslToRgb(h, s, l) {
  h = ((h % 1) + 1) % 1;
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
function hueToward(h, target, amt) { let d = target - h; if (d > .5) d -= 1; if (d < -.5) d += 1; return h + d * amt; }
function pack(r, g, b, a = 255) { return ((a << 24) | (clamp(b | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(r | 0, 0, 255)) >>> 0; }
function packHex(h) { const [r, g, b] = hexToRgb(h); return pack(r, g, b); }
/* 5-step hue-shifted pixel-art ramp (dark -> light), optionally hue-rotated */
function makeRamp(hex, hueRot = 0) {
  const [r, g, b] = hexToRgb(hex); let [h, s, l] = rgbToHsl(r, g, b); h += hueRot;
  const out = [], hex_ = [];
  const steps = [-2, -1, 0, 1, 2];
  for (const k of steps) {
    let hh = h, ss = s, ll = l;
    if (k < 0) { hh = hueToward(h, .7, .07 * -k); ll = l + k * .13 * (l > .2 ? 1 : .6); ss = Math.min(1, s + .06 * -k); }
    if (k > 0) { hh = hueToward(h, .15, .045 * k); ll = l + k * .1 * (1 - l) * 1.6; ss = s * (1 - .08 * k); }
    ll = clamp(ll, .04, .97);
    const c = hslToRgb(hh, ss, ll); out.push(pack(c[0], c[1], c[2])); hex_.push(rgbToHex(c[0], c[1], c[2]));
  }
  out.hex = hex_;
  return out;
}
function mixHex(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);


/* ============================================================
   BALANCE KNOBS — shared by the game and the balance simulator.
   (the simulator can override any of these via BAL_OVERRIDE)
   ============================================================ */
const BAL = Object.assign({
  hpBase: 25, hpA: 0.30, hpB: 0.0009, earlyX: 5, earlyN: 30, genOwn: 10, genOwnStep: 3, genOwnMax: 25, genDmg: 25, bossMul: 3, hpCapLn: 690, dustRate: 0.15,
  mGrow: 1.2, mCost: 1, mDps: 1, mSlope: 1.3,
  tierAt: [1, 5, 25, 50, 100, 150, 200, 250, 300, 350],
  tierCost: [20, 150, 2000, 4e5, 8e7, 2e10, 6e12, 2e15, 8e17, 4e20],
  layerBonus: 0.05, bossBonus: 0.2,
  yolkDiv: 1.5e7, yolkExp: 0.25, yolkPct: 0.01, achPct: 0.01, secretPct: 0.02,
  goldMin: 240, goldMax: 600, frenzyMul: 3, frenzyDur: 45, luckyPct: 0.08, luckyCap: 300, stormMul: 15, stormDur: 8, crackPct: 0.08,
  wXp: 120, wXpGrow: 1.45, wLvlMul: 1.12, wMaxLv: 50, fistLv: 0.08, wCost: 6, wPow: 1,
  botBase: 8000, botGrow: 9, botMax: 10, botShare: 0.25,
  monkeyPow: 1.3, // every monkey hits this much harder
  holdBase: 20000, holdGrow: 7, holdMax: 10, holdDelay: .35,
  offCap: 3600, offEff: 0.2,
  critBase: 0.04, critMul: 4, comboCap: 1.5,
  upCost: 1, eventMin: 200, eventMax: 420,
  chestMin: 30, chestMax: 90, chestHP: 0.05, meteorHP: 0.015,
  skFrenzy: 4, skBanana: 3, skGold: 2, skStorm: 4, skBomb: 0.1,
  depthCost: 30, depthMul: 1.2,
  expShare: 0.25, relicBoss: 0.1,
  lateGate: [90, 105, 120, 135, 150, 165],
}, (typeof BAL_OVERRIDE !== 'undefined') ? BAL_OVERRIDE : {});

/* ============================================================
   DATA
   ============================================================ */
/* 100 layers in 10 acts — each act is a material family that gets tougher & rarer,
   ending in a boss layer. After layer 100 the sequence repeats as "Ascended" echoes. */
const ACTS = ['Bird Eggs', 'Stone', 'Metal', 'Gems', 'Elements', 'Machine', 'Myth', 'Cosmos', 'Dimensions', 'Primordial'];
const T_ = (name, base, acc, pat, gloss) => ({ name, base, acc, pat, gloss: gloss || 0 });
const LAYER_THEMES = [
  // Act 1 — Bird eggs
  T_('White Shell', '#f4f1ea', '#d9d2c4', 'plain'), T_('Brown Egg', '#c9905a', '#a46a3a', 'plain'), T_('Speckled Quail', '#ece2c6', '#5a3a22', 'speckle'),
  T_('Robin Blue', '#8fd3e8', '#3f6fa0', 'speckle'), T_('Duck Egg', '#cfe8d6', '#8ab89a', 'plain'), T_('Goose Egg', '#f2ead2', '#c9b98e', 'blotch'),
  T_('Emu Egg', '#2f5e57', '#173a36', 'pitted'), T_('Ostrich Egg', '#efe4c8', '#b9a77d', 'pitted'), T_('Dino Egg', '#8cbf6a', '#5a3a22', 'bigspots'), T_('Golden Goose Egg', '#ffc93a', '#fff4b0', 'plain', 1),
  // Act 2 — Stone
  T_('Sandstone', '#e0b878', '#a86f3e', 'stripes'), T_('Terracotta', '#c8643c', '#8a3a1e', 'speckle'), T_('Limestone', '#e2ddc8', '#a8a28a', 'blotch'),
  T_('Granite', '#b4adb2', '#4a4248', 'speckle'), T_('Slate', '#5e6878', '#3a4250', 'stripes'), T_('Marble', '#ecebf2', '#6d6890', 'swirl'),
  T_('Basalt', '#3a3a44', '#22222a', 'pitted'), T_('Jade', '#3fbf8f', '#b8f5da', 'swirl'), T_('Obsidian', '#121016', '#43356a', 'swirl', 2), T_('Amethyst Geode', '#8a4fd0', '#e8c8ff', 'crystal', 1),
  // Act 3 — Metal
  T_('Copper', '#d07a48', '#8a4220', 'bands', 1), T_('Bronze', '#b8823a', '#7a5020', 'rivets', 1), T_('Iron', '#5c616c', '#33373f', 'rivets', 1),
  T_('Steel', '#a8b2c2', '#5f6c88', 'bands', 1), T_('Silver', '#d8dee8', '#8a94a8', 'plain', 2), T_('Chrome', '#d8dee8', '#8e96a4', 'bands', 2),
  T_('Gold Plate', '#f0c040', '#fff0a0', 'rivets', 2), T_('Platinum', '#e4e6ee', '#a0a6b8', 'hex', 2), T_('Titanium', '#7a8494', '#c0c8d8', 'hex', 1), T_('Mithril', '#bfeaff', '#ffffff', 'swirl', 2),
  // Act 4 — Gems
  T_('Quartz', '#f0e8f0', '#ffffff', 'crystal', 2), T_('Amethyst', '#a060e0', '#e0c0ff', 'crystal', 2), T_('Topaz', '#f0a830', '#ffe0a0', 'crystal', 2),
  T_('Sapphire', '#2a5ad0', '#8ac0ff', 'crystal', 2), T_('Emerald', '#20a860', '#a0ffc8', 'crystal', 2), T_('Ruby', '#d0203a', '#ff9aa8', 'crystal', 2),
  T_('Opal', '#e8f0f8', '#ff9af0', 'swirl', 2), T_('Black Pearl', '#17151d', '#3a3350', 'plain', 2), T_('Prism Crystal', '#c0f0ff', '#ff80d0', 'crystal', 2), T_('Diamond', '#e8f8ff', '#ffffff', 'crystal', 3),
  // Act 5 — Elements
  T_('Frost Shell', '#bfe9ff', '#ffffff', 'crystal', 1), T_('Glacier Ice', '#d8f6ff', '#5ab0e0', 'stripes', 1), T_('Magma Crust', '#4a2a2a', '#ff6a2a', 'lava'),
  T_('Lava Core', '#8a2010', '#ffb020', 'lava'), T_('Storm Cloud', '#4c5368', '#e8eeff', 'zigzag'), T_('Thunder Shell', '#2a3060', '#ffe040', 'zigzag', 1),
  T_('Coral Reef', '#ff8a70', '#ffe0b0', 'bubbles'), T_('Abyssal Shell', '#102a40', '#40e0d0', 'bubbles'), T_('Venom Slime', '#8ee04a', '#e0ff9a', 'bubbles'), T_('Dragon Scale', '#c0392b', '#f5b041', 'scales', 1),
  // Act 6 — Machine
  T_('Circuit Board', '#24453a', '#4dffa0', 'circuit'), T_('Carbon Fiber', '#2a2a30', '#5a5a68', 'weave', 1), T_('Neon Grid', '#140a30', '#ff40c0', 'grid'),
  T_('Hazard Plate', '#f0c020', '#202020', 'hazard'), T_('Reactor Core', '#1a3a2a', '#7dff8a', 'grid'), T_('Plasma Shell', '#ff3fa4', '#7af7ff', 'bands'),
  T_('Hologram', '#60e0ff', '#ffffff', 'grid'), T_('Quantum Lattice', '#2a1a5a', '#c080ff', 'hex'), T_('Nanite Swarm', '#4a5058', '#c0f0ff', 'speckle', 1), T_('Mecha Core', '#c8ccd8', '#ff4040', 'rivets', 2),
  // Act 7 — Myth
  T_('Fairy Glass', '#f0d0ff', '#ffffff', 'stars'), T_('Rune Stone', '#6a6a7a', '#60e0ff', 'circuit'), T_('Enchanted Oak', '#7a5030', '#b0ff80', 'swirl'),
  T_('Phoenix Ember', '#ff7020', '#ffe080', 'lava'), T_('Unicorn Pearl', '#fff0f8', '#c0a0ff', 'swirl', 2), T_('Kraken Hide', '#3a2a5a', '#ff80a0', 'bigspots'),
  T_('Griffin Plume', '#e8c890', '#8a6030', 'scales'), T_('Hydra Scale', '#2a8a4a', '#d0ff60', 'scales', 1), T_('Titan Bone', '#e9e2cf', '#8f8266', 'scales'), T_('Phoenix Heart', '#ffb020', '#ff4020', 'lava', 1),
  // Act 8 — Cosmos
  T_('Moon Rock', '#c8c8d0', '#7a7a88', 'pitted'), T_('Mars Dust', '#c85a30', '#8a3018', 'blotch'), T_('Saturn Rings', '#e8d0a0', '#a07840', 'bands'),
  T_('Comet Ice', '#d0f0ff', '#60a0ff', 'stripes', 1), T_('Nebula', '#3a1a6a', '#ff80d0', 'swirl'), T_('Starfield', '#1d1b4a', '#fff6b0', 'stars'),
  T_('Pulsar', '#203060', '#80f0ff', 'bands', 1), T_('Supernova', '#fff0c0', '#ff6020', 'zigzag', 1), T_('Dark Matter', '#140a24', '#6040a0', 'stars'), T_('Black Hole', '#050308', '#ff8000', 'swirl', 1),
  // Act 9 — Dimensions
  T_('Mirror Realm', '#e0e8f0', '#8090b0', 'crystal', 3), T_('Dream Shell', '#ffd0f0', '#a0c0ff', 'swirl'), T_('Glitch', '#20d8ff', '#ff20c0', 'glitch'),
  T_('Time Crystal', '#60ffe0', '#ffffff', 'crystal', 2), T_('Paradox Shell', '#ff9000', '#0090ff', 'hazard'), T_('Void Silk', '#140a24', '#c04bff', 'stars'),
  T_('Chaos Shell', '#c02060', '#ffe040', 'zigzag'), T_('Entropy', '#6a6a6a', '#202020', 'speckle'), T_('Infinity Glass', '#f0f8ff', '#80c0ff', 'bands', 3), T_('Multiverse Shell', '#ff70c0', '#70ffe0', 'stars', 1),
  // Act 10 — Primordial
  T_('Primordial Ooze', '#4a6a2a', '#a0d060', 'bubbles'), T_('First Light', '#fffbe0', '#ffe080', 'plain', 2), T_('Big Bang Ash', '#3a3030', '#ff8040', 'speckle'),
  T_('Creation Clay', '#b07850', '#e0b080', 'swirl'), T_('Genesis Stone', '#e0d8c0', '#ffd34e', 'circuit'), T_('Echo of Eternity', '#8080c0', '#e0e0ff', 'stripes'),
  T_('The Membrane', '#fff3d6', '#ffd0a0', 'plain'), T_('Inner Albumen', '#fffaf0', '#fff0c0', 'plain', 1), T_('Yolk Shadow', '#6e3f06', '#c07a10', 'blotch'), T_('The Cosmic Yolk', '#ffb020', '#fff4b0', 'stars', 2),
];
const ECHO = ['', 'Ascended ', 'Eternal ', 'Mythic ', 'Celestial ', 'Infinite '];
function layerTheme(L) {
  const i = (L - 1) % LAYER_THEMES.length, cyc = Math.floor((L - 1) / LAYER_THEMES.length);
  const t = LAYER_THEMES[i];
  const pre = cyc < ECHO.length ? ECHO[cyc] : 'Echo ' + cyc + ' ';
  // later cycles keep each material's colour (a Ruby stays red) and just get a slight tint and extra shine
  return { ...t, boss: L % 10 === 0, cyc, act: ACTS[Math.floor(i / 10)], hue: cyc ? .008 * ((cyc - 1) % 3 + 1) : 0, gloss: Math.min(3, (t.gloss || 0) + (cyc ? 1 : 0)), name: pre + t.name };
}
/* ---------- monkeys ---------- */
const MONKEYS = [
  { id: 'chimp', name: 'Baby Chimp', cost: 15, dps: 0.1, align: 'cute', wing: 'feather', wc: '#ffffff', wc2: '#cfe3ff', acc: null,
    pal: { o: '#2a1710', b: '#8b5a2b', l: '#c68642', f: '#f6c99a', e: '#1a0f0a', w: '#ffffff', p: '#ff9aa2', m: '#7a2a2a' }, desc: 'Fluffy, eager, cannot count past "egg".' },
  { id: 'imp', name: 'Imp Monkey', cost: 100, dps: 1, align: 'evil', wing: 'bat', wc: '#4a1f5f', wc2: '#7a3a9a', acc: 'horns',
    pal: { o: '#1a0b22', b: '#6a2c91', l: '#9b59b6', f: '#e6b8ff', e: '#ff2a2a', w: '#ffd0d0', p: '#ff5aa0', m: '#3a0a1a' }, desc: 'Small horns. Big attitude. Bites.' },
  { id: 'ninja', name: 'Ninja Monkey', cost: 1100, dps: 8, align: 'cute', wing: 'feather', wc: '#d8d8e8', wc2: '#9a9ab8', acc: 'headband',
    pal: { o: '#0e0e16', b: '#3b3b4f', l: '#5d5d78', f: '#f0c8a0', e: '#101018', w: '#ffffff', p: '#ff9aa2', m: '#5a2020' }, desc: 'Strikes from the shadows. Mostly misses.' },
  { id: 'wizard', name: 'Wizard Monkey', cost: 12000, dps: 47, align: 'cute', wing: 'feather', wc: '#bfe8ff', wc2: '#7ab8ff', acc: 'wizard',
    pal: { o: '#1a1030', b: '#a07040', l: '#d0a060', f: '#ffe0c0', e: '#2030a0', w: '#ffffff', p: '#ffa0c0', m: '#6a2a2a' }, desc: 'Casts Crack-a-ma-jig. Smells like ozone.' },
  { id: 'robo', name: 'Robo Monkey', cost: 130000, dps: 260, align: 'evil', wing: 'mech', wc: '#9aa8c0', wc2: '#5a6888', acc: 'robot',
    pal: { o: '#101420', b: '#7a8aa8', l: '#b0c0d8', f: '#d8e0f0', e: '#ff3030', w: '#ffffff', p: '#40ffd0', m: '#303848' }, desc: 'Beep boop. Exterminate egg. Beep.' },
  { id: 'pirate', name: 'Pirate Monkey', cost: 1400000.0, dps: 1400, align: 'evil', wing: 'feather', wc: '#f0e0c0', wc2: '#b09060', acc: 'pirate',
    pal: { o: '#1a0c06', b: '#7a4a20', l: '#a87038', f: '#f0c090', e: '#140a04', w: '#ffffff', p: '#ff8080', m: '#5a1a1a' }, desc: 'Arrr. Plunders yolk. Has a parrot (it\'s a monkey).' },
  { id: 'demon', name: 'Demon Monkey', cost: 20000000.0, dps: 7800, align: 'evil', wing: 'bat', wc: '#5a0a0a', wc2: '#a01818', acc: 'demon',
    pal: { o: '#160404', b: '#a01818', l: '#e04040', f: '#ffb080', e: '#ffe000', w: '#ffffff', p: '#ff6000', m: '#2a0000' }, desc: 'Signed a contract in banana blood.' },
  { id: 'astro', name: 'Astro Monkey', cost: 330000000.0, dps: 44000, align: 'cute', wing: 'mech', wc: '#ffffff', wc2: '#c0d0e0', acc: 'astro',
    pal: { o: '#101828', b: '#c8a070', l: '#e8c898', f: '#fff0d8', e: '#102040', w: '#ffffff', p: '#ff9aa2', m: '#6a2a2a' }, desc: 'One small bonk for monkey...' },
  { id: 'void', name: 'Void Monkey', cost: 5100000000.0, dps: 260000, align: 'evil', wing: 'bat', wc: '#1a0030', wc2: '#6a10c0', acc: 'void',
    pal: { o: '#000000', b: '#1a1028', l: '#3a2058', f: '#2a1a40', e: '#ff40ff', w: '#ffffff', p: '#8040ff', m: '#ff40ff' }, desc: 'Stares into the egg. The egg stares back.' },
  { id: 'god', name: 'Monkey God', cost: 75000000000.0, dps: 1600000.0, align: 'cute', wing: 'feather', wc: '#fff4b0', wc2: '#ffc830', acc: 'crown',
    pal: { o: '#3a2400', b: '#ffc830', l: '#fff080', f: '#fff8e0', e: '#3a2000', w: '#ffffff', p: '#ffa0a0', m: '#8a3a00' }, desc: 'Literally divine. Still can\'t open jars.' },
  { id: 'chrono', name: 'Chrono Monkey', cost: 1000000000000.0, dps: 10000000.0, align: 'evil', wing: 'mech', wc: '#60ffe0', wc2: '#20a090', acc: 'goggles',
    pal: { o: '#04201c', b: '#2a8a80', l: '#50c0b0', f: '#d0fff0', e: '#002020', w: '#ffffff', p: '#40ffd0', m: '#004040' }, desc: 'Bonked the egg tomorrow. Bonking it yesterday.' },
  { id: 'multi', name: 'Multiverse Monkey', cost: 14000000000000.0, dps: 65000000.0, align: 'cute', wing: 'feather', wc: '#ff9af0', wc2: '#9af0ff', acc: 'halo',
    pal: { o: '#200030', b: '#ff70c0', l: '#ffb0e0', f: '#fff0ff', e: '#4000a0', w: '#ffffff', p: '#ff60a0', m: '#600060' }, desc: 'Every version of you hired this monkey.' },
  { id: 'kraken', name: 'Kraken Monkey', cost: 2e14, dps: 4.1e8, align: 'evil', wing: 'bat', wc: '#3a0a40', wc2: '#a03080', acc: 'tentacles',
    pal: { o: '#1a0418', b: '#7a2a6a', l: '#b04a98', f: '#f4c8e4', e: '#ffe040', w: '#ffffff', p: '#ff70c0', m: '#300020' }, desc: 'Eight arms. Eight hammers. Zero chill.' },
  { id: 'dragon', name: 'Dragon Monkey', cost: 3e15, dps: 2.6e9, align: 'evil', wing: 'bat', wc: '#1a5a1a', wc2: '#40a040', acc: 'demon',
    pal: { o: '#0a1a04', b: '#2a8a2a', l: '#60c040', f: '#e0f0a0', e: '#ff8000', w: '#ffffff', p: '#ffa040', m: '#401000' }, desc: 'Breathes fire. Mostly on accident.' },
  { id: 'cyber', name: 'Cyber Monkey', cost: 4.2e16, dps: 1.6e10, align: 'evil', wing: 'mech', wc: '#ff40c0', wc2: '#40ffff', acc: 'robot',
    pal: { o: '#100020', b: '#30205a', l: '#6040a0', f: '#c0a0ff', e: '#40ffff', w: '#ffffff', p: '#ff40c0', m: '#ff40c0' }, desc: 'Downloaded the egg. Still trying to crack the encryption.' },
  { id: 'angel', name: 'Angel Monkey', cost: 6e17, dps: 1e11, align: 'cute', wing: 'feather', wc: '#ffffff', wc2: '#fff0a0', acc: 'halo',
    pal: { o: '#4a4060', b: '#f0e8ff', l: '#ffffff', f: '#fff4f0', e: '#4060c0', w: '#ffffff', p: '#ffb0c0', m: '#c06080' }, desc: 'Heavenly bonks. Judgmental stare.' },
  { id: 'hole', name: 'Black Hole Monkey', cost: 8.5e18, dps: 6.5e11, align: 'evil', wing: 'bat', wc: '#000000', wc2: '#ff6000', acc: 'disk',
    pal: { o: '#000000', b: '#0a0a0a', l: '#2a1a0a', f: '#1a0a00', e: '#ff8000', w: '#ffe0a0', p: '#ff6000', m: '#ff6000' }, desc: 'Absorbs light, dust and other monkeys\' snacks.' },
  { id: 'omega', name: 'Omega Monkey', cost: 1.2e20, dps: 4.1e12, align: 'cute', wing: 'feather', wc: '#ff9af0', wc2: '#7af7ff', acc: 'crown',
    pal: { o: '#200040', b: '#fff080', l: '#ffffff', f: '#fff8ff', e: '#8000ff', w: '#ffffff', p: '#ff80ff', m: '#8000ff' }, desc: 'The last monkey. Or is it? (It is not.)' },
];
// pricier monkeys, the first generations most of all
MONKEYS.forEach((m, i) => { m.cost *= BAL.mCost * Math.pow(BAL.mSlope, i) * ([3, 2.2, 1.8][i] || 1.6); m.dps *= BAL.mDps; m.unlockLayer = i < 12 ? 0 : BAL.lateGate[i - 12]; });
const MONKEY_NAMES = ['Kevin', 'Gary', 'Bonbon', 'Sir Bonks', 'Mr. Fluff', 'Chaos Steve', 'Doom Kyle', 'Brenda', 'Pickles', 'Lord Mango', 'Tiny Tim', 'Gorgonzola', 'Bananarama', 'Dr. Smash', 'Noodle', 'Captain Peel', 'Vex', 'Mittens', 'Grumbo', 'Princess Bonk', 'Chad', 'Wobbles', 'Mumbles', 'Fig', 'Baron Von Bap', 'Skitter', 'Lil Doom', 'Toasty', 'Muffin', 'Ragnar', 'Pip', 'Sprocket', 'Beans', 'Nugget', 'Zorp', 'Hecktor'];

const LINES = {
  cute: [
    'Why did the egg go to school? To get EGG-ucated! ...I\'ll see myself out.',
    'Shell yeah! Let\'s crack this!', 'Knock knock! Who\'s there? EGG. Egg who? Egg-xactly, keep knocking!',
    'My wings are 10% flight and 90% panic.', 'Does this egg make my tail look big?', 'Yolk\'s on you, egg!',
    'I asked for a raise. They gave me altitude.', 'Banana break? No? ...Banana break?', 'Omelette you finish, but this egg is MINE.',
    'Fun fact: I can\'t read. Fun fact #2: what\'s a fact?', 'Why don\'t eggs tell jokes? They\'d crack each other up! HAHA- *cough*',
    'I\'m on a seafood diet. I see food, I bonk the egg.', 'Every day is wing day!', 'I\'m not short, I\'m aerodynamically efficient.',
    'My therapist says I\'m obsessed with eggs. My therapist IS an egg.', 'I named this crack Gerald.', 'Bonk bonk bonk! Teamwork!',
    'You\'re doing amazing sweetie!', 'I put the FUN in... fun-damentally unemployed.', 'Is the egg... purring?',
    'What do you call a sad egg? Down in the yolks. Heh. Heh heh.', 'I love my job. My job is hitting things.',
    'Wait, which way is up?', 'Oops. Wrong egg. Nope, same egg. Only one egg.', 'If I believe hard enough, I\'m a hawk.',
    'I am Mojo Jojo! ...no wait, I\'m Bonbon.', 'To bonk, or not to bonk? BONK.', 'I\'m kind of a big deal. In monkey inches.',
    'Wingardium Bonk-iosa!', 'Bonk, Bonk, Bonk. Licensed to bonk.', 'Somebody once told me... to hit this egg.', 'Live, laugh, bonk.',
    'I\'m not crying, you\'re crying. It\'s yolk.', 'Achievement unlocked: being adorable.', 'Ctrl+Z! Ctrl+Z! ...that\'s not how eggs work.',
    'My horoscope said "crack things today".', 'Today\'s forecast: 100% chance of bonk.', 'I identify as a very small gorilla.',
    'Sir, this is an egg.', 'They see me flappin\', they hatin\'.', 'I\'ve got 99 problems and the egg is all of them.',
  ],
  evil: [
    'One day I\'ll crack YOU. ...Kidding. Unless?', '#@$%! This shell is harder than my ex\'s heart!',
    'Stole 3 bananas and 1 soul today. Productive.', 'Muahaha! MUAHAHA! ...is this thing on?', 'I don\'t cuss. I just say #@$%& with feeling.',
    'When this egg cracks, I take over the world. Or a nap.', 'Click harder, meatbag!', 'Step 1: crack egg. Step 2: ??? Step 3: bananas.',
    'I put ketchup on your cereal. I\'m a monster.', 'Son of a #@$%! I hit my own tail!', 'The egg fears me. As it should.',
    'I\'m the reason your socks go missing.', 'Holy $#!%, that\'s a big egg.', 'EGGS-TERMINATE! EGGS-TERMINATE!',
    'I\'m not evil. I\'m chaotically employed.', 'Darn it to heck! And by heck I mean #@$%!', 'I licked the egg. Now it\'s mine.',
    'My evil laugh needs work. Hehe. No. MWAHAHA. Better.', 'I\'d sell my mother for a banana. Tell no one.', 'What the $%&#?! It moved!',
    'I signed the union card with a fake name: "Kevin".', 'This egg owes me money.', 'Pain is temporary. Egg is forever. #@$%.',
    'You call that a tap? My grandma taps harder. She\'s a rock.', 'Frick frack, crack that #@$% back!',
    'I am inevitable. And so is this #@$% bonk.', 'Release the Kraken! ...wait, that\'s my cousin.', 'Say hello to my little bonk!',
    'Resistance is futile, egg.', 'You want a piece of me?! ...a SMALL piece?', 'I didn\'t choose the bonk life. The bonk life chose me.',
    'Your shell is weak. Your yolk is weaker.', 'One egg to rule them all. And I\'m gonna BREAK it.', 'Hasta la vista, shell-y.',
    'I drink your milkshake! ...it\'s egg nog. Gross.', 'Ever bonked an egg in the pale moonlight?', 'I\'m the danger. And also #@$% hungry.',
    'Winter is coming. So is my #@$% fist.', 'They call me the Eggs-terminator.', 'Bow before me, oval one!',
  ],
  ouch: ['OW! What the #@$%?!', 'Hey! I\'m WORKING here!', 'Touch me again and I\'m telling HR.', 'Personal space, buddy!', 'Rude!!', 'That\'s it. I\'m unionizing.', 'Do I bonk YOU? ...Don\'t answer that.', 'Hehe that tickles. NOW DIE. Jk.', '*screeches in monkey*'],
  strike: ['NO BANANAS, NO BONKING!', 'Fair wages for fair wings!', 'We want dental!', 'Monkeys united will never be... uh... what\'s the word', 'Strike! Strike! ...what are we striking?'],
  winter: ['Ho ho HOLY #@$%, it\'s cold up here!', 'I can\'t feel my tail.', 'Snow is just sky dandruff.', 'Jingle bells, egg-shell smells!'],
  autumn: ['Leaves are falling. So is my will to work.', 'Pumpkin spice everything! Even the egg!', 'Crunchy leaves! CRUNCHY!'],
  spring: ['Achoo! Pollen! #@$% pollen!', 'Birds are singing. I\'m judging them.', 'Spring cleaning: step one, destroy egg.'],
  summer: ['It\'s 40 degrees and I\'m wearing FUR.', 'Sunscreen? On a monkey?', 'Hot egg, hot egg, HOT EGG!'],
  halloween: ['BOO! ...did I scare you? I scared me.', 'Trick or treat? I choose violence.', 'This egg is haunted. Like my browser history.'],
  winterfest: ['I got you a present. It\'s a crack.', 'Santa\'s on the naughty list. Because of me.', 'Deck the shells with bonks of folly!'],
  valentine: ['Roses are red, eggs are round, I bonk and I bonk, till it falls to the ground.', 'Be my Valen-swine? No wait.'],
  eggfest: ['EGG FESTIVAL? This is my Super Bowl.', 'Hide the eggs! No— FIND the eggs!'],
};

/* ---------- weapons ---------- */
const WEAPONS = [
  { id: 'fist', name: 'Bare Fist', cost: 0, power: 0, head: 'fist', c1: '#f6c99a', c2: '#a86f3e', fx: '#ffffff', desc: 'Free. Squishy. Brave.' },
  { id: 'spoon', name: 'Wooden Spoon', cost: 450, power: 1, head: 'spoon', c1: '#d09050', c2: '#7a4a20', fx: '#ffe0b0', desc: 'Grandma\'s finest.' },
  { id: 'mallet', name: 'Rubber Mallet', cost: 6000, power: 6, head: 'hammer', c1: '#ff5a6e', c2: '#7a4a20', fx: '#ff9aa2', desc: 'Boing. Boing. BONK.' },
  { id: 'hammer', name: 'Iron Hammer', cost: 120000.0, power: 40, head: 'hammer', c1: '#b0b8c8', c2: '#6a4a2a', fx: '#ffd34e', desc: 'Classic. Reliable. Loud.' },
  { id: 'pick', name: 'Miner\'s Pickaxe', cost: 3000000.0, power: 250, head: 'pick', c1: '#c0c8d8', c2: '#7a5030', fx: '#ffe080', desc: 'Diggy diggy hole.' },
  { id: 'war', name: 'War Hammer', cost: 80000000.0, power: 1500, head: 'bighammer', c1: '#8a90a0', c2: '#3a2a1a', fx: '#ff9f1c', desc: 'Forged in the fires of mild annoyance.' },
  { id: 'laser', name: 'Laser Chisel', cost: 2500000000.0, power: 9000, head: 'blade', c1: '#ff3a5a', c2: '#303848', fx: '#ff3a5a', desc: 'Pew-tap. Pew-tap.' },
  { id: 'thunder', name: 'Thunder Hammer', cost: 80000000000.0, power: 55000, head: 'bighammer', c1: '#6ff3ff', c2: '#2a3a6a', fx: '#6ff3ff', desc: 'Summons lightning. Mildly illegal.' },
  { id: 'drill', name: 'Plasma Drill', cost: 3000000000000.0, power: 330000.0, head: 'drill', c1: '#c040ff', c2: '#404858', fx: '#d080ff', desc: 'Brrrrrrrrrrrrrrrrr.' },
  { id: 'star', name: 'Starbreaker', cost: 100000000000000.0, power: 2000000.0, head: 'star', c1: '#fff080', c2: '#6040a0', fx: '#fff6b0', desc: 'Made from a fallen star. The star is fine.' },
  { id: 'gavel', name: 'Big Bang Gavel', cost: 4000000000000000.0, power: 12000000.0, head: 'bighammer', c1: '#ffffff', c2: '#ff60c0', fx: '#ff9af0', desc: 'ORDER! ORDER IN THE UNIVERSE!' },
  { id: 'spork', name: 'The Infinite Spork', cost: 1.5e+17, power: 70000000.0, head: 'spoon', c1: '#7af7ff', c2: '#ff4fd8', fx: '#7af7ff', desc: 'Spoon? Fork? Yes.' },
];

// one-time buys, so pricier than before; the first few stay close so a new player gets a weapon early
WEAPONS.forEach((w, i) => { w.cost *= BAL.wCost * ([0, .25, .5, .8][i] || 1); w.power *= BAL.wPow; });
/* ---------- active skills ---------- */
const SKILLS = [
  { id: 'frenzy', name: 'Fist Frenzy', unlock: 10, cd: 150, dur: 20, icon: 'frenzy', desc: 'Taps deal x4 damage for 20s.' },
  { id: 'banana', name: 'Banana Rush', unlock: 22, cd: 180, dur: 40, icon: 'bananarush', desc: 'Monkeys deal x3 damage for 40s.' },
  { id: 'gold', name: 'Gold Fever', unlock: 32, cd: 300, dur: 30, icon: 'fever', desc: 'All dust gains x2 for 30s.' },
  { id: 'bomb', name: 'Mega Bomb', unlock: 45, cd: 240, dur: 0, icon: 'megabomb', desc: 'Blast up to 10% of the layer (3% on bosses), max 90s of your damage.' },
  { id: 'storm', name: 'Monkey Storm', unlock: 65, cd: 420, dur: 40, icon: 'mstorm', desc: 'A storm of ghost monkeys: monkeys deal x4 damage for 40s.' },
];

/* ---------- skill tree (cost in Yolks) ---------- */
const TREE = [
  { id: 'root', name: 'Yolk Awakening', cost: 1, req: [], x: .5, y: .07, icon: 'awaken', desc: '+10% to everything. The egg notices you.' },
  { id: 'f1', name: 'Iron Knuckles', cost: 3, req: ['root'], x: .13, y: .24, icon: 'ironfist', desc: 'Taps deal x2 damage.' },
  { id: 'f2', name: 'Critical Mass', cost: 15, req: ['f1'], x: .13, y: .40, icon: 'star', desc: '+5% critical chance.' },
  { id: 'f3', name: 'Shatterpoint', cost: 80, req: ['f2'], x: .13, y: .56, icon: 'crack', desc: 'Critical hits deal x2 more.' },
  { id: 'f4', name: 'Rage Combo', cost: 400, req: ['f3'], x: .13, y: .72, icon: 'rage', desc: 'Combo bonus cap raised from x1.5 to x3.' },
  { id: 'f5', name: 'Fist of Legend', cost: 2500, req: ['f4'], x: .13, y: .89, icon: 'gauntlet', desc: 'Taps also deal 5% of monkey DPS.' },
  { id: 's1', name: 'Monkey Business', cost: 3, req: ['root'], x: .38, y: .24, icon: 'briefcase', desc: 'Monkeys deal +50% damage.' },
  { id: 's2', name: 'Head Start', cost: 15, req: ['s1'], x: .38, y: .40, icon: 'rocket', desc: 'Each new egg starts with 10 Baby Chimps and 5 Imps.' },
  { id: 's3', name: 'Swarm Mind', cost: 80, req: ['s2'], x: .38, y: .56, icon: 'brain', desc: '+1% monkey damage per 10 monkeys owned.' },
  { id: 's4', name: 'Cheap Labor', cost: 400, req: ['s3'], x: .38, y: .72, icon: 'pricetag', desc: 'Monkeys cost 10% less.' },
  { id: 's5', name: 'Alpha Ape', cost: 2500, req: ['s4'], x: .38, y: .89, icon: 'crown', desc: 'Monkeys deal x2 damage.' },
  { id: 'g1', name: 'Lucky Feather', cost: 3, req: ['root'], x: .62, y: .24, icon: 'clover', desc: 'Golden Monkeys appear 20% more often.' },
  { id: 'g2', name: 'Golden Hour', cost: 15, req: ['g1'], x: .62, y: .40, icon: 'sunset', desc: 'Golden buffs last 30% longer.' },
  { id: 'g3', name: 'Dust Devil', cost: 80, req: ['g2'], x: .62, y: .56, icon: 'vortex', desc: 'Dust gains +50%.' },
  { id: 'g4', name: 'Treasure Nose', cost: 400, req: ['g3'], x: .62, y: .72, icon: 'chest', desc: 'Events happen 30% more often and chests are 2x richer.' },
  { id: 'g5', name: 'Midas Monkey', cost: 2500, req: ['g4'], x: .62, y: .89, icon: 'midas', desc: 'Golden Monkey effects are 50% stronger.' },
  { id: 't1', name: 'Nap Time', cost: 3, req: ['root'], x: .87, y: .24, icon: 'pillow', desc: 'Offline: up to 4h at 40% efficiency.' },
  { id: 't2', name: 'Bot Blueprint', cost: 15, req: ['t1'], x: .87, y: .40, icon: 'blueprint', desc: 'Keep Tapper Bot level and automation through prestige.' },
  { id: 't3', name: 'Deep Sleep', cost: 80, req: ['t2'], x: .87, y: .56, icon: 'moon', desc: 'Offline: up to 12h at 60%.' },
  { id: 't4', name: 'Skill Battery', cost: 400, req: ['t3'], x: .87, y: .72, icon: 'battery', desc: 'Skill cooldowns -30%.' },
  { id: 't5', name: 'Timeless', cost: 2500, req: ['t4'], x: .87, y: .89, icon: 'infinity', desc: 'Offline: up to 24h at 85%. Tapper Bot x2.' },
];

/* repeatable yolk sink: each level multiplies everything by 1.05 */
const INFUSE = { base: 25, grow: 1.6, mul: 1.05 };
function infuseCost(n) { return Math.ceil(INFUSE.base * Math.pow(INFUSE.grow, n)); }

/* ---------- automation ---------- */
const AUTOS = [
  { id: 'bot', name: 'Tapper Bot', base: BAL.botBase, grow: BAL.botGrow, max: BAL.botMax, icon: 'robot', unlock: { layer: 25 }, desc: l => `${BOT_TIERS[botTier(l)]}: taps ${fmt(botRate(l), true)}x/sec at ${Math.round(botShare(l) * 100)}% of your tap damage.` },
  { id: 'hold', name: 'Sticky Finger', base: BAL.holdBase, grow: BAL.holdGrow, max: BAL.holdMax, icon: 'finger', unlock: { layer: 28 }, desc: l => `Hold the egg: ${fmt(holdRate(l), true)} taps/sec.` },
  { id: 'hire', name: 'Banana Contract', base: 75000, icon: 'contract', unlock: { layer: 30 }, desc: () => 'Auto-hires the best-value monkey you can afford.' },
  { id: 'net', name: 'Golden Net', base: 2.5e6, icon: 'net', unlock: { layer: 40 }, desc: () => 'Auto-catches Golden Monkeys and opens chests.' },
  { id: 'cast', name: 'Skill Autocaster', base: 4e7, icon: 'wand', unlock: { layer: 60 }, desc: () => 'Casts your active skills when ready.' },
  { id: 'smith', name: 'Monkey Blacksmith', base: 6e8, icon: 'anvil', unlock: { prestiges: 1 }, desc: () => 'Auto-buys the next weapon and trains the equipped one (+1 XP every second).' },
  { id: 'clerk', name: 'Upgrade Clerk', base: 1e10, icon: 'clipboard', unlock: { prestiges: 2 }, desc: () => 'Auto-buys affordable upgrades.' },
  { id: 'disp', name: 'Expedition Dispatcher', base: 1e9, icon: 'flag', unlock: { prestiges: 4, feature: 'expeditions' }, desc: () => 'Claims finished expeditions and sends the squad out again.' },
  { id: 'nest', name: 'Nest Keeper', base: 1e8, icon: 'nest', unlock: { prestiges: 5 }, desc: () => 'Lays a new egg for you whenever it would at least double your Yolks.' },
];
// big features that open up as you progress
const FEATURES = {
  auto: { name: 'Automation', icon: 'gear', unlock: { layer: 25 }, blurb: 'Build machines that play for you: a Tapper Bot, auto-hiring, golden-monkey catching and more.' },
  expeditions: { name: 'Expeditions', icon: 'map', unlock: { layer: 45 }, blurb: 'Send part of your swarm on timed trips for loot — even while the game is closed.' },
  relics: { name: 'Relics', icon: 'shard', unlock: { layer: 70 }, blurb: 'Boss layers and expeditions can drop ancient relics with permanent bonuses.' },
  challenges: { name: 'Challenges', icon: 'trophy', unlock: { prestiges: 3 }, blurb: 'Replay an egg under strange rules to earn permanent rewards.' },
  infusion: { name: 'Yolk Infusion', icon: 'yolk', unlock: { nodes: 5 }, blurb: 'Pour spare Yolks into the egg for an ever-growing bonus.' },
};
const EXPEDITIONS = [
  { id: 'grove', name: 'Banana Grove', icon: 'palm', dur: 15 * 60, mult: 1.6, relic: .03, yolk: 0, desc: 'A quick snack run. Low risk, low loot.' },
  { id: 'ruins', name: 'Ancient Ruins', icon: 'pillar', dur: 3600, mult: 2, relic: .1, yolk: .02, desc: 'Old egg-shaped temples. Something glitters inside.' },
  { id: 'volcano', name: 'Volcano Nest', icon: 'volcano', dur: 4 * 3600, mult: 2.6, relic: .3, yolk: .08, desc: 'Hot, dangerous, full of shiny rocks.' },
  { id: 'void', name: 'Into the Void', icon: 'portal', dur: 12 * 3600, mult: 3.5, relic: .65, yolk: .2, layer: 80, desc: 'Nobody knows what\'s out there. The monkeys want to find out.' },
];
const RELICS = [
  { id: 'sock', name: 'Kevin\'s Lucky Sock', icon: 'sock', desc: 'Golden Monkeys appear 6% more often', eff: { goldFreq: .94 } },
  { id: 'fossil', name: 'Fossil Banana', icon: 'fossil', desc: 'Monkeys +10% damage', eff: { monkeyAll: 1.1 } },
  { id: 'knuckle', name: 'Titan Knuckle', icon: 'knuckle', desc: 'Taps +15% damage', eff: { tapMul: 1.15 } },
  { id: 'lens', name: 'Weak-Spot Monocle', icon: 'lens', desc: '+1% critical chance', eff: { crit: .01 } },
  { id: 'magnet', name: 'Dust Magnet', icon: 'magnet', desc: 'Dust gains +8%', eff: { dustMul: 1.08 } },
  { id: 'compass', name: 'Deep Compass', icon: 'compass', desc: 'Layer-break bonus +25%', eff: { breakBonus: 1.25 } },
  { id: 'hourglass', name: 'Sand of the First Egg', icon: 'hourglass', desc: 'Offline efficiency +4%', eff: { offEff: .04 } },
  { id: 'watch', name: 'Cracked Pocketwatch', icon: 'clock', desc: 'Skill cooldowns -5%', eff: { cd: .95 } },
  { id: 'phoenix', name: 'Phoenix Feather', icon: 'feather', desc: 'Critical damage +10%', eff: { critMul: 1.1 } },
  { id: 'shard', name: 'Shard of the First Shell', icon: 'shard', desc: 'Everything +5%', eff: { all: 1.05 } },
];
const RELIC_MAX = 5;
const CHALLENGES = [
  { id: 'hands', name: 'Hands Off', icon: 'nohands', goal: 40, desc: 'Your taps deal no damage. Monkeys only.', reward: 'Monkeys +25% forever', eff: { monkeyAll: 1.25 } },
  { id: 'lonely', name: 'Lonely Kevin', icon: 'lonely', goal: 35, desc: 'You can own at most 10 of each kind of monkey.', reward: 'Taps x2 forever', eff: { tapMul: 2 } },
  { id: 'evil', name: 'Villain Arc', icon: 'villain', goal: 45, desc: 'Only evil monkeys can be hired.', reward: 'Evil monkeys +50% forever', eff: { evil: 1.5 } },
  { id: 'cute', name: 'Cuteness Overload', icon: 'heart', goal: 45, desc: 'Only cute monkeys can be hired.', reward: 'Cute monkeys +50% forever', eff: { cute: 1.5 } },
  { id: 'inflation', name: 'Inflation', icon: 'inflate', goal: 40, desc: 'Everything costs 5x more.', reward: 'Everything 10% cheaper forever', eff: { price: .9 } },
  { id: 'speed', name: 'Speedrun', icon: 'stopwatch', goal: 30, time: 1500, desc: 'Reach the goal within 25 minutes of play.', reward: 'Skill cooldowns -20% forever', eff: { cd: .8 } },
  { id: 'monk', name: 'Monk Mode', icon: 'lotus', goal: 40, desc: 'Upgrades cannot be bought.', reward: 'Upgrades 25% cheaper forever', eff: { upPrice: .75 } },
];
// Tapper Bot: every level is a clear jump (faster AND harder hits), and it gets a new body every 2 levels
const BOT_RATE = [1, 1.5, 2, 3, 4, 5.5, 7, 9, 12, 16];
// Sticky Finger: taps per second while you hold your finger on the egg
const HOLD_RATE = [3, 4, 5, 6, 7, 8, 10, 12, 14, 16];
function holdRate(l) { return l <= 0 ? 0 : HOLD_RATE[Math.min(l, HOLD_RATE.length) - 1]; }
const BOT_TIERS = ['Tapper Bot', 'Tapper Bot Mk II', 'Bonk-o-Tron', 'Hyper Bonker', 'OMEGA TAPPER'];
function botRate(l) { return l <= 0 ? 0 : BOT_RATE[Math.min(l, BOT_RATE.length) - 1]; }
function botShare(l) { return l <= 0 ? 0 : BAL.botShare + .04 * (l - 1); }
function botTier(l) { return Math.max(0, Math.min(BOT_TIERS.length - 1, Math.floor((l - 1) / 2))); }

/* ---------- upgrades ---------- */
const UPGRADES = [];
// tier plate (bronze -> prism) + family motif, so no two upgrades in a list look the same
const upgIcon = u => (u.tier != null ? 'tier:' + u.tier + ':' : '') + u.icon + (u.badge ? '|' + u.badge : '');
(function buildUpgrades() {
  const TN = ['Training', 'Bootcamp', 'Caffeine', 'Hype Squad', 'Steroids', 'Enlightenment', 'Ascension', 'Transcendence', 'Godhood', 'Omega Form'];
  MONKEYS.forEach((m, i) => BAL.tierAt.forEach((t, k) => UPGRADES.push({
    id: `m${i}_${k}`, name: `${m.name} ${TN[k]}`, cost: m.cost * BAL.tierCost[k], icon: 'monkey:' + i, tier: k, kind: 'monkey',
    desc: `${m.name}s deal x2 damage.`, eff: { type: i, mul: 2 }, cond: () => S.monkeys[i] >= t, req: `Own ${t} ${m.name}${t > 1 ? 's' : ''}`
  })));
  const U = (id, name, cost, icon, desc, eff, cond, req, kind, tier) => UPGRADES.push({ id, name, cost: cost * BAL.upCost, icon, desc, eff, cond, req, kind: kind || 'misc', tier });
  const tapAt = [15, 250, 1200, 4000, 10000, 25000, 60000, 150000];
  [['Calloused Knuckles', 500], ['Egg-ucated Strikes', 3500], ['Pressure Points', 9e4], ['Shell Physics', 3e6], ['Quantum Knock', 1.5e8], ['Tap of the Titans', 1e10], ['Finger of God', 1e12], ['The Ultimate Poke', 1.5e14]]
    .forEach(([n, c], k) => U('tap' + k, n, c, 'fist', 'Taps deal x2 damage.', { tapMul: 2 }, () => S.stats.taps >= tapAt[k], `Tap the egg ${fmt(tapAt[k])} times`, 'tap', k));
  const tdAt = [15, 50, 120, 250];
  [['Monkey See', 5e4, .01], ['Monkey Do', 2e6, .01], ['Monkey Mind-Meld', 1.5e8, .01], ['Hivemind Hands', 2e10, .02]]
    .forEach(([n, c, p], k) => U('tdps' + k, n, c, 'paw', `Taps also deal +${p * 100}% of monkey DPS.`, { tapDps: p }, () => totalMonkeys() >= tdAt[k], `Own ${tdAt[k]} monkeys`, 'tap', k));
  const crAt = [10, 150, 1500, 8000];
  [['Lucky Rabbit Foot', 5000, .02], ['Weak Spot Radar', 8e5, .03], ['Third Eye', 1.2e8, .04], ['Fate Breaker', 3e10, .05]]
    .forEach(([n, c, p], k) => U('crit' + k, n, c, 'eye', `+${p * 100}% critical chance.`, { crit: p }, () => S.stats.crits >= crAt[k], `Land ${fmt(crAt[k])} critical hits`, 'tap', k));
  const cmAt = [60, 1000, 6000];
  [['Sharp Edges', 9e4, 1.5], ['Explosive Tips', 2e7, 1.5], ['Supernova Strikes', 8e9, 2]]
    .forEach(([n, c, p], k) => U('cdm' + k, n, c, 'bomb', `Critical damage x${p}.`, { critMul: p }, () => S.stats.crits >= cmAt[k], `Land ${fmt(cmAt[k])} critical hits`, 'tap', k));
  const duAt = [4, 15, 30, 50, 75, 100];
  [['Dust Pan', 2500, 1.1], ['Shop-Vac 3000', 2.5e5, 1.15], ['Dust Bunnies', 4e7, 1.2], ['Cosmic Hoover', 1e10, 1.25], ['Black Hole Bag', 4e12, 1.3], ['Pocket Dimension', 2e15, 1.35]]
    .forEach(([n, c, p], k) => U('dust' + k, n, c, 'gem', `Dust gains +${Math.round((p - 1) * 100)}%.`, { dustMul: p }, () => S.maxLayer >= duAt[k], `Reach layer ${duAt[k]}`, 'dust', k));
  const maAt = [25, 75, 150, 300, 500, 800];
  [['Banana Smoothies', 1e5, 1.1], ['Team Building Retreat', 1.2e7, 1.1], ['Monkey Motivational Posters', 2e9, 1.15], ['Synergy!!!', 4e11, 1.15], ['Galactic Payroll', 8e13, 1.2], ['Union Contract', 2e16, 1.2]]
    .forEach(([n, c, p], k) => U('mall' + k, n, c, 'banana', `All monkeys +${Math.round((p - 1) * 100)}% damage.`, { monkeyAll: p }, () => totalMonkeys() >= maAt[k], `Own ${maAt[k]} monkeys`, 'monkey', k));
  // depth charts: every boss layer unlocks a pricey but strong upgrade -> pushes you deeper
  for (let k = 1; k <= 30; k++) {
    const L = k * 10;
    U('depth' + k, 'Depth Chart ' + ROMAN_N(k), layerHP(L) * BAL.depthCost / BAL.upCost, 'scroll', `All monkeys +${Math.round((BAL.depthMul - 1) * 100)}% damage.`, { monkeyAll: BAL.depthMul }, () => S.maxLayer > L, `Crack boss layer ${L}`, 'depth', Math.min(9, Math.floor((k - 1) / 3)));
  }
  const goAt = [1, 6, 20];
  [['Golden Bananas', 5e4, .9], ['Shiny Lure', 8e6, .9], ['Gilded Cage', 3e9, .9]]
    .forEach(([n, c, p], k) => U('gold' + k, n, c, 'goldm', 'Golden Monkeys appear 10% more often and their buffs last 10% longer.', { goldFreq: p }, () => S.stats.golden >= goAt[k], `Catch ${goAt[k]} Golden Monkey${goAt[k] > 1 ? 's' : ''}`, 'gold', k));
  const coAt = [40, 90];
  [['Rhythm Game Training', 6e4], ['Drum Solo', 2e7]]
    .forEach(([n, c], k) => U('combo' + k, n, c, 'fire', 'Combo builds faster and decays slower.', { combo: 1 }, () => S.stats.maxCombo >= coAt[k], `Reach a ${coAt[k]}x combo`, 'tap', k));
})();
UPGRADES.forEach(u => { const e = u.eff; u.badge = e.type !== undefined ? 'x2' : u.kind === 'depth' ? ROMAN_N(+u.id.slice(5)) : e.tapMul ? 'x' + e.tapMul : e.tapDps ? '+' + Math.round(e.tapDps * 100) + '%' : e.crit ? '+' + Math.round(e.crit * 100) + '%' : e.critMul ? 'x' + e.critMul : e.dustMul ? '+' + Math.round((e.dustMul - 1) * 100) + '%' : e.monkeyAll ? '+' + Math.round((e.monkeyAll - 1) * 100) + '%' : e.goldFreq ? '+10%' : e.combo ? 'UP' : ''; });
function ROMAN_N(n) { const r = [['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]]; let s = ''; for (const [a, v] of r) while (n >= v) { s += a; n -= v; } return s; }

/* ---------- achievements ---------- */
const HOLIDAY_NAMES = { halloween: 'Spooktober', winterfest: 'Winterfest', newyear: 'New Year Bash', valentine: 'Valen-Bonk Day', stpatrick: 'Lucky Clover Day', eggfest: 'Great Eggfest' };
const ACHS = [];
(function buildAchs() {
  const add = (id, name, desc, test, icon, secret) => ACHS.push({ id, name, desc, test, icon: icon || 'star', secret: !!secret });
  [[1, 'First Bonk'], [100, 'Tap Dancer'], [1000, 'Carpal Tunnel Speedrun'], [10000, 'Finger Blaster'], [100000, 'Tapocalypse'], [1e6, 'One Million Pokes']].forEach(([n, nm], k) =>
    add('tap' + k, nm, `Tap the egg ${fmt(n)} times.`, () => S.stats.taps >= n, 'fist'));
  [[2, 'Hairline Fracture'], [5, 'Shell Shocked'], [10, 'Golden Core? Nope'], [25, 'Deeper Still'], [50, 'Half a Hundred Shells'], [75, 'Egg-scavator'], [100, 'Centurion of Cracks'], [150, 'Into the Albumen'], [200, 'Yolk Diver'], [300, 'Abyssal Omelette'], [500, 'The Long Crack'], [1000, 'Egg Infinitum']].forEach(([n, nm], k) =>
    add('lay' + k, nm, `Reach layer ${n}.`, () => S.maxLayer >= n, 'egg'));
  [[10, 'Barrel of Monkeys'], [50, 'Monkey Mob'], [100, 'Monkey Army'], [250, 'The Swarm'], [500, 'Planet of the Apes'], [1000, 'Monkeygeddon'], [2500, 'Infinite Monkey Theorem']].forEach(([n, nm], k) =>
    add('mon' + k, nm, `Own ${n} monkeys at once.`, () => totalMonkeys() >= n, 'monkey'));
  [[1e3, 'Dusty'], [1e6, 'Dust Millionaire'], [1e9, 'Dust Storm'], [1e12, 'Dust Tycoon'], [1e15, 'Dust Overlord'], [1e18, 'Sahara'], [1e24, 'Cosmic Dust Cloud'], [1e30, 'Big Dust Theory']].forEach(([n, nm], k) =>
    add('dust' + k, nm, `Collect ${fmt(n)} dust in total.`, () => S.allDust >= n, 'gem'));
  [[1, 'Ooh Shiny'], [7, 'Gold Digger'], [27, 'Midas Touchy'], [77, 'Golden Child']].forEach(([n, nm], k) =>
    add('gold' + k, nm, `Catch ${n} Golden Monkeys.`, () => S.stats.golden >= n, 'goldm'));
  [[100, 'Critical Thinker'], [10000, 'Critical Condition']].forEach(([n, nm], k) => add('crit' + k, nm, `Land ${fmt(n)} critical hits.`, () => S.stats.crits >= n, 'bomb'));
  [[3, 'Armed'], [6, 'Arsenal'], [12, 'Collector of Bonk']].forEach(([n, nm], k) => add('wep' + k, nm, `Own ${n} weapons.`, () => Object.keys(S.weapons).length >= n, 'hammer'));
  [[1, 'New Egg, Who Dis'], [3, 'Serial Egg-ster'], [10, 'Eggs All The Way Down'], [25, 'Ouroboros Omelette']].forEach(([n, nm], k) => add('pre' + k, nm, `Prestige ${n} time${n > 1 ? 's' : ''}.`, () => S.prestiges >= n, 'yolk'));
  add('chest1', 'Treasure Hunter', 'Open a treasure chest.', () => S.stats.chests >= 1, 'chest');
  add('chest25', 'Loot Goblin', 'Open 25 treasure chests.', () => S.stats.chests >= 25, 'chest');
  add('meteor', 'Meteor Magnet', 'Survive a meteor shower.', () => S.stats.meteors >= 1, 'fire');
  add('strike', 'Labor Relations', 'Resolve a monkey strike.', () => S.stats.strikes >= 1, 'scroll');
  add('combo50', 'Combo Breaker', 'Reach a 50x combo.', () => S.stats.maxCombo >= 50, 'fire');
  add('combo150', 'C-C-C-COMBO', 'Reach a 150x combo.', () => S.stats.maxCombo >= 150, 'fire');
  add('skill1', 'Skillful', 'Use an active skill.', () => S.stats.skills >= 1, 'bolt');
  add('bot', 'Robot Overlord', 'Build a Tapper Bot.', () => S.auto.bot >= 1, 'gear');
  ['spring', 'summer', 'autumn', 'winter'].forEach(s => add('season_' + s, s[0].toUpperCase() + s.slice(1) + ' Cracker', `Play during ${s}.`, () => S.seen['season_' + s], 'leaf'));
  ['halloween', 'winterfest', 'newyear', 'valentine', 'stpatrick', 'eggfest'].forEach(h => add('hol_' + h, HOLIDAY_NAMES[h], `Celebrate ${HOLIDAY_NAMES[h]} with the monkeys.`, () => S.seen['hol_' + h], 'gift'));
  // tiered counters: [stat getter, icon, id prefix, describe(n), [[n, name], ...]]
  const st = k => () => S.stats[k] || 0;
  const tiers = [
    [st('taps'), 'fist', 'tapx', n => `Tap the egg ${fmt(n)} times.`, [[1e7, 'Ten Million Bonks']]],
    [st('tosses'), 'monkey', 'toss', n => `Toss ${fmt(n)} monkeys across the sky.`, [[5, 'Monkey Juggler'], [50, 'Professional Yeeter'], [250, 'Air Traffic Controller']]],
    [st('pokes'), 'finger', 'poke', n => `Poke ${fmt(n)} monkeys.`, [[10, 'Poke Master'], [200, 'Annoying, Really']]],
    [st('golden'), 'goldm', 'goldx', n => `Catch ${fmt(n)} Golden Monkeys.`, [[200, 'Gold Rush'], [500, 'Fort Knox']]],
    [st('crits'), 'bomb', 'critx', n => `Land ${fmt(n)} critical hits.`, [[1000, 'Critical Mass'], [1e5, 'Crit Happens']]],
    [st('chests'), 'chest', 'chestx', n => `Open ${fmt(n)} treasure chests.`, [[100, 'Chest Hoarder'], [500, 'Pirate King']]],
    [st('meteors'), 'fire', 'meteorx', n => `Survive ${n} meteor showers.`, [[10, 'Meteorologist'], [50, 'Space Rock Collector']]],
    [st('strikes'), 'scroll', 'strikex', n => `Resolve ${n} monkey strikes.`, [[5, 'Union Rep'], [25, 'Labor Secretary']]],
    [st('skills'), 'bolt', 'skillx', n => `Use active skills ${fmt(n)} times.`, [[25, 'Button Masher'], [250, 'Cooldown Connoisseur'], [1000, 'Skill Issue? Never.']]],
    [st('maxCombo'), 'fire', 'combox', n => `Reach a ${n}x combo.`, [[100, 'Combo King'], [200, 'Maximum Overdrive']]],
    [() => Object.keys(S.wMast || {}).length, 'hammer', 'mast', n => `Master ${n} weapon${n > 1 ? 's' : ''}.`, [[1, 'Master of One'], [3, 'Weapon Sensei'], [6, 'Bonk Grandmaster']]],
    [() => Object.values(S.heroes || {}).filter(v => (v.lv || v) > 0).length, 'hero', 'heroc', n => `Recruit ${n} hero${n > 1 ? 'es' : ''}.`, [[1, 'Hero Hire'], [5, 'League of Bonk']]],
    [st('dailies'), 'calendar', 'dailyx', n => `Crack ${n} Daily Egg${n > 1 ? 's' : ''}.`, [[1, 'Daily Grind'], [7, 'Week of Eggs'], [30, 'Egg-a-Day Habit']]],
    [st('deals'), 'market', 'dealx', n => `Buy ${n} Egg Market deal${n > 1 ? 's' : ''}.`, [[1, 'Shady Deal'], [10, 'Regular Customer'], [50, 'Market Mogul']]],
    [st('talks'), 'talk', 'talkx', n => `Chat with the egg ${n} times.`, [[5, 'Egg Therapist'], [25, 'Egg Whisperer, Pro']]],
    [st('rivals'), 'egg', 'rivalx', n => `Meet the rival egg ${n} times.`, [[5, 'Rival Wrangler']]],
    [st('weakHits'), 'target', 'weakx', n => `Hit ${fmt(n)} boss weak spots.`, [[50, 'Weak Spot Sniper'], [1000, 'Surgical Striker']]],
    [st('layersBroken'), 'egg', 'brk', n => `Break ${fmt(n)} layers in total.`, [[100, 'Layer Cake'], [1000, 'Lasagna of Shells'], [10000, 'Infinite Onion']]],
    [() => S.stats.time || 0, 'clock', 'time', n => `Play for ${n / 3600} hour${n > 3600 ? 's' : ''}.`, [[3600, 'Just One More Tap'], [36000, 'Ten Hour Bonk'], [360000, 'Lifer']]],
    [() => S.prestiges || 0, 'yolk', 'prex', n => `Prestige ${n} times.`, [[50, 'Eggternal Return'], [100, 'Groundhog Egg']]],
    [st('awakes'), 'egg', 'awake', n => `Wake the egg up ${n} time${n > 1 ? 's' : ''}.`, [[1, 'It\'s Alive!'], [25, 'Light Sleeper']]],
    [st('eggKOs'), 'fist', 'ko', n => `Break the awakened egg's shield ${n} time${n > 1 ? 's' : ''}.`, [[1, 'K.O.!'], [10, 'Egg Boxer'], [50, 'Undisputed Champ']]],
    [st('dodgeWins'), 'star', 'dodge', n => `Out-dodge the dodgy egg ${n} time${n > 1 ? 's' : ''}.`, [[1, 'Float Like a Butterfly'], [10, 'Sting Like a Bee']]],
    [st('weathers'), 'storm', 'wxn', n => `Live through ${n} weather events.`, [[10, 'Weather Watcher'], [50, 'Storm Chaser']]],
    [st('bolts'), 'bolt', 'bolt', n => `Get the egg struck by lightning ${n} times.`, [[10, 'Lightning Rod'], [100, 'Thor\'s Favorite Egg']]],
    [st('bananas'), 'banana', 'bnn', n => `Catch ${fmt(n)} falling bananas.`, [[25, 'Banana Catcher'], [250, 'Banana Republic'], [1000, 'Potassium Tycoon']]],
    [st('wakeups'), 'zzz', 'wake', n => `Wake up ${n} napping monkey${n > 1 ? 's' : ''}.`, [[1, 'Rise and Shine'], [25, 'Alarm Clock'], [100, 'Drill Sergeant']]],
    [st('convos'), 'talk', 'convo', n => `Overhear ${n} monkey conversation${n > 1 ? 's' : ''}.`, [[1, 'Eavesdropper'], [25, 'Gossip Columnist'], [100, 'Monkey Podcast']]],
    [st('ufos'), 'eye', 'ufo', n => `Tap ${n} passing UFO${n > 1 ? 's' : ''} at night.`, [[1, 'Close Encounter'], [10, 'Abductee']]],
    [st('balloons'), 'gift', 'balloon', n => `Tap ${n} passing hot-air balloon${n > 1 ? 's' : ''}.`, [[1, 'Pop Goes the Balloon']]],
    [st('hi5'), 'monkey', 'hi5', n => `See monkeys high-five ${n} times.`, [[10, 'Up Top!'], [100, 'Team Spirit']]],
  ];
  tiers.forEach(([get, icon, pre, desc, list]) => list.forEach(([n, nm], k) => add(pre + k, nm, desc(n), () => get() >= n, icon)));
  [['storm', 'Thunderstruck', 'storm'], ['bananas', 'Make It Rain', 'banana'], ['heat', 'Feeling Hot Hot Hot', 'fire'], ['blizzard', 'Frozen Solid', 'snowflake'], ['rainbow', 'What Does It Mean?!', 'rainbow'],
    ['hail', 'Hail Yeah', 'snowflake'], ['tornado', 'Not in Kansas', 'tornado'], ['eclipse', 'Total Eclipse of the Egg', 'eclipse'], ['aurora', 'Northern Lights', 'star']]
    .forEach(([id, nm, icon]) => add('wx_' + id, nm, `Experience the ${{ storm: 'Thunderstorm', bananas: 'Banana Rain', heat: 'Heat Wave', blizzard: 'Blizzard', rainbow: 'Double Rainbow', hail: 'Hailstorm', tornado: 'Tornado', eclipse: 'Solar Eclipse', aurora: 'Aurora' }[id]}.`, () => S.seen['wx_' + id], icon));
  // secrets
  const sec = [
    ['banana', 'Potassium Overload', 'Type "banana" anywhere.'], ['konami', 'Cheat Monkey', 'Enter the ancient code. ↑↑↓↓←→←→BA'],
    ['moon', 'Sky Puncher', 'Poke the sun or moon 10 times.'], ['upside', 'Egg-sistential Crisis', 'Bonk the very tip of the egg 15 times.'],
    ['speed', 'Speed Demon', 'Tap 14 times in one second.'], ['patience', 'The Waiting Game', 'Don\'t tap for 5 minutes.'],
    ['whisper', 'Monkey Whisperer', 'Poke 25 monkeys.'], ['yeet', 'Yeet!', 'Toss 25 monkeys.'], ['cannon', 'Monkey Cannon', 'Throw a monkey straight into the egg.'], ['dizzy', 'Dizzy Egg', 'Watch the egg turn 50 full times without opening the menu.'],
    ['night', 'Night Owl', 'Play between midnight and 4am.'], ['cloud', 'Cloud Pusher', 'Poke a cloud 5 times.'],
    ['pacifist', 'Hands Off', 'Break 10 layers in a row without tapping.'], ['hoard', 'Dragon Hoard', 'Hold 1000x your dust/sec unspent (min 1M).'],
    ['hello', 'Egg Whisperer', 'Type "hello egg".'], ['nest', 'Home Sweet Nest', 'Poke the nest 10 times.'],
  ];
  sec.forEach(([id, nm, d]) => add('sec_' + id, nm, d, () => S.secrets[id], 'eye', true));
})();

const LORE = {
  10: 'The Golden Core was a lie. There is more egg. There is always more egg.',
  20: 'Scratched inside the Dragon Scale: "turn back". The monkeys can\'t read. They keep going.',
  30: 'A faint heartbeat. Slow. Patient. Older than the sky.',
  40: 'Kevin claims he heard the egg laugh. Kevin also claims he invented bananas.',
  50: 'Ancient cave drawings show monkeys cracking an egg... while standing on an egg... inside an egg.',
  60: 'The yolk-light grows warmer. The shell remembers every single tap.',
  70: 'Something inside is counting. It\'s up to {taps}. It is not impressed.',
  80: 'The evil monkeys have formed a committee. The cute monkeys have formed a better committee.',
  90: 'A whisper through the cracks: "Who laid me?" Nobody wants to answer that.',
  100: 'Layer 100. The egg congratulates you. Then grows three more layers out of spite.',
  120: 'The monkeys found a tiny door in the shell. It was painted on. Rude.',
  150: 'Deep down, the shell turns to glass. You can almost see... a second egg? Smaller? Watching?',
  200: 'The egg is not an egg. It is a promise. It is also, technically, still an egg.',
  250: 'Your monkeys have started a religion. Their god is a hammer. Their devil is a soft-boil.',
  300: 'You hear a faint "peep". Every monkey stops. Then the peep says "#@$%". It\'s Kevin. False alarm.',
  400: 'The layers are counting DOWN now. Were they always? What happens at zero?',
  500: 'Halfway to... what? The egg hums the theme song of a show that hasn\'t been made yet.',
};
const LORE_GEN = ['The shell here tastes like {x}. Don\'t ask how we know.', 'Fragment: "...and the First Monkey said, let there be BONK..."', 'A fossilized banana. Older than bananas.', 'Strange symbols. A monkey translates: "Not this layer either, lol."', 'The egg shifts in its sleep. The nest creaks. The monkeys pretend not to notice.', 'A crack forms the shape of a smiley face. Coincidence. Probably.'];
const LORE_X = ['nostalgia', 'Tuesday', 'regret', 'blue', 'static', 'thunder', 'old pennies', 'victory'];

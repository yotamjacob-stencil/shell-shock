/* ---------- action buttons: one pixel-art frame per kind of action ----------
   Every button used to be the same flat gold slab. Now each action family has its own colour, a 9-slice
   pixel frame (notched corners, 1px light bevel, 2px shadow) and a small icon, so Buy, Hire, Send,
   Claim, Equip, Prestige and Danger are told apart without reading the label. */
const BTN_KINDS = {
  //        base       light      shadow     text       icon        actions
  buy:      ['#feae34', '#fee761', '#c76b14', '#2a1600', 'coin',     ['buyU', 'buyW', 'buyT', 'buyA', 'buyDeal', 'payStrike']],
  hire:     ['#fee761', '#ffffff', '#c9a227', '#2a1600', 'banana',   ['buyM']],
  recruit:  ['#e43b44', '#f6757a', '#9e1f2c', '#ffffff', 'herocape', ['recruitH']],
  train:    ['#f77622', '#feae34', '#a8461a', '#2a1000', 'levelup',  ['trainH']],
  go:       ['#0099db', '#2ce8f5', '#124e89', '#ffffff', 'flag',     ['sendX']],
  trial:    ['#3e8948', '#63c74d', '#265c42', '#ffffff', 'trophy',   ['startC']],
  claim:    ['#63c74d', '#b6f08a', '#3e8948', '#0e2a12', 'gift',     ['claimX', 'claimDaily']],
  equip:    ['#b55088', '#f6757a', '#68386c', '#ffffff', 'sword',    ['eqW', 'equipCos']],
  prestige: ['#fbf8f0', '#ffffff', '#c0b8a0', '#a22633', 'yolk',     ['prestige']],
  infuse:   ['#feae34', '#fff6b0', '#b86f50', '#3e1a00', 'awaken',   ['infuse']],
  danger:   ['#e43b44', '#ff8a9a', '#8a1a30', '#ffffff', 'bomb',     ['reset', 'quitC']],
  sabotage: ['#f77622', '#feae34', '#8a1a30', '#ffffff', 'megabomb', []],
  system:   ['#5a6988', '#8b9bb4', '#3a4466', '#ffffff', 'tools',    ['save', 'export', 'import', 'cloudCode', 'cloudLoad']],
  speech:   ['#124e89', '#0099db', '#0b2c55', '#ffffff', 'talk',     ['strikeSpeech', 'talk']],
  bananas:  ['#c9a227', '#fee761', '#7a5a14', '#2a1600', 'banana',   ['strikeBanana']],
  sec:      ['#3a4466', '#5a6988', '#262b44', '#e8e4f8', '',         []],
};
// a few actions inside a family get their own glyph so neighbouring buttons never match
const ACT_ICON = { save: 'floppy', export: 'boxout', import: 'boxin', cloudCode: 'cloudkey', cloudLoad: 'clouddown', reset: 'warn', quitC: 'whiteflag', claimX: 'chest', eqW: 'hammer', equipCos: 'brush', ignoreStrike: 'clock' };
// 8x8 pixel frame -> border-image 9-slice (corner pixel cut out, light top-left, 2px shadow bottom-right)
function btnFrameSVG(base, light, shadow, ink = '#181425') {
  const px = []; const P = (x, y, c) => px.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const cx = x === 0 || x === 7, cy = y === 0 || y === 7; if (cx && cy) continue;           // notched corners
    let c = base;
    if (cx || cy || (x === 1 || x === 6) && (y === 1 || y === 6)) c = ink;                    // outline + inner corner pixels
    else if (y >= 5 || x === 6) c = shadow;                                                   // chunky shadow
    else if (y === 1 || x === 1) c = light;                                                   // bevel highlight
    P(x, y, c);
  }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" shape-rendering="crispEdges">${px.join('')}</svg>`)}")`;
}
function styleButtons() {
  if (document.getElementById('btnKinds')) return;
  let css = '';
  const rule = (sel, k) => {
    const [base, light, shadow, text, icon] = BTN_KINDS[k];
    css += `${sel}{border-image:${btnFrameSVG(base, light, shadow)} 3 fill / 6px / 0 stretch;color:${text}}\n`;
    if (withIcon) css += sel.split(',').map(s => s + '::before').join(',') + (icon ? `{display:block;background-image:url(${glyphURL(icon)})}\n` : '{display:none}\n');
  };
  let withIcon = false; rule('.btn', 'buy'); rule('.btn.sec', 'sec'); rule('.btn.red', 'danger'); withIcon = true;
  for (const k in BTN_KINDS) { const acts = BTN_KINDS[k][5]; if (acts.length) rule(acts.map(a => `.btn[data-act="${a}"]`).join(','), k); }
  rule('.btn[data-act="rival"][data-id="sab"]', 'sabotage');
  for (const a in ACT_ICON) css += `.btn[data-act="${a}"]::before{display:block;background-image:url(${glyphURL(ACT_ICON[a])})}\n`;
  const st = document.createElement('style'); st.id = 'btnKinds'; st.textContent = css; document.head.appendChild(st);
}

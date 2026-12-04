/* ============================================================
   UI — bottom dock, full-screen menu (sidebar + paged screens), HUD
   ============================================================ */
// menu is split by what survives a prestige: THIS EGG (lost) / FOREVER (kept) / INFO
const NAV_ALL = { monkeys: ['monkeys', 'Monkeys', 'monkey:0'], upgrades: ['upgrades', 'Upgrades', 'scroll'], auto: ['auto', 'Automation', 'gear', 'auto'],
  weapons: ['weapons', 'Weapons', 'hammer'], heroes: ['heroes', 'Heroes', 'hero', 'heroes'], prestige: ['prestige', 'Prestige', 'yolk'], tree: ['tree', 'Yolk Tree', 'crown'],
  expeditions: ['expeditions', 'Expeditions', 'map', 'expeditions'], relics: ['relics', 'Relics', 'shard', 'relics'], challenges: ['challenges', 'Challenges', 'trophy', 'challenges'],
  daily: ['daily', 'Daily Egg', 'calendar', 'daily'], market: ['market', 'Egg Market', 'market', 'market'], wardrobe: ['wardrobe', 'Wardrobe', 'brush', 'wardrobe'],
  codex: ['codex', 'Codex', 'eye'], wiki: ['wiki', 'Encyclopedia', 'scroll|?'], more: ['more', 'Settings', 'sound'] };
const INFO_TABS = ['codex', 'wiki', 'more'];
// Automation survives once the Bot Blueprint tree node is owned
function lostOnPrestige(id) { return id === 'monkeys' || id === 'upgrades' || (id === 'auto' && !T('t2')); }
function navGroups() {
  // in the order things unlock: start, layer 25, 35, 45, 55, 70, 80, first prestige, 2 and 3 prestiges
  const order = ['monkeys', 'upgrades', 'weapons', 'auto', 'wardrobe', 'expeditions', 'daily', 'relics', 'heroes', 'prestige', 'tree', 'market', 'challenges'];
  return [
    { g: 'THIS EGG', note: 'lost on prestige', cls: 'rs', items: order.filter(lostOnPrestige).map(k => NAV_ALL[k]) },
    { g: 'FOREVER', note: 'kept on prestige', cls: 'kp', items: order.filter(k => !lostOnPrestige(k)).map(k => NAV_ALL[k]) },
    { g: 'INFO', items: INFO_TABS.map(k => NAV_ALL[k]) },
  ];
}
const NAV_ITEMS = Object.values(NAV_ALL);
const NAV_SHORT = { auto: 'Automate', expeditions: 'Trips', challenges: 'Trials', daily: 'Daily', market: 'Market', prestige: 'Prestige', tree: 'Yolk Tree', wiki: 'Wiki', more: 'Settings', wardrobe: 'Wardrobe' };
let lastSig = '', selNode = 'root', COSTS = {}, PAGE = {}, SUB = { codex: 'ach', more: 'settings', upgrades: 'buy', prestige: 'egg' };
const NEWTAB = new Set();
const curTab = () => S.menuTab && NAV_ITEMS.some(n => n[0] === S.menuTab) ? S.menuTab : 'monkeys';
const menuOpen = () => document.body.classList.contains('menu-open');
function markDirty(force) { panelT = 0; if (force) lastSig = ''; }
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const img = (name, cls = '', st = '') => `<img class="${cls}" src="${glyphURL(name)}" style="${st}">`;
const navLocked = id => { const n = NAV_ITEMS.find(n => n[0] === id); return n && n[3] && !featureOn(n[3]); };

/* ---------- menu open / close ---------- */
function fitNav() { const nv = $('#mNav'); if (!nv) return; nv.classList.remove('compact'); if (nv.scrollHeight > nv.clientHeight + 1) nv.classList.add('compact'); }
function openMenu(tab) { if (tab) S.menuTab = tab; document.body.classList.add('menu-open'); $('#menuLbl').textContent = 'CLOSE'; NEWTAB.delete(curTab()); buildNav(); markDirty(true); updatePanel(); hideTip && hideTip();  fitNav(); }
function closeMenu() { document.body.classList.remove('menu-open'); $('#menuLbl').textContent = 'MENU'; }
function toggleMenu() { menuOpen() ? closeMenu() : openMenu(); }
function setTab(id) { S.menuTab = id; NEWTAB.delete(id); buildNav(); $('#mBody').scrollTop = 0; markDirty(true); updatePanel(); }
function notifyTab(id) { if (menuOpen() && curTab() === id) return; NEWTAB.add(id); refreshDots(); }

/* ---------- golden dots: something to buy / claim / see ---------- */
// each menu's dot mirrors exactly what that screen lets you buy / claim right now
function hireableTypes() { let n = 0; for (let i = 0; i < MONKEYS.length; i++) if (monkeyKnown(i) && !monkeyGated(i)) n++; return n; }
function buyable() {
  const b = new Set();
  // Monkeys: only when a new monkey type has become hireable and you haven't looked yet
  if (hireableTypes() > (S.mSeen || 0)) b.add('monkeys');
  if (upgradeAvailable().some(u => S.dust >= upgCost(u))) b.add('upgrades');
  const nx = WEAPONS.findIndex(w => !S.weapons[w.id]);
  if (nx >= 0 && S.dust >= weaponCost(nx)) b.add('weapons');
  if (featureOn('auto') && AUTOS.some(a => autoUnlocked(a.id) && !autoMaxed(a.id) && S.dust >= autoCost(a.id))) b.add('auto');
  if (featureOn('expeditions') && (!S.exp || expLeft() <= 0)) b.add('expeditions');
  if (yolkGain() > 0 && yolkGain() >= Math.max(1, S.prestigeLevel * .25)) b.add('prestige');
  if (featureOn('infusion') && S.yolks >= infuseCost(S.infuse || 0)) b.add('prestige');
  if (TREE.some(n => treeAvail(n) && S.yolks >= n.cost)) b.add('tree');
  if (featureOn('heroes') && (HEROES.some(h => heroUnlocked(h) && !heroLv(h.id) && S.dust >= heroPrice(h)) || (!S.training && HEROES.some(h => heroLv(h.id) && heroLv(h.id) < BAL.heroMax && S.dust >= heroTrainCost(heroLv(h.id)))))) b.add('heroes');
  if (dailyReady()) b.add('daily');
  if (featureOn('market') && S.market.stock.some(it => !it.sold && dealUsable(it) && canPay(dealPrice(it)))) b.add('market');
  return b;
}
/* ---------- "you can buy this!" notifications that jump to the item ---------- */
let GOTO = null, annT = 0;
function goTo(tab, key, sub) {
  if (tab === 'upgrades') SUB.upgrades = 'buy';
  if (sub) { if (tab === 'wiki') wikiSec = sub; else SUB[tab] = sub; }
  if (tab === 'tree' && key) { selNode = key; key = ''; }
  GOTO = { tab, key }; openMenu(tab);
}
function announceBuyables() {
  if (menuOpen() || GAME.t < 20 || (annT && GAME.t - annT < 12)) return;
  // "ready!" pop-ups are remembered in the save (cleared on prestige), so reloads and app updates don't repeat them
  const said = S.ann || (S.ann = {}), say = (key, html, icon, tab, k) => { if (said[key]) return false; said[key] = 1; annT = GAME.t; toast(html, icon, '', { tab, key: k }); return true; };
  for (let i = 0; i < MONKEYS.length; i++) if (S.monkeys[i] === 0 && !S.hall[i] && monkeyKnown(i) && !monkeyGated(i) && !monkeyBlocked(i) && S.dust >= monkeyCost(i)) { if (say('m' + i, `<b>Ready to hire!</b>${MONKEYS[i].name}`, 'monkey:' + i, 'monkeys', 'm' + i)) return; }
  const nx = WEAPONS.findIndex(w => !S.weapons[w.id]);
  if (nx >= 0 && S.dust >= weaponCost(nx) && say('w' + nx, `<b>New weapon affordable!</b>${WEAPONS[nx].name}`, 'weapon:' + nx, 'weapons', 'w' + nx)) return;
  for (const h of HEROES) if (heroUnlocked(h) && !heroLv(h.id) && S.dust >= heroPrice(h)) { if (say('h' + h.id, `<b>Hero ready to recruit!</b>${h.name}`, 'hero:' + h.id, 'heroes', 'h' + h.id)) return; }
  for (const a of AUTOS) if (autoUnlocked(a.id) && !S.auto[a.id] && S.dust >= autoCost(a.id)) { if (say('a' + a.id, `<b>Automation affordable!</b>${a.name}`, a.icon, 'auto', 'a' + a.id)) return; }
  for (const u of upgradeAvailable()) if (S.dust >= upgCost(u)) { if (say('u' + u.id, `<b>Upgrade ready!</b>${u.name}`, u.icon + (u.badge ? '|' + u.badge : ''), 'upgrades', 'u' + u.id)) return; }
  for (const n of TREE) if (treeAvail(n) && S.yolks >= n.cost) { if (say('t' + n.id, `<b>Yolk Tree node affordable!</b>${n.name}`, n.icon === 'monkey' ? 'monkey:0' : n.icon, 'tree', n.id)) return; }
}
function refreshDots() {
  if (menuOpen() && curTab() === 'monkeys') S.mSeen = hireableTypes();
  announceBuyables();
  const b = buyable(); NEWTAB.forEach(t => b.add(t));
  document.querySelectorAll('.nitem').forEach(el => el.classList.toggle('buy', b.has(el.dataset.id) && !navLocked(el.dataset.id)));
  $('#menuBtn').classList.toggle('notify', [...b].some(t => !navLocked(t)));
}
function buildNav() {
  $('#mNav').innerHTML = navGroups().map(g => `<div class="ngrp ${g.cls || ''}">${g.g}${g.note ? `<small>${g.note}</small>` : ''}</div>` + g.items.map(([id, name, icon, feat]) => {
    const locked = feat && !featureOn(feat);
    return `<div class="nitem${id === curTab() ? ' on' : ''}${locked ? ' lock' : ''}${lostOnPrestige(id) && !locked ? ' rs' : ''}" data-act="tab" data-id="${id}" data-tip="tl" data-tl="${esc(locked ? '??? — unlocks when you ' + reqText(FEATURES[feat].unlock) : name)}">${img(locked ? 'qmark' : icon)}<div><span class="nl">${locked ? '???' : name}</span><span class="ns">${locked ? '???' : NAV_SHORT[id] || name}</span>${locked ? `<small>${reqText(FEATURES[feat].unlock)}</small>` : ''}</div><span class="dot"></span></div>`;
  }).join('')).join('') + `<div class="nlegend"><i></i><span>= lost on prestige<em>the rest is kept</em></span></div>`;
  fitNav();
  refreshDots();
}

function buildUI() {
  $('#dustIcon').src = glyphURL('gem'); $('#mDustIcon').src = glyphURL('gem'); $('#menuIcon').src = glyphURL('monkey:0');
  buildNav();
  document.addEventListener('click', onAct);
  document.addEventListener('change', e => { const el = e.target; if (el.dataset && el.dataset.set) setSetting(el.dataset.set, el.value); });
  window.addEventListener('resize', () => { markDirty(true); fitNav(); });
  buildSkillBar(); markDirty(true); updateHUD();
}
function onAct(e) {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const a = el.dataset.act, i = +el.dataset.i, id = el.dataset.id;
  SFX.init();
  switch (a) {
    case 'menu': toggleMenu(); break;
    case 'wpn': openMenu('weapons'); setTab('weapons'); break;
    case 'tab': setTab(id); break;
    case 'tsel': selectTile(i); SFX.tone(520, .03, 'square', .02); break;
    case 'sub': SUB[curTab()] = id; PAGE[pageKey()] = 0; markDirty(true); break;
    case 'amt': S.buyAmt = id === 'max' ? 'max' : +id; markDirty(true); break;
    case 'buyM': if (!buyMonkey(i, S.buyAmt)) nope(el); break;
    case 'buyU': if (!buyUpgrade(id)) nope(el); break;
    case 'buyA': if (!buyAuto(id)) nope(el); markDirty(true); break;
    case 'togA': e.stopPropagation(); toggleAuto(id); markDirty(true); break;
    case 'buyW': if (!buyWeapon(i)) nope(el); markDirty(true); break;
    case 'lvlW': if (!levelWeapon(i)) nope(el); break;
    case 'eqW': equipWeapon(i); markDirty(true); break;
    case 'selT': selNode = id; markDirty(true); break;
    case 'buyT': if (!buyTree(id)) nope(el); else if (id === 't2') buildNav(); markDirty(true); break;
    case 'infuse': if (!buyInfuse()) nope(el); markDirty(true); break;
    case 'prestige': confirmPrestige(); break;
    case 'sendX': if (!sendExp(id)) nope(el); break;
    case 'claimX': if (!claimExp()) nope(el); break;
    case 'startC': confirmChallenge(id); break;
    case 'quitC': showModal('Abandon challenge?', '<p>Normal rules come back for this egg. You can retry the challenge later.</p>', [['Abandon', abandonChallenge, 'red'], ['Keep going', null, 'sec']]); break;
    case 'skill': if (!useSkill(id)) nope(el); break;
    case 'set': setSetting(id, !S.settings[id]); break;
    case 'export': showModal('Export save', `<p>Copy this code somewhere safe:</p><textarea readonly onclick="this.select()">${exportSave()}</textarea>`, [['Done', null]]); break;
    case 'import': showModal('Import save', `<p>Paste a save code:</p><textarea id="impTxt"></textarea>`, [['Import', () => { try { importSave($('#impTxt').value); toast('<b>Save imported!</b>Welcome back.', 'scroll'); } catch (err) { toast('<b>Import failed</b>That code looks scrambled.', 'bomb'); } }], ['Cancel', null, 'sec']]); break;
    case 'cloudCode': if (window.CLOUD) CLOUD.showCode(); break;
    case 'cloudLoad': if (window.CLOUD) CLOUD.askLoad(); break;
    case 'reset': showModal('Hard reset?', '<p>This wipes <b>everything</b>: yolks, relics, achievements, secrets. Kevin will forget you.</p>', [['Wipe it', () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } if (window.CLOUD) CLOUD.forget(); S = freshState(); S.intro = true; afterLoad(); save(); buildNav(); }, 'red'], ['Cancel', null, 'sec']]); break;
    case 'payStrike': { const c = +el.dataset.cost; if (S.dust >= c) { S.dust -= c; endStrike(true); } else nope(el); break; }
    case 'ignoreStrike': hideEventBar(); break;
    case 'save': save(); toast('<b>Saved!</b>Your egg is safe. For now.', 'scroll'); break;
    case 'goto': el.remove(); goTo(el.dataset.tab, el.dataset.key, el.dataset.sub); break;
    case 'wiki': wikiSec = id; PAGE[pageKey()] = 0; markDirty(true); break;
    case 'achcat': SUB.achcat = id; markDirty(true); break;
    default: if (typeof ACTS2 !== 'undefined' && ACTS2[a]) { ACTS2[a](el, id, i); markDirty(true); }
  }
}
function nope(el) { if (!el || !el.animate) return; el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 180 }); SFX.tone(140, .1, 'square', .04); }
function setSetting(k, v) {
  S.settings[k] = v;
  if (k === 'holiday' || k === 'season') { buildSprites(); buildGoldSprite(); setupEggLayer(S.layer); AMBIENT.length = 0; recalc(); }
  if (k === 'quality') rebuildSwarm(false);
  markDirty(true); save();
}
function confirmPrestige() {
  const g = yolkGain();
  if (g <= 0) { toast(`<b>Not yet...</b>Next Yolk at ${fmt(nextYolkAt())} total dust.`, 'yolk'); return; }
  showModal('Lay a new egg?', `<p>Your egg, monkeys, upgrades and dust will be <b>reset</b>. Weapons and their levels are kept.</p><p>You gain <b style="color:var(--gold)">+${g} Yolk${g > 1 ? 's' : ''}</b>. Every Yolk ever earned gives +1% to everything, forever.</p><p style="color:var(--dim)">Kept: Yolks, Yolk Tree, Infusions, weapons, heroes, relics, completed challenges, achievements, secrets and lore.</p>`, [['Crack on!', prestigeNow], ['Not yet', null, 'sec']]);
}
function confirmChallenge(id) {
  const C = CHALLENGES.find(c => c.id === id), g = yolkGain();
  showModal(`Start "${C.name}"?`, `<p><b style="color:var(--gold)">Rule:</b> ${C.desc}</p><p><b style="color:var(--gold)">Goal:</b> reach layer ${C.goal}${C.time ? ` within ${fmtTime(C.time)}` : ''}.</p><p><b style="color:var(--gold)">Reward:</b> ${C.reward}.</p><p style="color:var(--dim)">Starting lays a new egg (like a prestige${g ? `, and you'll collect your ${g} Yolk${g > 1 ? 's' : ''}` : ', with no Yolks this time'}).</p>`, [['Start challenge', () => startChallenge(id)], ['Not now', null, 'sec']]);
}

/* ---------- cost blocks with progress bars & time-to-afford ---------- */
function incomeNow() { return Math.max(GAME.income || 0, D.dustPS || 0); }
function etaText(cost) { if (S.dust >= cost) return 'ready!'; const r = incomeNow(), s = r > 0 ? (cost - S.dust) / r : Infinity; return s < 30 * 86400 ? '~' + fmtTime(s) : ''; }
function costBlock(key, fn) { COSTS[key] = fn; return `<div class="cost" id="cb_${key}">${img('gem')}<span class="v"></span><span class="eta"></span></div><div class="prog" id="cp_${key}"><i></i></div>`; }
function updateCostsIn(root) { root.querySelectorAll('.cost[id^="cb_"]').forEach(el => updateCost(el.id.slice(3), el, root)); }
function updateCosts() { for (const k in COSTS) { const el = document.getElementById('cb_' + k); if (el) updateCost(k, el, document); } }
function updateCost(k, el, root) {
  {
    if (!COSTS[k]) return; const c = COSTS[k](), ok = S.dust >= c;
    el.querySelector('.v').textContent = fmt(c); el.querySelector('.eta').textContent = etaText(c); el.classList.toggle('no', !ok);
    const p = document.getElementById('cp_' + k); p.firstChild.style.width = Math.min(100, S.dust / c * 100).toFixed(1) + '%'; p.classList.toggle('full', ok);
    if (!COSTS[k]) return;
    root.querySelectorAll(`[data-ck="${k}"]`).forEach(b => b.disabled = !ok || b.dataset.block === '1');
  }
}

/* ---------- screen framework: title + head + paged grid (no scrolling) ---------- */
const pageKey = () => curTab() + (curTab() === 'wiki' ? ':' + wikiSec : '') + (SUB[curTab()] ? ':' + SUB[curTab()] : '');
const chipNav = (opts, cur, act = 'sub', cls = '') => `<div class="chipnav ${cls}">${opts.map(([id, n, ic]) => `<span data-act="${act}" data-id="${id}" class="${cur === id ? 'on' : ''}" data-tip="tl" data-tl="${esc(String(n).replace(/<[^>]+>/g, ''))}">${ic ? img(ic) : ''}<em>${n}</em></span>`).join('')}</div>`;
function teaser(feat) { const F = FEATURES[feat]; return { free: true, html: lockedTeaser(F.unlock) }; }
function lockedTeaser(unlock) { return `<div class="teaser">${img('qmark')}<h2>???</h2><div class="req">Unlocks when you ${reqText(unlock)}.</div></div>`; }
/* Obelisk-style screens: every item of a screen is a small icon tile (all visible at once, sized to fit),
   and the selected item's full card shows in a details panel. No paging, no scrolling. */
const SEL = {}, BUY_SEL = '[data-act=buyM],[data-act=buyU],[data-act=buyW],[data-act=buyA],[data-act=recruitH],[data-act=trainH],[data-act=buyDeal],[data-act=sendX],[data-act=claimX],[data-act=claimDaily]';
let TILES = null; // { cards: [el], wraps: [el], sel }
function renderScreen(spec) {
  const tab = curTab(), ptag = INFO_TABS.includes(tab) || !spec.title ? '' : lostOnPrestige(tab) ? `<span class="ptag rs">LOST ON PRESTIGE</span>` : `<span class="ptag kp">KEPT ON PRESTIGE</span>`;
  const title = `<div class="stitle"><div><h2>${spec.title}${ptag}</h2>${spec.sub ? `<small>${spec.sub}</small>` : ''}</div><div class="sright">${spec.right || ''}</div></div>`;
  TILES = null;
  if (spec.free) { $('#mInner').innerHTML = `<div class="scr free">${spec.title ? title : ''}${spec.html}</div>`; GOTO = null; fitTree(); return; }
  const items = (spec.intro ? [C(spec.introIcon || 'scroll|?', spec.introTitle || 'About this', `<div class="ds wiki">${spec.intro}</div>`, '', 'intro')] : []).concat(spec.items || []);
  $('#mInner').innerHTML = `<div class="scr tiles">${title}${spec.head ? `<div class="shead">${spec.head}</div>` : ''}<div class="split"><div class="tgrid" id="tgrid"></div><div class="detail" id="detail"></div></div><div class="cstore" id="cstore"></div></div>`;
  if (!items.length) { $('#tgrid').innerHTML = `<div class="note">${spec.empty || 'Nothing here yet.'}</div>`; $('#detail').style.display = 'none'; GOTO = null; return; }
  const store = $('#cstore'); store.innerHTML = items.map(h => `<div class="cw">${h}</div>`).join('');
  const wraps = [...store.children], cards = wraps.map(w => w.firstElementChild);
  $('#tgrid').innerHTML = cards.map((c, k) => {
    const ic = c.querySelector('img.ic'), nm = (c.querySelector('.nm') || {}).textContent || '';
    const cls = (c.classList.contains('locked') ? ' lk' : '') + (c.classList.contains('dim') ? ' dim' : '') + (c.classList.contains('training') ? ' tr' : '') + (c.classList.contains('equip') ? ' eq' : '') + (c.classList.contains('intro') ? ' in' : '');
    return `<div class="tile${cls}" data-act="tsel" data-i="${k}" data-tip="tl" data-tl="${esc(nm.trim())}">${ic ? `<img src="${ic.src}">` : ''}<b></b><span class="dot"></span></div>`;
  }).join('');
  TILES = { cards, wraps, sel: -1 };
  const pk = pageKey(); let sel = SEL[pk];
  if (GOTO && GOTO.tab === curTab() && GOTO.key) { const k = cards.findIndex(c => c.querySelector('#cb_' + CSS.escape(GOTO.key)) || c.classList.contains('k_' + GOTO.key)); if (k >= 0) sel = k; }
  if (sel === undefined || sel >= cards.length) { sel = cards.findIndex(c => !c.classList.contains('intro') && canBuyCard(c)); if (sel < 0) sel = spec.intro ? 0 : Math.max(0, cards.findIndex(c => !c.classList.contains('locked'))); }
  try { PANELS[curTab()].update(); } catch (e) { } updateCosts();
  sizeDetail(); selectTile(sel, !!(GOTO && GOTO.key)); GOTO = null;
  fitTiles(); updateTiles();
}
function canBuyCard(c) { updateCostsIn(c); return [...c.querySelectorAll(BUY_SEL)].some(b => !b.disabled); }
function selectTile(k, flash) {
  const T = TILES; if (!T || !T.cards[k]) return;
  if (T.sel >= 0 && T.cards[T.sel]) T.wraps[T.sel].appendChild(T.cards[T.sel]);
  T.sel = k; SEL[pageKey()] = k;
  const d = $('#detail'); d.innerHTML = ''; d.appendChild(T.cards[k]);
  document.querySelectorAll('#tgrid .tile').forEach((t, j) => t.classList.toggle('sel', j === k));
  if (flash) { T.cards[k].classList.add('flash'); const t = document.querySelectorAll('#tgrid .tile')[k]; if (t) t.classList.add('flash'); }
}
// phones: the details panel is as tall as the tallest item needs, so it never changes size or overflows
function sizeDetail() {
  const d = $('#detail'), T = TILES; if (!d || !T) return;
  if (innerWidth >= 700) { d.style.height = ''; return; }
  d.style.height = 'auto'; let mx = 0;
  T.cards.forEach((c, k) => { d.appendChild(c); mx = Math.max(mx, c.offsetHeight); T.wraps[k].appendChild(c); });
  // remember the tallest panel per screen and window size, so the tile area (and tile size) stays put as lists change
  const key = pageKey() + '@' + innerWidth + 'x' + innerHeight;
  try { const m = JSON.parse(localStorage.getItem('shellshock_detailH') || '{}'); if ((m[key] || 0) > mx) mx = m[key]; else if (mx > (m[key] || 0)) { m[key] = mx; localStorage.setItem('shellshock_detailH', JSON.stringify(m)); } } catch (e) { }
  d.style.height = mx + 'px';
}
// the Yolk Tree's info panel for one node (also used to measure the tallest one, so the tree never resizes)
function treeSideHTML(id) {
  const n = TREE.find(t => t.id === id), own = S.tree[n.id], av = treeAvail(n);
  const hid = !own && !av; let side = hid ? `<div class="card locked" style="height:auto;align-items:flex-start">${img('qmark', 'ic')}<div class="info"><div class="nm">???</div><div class="req">Buy the node above it first.</div></div></div>` : `<div class="card" style="height:auto;align-items:flex-start">${img(n.icon === 'monkey' ? 'monkey:0' : n.icon, 'ic')}<div class="info"><div class="nm">${n.name}</div><div class="ds">${n.desc}</div><div class="ds" style="color:var(--gold)">${own ? 'OWNED' : `Cost: ${n.cost} Yolk${n.cost > 1 ? 's' : ''}${av ? '' : ' · unlock the node above it first'}`}</div>${own ? '' : `<div style="margin-top:8px"><button class="btn" data-act="buyT" data-id="${n.id}" ${av && S.yolks >= n.cost ? '' : 'disabled'}>Buy</button></div>`}</div></div>
        <div class="yolkbar" style="padding:9px 12px"><div class="big" style="font-size:14px">${img('yolk')} ${fmt(S.yolks)}</div><div style="font-size:17px;color:var(--dim)">yolks to spend</div></div>
        <div class="note mhide">Four branches: <b style="color:var(--gold)">Fists</b> (tapping), <b style="color:var(--gold)">Swarm</b> (monkeys), <b style="color:var(--gold)">Fortune</b> (gold & dust), <b style="color:var(--gold)">Time</b> (idle & automation). Hover or tap a node to inspect it.</div>`;
  return side;
}
// yolk tree: node size follows the space between rows/columns so nodes never touch
function fitTree() {
  const t = $('#tree'); if (!t) return;
  // phones stack the info panel under the tree: give it the height of the tallest node's info, so the tree keeps one size
  const side = document.querySelector('.treeside');
  if (side && getComputedStyle(side.parentElement).flexDirection === 'column') {
    const cur = side.innerHTML; side.style.height = 'auto'; const own = side.offsetHeight; let mx = own;
    for (const n of TREE) { side.innerHTML = treeSideHTML(n.id); mx = Math.max(mx, side.offsetHeight); }
    side.innerHTML = cur;
    // never squeeze the tree below its minimum (tiny phones): then only the longest descriptions make it shrink
    const wrap = side.parentElement, room = wrap.clientHeight - (parseFloat(getComputedStyle(t).minHeight) || 150) - (parseFloat(getComputedStyle(wrap).rowGap) || 8);
    side.style.height = Math.max(own, Math.min(mx, room)) + 'px';
  } else if (side) side.style.height = '';
  const s = Math.max(26, Math.min(64, t.clientHeight * .17 * .74, t.clientWidth * .25 * .62));
  t.style.setProperty('--ns', Math.floor(s) + 'px'); t.classList.toggle('small', s < 42);
}
// largest tile size so that every tile fits in the grid area
function fitTiles() {
  const g = $('#tgrid'); if (!g || !TILES) return;
  // size tiles for a fixed number of slots on screens whose lists grow and shrink, so tiles don't keep changing size
  const n = Math.max(TILES.cards.length, { upgrades: 24, monkeys: MONKEYS.length }[curTab()] || 0), W = g.clientWidth - 8, H = g.clientHeight - 8, gap = innerWidth < 700 ? 5 : 7, max = innerWidth < 700 ? 74 : 96;
  let s = max;
  const fits = s => { const cols = Math.max(1, Math.floor((W + gap) / (s + gap))), rows = Math.ceil(n / cols); return rows * (s + gap) - gap <= H; };
  for (; s > 22; s--) if (fits(s)) break;
  // very short screens: squeeze the status strip above the tiles (first its details, then all of it if it has no buttons)
  const scr = g.closest('.scr'), sh = scr && scr.querySelector('.shead');
  if (!fits(Math.max(s, 30)) && sh && !scr.classList.contains('tight2')) { scr.classList.add(scr.classList.contains('tight') ? 'tight2' : 'tight'); if (scr.classList.contains('tight2') && sh.querySelector('button, .chipnav')) { scr.classList.remove('tight2'); s = max; for (; s > 22; s--) if (fits(s)) break; } else return fitTiles(); }
  g.style.setProperty('--ts', s + 'px'); g.style.setProperty('--tg', gap + 'px'); g.classList.toggle('tiny', s < 46);
}
function updateTiles() {
  if (!TILES) return; const tiles = document.querySelectorAll('#tgrid .tile');
  TILES.cards.forEach((c, k) => {
    const t = tiles[k]; if (!t) return;
    const bd = c.dataset.badge || ((c.querySelector('.cnt') || {}).textContent || ''), b = t.firstElementChild && t.querySelector('b');
    if (b && b.textContent !== bd) b.textContent = bd;
    t.classList.toggle('can', canBuyCard(c));
  });
}
const C = (icon, name, body, btns = '', cls = '', cnt = '', badge = '') => `<div class="card ${cls}"${badge !== '' ? ` data-badge="${badge}"` : ''}>${icon ? img(icon, 'ic') : ''}<div class="info"><div class="nm">${name}</div>${body}</div>${btns ? `<div class="btns">${btns}</div>` : ''}${cnt}</div>`;
// anything locked shows only a question mark and how to unlock it — no name, picture or details
const lockedCard = (icon, name, req) => C('qmark', '???', `<div class="req">${req}</div>`, '', 'locked');

// achievements are grouped so each Codex page fits on one screen
const ACH_CATS = [['layers', 'LAYERS'], ['growth', 'GROWTH'], ['tap', 'TAPS'], ['monkeys', 'MONKEYS'], ['luck', 'LUCK'], ['fights', 'FIGHTS'], ['world', 'WORLD']];
function achCat(id) {
  if (/^(lay|dust)\d/.test(id)) return 'layers';
  if (/^(tap|crit|combo|skill|weakx)/.test(id)) return 'tap';
  if (/^(mon\d|toss|poke|wake|convo|hi5|strike)/.test(id)) return 'monkeys';
  if (/^(gold|chest|ufo|balloon|dailyx|dealx|bnn)/.test(id)) return 'luck';
  if (/^(awake|ko\d|dodge|talkx|rivalx|meteor|bolt)/.test(id)) return 'fights';
  if (/^(season_|hol_|wx)/.test(id)) return 'world';
  return 'growth';
}
/* ---------- screens ---------- */
const amtFor = i => monkeyCap(i, S.buyAmt === 'max' ? Math.max(1, maxAfford(i)) : S.buyAmt);
function visibleMonkeys() { let n = 1; for (let i = 0; i < MONKEYS.length; i++) if (monkeyKnown(i) || S.monkeys[i] > 0) n = i + 1; return Math.min(MONKEYS.length, n + 1); }
const PANELS = {
  monkeys: {
    sig() { return S.buyAmt + '|' + visibleMonkeys() + '|' + MONKEYS.map((_, i) => (monkeyGated(i) ? 1 : 0) + (monkeyBlocked(i) ? 2 : 0)).join(''); },
    screen() {
      const items = [];
      for (let i = 0; i < visibleMonkeys(); i++) {
        const M = MONKEYS[i], known = monkeyKnown(i), gated = monkeyGated(i), blk = monkeyBlocked(i);
        if (gated) { items.push(lockedCard('monkey:' + i, '???', `Reach layer ${M.unlockLayer}`)); continue; }
        if (!known) { const P = MONKEYS[i - 1]; items.push(C('qmark', '???', `<div class="ds">To discover it:</div><div class="ds" id="gq1"></div><div class="prog"><i id="gp1"></i></div><div class="ds" id="gq2"></div><div class="prog"><i id="gp2"></i></div>`, '', 'locked gen')); continue; }
        items.push(C('monkey:' + i, `${M.name}<span class="tag" style="color:${M.align === 'evil' ? 'var(--bad)' : 'var(--pink)'}">${M.align === 'evil' ? '★ evil' : '♥ cute'}</span>`,
          `<div class="ds clamp" id="md${i}"></div>${blk ? `<div class="req">${blk}</div>` : costBlock('m' + i, () => monkeyCost(i, Math.max(1, amtFor(i))))}`,
          blk ? '' : `<button class="btn" data-act="buyM" data-i="${i}" data-ck="m${i}" id="mb${i}">Hire</button>`, '', `<div class="cnt" id="mn${i}">0</div>`));
      }
      return { title: 'FLYING MONKEYS', sub: `<span id="swarmNote"></span>`, right: `<span class="amt">${[1, 10, 100, 'max'].map(a => `<span data-act="amt" data-id="${a}" class="${S.buyAmt === a ? 'on' : ''}">${a === 'max' ? 'MAX' : 'x' + a}</span>`).join('')}</span>`, items };
    },
    update() {
      for (let i = 0; i < MONKEYS.length; i++) {
        const n = $('#mn' + i); if (!n) continue; n.textContent = S.monkeys[i];
        const d = $('#md' + i); if (d) d.textContent = `Each ${fmt(D.typeDps[i], true)} dmg/s · all ${fmt(D.typeDps[i] * S.monkeys[i], true)} dmg/s`;
        const b = $('#mb' + i); if (b) { const a = amtFor(i); b.textContent = a > 1 ? `Hire x${a}` : 'Hire'; }
      }
      const el = $('#swarmNote'); if (el) el.textContent = `${totalMonkeys()} monkeys · ${fmt(D.dpsNoBuff, true)} damage per second`;
      const g = MONKEYS.findIndex((_, i) => i > 0 && !monkeyKnown(i)), q1 = $('#gq1');
      if (g > 0 && q1) { const P = MONKEYS[g - 1], [a, b] = genProgress(g); q1.innerHTML = `Own <b style="color:var(--gold)">${genOwnNeed(g)}</b> ${P.name}s: ${Math.min(S.monkeys[g - 1], genOwnNeed(g))}/${genOwnNeed(g)}`; $('#gp1').style.width = (a * 100).toFixed(1) + '%'; $('#gq2').innerHTML = `${P.name}s deal <b style="color:var(--gold)">${fmt(genDmgNeed(g))}</b> damage: ${fmt(Math.min(S.mDmg[g - 1], genDmgNeed(g)))}`; $('#gp2').style.width = (b * 100).toFixed(1) + '%'; }
    },
  },
  upgrades: {
    sig() { return SUB.upgrades + '|' + upgradeAvailable().map(u => u.id).join(',') + '|' + Object.keys(S.ups).length; },
    screen() {
      const av = upgradeAvailable(), owned = UPGRADES.filter(u => S.ups[u.id]), up = upgradeUpcoming(9), mode = SUB.upgrades, items = [];
      const ic = u => u.icon + (u.badge ? '|' + u.badge : '');
      if (mode === 'buy') av.forEach(u => items.push(C(ic(u), u.name, `<div class="ds clamp">${u.desc}</div>${costBlock('u' + u.id, () => upgCost(u))}`, `<button class="btn" data-act="buyU" data-id="${u.id}" data-ck="u${u.id}">Buy</button>`)));
      if (mode === 'soon') up.forEach(u => items.push(lockedCard(ic(u), u.name, u.req, u.desc)));
      if (mode === 'owned') owned.forEach(u => items.push(C(ic(u), u.name, `<div class="ds clamp">${u.desc}</div><div class="ds" style="color:var(--good)">Owned</div>`, '', '', '', '✓')));
      const monk = S.challenge && S.challenge.id === 'monk';
      return { title: 'UPGRADES', sub: `${owned.length} of ${UPGRADES.length} owned · one-time buys, reset when you prestige`, right: chipNav([['buy', `AVAILABLE (${av.length})`], ['soon', 'COMING UP'], ['owned', `OWNED (${owned.length})`]], mode), items, empty: monk ? 'Monk Mode challenge: upgrades are disabled for this egg.' : mode === 'buy' ? 'Nothing to buy right now. Check COMING UP to see what unlocks next.' : 'Nothing here yet.' };
    },
    update() { },
  },
  weapons: {
    sig() { return Object.keys(S.weapons).join(',') + '|' + S.equip + '|' + WEAPONS.map((w, i) => weaponLevel(i)).join('.') + '|' + Object.keys(S.wMast || {}).length; },
    screen() {
      const nx = WEAPONS.findIndex(w => !S.weapons[w.id]), items = [];
      WEAPONS.forEach((W, i) => {
        const own = S.weapons[W.id];
        if (!own && i !== nx) { items.push(lockedCard('weapon:' + i, '???', `Buy the ${WEAPONS[nx].name} first`)); return; }
        if (!own) { items.push(C('weapon:' + i, W.name, `<div class="ds">${W.desc}</div><div class="ds">Power <span style="color:var(--gold)">+${fmt(W.power)}</span> at level 1, x${BAL.wLvlMul} every level after.</div>${costBlock('w' + i, () => weaponCost(i))}`, `<button class="btn" data-act="buyW" data-i="${i}" data-ck="w${i}">Buy</button>`)); return; }
        const L = weaponLevel(i), eq = S.equip === i, M = W_MASTERY[W.id], done = weaponMastered(i);
        items.push(C('weapon:' + i, W.name + (eq ? ' <span class="tag" style="color:var(--good)">EQUIPPED</span>' : ''), `<div class="ds">${W.desc}</div><div class="ds">Level <span style="color:var(--gold)">${L} / ${wMax(i)}</span> · power <span style="color:var(--gold)" id="wp${i}"></span></div><div class="ds" id="wx${i}"></div><div class="prog xp"><i id="wxb${i}"></i></div><div class="ds" style="color:${done ? 'var(--gold)' : 'var(--dim)'}">${done ? '★ MASTERED' : `Mastery at level ${wMax(i)}`}: <b style="color:${done ? 'var(--gold)' : 'var(--pink)'}">${M.name}</b> — ${M.desc}</div><div class="ds" style="color:var(--dim);font-size:.85em">ⓘ Mastery bonuses always apply, even when the weapon isn't equipped.</div>`,
          eq ? '' : `<button class="btn sec" data-act="eqW" data-i="${i}">Equip</button>`, (eq ? 'equip' : '') + ' k_wm' + i, '', done ? 'MAX' : 'Lv' + L));
      });
      return { title: 'WEAPONS', sub: `Bought once, kept forever. Tap to level the equipped one; max level = mastery. Masteries: ${Object.keys(S.wMast || {}).length}/${WEAPONS.length} · tap damage <span id="wTap"></span>`, items };
    },
    update() {
      const t = $('#wTap'); if (t) t.textContent = fmt(D.tap, true);
      WEAPONS.forEach((W, i) => {
        const p = $('#wp' + i); if (!p) return; const L = weaponLevel(i), a = wXpFor(L), b = wXpFor(L + 1), xp = weaponXp(i);
        p.textContent = i === 0 ? '+' + fmt(weaponPower(0), true) : '+' + fmt(weaponPower(i), true) + ' (x' + fmt(weaponLvlMul(i), true) + ')';
        $('#wx' + i).textContent = L >= wMax(i) ? 'Max level reached!' : `XP to level ${L + 1}: ${fmt(xp - a)} / ${fmt(b - a)}`;
        $('#wxb' + i).style.width = clamp((xp - a) / (b - a) * 100, 0, 100).toFixed(1) + '%';
      });
    },
  },
  auto: {
    sig() { return JSON.stringify(S.auto) + JSON.stringify(S.autoOn) + '|' + AUTOS.map(a => autoUnlocked(a.id) ? 1 : 0).join(''); },
    screen() {
      const items = AUTOS.map(a => {
        if (!autoUnlocked(a.id)) return lockedCard(a.icon, a.name, `Unlocks when you ${reqText(a.unlock)}`, a.desc(1));
        const own = S.auto[a.id] || 0, maxed = autoMaxed(a.id);
        const tog = own ? `<div class="sw${autoIsOn(a.id) ? ' on' : ''}" data-act="togA" data-id="${a.id}" title="On / off"></div>` : '';
        return C(a.icon, `${a.name}${a.max && own ? ` <span class="tag" style="color:var(--cyan)">Lv ${own}/${a.max}</span>` : ''}`, `${a.max ? `${own ? `<div class="ds">Now: ${a.desc(own)}</div>` : ''}${maxed ? '<div class="ds" style="color:var(--good)">Fully upgraded!</div>' : `<div class="ds" style="color:var(--cyan)">${own ? 'Next' : 'Build'}: ${a.desc(own + 1)}</div>`}` : `<div class="ds clamp">${a.desc(0)}</div>`}${maxed ? `<div class="ds" style="color:var(--good)">${a.max ? 'MAX LEVEL' : (autoIsOn(a.id) ? 'Owned · ON' : 'Owned · OFF')}</div>` : costBlock('a' + a.id, () => autoCost(a.id))}`,
          `${tog}${maxed ? '' : `<button class="btn" data-act="buyA" data-id="${a.id}" data-ck="a${a.id}">${own ? 'Upgrade' : 'Build'}</button>`}`, '', '', !own ? '' : !autoIsOn(a.id) ? 'OFF' : a.max ? 'Lv' + own : 'ON');
      });
      return { title: 'AUTOMATION', sub: 'Machines that play for you, even while the game is closed. Switch each one on or off.', items };
    },
    update() { },
  },
  expeditions: {
    sig() { return featureOn('expeditions') + '|' + (S.exp ? S.exp.id + (expLeft() <= 0) : '') + '|' + S.maxLayer + '|' + featureOn('relics'); },
    screen() {
      if (!featureOn('expeditions')) return teaser('expeditions');
      const busy = !!S.exp, items = EXPEDITIONS.map(x => {
        if (!expUnlocked(x)) return lockedCard(x.icon, x.name, `Reach layer ${x.layer}`, x.desc);
        return C(x.icon, `${x.name} <span class="tag" style="color:var(--cyan)">${fmtTime(x.dur)}</span>`, `<div class="ds clamp" style="-webkit-line-clamp:1">${x.desc}</div><div class="ds">Loot ~<span style="color:var(--gold)" id="xp_${x.id}"></span> dust</div><div class="wstat">${featureOn('relics') ? `<span>Relic <i>${Math.round(x.relic * 100)}%</i></span>` : ''}${x.yolk ? `<span>Yolks <i>${Math.round(x.yolk * 100)}%</i></span>` : ''}</div>`,
          `<button class="btn" data-act="sendX" data-id="${x.id}" ${busy ? 'disabled' : ''}>Send</button>`, '', '', fmtTime(x.dur).replace(/ 0m$/, ''));
      });
      let head;
      if (S.exp) { const x = EXPEDITIONS.find(x => x.id === S.exp.id), done = expLeft() <= 0; head = `<div class="status">${img(x.icon, '', 'width:48px;height:48px')}<div class="info"><b>${done ? 'Back from' : 'Exploring'}: ${x.name}</b><div class="ds" id="xLeft"></div><div class="prog"><i id="xProg"></i></div></div>${done ? `<button class="btn" data-act="claimX">Claim loot</button>` : ''}</div>`; }
      else head = `<div class="status">${img('map', '', 'width:48px;height:48px')}<div class="info"><b>Your squad is ready.</b><div class="ds long">Sending one takes ${Math.round(BAL.expShare * 100)}% of your monkeys away until they return — they bring back much more than they'd have earned. Works while the game is closed.</div></div></div>`;
      return { title: 'EXPEDITIONS', sub: 'One squad at a time. Longer trips bring richer loot.', head, items };
    },
    update() {
      EXPEDITIONS.forEach(x => { const el = $('#xp_' + x.id); if (el) el.textContent = fmt(expPreview(x)); });
      if (S.exp) { const x = EXPEDITIONS.find(x => x.id === S.exp.id), left = expLeft(), el = $('#xLeft'); if (el) el.textContent = left > 0 ? `${fmtTime(left)} left · bringing ~${fmt(S.exp.dust)} dust` : `Loot ready: ~${fmt(S.exp.dust)} dust and maybe more!`; const p = $('#xProg'); if (p) p.style.width = (100 - left / x.dur * 100).toFixed(1) + '%'; }
    },
  },
  relics: {
    sig() { return featureOn('relics') + '|' + JSON.stringify(S.relics); },
    screen() {
      if (!featureOn('relics')) return teaser('relics');
      const items = RELICS.map(r => {
        const lv = S.relics[r.id] || 0;
        if (!lv) return lockedCard('shard', '??? Relic', 'Not found yet', 'Drops from boss layers and expeditions.');
        return C(r.icon, r.name, `<div class="ds clamp">${r.desc} per level.</div><div class="stars">${'★'.repeat(lv)}<i>${'★'.repeat(RELIC_MAX - lv)}</i> <span class="tag" style="color:var(--dim)">level ${lv}/${RELIC_MAX}</span></div>`, '', '', '', lv + '/' + RELIC_MAX);
      });
      return { title: 'RELICS', sub: `${relicCount()} of ${RELICS.length * RELIC_MAX} relic levels found · kept forever · finding a duplicate levels it up`, items };
    },
    update() { },
  },
  challenges: {
    sig() { return featureOn('challenges') + '|' + JSON.stringify(S.chDone) + '|' + (S.challenge ? S.challenge.id : ''); },
    screen() {
      if (!featureOn('challenges')) return teaser('challenges');
      const cur = S.challenge && CHALLENGES.find(c => c.id === S.challenge.id);
      const items = CHALLENGES.map(c => {
        const done = S.chDone[c.id];
        return C(c.icon, c.name + (done ? ' <span class="tag" style="color:var(--good)">✓ DONE</span>' : ''), `<div class="ds clamp">${c.desc} Goal: layer ${c.goal}${c.time ? ` in ${fmtTime(c.time)}` : ''}.</div><div class="ds" style="color:var(--gold)">Reward: ${c.reward}</div>`,
          done ? '' : `<button class="btn" data-act="startC" data-id="${c.id}" ${cur ? 'disabled' : ''}>Start</button>`, done ? 'dim' : '', '', done ? '✓' : '');
      });
      const head = cur ? `<div class="status">${img(cur.icon, '', 'width:48px;height:48px')}<div class="info"><b>Active: ${cur.name}</b><div class="ds" id="chStat"></div><div class="prog"><i id="chProg"></i></div></div><button class="btn red" data-act="quitC">Abandon</button></div>`
        : `<div class="status">${img('trophy', '', 'width:48px;height:48px')}<div class="info"><b>Pick a challenge.</b><div class="ds long">Starting one lays a new egg under special rules. Reach the goal layer to earn its reward forever. Completed: ${Object.keys(S.chDone).length} / ${CHALLENGES.length}.</div></div></div>`;
      return { title: 'CHALLENGES', sub: 'Strange rules, permanent rewards.', head, items };
    },
    update() {
      const c = S.challenge; if (!c) return; const C0 = CHALLENGES.find(x => x.id === c.id), el = $('#chStat');
      if (el) el.textContent = `${C0.desc} Progress: layer ${S.runMaxLayer} / ${C0.goal}${C0.time ? ` · time left ${fmtTime(Math.max(0, C0.time - c.t))}` : ''}`;
      const p = $('#chProg'); if (p) p.style.width = Math.min(100, (S.runMaxLayer - 1) / (C0.goal - 1) * 100).toFixed(1) + '%';
    },
  },
  prestige: {
    sig() { return SUB.prestige + '|' + S.yolks + '|' + S.prestigeLevel + '|' + (S.infuse || 0) + '|' + featureOn('infusion'); },
    screen() {
      const ic = infuseCost(S.infuse || 0), inf = featureOn('infusion'), mode = SUB.prestige;
      const bar = `<div class="yolkbar"><div><div style="font-size:18px;color:var(--dim)">YOLKS TO SPEND</div><div class="big">${img('yolk')} ${fmt(S.yolks)}</div></div>
        <div style="text-align:right"><div style="font-size:17px;color:var(--dim)">PRESTIGE LEVEL ${fmt(S.prestigeLevel)} · ${S.prestiges} egg${S.prestiges === 1 ? '' : 's'} laid</div><div style="font-size:20px;color:var(--gold)">+${fmt(S.prestigeLevel * BAL.yolkPct * 100)}% to everything</div></div></div>`;
      let body;
      if (mode === 'egg') body = `<div class="card" style="height:auto;align-items:flex-start;margin-top:10px">${img('egg', 'ic')}<div class="info"><div class="nm">Lay a new egg</div><div class="ds" id="pgain"></div><div class="ds" id="pnext"></div><div class="prog" id="pprog"><i></i></div><div style="margin-top:8px"><button class="btn" data-act="prestige" id="pbtn">Prestige</button></div></div></div>
        <div class="wtext mhide" style="margin-top:10px"><p>Restart from layer 1 and earn <b>Yolks</b> from all the dust you've <b>ever</b> collected. Each Yolk ever earned = <em>+${BAL.yolkPct * 100}%</em> to everything, forever. Best when progress has slowed down.</p><p><b style="color:var(--gold2)">Lost:</b> dust, layer, monkeys and their discoveries, upgrades${T('t2') ? '' : ', automation (keep it with the Bot Blueprint tree node)'}.</p><p><b style="color:var(--cyan)">Kept forever:</b> Yolks, Yolk Tree, Infusions, weapons and masteries, heroes, relics, expeditions, completed challenges, wardrobe, achievements, secrets, lore.</p></div>`;
      else body = inf ? `<div class="card" style="height:auto;align-items:flex-start;margin-top:10px">${img('yolk|x' + INFUSE.mul, 'ic')}<div class="info"><div class="nm">Yolk Infusion <span class="tag" style="color:var(--cyan)">level ${S.infuse || 0}</span></div><div class="ds">Right now: everything x${fmt(Math.pow(INFUSE.mul, S.infuse || 0), true)}. Next level costs <b style="color:var(--gold)">${fmt(ic)} Yolks</b>.</div><div style="margin-top:8px"><button class="btn" data-act="infuse" ${S.yolks >= ic ? '' : 'disabled'}>Infuse</button></div></div></div>
        <div class="wtext mhide" style="margin-top:10px"><p><em>What is this?</em> A bottomless place to spend spare Yolks once the Yolk Tree runs dry. Each level multiplies <b>everything</b> by x${INFUSE.mul}, and the levels stack (10 levels ≈ x${fmt(Math.pow(INFUSE.mul, 10), true)}). Each level costs ${INFUSE.grow}x more than the last.</p><p>Spending Yolks never lowers your prestige bonus — that comes from Yolks <b>earned</b>, not Yolks held.</p></div>`
        : lockedTeaser(FEATURES.infusion.unlock).replace('class="teaser"', 'class="teaser" style="flex:none;padding:30px 10px"');
      return { free: true, title: 'PRESTIGE', sub: 'Trade this egg for permanent power.', right: chipNav([['egg', 'LAY A NEW EGG'], ['infuse', inf ? 'INFUSION' : '???']], mode), html: bar + body };
    },
    update() {
      const g = yolkGain(), el = $('#pgain'); if (!el) return;
      el.innerHTML = g > 0 ? `Reset now for <span style="color:var(--gold)">+${fmt(g)} Yolk${g > 1 ? 's' : ''}</span>` : `No Yolks yet — keep cracking`;
      const nx = nextYolkAt(), prev = Math.pow(S.prestigeLevel + g, 1 / BAL.yolkExp) * BAL.yolkDiv;
      $('#pnext').textContent = `Next Yolk at ${fmt(nx)} total dust (you have ${fmt(S.allDust)})`;
      $('#pprog').firstChild.style.width = clamp((S.allDust - prev) / (nx - prev) * 100, 0, 100).toFixed(1) + '%';
      $('#pbtn').disabled = g <= 0;
    },
  },
  tree: {
    sig() { return JSON.stringify(S.tree) + '|' + S.yolks + '|' + selNode; },
    screen() {
      let t = `<div id="tree"><svg viewBox="0 0 100 100" preserveAspectRatio="none">`;
      for (const n of TREE) for (const r of n.req) { const p = TREE.find(t => t.id === r), on = S.tree[n.id]; t += `<line x1="${p.x * 100}" y1="${p.y * 100}" x2="${n.x * 100}" y2="${n.y * 100}" stroke="${on ? '#7dff8a' : S.tree[r] ? '#ffd34e' : '#3a2f6b'}" style="stroke-width:${on ? 4 : 3}px" vector-effect="non-scaling-stroke"/>`; }
      t += `</svg>`;
      for (const n of TREE) { const own = S.tree[n.id], av = treeAvail(n); t += `<div class="node${own ? ' own' : av ? (S.yolks >= n.cost ? ' avail' : '') : ' lock'}${selNode === n.id ? ' sel' : ''}" style="left:${n.x * 100}%;top:${n.y * 100}%" data-act="selT" data-id="${n.id}" data-tip="node:${n.id}">${own || av ? img(n.icon === 'monkey' ? 'monkey:0' : n.icon) + `<span class="lbl">${own ? '✓' : fmt(n.cost)}</span>` : img('qmark')}</div>`; }
      t += `</div>`;
      const side = treeSideHTML(selNode);
      return { free: true, title: 'YOLK TREE', sub: 'Permanent upgrades bought with Yolks.', html: `<div class="treewrap">${t}<div class="treeside">${side}</div></div>` };
    },
    update() { },
  },
  codex: {
    sig() { return SUB.codex + '|' + (SUB.achcat || '') + '|' + Object.keys(S.ach).length + '|' + S.lore.length; },
    screen() {
      const mode = SUB.codex, normal = ACHS.filter(a => !a.secret), secret = ACHS.filter(a => a.secret);
      let items = [], cls = 'small';
      const cat = ACH_CATS.some(c => c[0] === SUB.achcat) ? SUB.achcat : 'layers', head = mode === 'ach' ? chipNav(ACH_CATS.map(([id, n]) => { const l = normal.filter(a => achCat(a.id) === id); return [id, `${n} ${l.filter(a => S.ach[a.id]).length}/${l.length}`]; }), cat, 'achcat', 'mini') : '';
      if (mode === 'ach') items = normal.filter(a => achCat(a.id) === cat).map(a => C(a.icon, a.name, `<div class="ds">${a.desc}</div><div class="ds" style="color:${S.ach[a.id] ? 'var(--good)' : 'var(--dim)'}">${S.ach[a.id] ? 'Earned!' : 'Not earned yet'} · +${BAL.achPct * 100}% to everything</div>`, '', (S.ach[a.id] ? '' : 'locked') + ' k_ach_' + a.id, '', S.ach[a.id] ? '✓' : ''));
      if (mode === 'sec') items = secret.map(a => S.ach[a.id] ? C(a.icon, a.name, `<div class="ds">${a.desc}</div><div class="ds" style="color:var(--pink)">Secret found! +${BAL.secretPct * 100}% to everything</div>`, '', 'k_ach_' + a.id, '', '✓') : lockedCard('lock', '???', 'An undiscovered secret. Poke around!'));
      if (mode === 'lore') { items = S.lore.slice().reverse().map(l => C('scroll', `Layer ${l.L}`, `<div class="ds" style="color:var(--text)">${esc(l.text)}</div>`, '', '', '', l.L)); cls = ''; }
      return { head, title: 'CODEX', sub: `Each achievement gives +${BAL.achPct * 100}% to everything, each secret +${BAL.secretPct * 100}%.`, right: chipNav([['ach', `ACHIEVEMENTS ${normal.filter(a => S.ach[a.id]).length}/${normal.length}`], ['sec', `SECRETS ${secret.filter(a => S.ach[a.id]).length}/${secret.length}`], ['lore', `LORE ${S.lore.length}`]], mode), items, cls, empty: mode === 'lore' ? 'Boss layers (every 10th) hold fragments of the egg\'s story.' : '' };
    },
    update() { },
  },
  more: {
    sig() { return SUB.more + '|' + JSON.stringify(S.settings); },
    screen() {
      const mode = SUB.more, se = curSeason(), ho = curHoliday();
      const sw = (k, label) => `<div class="tog">${label}<div class="sw${S.settings[k] ? ' on' : ''}" data-act="set" data-id="${k}"></div></div>`;
      const sel = (k, label, opts) => `<div class="tog">${label}<select data-set="${k}">${opts.map(([v, n]) => `<option value="${v}"${S.settings[k] === v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`;
      let html = '';
      if (mode === 'settings') html = `<div class="grid2">` + sw('sound', 'Sound effects') + sw('shake', 'Screen shake') + sw('numbers', 'Damage numbers') +
        sel('quality', 'Effects', [['high', 'High'], ['low', 'Low (calmer, faster)']]) +
        sel('season', 'Season', [['auto', 'Auto (real date)'], ['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter']]) +
        sel('holiday', 'Holiday', [['auto', 'Auto (real date)'], ['none', 'None'], ['halloween', 'Spooktober'], ['winterfest', 'Winterfest'], ['newyear', 'New Year'], ['valentine', 'Valen-Bonk Day'], ['stpatrick', 'Lucky Clover Day'], ['eggfest', 'Great Eggfest']]) +
        sel('tod', 'Time of day', [['auto', 'Auto (real clock)'], ['dawn', 'Dawn'], ['day', 'Day'], ['dusk', 'Dusk'], ['night', 'Night']]) +
        `<div class="tog short-hide">${se[0].toUpperCase() + se.slice(1)}${ho ? ' · ' + HOLIDAY_NAMES[ho] : ''}<span style="color:var(--gold);font-size:18px">${SEASON_BONUS[se]}${ho ? ' · +15%' : ''}</span></div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn sec" data-act="save">Save now</button><button class="btn sec" data-act="export">Export save</button><button class="btn sec" data-act="import">Import save</button><button class="btn red" data-act="reset">Hard reset</button></div>
        ${window.CLOUD ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn sec" data-act="cloudCode">Cloud code</button><button class="btn sec" data-act="cloudLoad">Load code</button></div>` : ''}
        <div class="note" style="margin-top:10px">Autosaves every 15s${window.CLOUD ? ', and to the cloud every few minutes' : ''}.</div>`;
      else html = `<div class="stats" id="statBox"></div>`;
      return { free: true, title: 'SETTINGS' + (window.__APP ? `<span class="ver" data-tl="Version ${__APP.version} · ${__APP.date} · build ${__APP.build}">v${__APP.version}</span>` : ''), sub: '', right: chipNav([['settings', 'SETTINGS'], ['stats', 'STATS']], mode), html };
    },
    update() {
      const el = $('#statBox'); if (!el) return; const st = S.stats;
      const rows = [['Dust (lifetime)', fmt(S.allDust)], ['Dust (this egg)', fmt(S.runDust)], ['Current layer', S.layer], ['Deepest layer', S.maxLayer], ['Taps', fmt(st.taps)], ['Crits', fmt(st.crits)], ['Tap damage', fmt(D.tap, true)], ['Crit chance', Math.round(D.crit * 100) + '%'], ['Monkeys', totalMonkeys()], ['Monkey DPS', fmt(D.dpsNoBuff, true)], ['Golden monkeys', st.golden], ['Best combo', st.maxCombo], ['Prestiges', S.prestiges], ['Relic levels', relicCount()], ['Challenges done', Object.keys(S.chDone).length], ['Global bonus', 'x' + fmt(D.all, true)], ['Dust per damage', fmt(D.dustMul * 100, true) + '%'], ['Time played', fmtTime(st.time)]];
      el.innerHTML = rows.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('');
    },
  },
};
let dotT = 0;
// anything that can unlock or reveal content anywhere: any change re-renders the open screen right away
function progSig() { return [S.maxLayer, S.prestiges, Object.keys(S.disc || {}).length, S.monkeys.map(n => n > 0 ? 1 : 0).join(''), Object.keys(S.ups).length, Object.keys(S.weapons).length, JSON.stringify(S.auto), Object.keys(S.unlocked).length, heroCount(), relicCount(), Object.keys(S.chDone).length, Object.keys(S.ach).length, S.lore.length, S.challenge ? S.challenge.id : ''].join('/'); }
function updatePanel() {
  if (!S) return;
  if ((dotT -= .25) <= 0) { dotT = .5; refreshDots(); }
  if (!menuOpen()) return;
  $('#mDustVal').textContent = fmt(S.dust); $('#mDps').textContent = `${fmt(incomeNow(), true)} dust/s`;
  const P = PANELS[curTab()], sig = curTab() + ':' + P.sig() + '|' + progSig() + '|' + innerWidth + 'x' + innerHeight;
  if (sig !== lastSig) {
    COSTS = {};
    const spec = (navLocked(curTab()) && FEATURES[NAV_ITEMS.find(n => n[0] === curTab())[3]]) ? teaser(NAV_ITEMS.find(n => n[0] === curTab())[3]) : P.screen();
    renderScreen(spec); lastSig = curTab() + ':' + P.sig() + '|' + progSig() + '|' + innerWidth + 'x' + innerHeight;
  }
  P.update(); updateCosts(); updateTiles();
}

/* ---------- HUD (fixed-size boxes) ---------- */
let lastBuffSig = '';
function updateHUD() {
  $('#dustVal').textContent = fmt(S.dust); updateWeaponHUD();
  $('#dpsVal').textContent = `${fmt(incomeNow(), true)} dust/s`;
  const th = EGG.theme || layerTheme(S.layer), hp = layerHP(S.layer), rem = Math.max(0, hp - S.layerDmg);
  $('#lnL').innerHTML = (th.boss ? `<span class="boss">BOSS</span> ` : '') + `LAYER ${S.layer}`;
  $('#lnA').textContent = (S.challenge ? '★ ' : '') + th.act.toUpperCase();
  const ln = $('#lnN');
  if (ln.textContent !== th.name || ln.dataset.w != innerWidth) { // long names (e.g. "Ascended Amethyst Geode") shrink to fit instead of being cut
    ln.textContent = th.name; ln.dataset.w = innerWidth; ln.style.fontSize = '';
    for (let fs = parseFloat(getComputedStyle(ln).fontSize); ln.scrollWidth > ln.clientWidth + 1 && fs > 9; fs -= .5) ln.style.fontSize = fs + 'px';
  }
  $('#hpFill').style.width = (rem / hp * 100).toFixed(2) + '%';
  $('#hpText').textContent = `${fmt(rem)} / ${fmt(hp)}`;
  const bs = S.buffs.map(b => b.id).join(',') + (S.strike > 0 ? 'strike' : '');
  if (bs !== lastBuffSig) {
    lastBuffSig = bs;
    $('#buffs').innerHTML = S.buffs.map(b => `<div class="buff" data-tip="buff:${b.id}">${img(b.icon || 'star')}<span id="bt_${b.id}"></span></div>`).join('') + (S.strike > 0 ? `<div class="buff neg" data-tip="strike">${img('scroll')}<span id="bt_strike"></span></div>` : '');
  }
  for (const b of S.buffs) { const el = $('#bt_' + b.id); if (el) el.textContent = b.t >= 90 ? Math.ceil(b.t / 60) + 'm' : Math.ceil(b.t) + 's'; }
  if (S.strike > 0) { const el = $('#bt_strike'); if (el) el.textContent = Math.ceil(S.strike) + 's'; }
}
function buildSkillBar() {
  const el = $('#skills'); if (!el) return;
  el.innerHTML = SKILLS.map((s, i) => `<div class="skill" data-act="skill" data-id="${s.id}" id="sk_${s.id}" data-tip="skill:${s.id}">${img(s.icon)}<div class="cd" id="skc_${s.id}"></div><div class="cdt" id="skt_${s.id}"></div></div>`).join('');
}
function updateSkillBar() {
  for (const s of SKILLS) {
    const b = $('#sk_' + s.id); if (!b) continue;
    const locked = S.maxLayer < s.unlock, cd = Math.max(0, S.skillCd[s.id] || 0), active = S.buffs.some(x => x.id === s.id);
    const im = b.querySelector('img'), want = locked ? 'qmark' : s.icon; if (im && im.dataset.ic !== want) { im.src = glyphURL(want); im.dataset.ic = want; }
    b.classList.toggle('locked', locked); b.classList.toggle('ready', !locked && cd <= 0); b.classList.toggle('active', active);
    $('#skc_' + s.id).style.height = locked ? '0' : (cd / (s.cd * D.cdMul) * 100) + '%';
    $('#skt_' + s.id).textContent = locked ? 'L' + s.unlock : cd > 0 ? Math.ceil(cd) + 's' : '';
  }
}

/* ---------- toasts / banner / modal / event bar ---------- */
function toast(html, icon, kind, go) {
  const wrap = $('#toasts'); if (!wrap) return;
  const d = document.createElement('div'); d.className = 'toast pbox';
  if (kind === 'secret') d.style.background = 'rgba(70,20,80,.95)';
  d.innerHTML = `${icon ? `<img src="${glyphURL(icon)}">` : ''}<div>${html}</div>${go ? '<span class="go">OPEN ▶</span>' : ''}`;
  if (go) { d.classList.add('link'); d.dataset.act = 'goto'; d.dataset.tab = go.tab; d.dataset.key = go.key || ''; d.dataset.sub = go.sub || ''; }
  wrap.appendChild(d);
  const max = window.innerWidth <= 700 ? 1 : 2;
  while (wrap.children.length > max) wrap.removeChild(wrap.firstChild);
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, 3600);
}
function showBanner(a, b) { const el = $('#banner'); el.querySelector('.t1').textContent = a; el.querySelector('.t2').textContent = b; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
function showModal(title, html, buttons) {
  const m = $('#modal'); m.querySelector('h2').textContent = title; m.querySelector('.mb').innerHTML = html;
  const bw = m.querySelector('.mbtn'); bw.innerHTML = '';
  (buttons || [['OK', null]]).forEach(([label, fn, cls]) => { const b = document.createElement('button'); b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = label; b.onclick = () => { m.classList.remove('on'); if (fn) fn(); }; bw.appendChild(b); });
  m.classList.add('on');
}
function showEventBar(html) { const el = $('#eventBar'); el.innerHTML = html; el.style.display = 'block'; }
function hideEventBar() { const el = $('#eventBar'); if (el) el.style.display = 'none'; }
function startWhenFontsReady() { const go = () => { try { boot(); } catch (e) { console.error(e); document.body.insertAdjacentHTML('beforeend', `<pre style="position:fixed;bottom:0;left:0;color:#f88;z-index:999;font-size:12px">${esc(e.stack || e)}</pre>`); } }; if (document.fonts && document.fonts.ready) { Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(go); } else go(); }

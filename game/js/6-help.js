/* ============================================================
   HELP — rich tooltips (hover / long-press) and the Encyclopedia
   ============================================================ */

/* ---------- tooltips ---------- */
const TIP = { target: null, spec: '', lp: null, suppressClick: false };
const pct = v => fmt(v * 100, true) + '%';
function buffEffects(b) { const p = []; if (b.tap && b.tap !== 1) p.push(`Taps <em>x${fmt(b.tap, true)}</em>`); if (b.dps && b.dps !== 1) p.push(`Monkeys <em>x${fmt(b.dps, true)}</em>`); if (b.dust && b.dust !== 1) p.push(`Dust <em>x${fmt(b.dust, true)}</em>`); if (b.crit) p.push(`Crit chance <em>+${Math.round(b.crit * 100)}%</em>`); return p.join(' · '); }
function tipHTML(spec) {
  const [kind, id] = spec.split(':');
  if (kind === 'tl') return TIP.target && TIP.target.dataset.tl ? `<div class="tl">${esc(TIP.target.dataset.tl)}</div>` : '';
  const head = (icon, name, sub) => `<div class="th"><img src="${glyphURL(icon)}"><div><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  if (kind === 'skill') {
    const s = SKILLS.find(s => s.id === id), i = SKILLS.indexOf(s), locked = S.maxLayer < s.unlock, cd = Math.max(0, S.skillCd[s.id] || 0), act = S.buffs.find(b => b.id === s.id);
    const status = locked ? `<span class="bad">Locked — reach layer ${s.unlock}</span>` : act ? `<span class="ok">ACTIVE — ${Math.ceil(act.t)}s left</span>` : cd > 0 ? `Recharging: <em>${fmtTime(cd)}</em>` : `<span class="ok">Ready! Tap to use</span>`;
    if (locked) return head('qmark', '???', 'SKILL') + `<div class="tl"><span class="bad">Unlocks at layer ${s.unlock}</span></div>`;
    return head(s.icon, s.name, 'SKILL') + `<div>${s.desc}</div><div class="tl">Cooldown <em>${fmtTime(s.cd * D.cdMul)}</em>${s.dur ? ` · lasts <em>${s.dur}s</em>` : ''}</div><div class="tl">${status}</div>`;
  }
  if (kind === 'buff') { const b = S.buffs.find(b => b.id === id); if (!b) return ''; return head(b.icon || 'star', b.name, 'ACTIVE BOOST') + `<div>${buffEffects(b) || 'Boosted!'}</div><div class="tl">${Math.ceil(b.t)}s remaining</div>`; }
  if (kind === 'strike') return head('scroll', 'Monkey Strike', 'EVENT') + `<div>Your monkeys refuse to work for ${Math.ceil(S.strike)}s more. Pay them bananas to end it early and get a x2 boost.</div>`;
  if (kind === 'node') { const n = TREE.find(n => n.id === id); const own = S.tree[n.id], av = treeAvail(n); if (!own && !av) return head('qmark', '???', 'YOLK TREE') + `<div class="tl">Buy the node above it first.</div>`; return head(n.icon === 'monkey' ? 'monkey:0' : n.icon, n.name, 'YOLK TREE') + `<div>${n.desc}</div><div class="tl">${own ? '<span class="ok">Owned</span>' : `Cost <em>${n.cost} Yolk${n.cost > 1 ? 's' : ''}</em>${av ? '' : ' · needs the node above'}`}</div>`; }
  if (kind === 'wpn') { const i = S.equip, W = WEAPONS[i], L = weaponLevel(i), xp = weaponXp(i), a = wXpFor(L), b = wXpFor(L + 1); return head('weapon:' + i, `${W.name} · Lv ${L}`, 'WEAPON MASTERY') + `<div>Every tap gives your equipped weapon <em>1 XP</em> (crits give 2). Next level: <em>${fmt(xp - a)} / ${fmt(b - a)} XP</em>.</div><div>${i === 0 ? `Fist levels add only +${BAL.fistLv} power each. Buy a weapon!` : `Each level multiplies its power by <em>x${BAL.wLvlMul}</em>. Now: <em>x${fmt(weaponLvlMul(i), true)}</em>.`}</div><div>Level <em>${L} / ${wMax(i)}</em>. Mastery: <em>${W_MASTERY[W.id].name}</em> — ${W_MASTERY[W.id].desc}${weaponMastered(i) ? ' <span style="color:var(--good)">(unlocked!)</span>' : ''}. Mastery bonuses always apply, even when not equipped.</div><div style="color:var(--dim)">Weapons are kept forever, even when you prestige. Click to open Weapons.</div>`; }
  if (kind === 'dust') return head('gem', `${fmt(S.dust)} dust`, 'YOUR CURRENCY') + `<div>Every hit on the egg chips off dust (<em>${pct(D.dustMul)}</em> of damage dealt), plus a bonus for every layer you crack.</div><div class="tl">Earning <em>${fmt(incomeNow(), true)}/s</em> right now · monkeys alone ${fmt(D.dustPS, true)}/s</div><div class="tl">Spend it in the MENU.</div>`;
  if (kind === 'layer') { const th = layerTheme(S.layer), hp = layerHP(S.layer); return head('egg', th.name, `LAYER ${S.layer} · ACT ${Math.floor(((S.layer - 1) % 100) / 10) + 1}: ${th.act.toUpperCase()}`) + `<div>${th.boss ? `<span class="bad">BOSS LAYER</span> — ${BAL.bossMul}x tougher, bigger reward.${featureOn('weak') ? ' Tap the glowing weak spots!' : ''} ` : ''}${fmt(Math.max(0, hp - S.layerDmg))} of ${fmt(hp)} shell left.</div><div class="tl">Next: <em>${layerTheme(S.layer + 1).name}</em> · deepest ever: layer ${S.maxLayer}</div><div class="tl">See every layer in the Encyclopedia.</div>`; }
  return '';
}
function showTip(el) {
  const spec = el.dataset.tip; TIP.target = el; const html = tipHTML(spec); if (!html) { TIP.target = null; return; }
  const t = $('#tip'); t.innerHTML = html; t.classList.add('on'); TIP.target = el; TIP.spec = spec; placeTip(el);
}
function placeTip(el) {
  const t = $('#tip'), r = el.getBoundingClientRect(), tw = t.offsetWidth, th = t.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
  let x = r.left + r.width / 2 - tw / 2, y = r.top - th - 10;
  if (y < 6) y = r.bottom + 10;
  x = clamp(x, 6, vw - tw - 6); y = clamp(y, 6, vh - th - 6);
  t.style.left = x + 'px'; t.style.top = y + 'px';
}
function hideTip() { $('#tip').classList.remove('on'); TIP.target = null; }
function refreshTip() { if (!TIP.target) return; if (!document.body.contains(TIP.target)) return hideTip(); const html = tipHTML(TIP.spec); if (!html) return hideTip(); $('#tip').innerHTML = html; placeTip(TIP.target); }
function initTips() {
  document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el && el !== TIP.target) showTip(el); else if (!el && TIP.target) hideTip(); });
  // touch: long-press shows the tooltip (and swallows the tap so you don't cast by accident)
  // a press that turns into a drag/scroll is cancelled by the browser (no click follows), so the
  // "swallow the next click" flag must never outlive its own gesture, or the next real tap gets eaten
  document.addEventListener('pointerdown', e => {
    TIP.suppressClick = false; clearTimeout(TIP.lp);
    if (e.pointerType === 'mouse') return; const el = e.target.closest && e.target.closest('[data-tip]');
    if (!el) { hideTip(); return; }
    TIP.x0 = e.clientX; TIP.y0 = e.clientY;
    TIP.lp = setTimeout(() => { showTip(el); TIP.suppressClick = true; }, 420);
  }, true);
  document.addEventListener('pointermove', e => { if (TIP.lp && Math.hypot(e.clientX - TIP.x0, e.clientY - TIP.y0) > 10) { clearTimeout(TIP.lp); TIP.lp = 0; } }, true);
  const endPress = () => { clearTimeout(TIP.lp); TIP.lp = 0; if (TIP.suppressClick) { setTimeout(hideTip, 1800); setTimeout(() => { TIP.suppressClick = false; }, 400); } };
  document.addEventListener('pointerup', endPress, true);
  document.addEventListener('pointercancel', () => { endPress(); TIP.suppressClick = false; }, true);
  document.addEventListener('click', e => { if (TIP.suppressClick) { TIP.suppressClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
  // nothing in the UI is meant to be dragged: no ghost images, no text selection, no long-press callout
  document.addEventListener('dragstart', e => e.preventDefault(), true);
  document.addEventListener('selectstart', e => { if (!(e.target.closest && e.target.closest('input,textarea'))) e.preventDefault(); }, true);
  document.addEventListener('contextmenu', e => { if (!(e.target.closest && e.target.closest('input,textarea'))) e.preventDefault(); }, true);
  setInterval(refreshTip, 250);
}

/* ---------- encyclopedia ---------- */
let wikiSec = 'basics';
const WIKI_SECS = [
  ['basics', 'Basics', 'egg'], ['monkeys', 'Monkeys', 'monkey:0'], ['weapons', 'Weapons', 'hammer'], ['skills', 'Skills', 'bolt'],
  ['layers', 'Layers', 'egg|100'], ['events', 'Events', 'goldm'], ['upgrades', 'Upgrades', 'scroll'], ['auto', 'Automation', 'gear'],
  ['adventure', 'Adventure', 'map'], ['heroes', 'Heroes', 'hero'], ['prestige', 'Prestige', 'yolk'], ['seasons', 'Seasons', 'leaf'],
];
const MONKEY_FACTS = [
  'Kevin was the first. Kevin will tell you this. Often.', 'Imps bite the egg to "taste the fear". The egg is unbothered.', 'Ninjas claim they hit the egg 1,000 times. Nobody saw it.',
  'Wizards cast Crack-a-ma-jig. It is just hitting, but with jazz hands.', 'Robo Monkeys run on bananas and spite. Mostly spite.', 'Pirates keep trying to bury the egg. It is too big.',
  'Demon Monkeys signed a contract in banana blood. The banana is fine.', 'Astro Monkeys trained for years. They still bonk their helmets.', 'Void Monkeys stare into the egg. Sometimes it blinks.',
  'Monkey God is literally divine. Still asks Kevin for help with jars.', 'Chrono Monkeys already cracked this egg. In the future. Spoilers.', 'Every version of you hired a Multiverse Monkey. Some of you regret it.',
  'Kraken Monkeys hold eight hammers. One is a fish.', 'Dragon Monkeys breathe fire, mostly by accident, mostly on Kevin.', 'Cyber Monkeys tried to hack the egg. Password was "egg".',
  'Angel Monkeys bonk with love. It still hurts.', 'Black Hole Monkeys absorbed three snacks and one Kevin. Kevin came back.', 'The Omega Monkey is the last monkey. (It is not.)',
];
const WEAPON_FX = { fist: 'Plain old knuckles.', spoon: 'Gentle wooden thwack.', mallet: 'Pink rubbery sparks.', hammer: 'Golden impact rings.', pick: 'Mining sparks.', war: 'Big orange shockwaves.', laser: 'A red laser beam from the sky.', thunder: 'Calls down lightning on every tap.', drill: 'Sprays violet sparks.', star: 'Rainbow glitter bursts.', gavel: 'Lightning on critical hits.', spork: 'Rainbow glitter. And it\'s a spork.' };
let EGG_PREVIEWS = {};
function eggPreviewURL(L) {
  if (EGG_PREVIEWS[L]) return EGG_PREVIEWS[L];
  // render the layer's shell with the real egg renderer into a small canvas
  const keep = { B: EGG.B, A: EGG.A, cx: EGG.cx, cy: EGG.cy, bob: EGG.bob, squash: EGG.squash, pop: EGG.pop, size: EGG.size, canvas: EGG.canvas, img: EGG.img, buf: EGG.buf, mask: EGG.mask, yaw: EGG.yaw, pitch: EGG.pitch, M: EGG.M };
  const crack = EGG.crack.slice(), cc = EGG.crackCells, dc = EGG.deepCells, dmg = S.layerDmg;
  const c = mkCanvas(40, 52); S.layerDmg = 0;
  Object.assign(EGG, { B: 22, A: 22 * .76, cx: 20, cy: 26, bob: 0, squash: 0, pop: 1, size: 0, yaw: .6, pitch: -.18 });
  const wk = WEAK.splice(0); setupEggLayer(L); renderEgg(c.x, 0); WEAK.push(...wk);
  Object.assign(EGG, keep); S.layerDmg = dmg; setupEggLayer(S.layer); EGG.crack.set(crack); EGG.crackCells = cc; EGG.deepCells = dc;
  return EGG_PREVIEWS[L] = c.toDataURL();
}
const hidCard = req => card('qmark', '???', `<div class="req">${req}</div>`, '', 'locked');
const card = (icon, name, body, extra = '', cls = '', badge = '') => `<div class="card ${cls}"${badge !== '' ? ` data-badge="${badge}"` : ''}>${icon ? img(icon, 'ic') : ''}<div class="info"><div class="nm">${name}</div>${body}</div>${extra}</div>`;
const st = (...p) => `<div class="wstat">${p.filter(Boolean).map(x => `<span>${x}</span>`).join('')}</div>`;
const gold = v => `<i>${v}</i>`;
// each section: { text, items } — items are equal-height cards shown one screenful per page
const WIKI = {
  basics: () => ({
    text: `<p><em>Shell Shock</em>: a giant egg with practically endless layers. <b>Tap</b> it to hit it — it slowly turns on its own. Empty the red bar and the layer shatters. Every hit chips off <b>dust</b> (<em>${pct(D.dustMul)}</em> of damage) — spend it in the MENU on monkeys, upgrades and weapons.</p>`,
    items: [
      card('fist', 'Tapping', `<div class="ds">Your hit deals <span style="color:var(--gold)">${fmt(D.tap, true)}</span>. Weapons and tap upgrades raise it.</div>`),
      card('fire', 'Combo', `<div class="ds">Tap 3+ times a second to build a combo: up to x${D.comboCap} tap damage. It drains when you stop.</div>`),
      card('star', 'Critical hits', `<div class="ds">${pct(D.crit)} of taps crit for x${fmt(D.critMul, true)} damage, with a mini explosion.</div>`),
      card('egg', 'Boss layers', `<div class="ds">Every 10th layer: ${BAL.bossMul}x tougher, bigger reward, a lore fragment, then a new act of materials.</div>`),
      card('monkey:0', 'Flying monkeys', `<div class="ds">They attack on their own, even while you're idle. They swear and tell jokes. Poke them.</div>`),
      card('moon', 'Away from the game', `<div class="ds">Tab open: 100%. Game closed: ${pct(D.offEff)} for up to ${fmtTime(D.offCap)}. Improve it in the Yolk Tree.</div>`),
      card('crown', 'Bonuses', `<div class="ds">Achievements +${BAL.achPct * 100}%, secrets +${BAL.secretPct * 100}%, Yolks +${BAL.yolkPct * 100}% each. Total now x${fmt(D.all, true)}.</div>`),
      card('sound', 'Controls', `<div class="ds">Tap the egg to hit it. Tap a skill to use it. Hold or hover anything to learn more. With the Sticky Finger machine, hold on the egg to keep tapping.</div><div class="ds">Grab a monkey and fling it, or swipe through the swarm. Throw one into the egg for a Monkey Cannon!</div>`)],
  }),
  monkeys: () => ({
    text: `<p>Monkeys deal damage every second. Each hire makes the next of that kind <em>20% pricier</em>. Upgrades double whole kinds at ${BAL.tierAt.slice(0, 5).join(', ')}… owned. The last six kinds appear at deep layers.</p>`,
    items: MONKEYS.map((M, i) => {
      const seen = S.monkeys[i] > 0 || i === 0 || (S.monkeys[i - 1] > 0 && !monkeyGated(i));
      if (!seen) return hidCard(monkeyGated(i) ? `Appears at layer ${M.unlockLayer}` : `Discover it from the ${MONKEYS[i - 1].name}s`);
      return card('monkey:' + i, `${M.name}<span class="tag" style="color:${M.align === 'evil' ? 'var(--bad)' : 'var(--pink)'}">${M.align === 'evil' ? '★ evil' : '♥ cute'}</span>`, `<div class="ds clamp" style="font-style:italic">"${MONKEY_FACTS[i] || M.desc}"</div>` + st(`Base ${gold(fmt(M.dps, true))}/s`, `Owned ${gold(S.monkeys[i])}`, `From ${gold(fmt(M.cost))}`));
    }),
  }),
  weapons: () => {
    const nx = WEAPONS.findIndex(w => !S.weapons[w.id]);
    return { text: `<p>Your weapon sets how hard each tap hits. Weapons are <em>bought once</em> and kept forever. Every tap gives the equipped one XP; each level is <em>x${BAL.wLvlMul}</em> power.</p><p>At <em>max level</em> (10 for the Fist up to 25 for the last weapon) it is <em>mastered</em> and unlocks its own permanent bonus, which <em>always applies, even when the weapon isn't equipped</em>. Advanced weapons take far longer.</p></p>`,
      items: WEAPONS.map((W, i) => (nx >= 0 && i > nx) ? hidCard(`Buy the ${WEAPONS[i - 1].name} first`)
        : card('weapon:' + i, W.name, `<div class="ds long">Effect: ${WEAPON_FX[W.id] || ''}</div>` + st(`Power ${gold('+' + fmt(W.power))}`, `Cost ${gold(fmt(W.cost))}`, S.weapons[W.id] ? `Level ${gold(weaponLevel(i) + '/' + wMax(i))}` : `Max level ${gold(wMax(i))}`) + `<div class="ds">Mastery: <b style="color:var(--pink)">${W_MASTERY[W.id].name}</b> — ${W_MASTERY[W.id].desc}</div>`, '', '', weaponMastered(i) ? 'MAX' : S.weapons[W.id] ? 'Lv' + weaponLevel(i) : '')) };
  },
  skills: () => ({
    text: `<p>Skills are the buttons in the bottom bar (only while you're looking at the egg). They unlock at deeper layers. Tap one, then wait for it to recharge.</p>`,
    items: SKILLS.map((s, i) => S.maxLayer < s.unlock ? hidCard(`Unlocks at layer ${s.unlock}`) : card(s.icon, s.name, `<div class="ds clamp">${s.desc}</div>` + st(`Cooldown ${gold(fmtTime(s.cd * D.cdMul))}`, s.dur ? `Lasts ${gold(s.dur + 's')}` : '', `Layer ${gold(s.unlock)}`), '', S.maxLayer < s.unlock ? 'dim' : '')),
  }),
  layers: () => ({
    text: `<p>100 layers in 10 acts, each a tougher, rarer material; every 10th is a boss. After 100 the sequence returns as <em>Ascended</em>, <em>Eternal</em>… You've reached layer <em>${S.maxLayer}</em>; unseen layers stay hidden.</p>`, cls: 'one',
    items: [...Array(10)].map((_, a) => {
      const first = a * 10 + 1, known = S.maxLayer >= first, cur = Math.floor(((S.layer - 1) % 100) / 10) === a;
      const rows = [...Array(10)].map((_, k) => { const L = first + k, seen = S.maxLayer >= L || L <= 3, th = layerTheme(L); return `<span class="${th.boss ? 'boss' : ''}${S.layer === L ? ' cur' : ''}">${L}. ${seen ? th.name : '???'}${th.boss ? ' ★' : ''}</span>`; }).join('');
      return `<div class="card${known ? '' : ' locked'}">${known ? `<img class="ic" src="${eggPreviewURL(first)}">` : img('qmark', 'ic')}<div class="info"><div class="nm">Act ${a + 1}: ${known ? ACTS[a] : '???'}</div><div class="ds">Layers ${first}–${first + 9}${cur ? ' · <span style="color:var(--gold)">you are here</span>' : ''}</div><div class="lyrlist">${rows}</div></div></div>`;
    }),
  }),
  events: () => ({
    text: `<p>Random things happen while you play. Keep an eye on the sky.</p>`,
    items: [
      card('monkey:9', 'Golden Monkey', `<div class="ds">Click it before it escapes! Frenzy (everything x${fmt(1 + (BAL.frenzyMul - 1) * D.goldPow, true)} for ${Math.round(BAL.frenzyDur * D.goldDur)}s), Lucky dust, Tap Storm (taps x${fmt(BAL.stormMul * D.goldPow)}), Crack Attack, or rarely a Yolk.</div>`),
      card('chest', 'Treasure Chest', `<div class="ds">Lands by the nest. Click within 25s for a few minutes' worth of dust.</div>`),
      card('fire', 'Meteor Shower', `<div class="ds">Eight space rocks slam into the egg for free damage.</div>`),
      card('scroll', 'Monkey Strike', `<div class="ds clamp">With 15+ monkeys they may strike for 30s. Negotiate: pay up (x2 for a minute), offer cheap bananas, give a speech, or wait.</div>`),
      S.maxLayer < 40 ? hidCard('Reach layer 40') : card('talk', 'The Egg Speaks', `<div class="ds clamp">From layer 40 the egg sometimes talks back. Pick a reply: kind, cheeky or evil — each gives a different short boost.</div>`),
      S.maxLayer < 60 ? hidCard('Reach layer 60') : card('egg', 'Rival Egg', `<div class="ds clamp">From layer 60 a rival egg may taunt you from the hills. Sabotage it (20s, 70% win), pelt it with tomatoes for a chest, or ignore it.</div>`),
      !featureOn('weak') ? hidCard(`Unlocks when you ${reqText(FEATURES.weak.unlock)}`) : card('target', 'Boss Weak Spots', `<div class="ds clamp">From layer ${FEATURES.weak.unlock.layer}, boss eggs grow glowing cracks. Each takes ${BAL.weakHits} hits at x${fmt(D.weakMul || BAL.weakMul, true)} damage. New ones rotate into view as the egg turns.</div>`),
      S.maxLayer < 12 ? hidCard('Reach layer 12') : card('star', 'The Dodgy Egg', `<div class="ds clamp">Sometimes the egg hops around the nest for ${12}s. Hits do x3. Land 10 to win dust.</div>`),
      S.maxLayer < 20 ? hidCard('Reach layer 20') : card('zzz', 'The Egg Wakes Up', `<div class="ds clamp">A groggy egg in a nightcap hides in a dream bubble (hits muffled) and snores monkeys away. Tap the glowing spots in order; a wrong tap starts over, and dark spots can't be tapped while it dozes.</div>`),
      S.maxLayer < 10 ? hidCard('Reach layer 10') : card('zzz', 'Napping Monkeys', `<div class="ds clamp">A monkey may nap on the egg (monkeys -15%). Tap it 3 times to wake it up for a little dust.</div>`),
      ...WEATHERS.map(w => S.maxLayer < w.layer ? hidCard(`Reach layer ${w.layer}`) : card(w.icon, w.name, `<div class="ds clamp">${w.desc} About ${w.dur}s.</div>`)),
      card('eye', 'Secrets', `<div class="ds">${ACHS.filter(a => a.secret).length} hidden secrets, +${BAL.secretPct * 100}% each. Poke, type, spin. Found: ${Object.keys(S.secrets).length}.</div>`),
      card('scroll|IV', 'Lore', `<div class="ds">Boss layers reveal fragments of the egg's story. Read them in the Codex.</div>`)],
  }),
  upgrades: () => ({
    text: `<p>Upgrades are one-time buys (reset on prestige). The badge on each icon tells you what it does. Locked ones are listed under COMING UP with what you need to do.</p>`,
    items: [['monkey:2|x2', 'Monkey training', `Doubles one kind of monkey, at ${BAL.tierAt.slice(0, 5).join(', ')}… owned.`], ['fist|x2', 'Tap upgrades', 'Double tap damage. Unlock by tapping a lot.'], ['monkey|+1%', 'Monkey See / Do', 'Taps also deal a slice of monkey damage.'], ['eye|+2%', 'Critical chance', 'More crits. Unlock by landing crits.'], ['bomb|x1.5', 'Critical damage', 'Crits hit even harder.'], ['gem|+10%', 'Dust upgrades', 'More dust per hit. Unlock by going deeper.'], ['banana|+10%', 'Swarm upgrades', 'All monkeys hit harder. Unlock with big swarms.'], ['scroll|I', 'Depth Charts', 'Pricey but strong: one per boss layer cracked.'], ['feather|+10%', 'Golden upgrades', 'More Golden Monkeys, longer boosts.'], ['fire|UP', 'Combo upgrades', 'Combos build faster.']].map(([i, n, d]) => card(i, n, `<div class="ds clamp">${d}</div>`)),
  }),
  auto: () => ({
    text: `<p>Automation machines play for you. The Automation screen opens at <em>layer ${FEATURES.auto.unlock.layer}</em>; more machines unlock as you go deeper and prestige. Every machine has an on/off switch, and switched-on machines keep working while the game is closed.</p>`,
    items: AUTOS.map(a => !autoUnlocked(a.id) ? hidCard(`Unlocks when you ${reqText(a.unlock)}`) : card(a.icon, a.name, `<div class="ds clamp">${a.desc(Math.max(1, S.auto[a.id] || 1))}</div>` + st(`Cost ${gold(fmt(a.base))}`, autoUnlocked(a.id) ? (S.auto[a.id] ? '<span style="color:var(--good)">Owned</span>' : 'Available') : `Needs: ${reqText(a.unlock)}`), '', autoUnlocked(a.id) ? '' : 'dim')),
  }),
  adventure: () => ({
    text: `<p>Bigger systems open up as you progress. Until then they stay hidden as ??? in the menu.</p>`,
    items: [
      !featureOn('expeditions') ? hidCard(`Unlocks when you ${reqText(FEATURES.expeditions.unlock)}`) : card('map', 'Expeditions', `<div class="ds clamp">Send ${Math.round(BAL.expShare * 100)}% of your swarm on a timed trip (15 min – 12 h, real time). They come back with 1.6x–3.5x the dust they'd have made, plus relic and Yolk chances.</div>` + st(featureOn('expeditions') ? '<span style="color:var(--good)">Unlocked</span>' : `Needs: ${reqText(FEATURES.expeditions.unlock)}`)),
      !featureOn('relics') ? hidCard(`Unlocks when you ${reqText(FEATURES.relics.unlock)}`) : card('shard', 'Relics', `<div class="ds clamp">${RELICS.length} ancient relics with permanent bonuses, up to level ${RELIC_MAX}. They drop from boss layers and expeditions, getting rarer as your collection grows (next find: ${Math.round(relicOdds(BAL.relicBoss) * 1000) / 10}% per boss). Kept forever.</div>` + st(featureOn('relics') ? '<span style="color:var(--good)">Unlocked</span>' : `Needs: ${reqText(FEATURES.relics.unlock)}`)),
      !featureOn('challenges') ? hidCard(`Unlocks when you ${reqText(FEATURES.challenges.unlock)}`) : card('trophy', 'Challenges', `<div class="ds clamp">${CHALLENGES.length} special eggs with strange rules (no taps, evil only, everything 5x pricier…). Reach the goal layer for a permanent reward.</div>` + st(featureOn('challenges') ? '<span style="color:var(--good)">Unlocked</span>' : `Needs: ${reqText(FEATURES.challenges.unlock)}`)),
      !featureOn('daily') ? hidCard(`Unlocks when you ${reqText(FEATURES.daily.unlock)}`) : card('calendar', 'Daily Egg', `<div class="ds clamp">One bonus egg per real day: dust, a 7-day reward cycle (day 7 rolls a relic) and a random modifier for the day. Streaks earn cosmetics.</div>` + st(featureOn('daily') ? '<span style="color:var(--good)">Unlocked</span>' : `Needs: ${reqText(FEATURES.daily.unlock)}`)),
      !featureOn('market') ? hidCard(`Unlocks when you ${reqText(FEATURES.market.unlock)}`) : card('market', 'Egg Market', `<div class="ds clamp">Every ${BAL.marketEvery / 3600} hours a merchant brings 3 one-off deals: boosts, Yolks, relics, Streak Freezes, training manuals and rare cosmetics.</div>` + st(featureOn('market') ? '<span style="color:var(--good)">Unlocked</span>' : `Needs: ${reqText(FEATURES.market.unlock)}`)),
      !featureOn('wardrobe') ? hidCard(`Unlocks when you ${reqText(FEATURES.wardrobe.unlock)}`) : card('brush', 'Wardrobe', `<div class="ds clamp">Nest, sky and egg-aura cosmetics earned from secrets, real holidays, streaks, challenges and the Market. Purely for looks.</div>` + st(featureOn('wardrobe') ? '<span style="color:var(--good)">Unlocked</span>' : `Needs: ${reqText(FEATURES.wardrobe.unlock)}`)),
      !featureOn('infusion') ? hidCard(`Unlocks when you ${reqText(FEATURES.infusion.unlock)}`) : card('yolk', 'Yolk Infusion', `<div class="ds clamp">A bottomless Yolk sink: each level multiplies everything by x${INFUSE.mul}, and each costs ${INFUSE.grow}x more Yolks than the last.</div>` + st(featureOn('infusion') ? '<span style="color:var(--good)">Unlocked</span>' : `Needs: ${reqText(FEATURES.infusion.unlock)}`))],
  }),
  heroes: () => ({
    text: `<p>Heroes are legendary monkeys with unique powers. Recruit them with dust, then <em>train</em> them one at a time in real time: level 2 takes ${fmtTime(heroTrainTime(1))}, and each level after takes twice as long (level 10 needs ${fmtTime(heroTrainTime(9))}). Heroes are kept forever. They unlock from <em>layer ${FEATURES.heroes.unlock.layer}</em>, the last ones only after many prestiges.</p>`,
    items: HEROES.map(h => !heroUnlocked(h) && !heroLv(h.id) ? hidCard(`Unlocks when you ${reqText(h.unlock)}`) : card('hero:' + h.id, `${h.name}${heroLv(h.id) ? ` <span class="tag" style="color:var(--gold)">Lv ${heroLv(h.id)}</span>` : ''}`, `<div class="ds clamp">${h.desc(Math.max(1, heroLv(h.id)))}</div>` + st(heroUnlocked(h) ? (heroLv(h.id) ? '<span style="color:var(--good)">Recruited</span>' : 'Available') : `Needs: ${reqText(h.unlock)}`), '', heroUnlocked(h) ? '' : 'dim')),
  }),
  prestige: () => ({
    text: `<p>When progress slows, <em>lay a new egg</em>: restart from layer 1 and earn <b>Yolks</b> from all the dust you've ever collected. Each Yolk ever earned = <em>+${BAL.yolkPct * 100}% forever</em>. Spend Yolks on the tree below and on Infusion — spending never lowers the bonus. Next Yolk at <em>${fmt(nextYolkAt())}</em> total dust.</p>`,
    items: TREE.map(n => !S.tree[n.id] && !treeAvail(n) ? hidCard('Buy the node above it first') : card(n.icon === 'monkey' ? 'monkey:0' : n.icon, n.name + (S.tree[n.id] ? ' <span class="tag" style="color:var(--good)">owned</span>' : ''), `<div class="ds clamp">${n.desc}</div>` + st(`Cost ${gold(n.cost + ' Yolk' + (n.cost > 1 ? 's' : ''))}`))),
  }),
  seasons: () => {
    const se = curSeason(), ho = curHoliday();
    const S4 = [['spring', 'Spring', 'Mar–May · cherry petals'], ['summer', 'Summer', 'Jun–Aug · fireflies & pollen'], ['autumn', 'Autumn', 'Sep–Nov · falling leaves'], ['winter', 'Winter', 'Dec–Feb · snow & pines']];
    const H = [['halloween', 'Oct 15 – Nov 2 · witch hats, bats, pumpkins'], ['winterfest', 'Nov 25 – Dec 30 · Santa hats, lights, presents'], ['newyear', 'Dec 31 – Jan 2 · party hats, fireworks'], ['valentine', 'Feb 7 – 15 · floating hearts'], ['stpatrick', 'Mar 14 – 18 · clovers, lucky hats'], ['eggfest', 'Around Easter · bunny ears, painted layers']];
    return { text: `<p>The game follows your real calendar and clock. Seasons give a small bonus; any holiday gives <em>+15% to everything</em>. Preview them in Settings.</p>`,
      items: [...S4.map(([id, n, d]) => card('leaf', n + (id === se ? ' <span class="tag" style="color:var(--good)">NOW</span>' : ''), `<div class="ds clamp">${d}</div>` + st(`Bonus: ${gold(SEASON_BONUS[id])}`))), ...H.map(([id, d]) => card('gift', HOLIDAY_NAMES[id] + (id === ho ? ' <span class="tag" style="color:var(--good)">NOW</span>' : ''), `<div class="ds clamp">${d}</div>` + st('Everything ' + gold('+15%'))))] };
  },
};
// encyclopedia sections for systems you haven't reached yet stay hidden
function wikiLock(id) {
  if (id === 'skills' && S.maxLayer < SKILLS[0].unlock) return { layer: SKILLS[0].unlock };
  if (id === 'auto' && !featureOn('auto')) return FEATURES.auto.unlock;
  if (id === 'heroes' && !featureOn('heroes')) return FEATURES.heroes.unlock;
  if (id === 'adventure' && !featureOn('expeditions')) return FEATURES.expeditions.unlock;
  return null;
}
PANELS.wiki = {
  sig() { return wikiSec + '|' + S.maxLayer + '|' + S.monkeys.map(n => n > 0 ? 1 : 0).join('') + '|' + Object.keys(S.weapons).length + '|' + Object.keys(S.tree).length + '|' + Object.keys(S.auto).length + '|' + Object.keys(S.unlocked).length + '|' + heroCount(); },
  screen() {
    const lk = wikiLock(wikiSec), w = lk ? { text: `<p>Unlocks when you ${reqText(lk)}.</p>`, items: [] } : (WIKI[wikiSec] || WIKI.basics)();
    const sec = WIKI_SECS.find(s => s[0] === wikiSec) || WIKI_SECS[0];
    return { title: 'ENCYCLOPEDIA', sub: '', head: chipNav(WIKI_SECS.map(([id, n, ic]) => wikiLock(id) ? [id, '???', 'qmark'] : [id, n.toUpperCase(), ic]), wikiSec, 'wiki', 'ico'), intro: w.text, introTitle: lk ? '???' : sec[1], introIcon: lk ? 'qmark' : sec[2], items: w.items };
  },
  update() { },
};

/* ---------- go ---------- */
const _buildUI = buildUI;
buildUI = function () { _buildUI(); initTips(); };
startWhenFontsReady();

/* ============================================================
   UI (part 2) — Heroes, Daily Egg, Egg Market, Wardrobe screens
   ============================================================ */
const yolkCost = (v, key) => `<div class="cost${S.yolks >= v ? '' : ' no'}" ${key ? `id="cb_${key}"` : ''}>${img('yolk')}<span class="v">${fmt(v)}</span><span class="eta">Yolks · you have ${fmt(S.yolks)}</span></div>`;
SUB.wardrobe = 'nest';

PANELS.heroes = {
  sig() { return featureOn('heroes') + '|' + JSON.stringify(S.heroes) + '|' + (S.training ? S.training.id : '') + '|' + HEROES.map(h => heroUnlocked(h) ? 1 : 0).join(''); },
  screen() {
    const tr = S.training, items = HEROES.map(h => {
      const lv = heroLv(h.id), ic = 'hero:' + h.id;
      if (!heroUnlocked(h)) return lockedCard(ic, h.name, `Unlocks when you ${reqText(h.unlock)}`, h.desc(1));
      if (!lv) return C(ic, h.name, `<div class="ds short-hide" style="color:var(--cyan)">${h.title}</div><div class="ds">${h.desc(1)}</div>${costBlock('h' + h.id, () => heroPrice(h))}`, `<button class="btn" data-act="recruitH" data-id="${h.id}" data-ck="h${h.id}">Recruit</button>`);
      const lvl = `<span style="color:var(--gold)">Lv ${lv}</span>`;
      if (lv >= BAL.heroMax) return C(ic, h.name, `<div class="ds short-hide" style="color:var(--cyan)">${h.title}</div><div class="ds">${h.desc(lv)}</div><div class="ds" style="color:var(--good)">★ MAX LEVEL — a true legend</div>`, '', '', '', 'MAX');
      if (tr && tr.id === h.id) return C(ic, h.name, `<div class="ds short-hide" style="color:var(--cyan)">${h.title}</div><div class="ds">${h.desc(lv)}</div><div class="ds" id="hTl_${h.id}"></div><div class="prog"><i id="hTp_${h.id}"></i></div>`, '', 'training', '', 'Lv' + lv);
      return C(ic, h.name, `<div class="ds short-hide" style="color:var(--cyan)">${h.title}</div><div class="ds">${h.desc(lv)}</div><div class="ds">Train ${lvl} → ${lv + 1}: ${fmtTime(heroTrainTime(lv))}${tr ? ' (after the current training)' : ''}</div>${costBlock('t' + h.id, () => heroTrainCost(lv))}`,
        `<button class="btn" data-act="trainH" data-id="${h.id}" data-ck="t${h.id}" ${tr ? 'data-block="1"' : ''}>Train</button>`, '', '', 'Lv' + lv);
    });
    const head = tr ? `<div class="status">${img('hero:' + tr.id, '', 'width:48px;height:48px')}<div class="info"><b>Training: ${HERO_BY_ID[tr.id].name} → level ${heroLv(tr.id) + 1}</b><div class="ds" id="hTrainTxt"></div><div class="prog"><i id="hTrainProg"></i></div></div></div>`
      : `<div class="status">${img('hero', '', 'width:48px;height:48px')}<div class="info"><b>The training ground is empty.</b><div class="ds long">Train one hero at a time. Each level takes twice as long as the last, and training keeps going while the game is closed. Heroes are never lost when you prestige.</div></div></div>`;
    return { title: 'MONKEY HEROES', sub: `${heroCount()} of ${HEROES.length} recruited · legendary monkeys with unique powers`, head, items };
  },
  update() {
    const tr = S.training; if (!tr) return;
    const left = trainLeft(), tot = (tr.end - tr.start) / 1000, pc = clamp(100 - left / tot * 100, 0, 100).toFixed(1) + '%';
    const t1 = $('#hTrainTxt'); if (t1) t1.textContent = left > 0 ? `${fmtTime(left)} left` : 'Done! Levelling up...';
    const p1 = $('#hTrainProg'); if (p1) p1.style.width = pc;
    const t2 = $('#hTl_' + tr.id); if (t2) t2.innerHTML = `<span style="color:var(--cyan)">Lv ${heroLv(tr.id)} → ${heroLv(tr.id) + 1}</span> · ${fmtTime(left)}`;
    const p2 = $('#hTp_' + tr.id); if (p2) p2.style.width = pc;
  },
};

function toMidnight() { const d = new Date(), n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); return (n - d) / 1000; }
PANELS.daily = {
  sig() { return featureOn('daily') + '|' + JSON.stringify(S.daily) + '|' + dayNum(); },
  screen() {
    const ready = dailyReady(), mod = dailyActive(), next = ready ? dailyNextStreak() : S.daily.streak, pos = ((Math.max(1, next) - 1) % 7);
    const top = ready
      ? `<div class="card dailyc">${img('calendar', 'ic')}<div class="info"><div class="nm">Today's egg is ready!</div><div class="ds">Streak day <b style="color:var(--gold)">${next}</b>: about <b style="color:var(--gold)">${dailyMinutes(next)} min</b> of income + today's reward.<span class="long"> Cracking it also reveals today's random modifier.</span></div><div style="margin-top:8px"><button class="btn" data-act="claimDaily">Crack the Daily Egg</button></div></div></div>`
      : `<div class="card dailyc">${img(mod ? mod.icon : 'calendar', 'ic')}<div class="info"><div class="nm">Today: ${mod ? mod.name : '—'}</div><div class="ds">${mod ? mod.desc : ''} Active until midnight.</div><div class="ds">Next Daily Egg in <b style="color:var(--gold)" id="dNext"></b></div></div></div>`;
    const cyc = DAILY_CYCLE.map((c, i) => `<div class="sday${i < pos || (!ready && i === pos) ? ' got' : ''}${i === pos ? ' now' : ''}">${img(c.icon)}<b>DAY ${c.d}</b><span>${c.txt}</span></div>`).join('');
    const ms = [[7, 'Sparkles aura'], [30, 'Solid Gold Nest'], [100, 'Royal Glow aura']].find(([n]) => S.daily.best < n);
    const html = top + `<div class="streak">${cyc}</div>` +
      `<div class="grid2 dgrid" style="margin-top:10px"><div class="tog">Current streak<span style="color:var(--gold)">${S.daily.streak} day${S.daily.streak === 1 ? '' : 's'}</span></div><div class="tog">Best streak<span style="color:var(--gold)">${S.daily.best}</span></div>` +
      `<div class="tog short-hide">Streak Freezes ${img('clock', '', 'width:18px;height:18px;vertical-align:-3px')}<span style="color:var(--gold)">${S.daily.freeze} / 3</span></div><div class="tog short-hide">Next milestone<span style="color:var(--gold)">${ms ? `${ms[0]} days: ${ms[1]}` : 'all earned!'}</span></div></div>` +
      `<div class="note dnote" style="margin-top:10px">Miss a day and the streak restarts — unless you hold a Streak Freeze from the Egg Market. Rewards cycle every 7 days; day 7 rolls for a relic.</div>`;
    return { free: true, title: 'DAILY EGG', sub: 'One bonus egg per real day.', html };
  },
  update() { const el = $('#dNext'); if (el) el.textContent = fmtTime(toMidnight()); },
};

PANELS.market = {
  sig() { return featureOn('market') + '|' + JSON.stringify(S.market.stock) + '|' + S.yolks + '|' + (S.training ? 1 : 0) + '|' + (S.exp ? expLeft() > 0 : 0) + '|' + S.daily.freeze; },
  screen() {
    const items = S.market.stock.map((it, i) => {
      const d = DEAL_BY_ID[it.id], p = dealPrice(it), ok = dealUsable(it);
      let name = d.name, icon = d.icon, desc = d.desc;
      if (it.id === 'skin') { const [slot, id] = it.skin.split(':'), c = COSMETICS[slot].find(c => c.id === id); name = c.name; icon = 'cos:' + it.skin; desc = `Market-only ${slot === 'aura' ? 'egg aura' : slot} cosmetic.`; }
      if (it.id === 'omelette') desc = `+${omeletteYolks()} Yolk${omeletteYolks() > 1 ? 's' : ''}. ${d.desc}`;
      if (it.sold) return C(icon, `${name} <span class="tag" style="color:var(--good)">SOLD</span>`, `<div class="ds">${desc}</div>`, '', 'dim', '', '✓');
      const price = p.cur === 'dust' ? costBlock('d' + i, () => dealPrice(it).v) : yolkCost(p.v);
      return C(icon, name, `<div class="ds clamp">${desc}</div>${ok ? '' : `<div class="req">${dealWhyNot(it)}</div>`}${price}`,
        `<button class="btn" data-act="buyDeal" data-i="${i}" ${p.cur === 'dust' ? `data-ck="d${i}"` : ''} ${!ok ? 'data-block="1" disabled' : p.cur === 'yolk' && S.yolks < p.v ? 'disabled' : ''}>Buy</button>`);
    });
    const head = `<div class="status">${img('market', '', 'width:48px;height:48px')}<div class="info"><b>"${pick(MERCHANT_LINES)}"</b><div class="ds">New stock in <span style="color:var(--gold)" id="mkNext"></span><span class="long">. Each deal can be bought once.</span></div></div></div>`;
    return { title: 'EGG MARKET', sub: `Fresh deals every ${BAL.marketEvery / 3600} hours, even while you're away.`, head, items, empty: 'The merchant is restocking...' };
  },
  update() { const el = $('#mkNext'); if (el) el.textContent = fmtTime(Math.max(0, (S.market.next - Date.now()) / 1000)); },
};

PANELS.wardrobe = {
  sig() { return SUB.wardrobe + '|' + JSON.stringify(S.cos) + '|' + COS_SLOTS.map(([s]) => COSMETICS[s].map(c => cosOwned(s, c) ? 1 : 0).join('')).join(''); },
  screen() {
    const slot = SUB.wardrobe, cur = cosDef(slot).id;
    const items = COSMETICS[slot].map(c => {
      const ic = `cos:${slot}:${c.id}`;
      if (!cosOwned(slot, c)) return lockedCard(ic, c.name, c.src);
      const on = cur === c.id;
      return C(ic, c.name + (on ? ' <span class="tag" style="color:var(--good)">EQUIPPED</span>' : ''), `<div class="ds">${c.src === 'Default' ? 'The classic look.' : 'Earned: ' + c.src}</div>`, on ? '' : `<button class="btn" data-act="equipCos" data-id="${slot}:${c.id}">Equip</button>`, (on ? 'equip' : '') + ` k_cos_${slot}_${c.id}`, '', on ? '✓' : '');
    });
    const [n, all] = cosCount();
    return { title: 'WARDROBE', sub: `${n} of ${all} cosmetics collected · purely for looks`, right: chipNav(COS_SLOTS.map(([id, nm]) => [id, nm]), slot), items };
  },
  update() { },
};

/* ---------- Monkey Hall (in the Codex) ---------- */
function hallItems() {
  const out = MONKEYS.map((M, i) => {
    if (!S.hall[i] && !S.monkeys[i]) return lockedCard('lock', '???', i >= 12 && monkeyGated(i) ? `Appears at layer ${M.unlockLayer}` : 'Not hired yet');
    return C('monkey:' + i, `${M.name}<span class="tag" style="color:${M.align === 'evil' ? 'var(--bad)' : 'var(--pink)'}">${M.align === 'evil' ? '★ evil' : '♥ cute'}</span>`, `<div class="ds" style="font-style:italic">"${(typeof MONKEY_FACTS !== 'undefined' && MONKEY_FACTS[i]) || M.desc}"</div><div class="ds">Biggest swarm: <span style="color:var(--gold)">${fmt(Math.max(S.hall[i] || 0, S.monkeys[i]))}</span></div>`, '', '', '', fmt(Math.max(S.hall[i] || 0, S.monkeys[i])));
  });
  HEROES.forEach(h => out.push(heroLv(h.id) ? C('hero:' + h.id, `${h.name}<span class="tag" style="color:var(--gold)">★ hero</span>`, `<div class="ds" style="font-style:italic">"${h.lines[1]}"</div><div class="ds">${h.title} · level <span style="color:var(--gold)">${heroLv(h.id)}</span></div>`, '', '', '', 'Lv' + heroLv(h.id)) : lockedCard('lock', '???', featureOn('heroes') ? 'Recruit it in Heroes' : `Unlocks when you ${reqText(FEATURES.heroes.unlock)}`)));
  return out;
}
const _codexScreen = PANELS.codex.screen, _codexSig = PANELS.codex.sig;
PANELS.codex.sig = () => _codexSig() + '|' + JSON.stringify(S.hall) + '|' + heroCount();
PANELS.codex.screen = function () {
  const sp = SUB.codex === 'hall' ? { title: 'CODEX', sub: 'Every monkey you have ever hired, and every hero you have met.', items: hallItems(), cls: '' } : _codexScreen();
  const normal = ACHS.filter(a => !a.secret), secret = ACHS.filter(a => a.secret), seen = MONKEYS.filter((_, i) => S.hall[i] || S.monkeys[i]).length + heroCount();
  sp.right = chipNav([['ach', `ACHIEVEMENTS ${normal.filter(a => S.ach[a.id]).length}/${normal.length}`], ['sec', `SECRETS ${secret.filter(a => S.ach[a.id]).length}/${secret.length}`], ['lore', `LORE ${S.lore.length}`], ['hall', `MONKEY HALL ${seen}/${MONKEYS.length + HEROES.length}`]], SUB.codex);
  return sp;
};

/* ---------- actions ---------- */
const ACTS2 = {
  recruitH: (el, id) => { if (!recruitHero(id)) nope(el); },
  trainH: (el, id) => { if (!trainHero(id)) nope(el); },
  claimDaily: el => { if (!claimDaily()) nope(el); },
  buyDeal: (el, id, i) => { if (!buyDeal(i)) nope(el); },
  equipCos: (el, id) => { const [s, c] = id.split(':'); if (!equipCos(s, c)) nope(el); },
  talk: (el, id, i) => answerTalk(i),
  rival: (el, id) => rivalAct(id, +el.dataset.cost || 0),
  strikeBanana: el => { if (!strikeBanana(+el.dataset.cost)) nope(el); },
  strikeSpeech: () => strikeSpeech(),
};

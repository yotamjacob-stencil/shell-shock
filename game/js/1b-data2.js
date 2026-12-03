/* ============================================================
   DATA (part 2) — heroes, daily egg, market, cosmetics, choice events
   ============================================================ */
Object.assign(BAL, {
  heroPrice: 2, heroTrain: 3600, heroGrow: 2.0, heroMax: 10, heroTrainMin: 4,
  weakMul: 5, weakHits: 3, weakSimShare: 0.15, megaEvery: 25, megaMul: 10, flingEvery: 20,
  marketEvery: 4 * 3600,
  dailyMin: 10, dailyStep: 2, dailyMax: 30,
}, (typeof BAL_OVERRIDE !== 'undefined') ? BAL_OVERRIDE : {});

Object.assign(FEATURES, {
  wardrobe: { name: 'Wardrobe', icon: 'brush', unlock: { layer: 35 }, blurb: 'Dress up your nest, sky and egg. Cosmetics are earned from secrets, holidays, streaks and milestones.' },
  weak: { name: 'Boss Weak Spots', icon: 'target', unlock: { layer: 30 }, blurb: 'Glowing cracks appear on boss eggs. Tap them for x5 damage. The egg keeps turning, so new ones rotate into view.' },
  daily: { name: 'Daily Egg', icon: 'calendar', unlock: { layer: 55 }, blurb: 'Crack a bonus egg once a day for dust and a random modifier. Keep a streak going for relics and cosmetics.' },
  heroes: { name: 'Monkey Heroes', icon: 'hero', unlock: { layer: 80 }, blurb: 'Recruit legendary monkeys with unique abilities. They level up slowly through real-time training and are never lost.' },
  market: { name: 'Egg Market', icon: 'market', unlock: { prestiges: 2 }, blurb: 'A shady merchant monkey brings 3 new one-off deals every 4 hours: boosts, relics, rare cosmetics.' },
});

/* ---------- MONKEY HEROES ---------- */
// lv = 1..10. eff() returns the bonus at that level; desc() explains it.
const HEROES = [
  { id: 'captain', name: 'Captain Bonk', title: 'Tap Commander', unlock: { layer: 80 }, align: 'cute', wing: 'feather', wc: '#ffffff', wc2: '#bcd8ff', acc: 'cap',
    pal: { o: '#1a0f0a', b: '#7a4a24', l: '#b07840', f: '#f6c99a', e: '#101830', w: '#ffffff', p: '#ff9aa2', m: '#7a2a2a' },
    desc: lv => `Taps +${10 * lv}%. Every ${BAL.megaEvery}th tap is a x${BAL.megaMul} MEGA BONK.`, eff: lv => ({ tapMul: 1 + .1 * lv, mega: 1 }),
    lines: ['Atten-HUT! Fingers ready! BONK on my mark!', 'I\'ve bonked eggs on three continents, soldier.', 'MEGA BONK incoming! Cover your #@$% ears!', 'Discipline. Precision. Unreasonable violence against eggs.'] },
  { id: 'bertha', name: 'Banana Bertha', title: 'Swarm Mother', unlock: { layer: 85 }, align: 'cute', wing: 'feather', wc: '#fff0f8', wc2: '#ffc0e0', acc: 'bow',
    pal: { o: '#2a1710', b: '#a8643a', l: '#d89a60', f: '#ffd8b8', e: '#1a0f0a', w: '#ffffff', p: '#ff7aa2', m: '#8a2a3a' },
    desc: lv => `All monkeys +${7 * lv}% damage. She packs them lunches.`, eff: lv => ({ monkeyAll: 1 + .07 * lv }),
    lines: ['Did everyone eat? Nobody bonks on an empty stomach.', 'KEVIN. Put a jacket on. It\'s windy at altitude.', 'My babies are working SO hard. Look at them go!', 'If that egg hurts one of my monkeys, I swear to #@$%...'] },
  { id: 'kevinp', name: 'Kevin the Pirate', title: 'Treasure Hunter', unlock: { layer: 90 }, align: 'evil', wing: 'feather', wc: '#f0e0c0', wc2: '#b09060', acc: 'pirate',
    pal: { o: '#1a0c06', b: '#7a4a20', l: '#a87038', f: '#f0c090', e: '#140a04', w: '#ffffff', p: '#ff8080', m: '#5a1a1a' },
    desc: lv => `Treasure chests worth +${20 * lv}%. Comes with a parrot that swears.`, eff: lv => ({ chest: 1 + .2 * lv }),
    lines: ['Arrr! Yes, I\'m a different Kevin. Long story.', 'PARROT: SQUAWK! #@$% THE EGG! #@$% THE EGG!', 'X marks the spot. The spot is the egg. It\'s always the egg.', 'PARROT: Polly wants a #@$%ing cracker! ...Polly wants an EGG.'] },
  { id: 'doctor', name: 'Doctor Crack', title: 'Weak-Spot Surgeon', unlock: { layer: 100 }, align: 'evil', wing: 'mech', wc: '#d8e0f0', wc2: '#8a98b8', acc: 'goggles',
    pal: { o: '#101420', b: '#5a6a7a', l: '#8aa0b0', f: '#e8e0d0', e: '#30ff90', w: '#ffffff', p: '#ff8aa0', m: '#303848' },
    desc: lv => `Weak spots deal x${BAL.weakMul + lv} instead of x${BAL.weakMul}.${lv >= 5 ? ' They also appear on every 5th layer.' : ' At level 5 they also appear on every 5th layer.'}`, eff: lv => ({ weak: lv }),
    lines: ['Scalpel. Hammer. Bigger hammer.', 'I see a hairline fracture. Let\'s make it a canyon.', 'Trust me, I\'m a doctor. Of what? Cracking. Obviously.', 'Fascinating... the egg is screaming. Ha ha HA!'] },
  { id: 'luck', name: 'Lady Luck', title: 'Golden Gambler', unlock: { layer: 110 }, align: 'cute', wing: 'feather', wc: '#fff8d0', wc2: '#ffd34e', acc: 'tiara',
    pal: { o: '#3a2400', b: '#d89a30', l: '#ffd070', f: '#fff0d0', e: '#3a2000', w: '#ffffff', p: '#ff9a9a', m: '#8a3a00' },
    desc: lv => `Golden Monkeys ${2 * lv}% more often. Lucky rewards +${15 * lv}%.`, eff: lv => ({ goldFreq: 1 - .02 * lv, lucky: 1 + .15 * lv }),
    lines: ['Feeling lucky, darling? I always am.', 'Seven is my number. Also every other number.', 'Blow on the dice! ...that\'s an egg. Blow on it anyway.', 'Luck is just skill wearing a sparkly dress.'] },
  { id: 'grandma', name: 'Grandma Gorilla', title: 'Night Shift', unlock: { prestiges: 3 }, priceLayer: 75, align: 'cute', wing: 'feather', wc: '#e8e8f0', wc2: '#b0b0c8', acc: 'bun',
    pal: { o: '#1a1418', b: '#5a5060', l: '#8a8090', f: '#e8d0c0', e: '#1a1418', w: '#ffffff', p: '#ff9aa2', m: '#6a2a3a' },
    desc: lv => `While the game is closed: +${3 * lv}% efficiency and +${lv}h max time.`, eff: lv => ({ offEff: .03 * lv, offCap: 3600 * lv }),
    lines: ['Go to sleep, dear. Grandma will keep bonking.', 'Back in my day the eggs were HARDER. Uphill. Both ways.', 'I knitted the egg a sweater. Then I bonked it.', 'Who wants cookies? Nobody gets cookies until this layer breaks.'] },
  { id: 'accountant', name: 'The Accountant', title: 'Cost Cutter', unlock: { layer: 120 }, align: 'evil', wing: 'bat', wc: '#3a3a4a', wc2: '#6a6a80', acc: 'specs',
    pal: { o: '#0e0e16', b: '#4a4a5a', l: '#6a6a80', f: '#e0d0c0', e: '#101018', w: '#ffffff', p: '#ff9aa2', m: '#3a2020' },
    desc: lv => `Monkeys, upgrades and weapons ${fmt(1.5 * lv, true)}% cheaper.`, eff: lv => ({ price: 1 - .015 * lv }),
    lines: ['I found a 2% discount in the couch cushions.', 'Banana expenses are up 400%. KEVIN.', 'Technically the egg owes us money.', 'Spreadsheets are just eggs you can\'t crack. I hate them.'] },
  { id: 'prof', name: 'Professor Yolk', title: 'Egg-sistential Scholar', unlock: { prestiges: 5 }, priceLayer: 90, align: 'cute', wing: 'feather', wc: '#f0f0ff', wc2: '#a0a0d0', acc: 'mortar',
    pal: { o: '#1a1020', b: '#8a6a4a', l: '#b8987a', f: '#f8e0c8', e: '#1a1020', w: '#ffffff', p: '#ffa0b0', m: '#5a2a2a' },
    desc: lv => `+${fmt(1.5 * lv, true)}% more Yolks every time you prestige.`, eff: lv => ({ yolk: 1 + .015 * lv }),
    lines: ['Which came first, the chicken or the egg? The MONKEY.', 'My thesis: eggs are 90% shell and 10% vibes.', 'Statistically, this layer will break. Eventually. Probably.', 'Class dismissed. Go bonk something.'] },
  { id: 'fling', name: 'Sir Fling', title: 'Banana Bombardier', unlock: { layer: 135 }, align: 'evil', wing: 'bat', wc: '#5a1a1a', wc2: '#a03030', acc: 'headband',
    pal: { o: '#160404', b: '#8a2a1a', l: '#c05030', f: '#ffc8a0', e: '#ffe000', w: '#ffffff', p: '#ff6000', m: '#2a0000' },
    desc: lv => `Throws a banana bomb every ${BAL.flingEvery}s worth ${fmt(1 + lv / 2, true)}s of monkey damage (while the game is open).`, eff: lv => ({ fling: 1 + lv / 2 }),
    lines: ['FIRE IN THE HOLE! It\'s a banana. It explodes now.', 'I don\'t throw bananas. I DELIVER them. At speed.', 'Potassium-powered ordnance, baby!', 'Nobody asked how the bananas explode. Good.'] },
  { id: 'twin', name: 'The Void Twin', title: 'Kevin from Another Dimension', unlock: { prestiges: 8, layer: 140 }, priceLayer: 140, align: 'evil', wing: 'bat', wc: '#1a0030', wc2: '#6a10c0', acc: 'void',
    pal: { o: '#000000', b: '#1a1028', l: '#3a2058', f: '#2a1a40', e: '#ff40ff', w: '#ffffff', p: '#8040ff', m: '#ff40ff' },
    desc: lv => `Everything +${4 * lv}%. Nobody knows how. Don't ask Kevin.`, eff: lv => ({ all: 1 + .04 * lv }),
    lines: ['In my dimension, the egg bonks YOU.', 'Hello, Kevin. I am also Kevin. We must never touch.', 'I have seen the inside of the egg. It is... more egg.', '#@$%. In my world that is a compliment.'] },
];
const HERO_BY_ID = {}; HEROES.forEach(h => HERO_BY_ID[h.id] = h);

/* ---------- DAILY EGG ---------- */
const DAILY_MODS = [
  { id: 'goldrush', name: 'Gold Rush', icon: 'coin', desc: 'Golden Monkeys appear twice as often.', eff: { goldFreq: .5 } },
  { id: 'fist', name: 'Fist Day', icon: 'fist', desc: 'Taps deal x2 damage.', eff: { tapMul: 2 } },
  { id: 'monkey', name: 'Monkey Business', icon: 'monkey:0', desc: 'Monkeys deal x1.5 damage.', eff: { monkeyAll: 1.5 } },
  { id: 'dusty', name: 'Dusty Day', icon: 'gem', desc: 'Dust gains +30%.', eff: { dustMul: 1.3 } },
  { id: 'sharp', name: 'Sharp Day', icon: 'star', desc: '+10% critical chance.', eff: { crit: .1 } },
  { id: 'treasure', name: 'Treasure Day', icon: 'chest', desc: 'Treasure chests are worth x3.', eff: { chest: 3 } },
  { id: 'surgery', name: 'Surgery Day', icon: 'target', desc: 'Weak spots deal double damage.', eff: { weakX: 2 } },
  { id: 'lazy', name: 'Lazy Sunday', icon: 'moon', desc: 'Closed-game earnings x2 (max 100%).', eff: { off: 2 } },
];
// rewards on each day of the 7-day streak cycle
const DAILY_CYCLE = [
  { d: 1, txt: 'Dust', icon: 'gem' }, { d: 2, txt: 'Dust + Golden Monkey', icon: 'goldm' }, { d: 3, txt: 'Dust + Yolk', icon: 'yolk' },
  { d: 4, txt: 'Dust + Frenzy', icon: 'star' }, { d: 5, txt: 'Dust + Yolks', icon: 'yolk' }, { d: 6, txt: 'Dust + Chest', icon: 'chest' }, { d: 7, txt: 'Relic roll!', icon: 'shard' },
];

/* ---------- EGG MARKET ---------- */
// price: { dust: minutes of income } or { yolk: fn() } ; ok(): can it be offered/bought
const MARKET_DEALS = [
  { id: 'espresso', name: 'Monkey Espresso', icon: 'banana', w: 3, desc: 'Monkeys deal x2 damage for 1 hour.', dust: 30 },
  { id: 'glitter', name: 'Bag of Glitter', icon: 'gem', w: 3, desc: 'Dust gains +50% for 1 hour.', dust: 20 },
  { id: 'whistle', name: 'Golden Whistle', icon: 'goldm', w: 2, desc: 'Summons a Golden Monkey right now.', dust: 4 },
  { id: 'omelette', name: 'Yolk Omelette', icon: 'yolk', w: 1, desc: 'A warm omelette made of pure Yolk.', dust: 45 },
  { id: 'relic', name: 'Mystery Relic', icon: 'shard', w: 1, desc: 'A random relic level. Pricier the more you own.', yolk: true },
  { id: 'freeze', name: 'Streak Freeze', icon: 'clock', w: 2, desc: 'Saves your Daily Egg streak if you miss one day.', dust: 8 },
  { id: 'manual', name: 'Training Manual', icon: 'scroll', w: 2, desc: 'Your hero in training finishes 2 hours sooner.', dust: 15 },
  { id: 'courier', name: 'Express Courier', icon: 'map', w: 2, desc: 'Your expedition squad comes back right now.', dust: 10 },
  { id: 'skin', name: 'Exotic Cosmetic', icon: 'brush', w: 1, desc: 'A Market-only cosmetic.', yolk: true },
];
const MERCHANT_LINES = ['Psst. Fresh deals. Don\'t ask where they fell off of.', 'Everything must go! Mostly because it\'s hot.', 'No refunds. No questions. No #@$%ing haggling.', 'Kevin\'s cousin\'s friend\'s monkey. Trusted source.'];

/* ---------- COSMETICS ---------- */
const seenHol = h => !!(S && S.seen && S.seen['hol_' + h]);
const COSMETICS = {
  nest: [
    { id: 'twig', name: 'Classic Twigs', src: 'Default', cols: ['#4a2a14', '#6b4220', '#8a5a2a', '#a87438', '#c89050'], inner: '#2a1608' },
    { id: 'straw', name: 'Golden Straw', src: 'Reach layer 35', cols: ['#6a4a10', '#9a7418', '#c89a24', '#e8c040', '#fff08a'], inner: '#3a2808', test: () => S.maxLayer >= 35 },
    { id: 'snow', name: 'Frosty Nest', src: 'Play during Winterfest', cols: ['#6a7aa8', '#9aaad0', '#c8d6f0', '#e8f0ff', '#ffffff'], inner: '#3a4a78', test: () => seenHol('winterfest') },
    { id: 'candy', name: 'Candy Corn Nest', src: 'Play during Spooktober', cols: ['#2a1a3a', '#c85a0a', '#ff8a1c', '#ffd34e', '#ffffff'], inner: '#1a0a20', test: () => seenHol('halloween') },
    { id: 'moss', name: 'Mossy Nest', src: 'Play in spring', cols: ['#1a3a1a', '#2a5a2a', '#3a7a32', '#5aa04a', '#8ad070'], inner: '#0e200e', test: () => !!(S.seen && S.seen.season_spring) },
    { id: 'cloud', name: 'Cloud Nest', src: 'Secret: poke the clouds', cols: ['#9ab0d8', '#c0d0ec', '#e0e8f8', '#f4f8ff', '#ffffff'], inner: '#7088b8', test: () => !!S.secrets.cloud },
    { id: 'gold', name: 'Solid Gold Nest', src: '30-day Daily Egg streak', cols: ['#7a4a00', '#b07800', '#e0a800', '#ffd34e', '#fff6b0'], inner: '#4a2a00', test: () => S.daily.best >= 30 },
    { id: 'neon', name: 'Neon Nest', src: 'Reach layer 150', cols: ['#10061e', '#3a0a5a', '#ff2ad8', '#2af0ff', '#ffffff'], inner: '#06020e', test: () => S.maxLayer >= 150 },
    { id: 'bone', name: 'Bone Nest', src: 'Egg Market exclusive', cols: ['#4a4038', '#8a8070', '#c8c0a8', '#e8e0c8', '#ffffff'], inner: '#2a2420', market: true },
  ],
  sky: [
    { id: 'auto', name: 'Natural Sky', src: 'Default' },
    { id: 'sunset', name: 'Eternal Sunset', src: 'Prestige once', cols: ['#2a1a5a', '#c8407a', '#ffb060'], test: () => S.prestiges >= 1 },
    { id: 'aurora', name: 'Aurora', src: 'Secret: play late at night', cols: ['#06122a', '#1a6a6a', '#7af0b0'], test: () => !!S.secrets.night },
    { id: 'candy', name: 'Cotton Candy', src: 'Play on Valen-Bonk Day', cols: ['#c8a0ff', '#ff9ad0', '#ffe0f0'], test: () => seenHol('valentine') },
    { id: 'clover', name: 'Lucky Green', src: 'Play on Lucky Clover Day', cols: ['#0a3a2a', '#2aa84a', '#d0ffb0'], test: () => seenHol('stpatrick') },
    { id: 'golden', name: 'Golden Hour', src: 'Complete 3 challenges', cols: ['#c8601c', '#ffb040', '#fff0a0'], test: () => Object.keys(S.chDone).length >= 3 },
    { id: 'void', name: 'The Void', src: 'Reach layer 100', cols: ['#000000', '#1a0a30', '#4a1a70'], test: () => S.maxLayer >= 100 },
    { id: 'galaxy', name: 'Galaxy', src: 'Egg Market exclusive', cols: ['#0a0420', '#3a1a6a', '#c04bff'], market: true },
  ],
  aura: [
    { id: 'none', name: 'No Aura', src: 'Default' },
    { id: 'sparkle', name: 'Sparkles', src: '7-day Daily Egg streak', test: () => S.daily.best >= 7 },
    { id: 'fire', name: 'Ring of Fire', src: 'Reach layer 75', test: () => S.maxLayer >= 75 },
    { id: 'snowy', name: 'Snow Globe', src: 'Play during Winterfest', test: () => seenHol('winterfest') },
    { id: 'hearts', name: 'Lovestruck', src: 'Play on Valen-Bonk Day', test: () => seenHol('valentine') },
    { id: 'bats', name: 'Bat Cloud', src: 'Play during Spooktober', test: () => seenHol('halloween') },
    { id: 'stars', name: 'Starfield', src: 'Secret: poke the moon', test: () => !!S.secrets.moon },
    { id: 'confetti', name: 'Party Time', src: 'Play during the New Year Bash', test: () => seenHol('newyear') },
    { id: 'heroic', name: 'Heroic Glow', src: 'Train any hero to level 10', test: () => Object.values(S.heroes || {}).some(h => h.lv >= BAL.heroMax) },
    { id: 'rainbow', name: 'Rainbow', src: 'Complete all challenges', test: () => Object.keys(S.chDone).length >= CHALLENGES.length },
    { id: 'crown', name: 'Royal Glow', src: '100-day Daily Egg streak', test: () => S.daily.best >= 100 },
    { id: 'bubbles', name: 'Bubble Bath', src: 'Egg Market exclusive', market: true },
  ],
};
const COS_SLOTS = [['nest', 'NEST'], ['sky', 'SKY'], ['aura', 'EGG AURA']];

/* ---------- CHOICE EVENTS ---------- */
// The egg talks back. Each answer maps to a small reward kind.
const EGG_TALK = [
  { q: 'Please stop hitting me. I have a family. Several omelettes depend on me.', a: [['Sorry!', 'soft'], ['No.', 'cheer'], ['Your family is next.', 'evil']] },
  { q: 'Do you even know what\'s inside me? Do YOU?', a: [['A yolk?', 'soft'], ['More dust. Hopefully.', 'cheer'], ['I will find out. Violently.', 'evil']] },
  { q: 'I\'ve been an egg for 4 billion years and THIS is how I\'m treated?', a: [['That\'s rough, buddy.', 'soft'], ['Happy birthday! *bonk*', 'cheer'], ['Should\'ve hatched sooner.', 'evil']] },
  { q: 'Knock knock.', a: [['Who\'s there?', 'soft'], ['*knocks back, harder*', 'cheer'], ['Not anymore.', 'evil']] },
  { q: 'Your monkeys are swearing at me. Is that legal?', a: [['I\'ll talk to them.', 'soft'], ['They learned it from me.', 'cheer'], ['#@$% yes it is.', 'evil']] },
  { q: 'If I give you a nice layer, will you go away?', a: [['Deal!', 'soft'], ['Give me ALL the layers.', 'cheer'], ['I don\'t negotiate with eggs.', 'evil']] },
  { q: 'I am not an egg. I am a misunderstood boulder.', a: [['Okay, boulder.', 'soft'], ['Boulders crack too!', 'cheer'], ['Then you won\'t mind THIS.', 'evil']] },
];
const EGG_REPLY = {
  soft: ['The egg sniffles. Your taps feel... gentler? No — STRONGER. Taps x2 for 30s.', 'The egg blushes. Somehow this makes it easier to hit. Taps x2 for 30s.'],
  cheer: ['The monkeys cheer your wit and work harder. Monkeys x1.5 for 45s.', 'Kevin laughs so hard he falls off the egg. The swarm is fired up: monkeys x1.5 for 45s.'],
  evil: ['The egg trembles. Your monkeys smell fear. +10% crit chance for 30s.', 'Evil monkeys approve. "#@$% yeah, boss." +10% crit chance for 30s.'],
};
const RIVAL_TAUNTS = ['Nice nest. Did you build it with your EYES CLOSED?', 'My shell is thicker AND shinier. Cope.', 'Your monkeys are so slow, my yolk aged a year.', 'Hey! Over here! The cool egg!'];
const RIVAL_WIN = ['The rival egg rolls away crying. Your monkeys return with its lunch money.', 'Sabotage complete! The rival egg has a new "racing stripe" made of graffiti. And they paid YOU.'];
const RIVAL_LOSE = ['The rival egg rolled over Kevin. Kevin is fine. Kevin is flat. Kevin is fine.', 'Your monkeys got distracted by a butterfly. The rival egg laughs and leaves.'];
const STRIKE_SPEECH_OK = ['"...and THAT is why we bonk!" The monkeys weep and return to work, inspired.', 'You promise them dental. They don\'t know what that is, but they\'re in.'];
const STRIKE_SPEECH_BAD = ['They boo you. Someone throws a banana peel. Strike continues.', 'Kevin starts a slow clap. It is sarcastic. Strike continues.'];
const STRIKE_SPEECH_WORSE = ['They form a sub-committee. Strike extended by 15s.', 'They elect Kevin as union boss. Kevin demands snacks. Strike +15s.'];

/* ---------- WEAPON MASTERY: reach a weapon's max level to earn its permanent bonus ---------- */
// max level grows with the weapon tier, and every level needs more taps, so advanced weapons take far longer
const W_MASTERY = {
  fist: { name: 'Iron Palm', desc: '+3% critical chance', eff: { crit: .03 } },
  spoon: { name: 'Grandma\'s Recipe', desc: 'Dust gains +10%', eff: { dustMul: 1.1 } },
  mallet: { name: 'Boing!', desc: 'Critical hits deal +25% more', eff: { critMul: 1.25 } },
  hammer: { name: 'Carpenter\'s Eye', desc: 'Taps +25% damage', eff: { tapMul: 1.25 } },
  pick: { name: 'Prospector', desc: 'Treasure chests worth +50%', eff: { chest: 1.5 } },
  war: { name: 'Warlord', desc: 'Monkeys +15% damage', eff: { monkeyAll: 1.15 } },
  laser: { name: 'Precision Cut', desc: 'Weak spots deal +2x more', eff: { weak: 2 } },
  thunder: { name: 'Stormcaller', desc: 'Skill cooldowns -10%', eff: { cd: .9 } },
  drill: { name: 'Deep Core', desc: 'Layer-break bonus +50%', eff: { breakBonus: 1.5 } },
  star: { name: 'Lucky Star', desc: 'Golden Monkeys 10% more often', eff: { goldFreq: .9 } },
  gavel: { name: 'Final Verdict', desc: 'Everything +10%', eff: { all: 1.1 } },
  spork: { name: 'Infinite Appetite', desc: 'Everything +25% and taps +50%', eff: { all: 1.25, tapMul: 1.5 } },
};

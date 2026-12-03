// usage: node sim/run.js [days] [strat,strat] ['{"hpA":0.3}']
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
const days = +(process.argv[2] || 120);
const only = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null;
const override = process.argv[4] ? JSON.parse(process.argv[4]) : {};
const code = ['js/1-core.js', 'js/1b-data2.js', 'js/2-econ.js', 'js/2b-features.js', 'sim/engine.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n') + `
const names = ONLY || Object.keys(STRATS);
for (const n of names) { const t0 = Date.now(); const R = simulate(STRATS[n], DAYS); console.log(report(n, R, DAYS) + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + 's]'); }
`;
vm.runInNewContext('var SIM_T = 0; function SIM_NOW() { return 1.7e12 + SIM_T * 1000; }\n' + code, { console, Date, Math, JSON, BAL_OVERRIDE: override, ONLY: only, DAYS: days, document: undefined, DEBUG: !!process.env.DEBUG });

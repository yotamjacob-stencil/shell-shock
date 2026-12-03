// coarse grid search: fit the casual player's curve to target pacing
const fs=require('fs'),vm=require('vm'),path=require('path');const root=path.join(__dirname,'..');
const src=['js/1-core.js','js/2-econ.js','sim/engine.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
const TARGET={600:[10,3.3],1800:[19,4.5],3600:[27,5.5],7200:[35,7],18000:[45,9],36000:[55,11],72000:[65,13]};
const grid=JSON.parse(process.argv[2]); const keys=Object.keys(grid); const days=+(process.argv[3]||22);
function* combos(i,cur){ if(i===keys.length){yield {...cur};return;} for(const v of grid[keys[i]]){cur[keys[i]]=v; yield* combos(i+1,cur);} }
const base=JSON.parse(process.argv[4]||'{}'); const res=[];
for(const c of combos(0,{})){ const o={...base,...c}; let out;
  vm.runInNewContext(src+`\nconst R=simulate(STRATS.casual,${days}); OUT(R);`,{console,Date,Math,JSON,BAL_OVERRIDE:o,OUT:r=>out=r});
  let err=0, row=[]; for(const [a,[L,d]] of Object.entries(TARGET)){ const s=out.act[a]; if(!s){err+=50;row.push('-');continue;} const ld=Math.log10(Math.max(1,s.dust)); err+=Math.pow((s.L-L)/L*4,2)+Math.pow(ld-d,2)*.5; row.push(`L${s.L}/${ld.toFixed(1)}`); }
  res.push([err,c,row.join(' ')]); }
res.sort((a,b)=>a[0]-b[0]); for(const r of res.slice(0,8)) console.log(r[0].toFixed(1), JSON.stringify(r[1]), r[2]);

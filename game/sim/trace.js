const fs=require('fs'),vm=require('vm'),path=require('path');const root=path.join(__dirname,'..');
const code=['js/1-core.js','js/2-econ.js','sim/engine.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')+`
S=freshState();S.settings.season='autumn';S.settings.holiday='none';recalc();
for(let s=0;s<900;s+=2){ applyDamage((D.dps+D.botDps+2*D.avgTap)*2); S.stats.taps+=4;
  if(s%10==0){ // greedy smart-ish: buy any affordable cheapest monkey/upgrade/weapon
    for(let g=0;g<100;g++){ let c=[]; MONKEYS.forEach((m,i)=>c.push(['m',i,monkeyCost(i)])); upgradeAvailable().forEach(u=>c.push(['u',u.id,u.cost])); const nx=WEAPONS.findIndex(w=>!S.weapons[w.id]); if(nx>=0)c.push(['w',nx,WEAPONS[nx].cost]);
      c.sort((a,b)=>a[2]-b[2]); const x=c[0]; if(x[2]>S.dust)break; if(x[0]=='m')econBuyMonkey(x[1]);else if(x[0]=='u')econBuyUpgrade(x[1]);else econBuyWeapon(x[1]); } }
  if(s%60==0) console.log(s, 'L'+S.layer, 'dust',fmt(S.dust),'all',fmt(S.allDust),'dps',fmt(D.dps,1),'tap',fmt(D.tap,1),'mk',S.monkeys.join(','), 'ups',Object.keys(S.ups).join(' '));
}`;
vm.runInNewContext(code,{console,Date,Math,JSON,BAL_OVERRIDE:{}});

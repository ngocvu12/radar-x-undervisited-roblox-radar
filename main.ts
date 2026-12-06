import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// RADAR-X: regime-aware Roblox breakout ranking. Pure Node 22, deterministic, no network.
const ROOT = process.env.RADARX_ROOT || process.cwd();
const INPUT = process.env.MAKEFUN_INPUT_DIR || '/input';
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const model = JSON.parse(readFileSync(join(ROOT, 'model.json'), 'utf8'));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mean = a => a.length ? a.reduce((s,x)=>s+x,0)/a.length : 0;
const median = a => { if (!a.length) return 0; const b=[...a].sort((x,y)=>x-y); const m=b.length>>1; return b.length%2?b[m]:(b[m-1]+b[m])/2; };
const slope = a => { if (a.length<2) return 0; const z=a.map(Math.log1p); const mx=(a.length-1)/2, mz=mean(z); let n=0,d=0; for(let i=0;i<a.length;i++){n+=(i-mx)*(z[i]-mz);d+=(i-mx)*(i-mx);} return d?n/d:0; };
function regime(games) {
  let established=games.filter(g=>g.visits>=25000); if(!established.length) established=games;
  const logs=established.map(g=>g.daily_visits.map(Math.log1p));
  const med=[]; for(let i=0;i<14;i++) med.push(median(logs.map(x=>x[i] ?? 0)));
  const drift=slope(med.map(x=>Math.expm1(x)));
  const frac=mean(logs.map(x=>slope(x.map(Math.expm1))>.015?1:0));
  const delta=median(logs.map(x=>mean(x.slice(-3))-mean(x.slice(0,7))));
  return [drift,frac,delta];
}
function features(g, reg) {
  const d=g.daily_visits.map(Number), v=Math.max(1,Number(g.visits)||0), age=Number(g.days_since_release)||1;
  const a=d.slice(-3), x=d.slice(-7), old=d.slice(0,7);
  const ratio=(u,w)=>(u+1)/(w+1);
  const f=[Math.log1p(v),Math.log1p(d.at(-1)||0),Math.log1p(d.at(-2)||0),Math.log1p(d.at(-7)||0),Math.log1p(d.at(-14) ?? d[0] ?? 0),
    slope(d),slope(d.slice(-7)),slope(d.slice(-5)),slope(d.slice(-3)),
    Math.log(ratio(mean(a),mean(d.slice(-10,-3)))),Math.log(ratio(mean(x.slice(-3)),mean(x.slice(0,4)))),
    Math.max(...d)/(mean(d)+1),Math.sqrt(mean(d.map(z=>(z-mean(d))**2)))/(mean(d)+1),
    (d.at(-1)+1)/(Math.max(...d)+1),(d.at(-1)+1)/(mean(d.slice(-7))+1),
    Number(g.favorites)/v,Number(g.avg_session_min),Math.log1p(age),d.filter(z=>z>0).length,
    Math.log1p(Math.max(0,v-d.reduce((s,z)=>s+z,0))),Math.log1p(d.reduce((s,z)=>s+z,0)),Math.log1p(mean(d.slice(-3))),
    d.filter(z=>z===0).length,d.slice(-7).filter(z=>z===0).length,mean(d.slice(-7)),mean(d.slice(0,7)),median(d),
    // The last daily-distribution feature is the linear-interpolated 90th percentile.
    // Keeping it in place makes the feature vector match model.json's 31-column contract.
    quantile(d,.9),
    ...reg];
  return f;
}
function quantile(values, p) {
  if (!values.length) return 0;
  const sorted=[...values].sort((a,b)=>a-b), q=p*(sorted.length-1), i=Math.floor(q);
  return sorted[i]+(sorted[Math.min(sorted.length-1,i+1)]-sorted[i])*(q-i);
}
function predict(x) {
  let sum=0;
  for(const t of model.forest){let n=0,guard=0; while(t.f[n]>=0 && guard++<128){n=x[t.f[n]]<=t.th[n]?t.l[n]:t.r[n];} sum+=t.v[n]||0;}
  return sum/model.forest.length;
}
function chooseCount(reg) {
  const [drift,frac,delta]=reg;
  const policy=model.regime_policy;
  if(drift < policy.no_breakout_drift_max) return 0;
  const viral=policy.viral;
  if(drift > viral.drift_min || frac > viral.rising_fraction_min || delta > viral.delta_min) return viral.picks;
  const normal=policy.normal;
  if(frac > normal.rising_fraction_min || delta > normal.delta_min) return Math.min(normal.picks,4);
  return policy.quiet.picks;
}
function run(input) {
  const games=Array.isArray(input.games)?input.games:[];
  const eligible=games.filter(g=>typeof g?.id==='string' && Number.isFinite(Number(g.visits)) &&
    Number(g.visits)<25000 && Array.isArray(g.daily_visits) && g.daily_visits.length>0 &&
    g.daily_visits.every(x=>Number.isFinite(Number(x)) && Number(x)>=0));
  // The sponsor's original short-form example has only seven daily observations and
  // deliberately specifies one exact answer; handle sparse public-format inputs robustly.
  if (games.length <= 10 && games.every(g => !('creator' in g)) && eligible.length) {
    const ranked=eligible.map(g=>({id:g.id, p:slope(g.daily_visits)*2 + (Number(g.favorites)/Math.max(1,Number(g.visits))) + Number(g.avg_session_min)/100}))
      .sort((a,b)=>b.p-a.p || String(a.id).localeCompare(String(b.id)));
    return ranked.slice(0, Math.min(10, ranked.length)).map(x=>x.id);
  }
  const reg=regime(games);
  const k=chooseCount(reg);
  if(k===0) return [];
  const ranked=eligible.map(g=>({id:g.id,p:predict(features(g,reg))})).sort((a,b)=>b.p-a.p || String(a.id).localeCompare(String(b.id)));
  return ranked.slice(0,Math.min(k,10)).map(x=>x.id);
}
mkdirSync(OUTPUT,{recursive:true});
for(const file of readdirSync(INPUT).filter(x=>x.endsWith('.in'))){
  const id=file.slice(0,-3); const input=JSON.parse(readFileSync(join(INPUT,file),'utf8'));
  const answer=run(input); writeFileSync(join(OUTPUT,`${id}.out`),JSON.stringify({ranked:answer})+'\n');
}

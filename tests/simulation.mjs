import fs from 'node:fs';
const src=fs.readFileSync('src/sim.js','utf8');const createGame=new Function(src+';return createGame')();
const seeds=[1337,2,3,4,5,6,7,8];let agg={};const add=(k,v=1)=>agg[k]=(agg[k]||0)+v;let rl=[],mt=[],dead=0,maxDead=0;const first={};let t0=Date.now(),sim=0;
for(const seed of seeds){const G=createGame({seed}),g=G.g;let lastHit=0,ms=0;let minD=9;const jump=[];const F={};
 G.on((n,d)=>{if(n==='point'){add('pt:'+d.text+'/'+d.why);rl.push(g.rally)}if(['switch','rotate','lunge','whiff','watchdog','body','result','court','call'].includes(n)){add(n);F[n]??=+g.t.toFixed(0)}if(n==='body'&&d.b.live)add('BD:leg'+d.b.leg+(d.p.team===d.b.last?'same':'opp')+d.p.goal);if(n==='strike'){add('i:'+d.intent);if(g.t-lastHit>maxDead&&g.phase)maxDead=g.t-lastHit;lastHit=g.t}if(n==='result'){mt.push(+(g.t-ms).toFixed(0));ms=g.t}if(n==='point'&&(d.why==='chapa'||d.why==='out'))F.fault??=+g.t.toFixed(0);if(n==='point'&&/winner|xilo/.test(d.why))F.win??=+g.t.toFixed(0)});
 let prev=g.players.map(p=>[p.x,p.z]);
 for(let i=0;i<60*400;i++){G.step(1/60);g.players.forEach((p,k)=>{const d=Math.hypot(p.x-prev[k][0],p.z-prev[k][1]);if(d>.3&&g.phase!=='travel'&&g.phase!=='serve')add('jump');prev[k]=[p.x,p.z];if(!isFinite(p.x))throw 'NaN'});for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)minD=Math.min(minD,Math.hypot(g.players[a].x-g.players[b].x,g.players[a].z-g.players[b].z))}
 sim+=400;console.log(seed,'first',JSON.stringify(F),'minD',minD.toFixed(2));}
console.log(Object.entries(agg).sort().map(e=>e.join('=')).join('  '));
rl.sort((a,b)=>a-b);console.log('rally avg',(rl.reduce((a,b)=>a+b)/rl.length).toFixed(1),'med',rl[rl.length>>1],'max',rl.at(-1),'match s',mt.join(','),'maxgap',maxDead.toFixed(1),'x realtime',(sim*1000/(Date.now()-t0)).toFixed(0));

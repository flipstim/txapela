import fs from 'node:fs';
const createGame=new Function(fs.readFileSync('src/sim.js','utf8')+';return createGame')();
let hits=0,wh=0,q=[],pts=[0,0],strayed=0;
for(let s=1;s<6;s++){const G=createGame({seed:s}),g=G.g;G.on((n,d)=>{if(n==='strike'&&d.human){hits++;q.push(d.quality)}if(n==='whiff'&&d.p.team===0)wh++;if(n==='point')pts[d.team]++});
 for(let i=0;i<300;i++)G.step(1/60);G.takeOver();for(let i=0;i<30;i++)G.step(1/60);if(g.players[g.hero].swing?.human&&g.players[g.hero].swing.t<0)strayed++;
 for(let i=0;i<60*150;i++){const p=g.players[g.hero],b=g.ball;G.touch();let x=0,z=0;
  if(p.plan){x=p.plan.x-p.x;z=p.plan.z-p.z;const l=Math.hypot(x,z);if(l<.2)x=z=0;else{x/=l;z/=l}const ttc=p.plan.t-g.t;if(ttc<.6&&p.charge<0&&!p.swing)G.press();if(ttc<.1&&p.charge>=0)G.release()}
  else if(p.charge>=0)G.release();G.input.mx=x;G.input.mz=z;G.step(1/60);if(![p.x,p.z].every(isFinite))throw 1}}
console.log('human hits',hits,'whiffs',wh,'avg q',(q.reduce((a,b)=>a+b,0)/q.length).toFixed(2),'points',pts,'stray',strayed);
// passive human: idle -> attract, then fresh match
{const G=createGame({seed:3}),g=G.g;const log=[];G.on(n=>{if(n==='mode'||n==='fresh')log.push(n+'@'+g.t.toFixed(1)+' idle '+g.idleTotal.toFixed(1)+' '+g.mode)});for(let i=0;i<400;i++)G.step(1/60);G.takeOver();for(let i=0;i<60*40;i++)G.step(1/60);console.log(log.join(' | '))}

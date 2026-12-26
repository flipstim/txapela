// Partie officielle : 15-15 et belle en 10 ; geste de chistera : réception puis relance.
import fs from 'node:fs';
const {createGame,SPECS}=new Function(fs.readFileSync('src/sim.js','utf8')+';return{createGame,SPECS}')();let bad=0;
for(const[si,st]of[[0,'cuero'],[1,'pala'],[2,'chistera'],[3,'mano']])for(const seed of[1,2]){const G=createGame({seed}),g=G.g;G.choose(si,st,{user:true,official:true,need:2});let card,t,ct=0,rel=0,cx=0,maxStep=0,pb;
  G.on((n,d)=>{if(n==='result'&&!card){card=d;t=g.t}if(n==='catch')ct=g.t;if(n==='strike'&&ct){rel+=g.t-ct;cx++;ct=0}});
  while(!card&&g.t<9000){G.step(1/60);const b=g.ball;if(b?.carry&&pb)maxStep=Math.max(maxStep,Math.hypot(b.x-pb[0],b.y-pb[1],b.z-pb[2]));pb=b&&[b.x,b.y,b.z]}
  if(!card){bad++;console.log('pas de fin');continue}
  card.scores.forEach((s,i)=>{const m=Math.max(...s.split('-').map(Number)),want=i===2?10:15;if(m!==want)bad++});if(Math.max(...card.sets)!==2)bad++;if(cx&&Math.abs(rel/cx-.44)>.03)bad++;
  console.log(SPECS[si].id,card.scores.join(' '),'durée',(t/60).toFixed(0),'min, échange max',card.longest,cx?`réceptions ${cx}, garde ${(rel/cx).toFixed(2)} s, pas max ${maxStep.toFixed(2)} m`:'')}
console.log('anomalies',bad);if(bad)process.exitCode=1;

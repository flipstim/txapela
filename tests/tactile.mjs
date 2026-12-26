// Tactile : stick jamais touché, seul le moment du relâcher varie (imprécision humaine).
import fs from 'node:fs';
const {createGame,SPECS}=new Function(fs.readFileSync('src/sim.js','utf8')+';return{createGame,SPECS}')();
for(const err of[.04,.08,.12])for(const[si,S]of SPECS.entries()){let hit=0,wh=0,no=0,pts=[0,0];for(let seed=1;seed<=4;seed++){const G=createGame({seed}),g=G.g;let r=seed*99;const N=()=>((r=r*16807%2147483647)/2147483647*2-1);G.choose(si,S.styles[0],{user:true,need:2,level:0});g.assist=true;G.takeOver();
  G.on((e,d)=>{if(e==='strike'&&d.human)hit++;if(e==='whiff'&&d.p.team===0)wh++;if(e==='point')pts[d.team]++});let off=0;
  for(let i=0;i<60*240;i++){const p=g.players[g.hero];G.touch();if(p.plan){const t=p.plan.t-g.t;if(t<.6&&p.charge<0&&!p.swing){G.press();off=N()*err}if(t<.08+off&&p.charge>=0)G.release()}else if(p.charge>=0)G.release();G.step(1/60)}}
  console.log('précision ±'+err*1000+' ms',S.id.padEnd(8),'frappes',hit,'ratés',wh,'réussite',(hit/(hit+wh)*100).toFixed(0)+' %','points',pts.join('-'))}

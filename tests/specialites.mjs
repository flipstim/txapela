// Chaque spécialité avec chaque instrument : équilibre, bornes, choix respecté.
import fs from 'node:fs';
const {createGame,SPECS,COURTS,dims}=new Function(fs.readFileSync('src/sim.js','utf8')+';return{createGame,SPECS,COURTS,dims:()=>[HW,L,LX]}')();
let bad=0,inside=0;for(const [si,S] of SPECS.entries())for(const st of S.styles){
  const ct={},why={},len=[],ms=[],seen=new Set();let hits=0,t0=0,jump=0;const vs=[];
  for(let seed=1;seed<=4;seed++){const G=createGame({seed}),g=G.g;G.choose(si,st);g.need=2;t0=g.t;
    G.on((n,d)=>{if(n==='point'){why[d.text]=(why[d.text]||0)+1;len.push(g.rally)}if(n==='strike'){hits++;vs.push(d.speed)}if(n==='result'){ms.push(Math.round(g.t-t0));t0=g.t}if(n==='contact'&&['toit','filet','muret'].includes(d.e))ct[d.e]=(ct[d.e]||0)+1;if(n==='watchdog')why.WATCHDOG=(why.WATCHDOG||0)+1});
    for(let i=0;i<60*400;i++){const pr=g.players.map(p=>[p.x,p.z]);G.step(1/60);const c=G.court(),[HW,L,LX]=dims();{const b=g.ball;if(c.gal&&b&&!b.gone&&!b.held&&b.x<LX+.05&&b.y<c.gal.y0)inside++;}seen.add(c.id+'/'+G.style().id);if(c.spec!==S.id||G.style().id!==st)bad++;
      g.players.forEach((p,k)=>{if(!Number.isFinite(p.x+p.z)||(c.wl&&p.x<LX+.3)||(c.wr&&p.x>HW-.3)||(c.wb&&p.z>L-.3)||p.z<.35)bad++;if(g.phase==='rally'&&Math.hypot(p.x-pr[k][0],p.z-pr[k][1])>.25)jump++})}}
  len.sort((a,b)=>a-b);console.log(S.id,st,'| échange moy',(len.reduce((a,b)=>a+b,0)/len.length).toFixed(1),'max',len.at(-1),'| match',ms.join(' '),'| sauts',jump,'|',[...seen].join(' '),'|',JSON.stringify(why),Object.keys(ct).length?JSON.stringify(ct):'')}
console.log('anomalies',bad,'pelote dans la galerie',inside);if(bad)process.exitCode=1;

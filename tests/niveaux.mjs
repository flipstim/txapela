// Niveaux : part des points gagnés par les bleus contre des rouges joués au niveau moyen.
import fs from 'node:fs';
const {createGame,SPECS,LEVELS}=new Function(fs.readFileSync('src/sim.js','utf8')+';return{createGame,SPECS,LEVELS}')();const tot=[0,0,0];
for(const[si,S]of SPECS.entries()){const row=[];for(let l=0;l<3;l++){const w=[0,0];for(let seed=1;seed<=5;seed++){const G=createGame({seed}),g=G.g;G.choose(si,S.styles[0],{user:true,official:true,need:2,level:l});g.away=false;G.on((n,d)=>{if(n==='point')w[d.team]++});for(let i=0;i<60*500;i++)G.step(1/60)}const p=w[1]/(w[0]+w[1]);row.push(LEVELS[l].id+' '+(p*100).toFixed(0)+' %');tot[l]+=p/4}console.log(S.id,row.join(' | '))}
console.log('moyenne',tot.map(v=>(v*100).toFixed(0)+' %').join(' < '));if(!(tot[0]<tot[1]&&tot[1]<tot[2]))process.exitCode=1;

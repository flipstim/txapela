// Entraînement : un robot qui suit les consignes passe les six exercices partout ; un élève qui ne fait rien est aidé et jamais bloqué.
import fs from 'node:fs';
const r=f=>fs.readFileSync('src/'+f+'.js','utf8');
const {createGame,createDrill,DRILLS,SPECS,FULL}=new Function(r('sim')+r('drill')+';return{createGame,createDrill,DRILLS,SPECS,FULL}')();
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.error('KO',m)}};
function run(spec,style,seed,touch){
  const G=createGame({seed}),g=G.g;G.choose(spec,style,{user:true,level:0});const d=createDrill(G);d.start(0,touch);let miss=0,balls={},t=0,points=0;d.on_((n)=>{if(n==='bad')miss++});G.on(n=>{if(n==='point'||n==='watchdog')points++});
  while(d.state!=='end'&&t<400){const p=g.players[0],b=g.ball,id=d.cur().id;let mx=0,mz=0;balls[id]=d.balls;
    if(d.state==='move'){const dx=d.zone.x-p.x,dz=d.zone.z-p.z,l=Math.hypot(dx,dz)||1;mx=dx/l;mz=dz/l}
    else if(d.state==='ball'&&b?.live&&g.turn===0&&p.plan){const left=p.plan.t-g.t,dx=p.plan.x-p.x,dz=p.plan.z-p.z,l=Math.hypot(dx,dz);if(l>.12){const k=Math.min(1,l*2);mx=dx/l*k;mz=dz/l*k}
      const hold={frapper:.5,viser:.5,doser:d.zone?.soft?.3:.55,plonger:.45,fond:.9}[id];
      if(id==='plonger'&&left<.33&&p.lungeT<0&&p.lungeCd<=0&&l>.1)G.input.mx=mx,G.input.mz=mz,G.lunge();
      if(p.charge<0&&!p.swing&&left<hold)G.press();if(p.charge>=0&&left<.13)G.release();
      if(id==='viser'&&left<.22){mx=d.side;mz=0}else if(left<.2){mx=0;mz=0}}
    G.input.mx=mx;G.input.mz=mz;G.step(1/60);t+=1/60}
  return{t,miss,end:d.state==='end',at:d.cur().id,balls,points}}
for(let i=0;i<SPECS.length;i++)for(const s of SPECS[i].styles)for(const touch of[false,true]){let t=0,m=0,e=0;const n=6,B={};for(let k=1;k<=n;k++){const q=run(i,s,k*7,touch);t+=q.t;m+=q.miss;e+=q.end;ok(q.end,`${SPECS[i].id}/${s} bloqué à ${q.at}`);ok(!q.points,'un point a été compté');for(const a in q.balls)B[a]=(B[a]||0)+q.balls[a]}
  console.log(SPECS[i].id.padEnd(9),s.padEnd(9),touch?'tactile':'clavier','fini',e+'/'+n,'durée',(t/n).toFixed(0)+' s','ratés',(m/n).toFixed(1),DRILLS.map(d=>d.id+' '+((B[d.id]||0)/n).toFixed(1)).join(' '));ok(m/n<9,'trop difficile')}
{const G=createGame({seed:2}),g=G.g;G.choose(0,'cuero',{user:true,level:0});const d=createDrill(G);d.start(1);let easy=false;d.on_(n=>{if(n==='easy')easy=true});for(let i=0;i<60*60;i++)G.step(1/60);ok(easy&&d.easy&&g.assist,"pas d'aide après trois ratés");ok(d.balls>6&&d.done===0&&g.mode==='player'&&g.score.join()==='0,0',"l'élève immobile");ok(d.msg==='MAINTIENS, PUIS RELÂCHE','conseil '+d.msg);
 d.skip();ok(d.cur().id==='viser','passer');G.choose(0,'cuero',{user:true});ok(g.drill===null,"l'entraînement reste actif");for(let i=0;i<60*60;i++)G.step(1/60);ok(g.pointsPlayed>0,'la partie ne reprend pas')}
console.log('anomalies',bad);process.exit(bad?1:0);

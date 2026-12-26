// Charge maximale : la pelote doit toucher le mur du fond puis revenir, sans dépasser la moitié du terrain.
import fs from 'node:fs';
const {createGame,SPECS,dims}=new Function(fs.readFileSync('src/sim.js','utf8')+';return{createGame,SPECS,dims:()=>L}')();let bad=0;
for(const pw of[1,.7])for(const[si,S]of SPECS.entries())for(const st of S.styles){let n=0,back=0,past=0,fault=0,lob=[],int={};
  for(let seed=1;seed<=6;seed++){const G=createGame({seed}),g=G.g;G.choose(si,st,{user:true,need:2,level:1});G.takeOver();
    let wait=false;G.on((e,d)=>{if(e==='strike'&&d.human)wait=true});
    for(let i=0;i<60*240;i++){const p=g.players[g.hero];G.touch();let x=0,z=0;if(p.plan){x=p.plan.x-p.x;z=p.plan.z-p.z;const l=Math.hypot(x,z);if(l<.2)x=z=0;else{x/=l;z/=l}const t=p.plan.t-g.t;if(t<.6&&p.charge<0&&!p.swing)G.press();if(p.charge>=0)p.charge=pw;if(t<.1&&p.charge>=0){G.input.mx=G.input.mz=0;G.release();}}else if(p.charge>=0)G.release();
      if(!p.swing){G.input.mx=x;G.input.mz=z}else G.input.mx=G.input.mz=0;G.step(1/60);
      if(wait&&g.ball&&!g.ball.carry){wait=false;const r=G.predict(g.ball,G.court()),L=dims();n++;int[g.ball.intent]=(int[g.ball.intent]||0)+1;if(r.fault||(r.b1&&(r.b1.x>5.5*1.2)))fault++;else{if(r.back){back++;if(r.b2){lob.push(r.b2.z/L);if(r.b2.z<L*.47)past++}}else if(r.b1)lob.push(r.b1.z/L)}}}}
  lob.sort((a,b)=>a-b);const wall=S.id!=='front';if(pw===1&&wall&&back/n<.75)bad++;if(past/n>.08)bad++;
  console.log('charge',pw,S.id.padEnd(8),st.padEnd(8),'coups',n,'mur du fond',(back/n*100).toFixed(0)+' %','fautes',(fault/n*100).toFixed(0)+' %',(wall&&pw===1?'retour':'chute')+' à',lob.length?`${(lob[0]*100).toFixed(0)}–${(lob.at(-1)*100).toFixed(0)} % (médiane ${(lob[lob.length>>1]*100).toFixed(0)} %)`:'-','trop loin',past,JSON.stringify(int))}
console.log('anomalies',bad);

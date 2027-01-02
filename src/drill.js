/* ============================================================
   1c. GUIDED TRAINING: six short exercises on the real court,
   with the real physics. The partner feeds the balls, the other
   pair watches, and no point is ever counted. No rendering here.
   ============================================================ */
const DRILLS=[{id:'bouger',title:'SE DÉPLACER',need:3},{id:'frapper',title:'FRAPPER',need:3},{id:'viser',title:'VISER',need:4},{id:'doser',title:'DOSER SA FORCE',need:4},{id:'plonger',title:'PLONGER',need:2},{id:'fond',title:'LA REMISE À FOND',need:2}];
function createDrill(G){
  const g=G.g,d={on:false,ix:0,done:0,miss:0,state:'end',t:0,zone:null,side:1,cue:'',msg:'',good:false,msgT:9,slow:1,easy:false,base:false,balls:0};const bus=[];
  const emit=(n,o={})=>{for(const k of bus)k(n,o)},me=()=>g.players[0],coach=()=>g.players[1],cur=()=>DRILLS[d.ix];
  const say=(msg,good)=>{d.msg=msg;d.good=good;d.msgT=0};
  const wait=(t=.9)=>{d.state='wait';d.t=t;d.cue=''};
  function setup(){const c=cur();d.zone=null;d.cue='';d.shot=null;d.slow=c.id==='frapper'&&!d.done?.75:d.easy?.82:1;g.assist=d.base||d.easy||c.id==='frapper';
    if(c.id==='bouger'){const s=[[-2.6,.5],[2.4,.66],[-.6,.58]][d.done%3];d.zone={round:true,x:s[0]*SX,z:s[1]*L,w:.95,h:.95};d.state='move'}
    else wait(d.balls?1:1.5)}
  /* where the next ball must land, and the area the trainee has to reach with his own shot */
  function ball(){const c=cur().id,p=me(),far=c==='plonger';d.side=d.balls%2?-1:1;d.balls++;d.shot=null;d.swung=false;d.near=9;d.plan=null;d.state='ball';
    if(c==='viser')d.zone=d.side>0?{x:HW/2,z:L*.52,w:HW/2-.15,h:L*.46}:{x:LX/2,z:L*.52,w:-LX/2-.15,h:L*.46};   // one half of the court
    else if(c==='doser')d.zone=d.side>0?{x:(HW+LX)/2,z:L*.52,w:(HW-LX)*.46,h:L*.2,soft:true}:{x:(HW+LX)/2,z:L*.85,w:(HW-LX)*.46,h:L*.14,soft:false};
    const s=far?(p.x>0?-1:1):0,x=clamp(p.x+(far?s*3.1:.72),LX+.8,HW-.8),z=clamp(p.z-(far?1.6:L*.13),L*.3,L*.72);G.feed(coach(),{x,z},d.easy?.72:far?.84:.78)}
  function end(ok,msg){if(d.state!=='ball')return;if(g.ball)g.ball.live=false;G.setPhase('drill');for(const p of g.players){p.plan=null;p.goal='BASE'}g.incoming=null;say(msg,ok);
    if(ok){d.done++;d.miss=0;d.easy=false;emit('good',{done:d.done});if(d.done>=cur().need)return pass()}else{d.miss++;if(d.miss===3){d.easy=true;emit('easy')}emit('bad')}
    wait(1.15);d.next=true}
  function pass(){d.state='pass';d.t=1.5;d.zone=null;d.cue='';emit('pass',{ix:d.ix})}
  function go(ix){d.ix=ix;d.done=0;d.miss=0;d.balls=0;d.easy=false;d.msg='';d.msgT=9;if(g.ball){g.ball.live=false}me().charge=-1;
    if(ix>=DRILLS.length){d.ix=DRILLS.length-1;d.state='end';d.zone=null;d.cue='';d.slow=1;g.assist=d.base;emit('end');return}
    G.setPhase('drill');setup();emit('start',{ix})}
  G.on((n,e)=>{if(g.drill!==d||d.state!=='ball')return;const c=cur().id;
    if(n==='strike'&&e.human&&!e.serve){d.shot={power:e.power,dive:e.dive,quality:e.quality};d.cue=''}
    else if(n==='lunge'&&e.p===me())d.dived=true;
    else if(n==='whiff'&&e.p===me()){d.swung=true;const due=d.plan;d.late=due!=null&&g.t-.2>due}
    else if(n==='contact'&&e.e==='sol'&&d.shot&&g.ball.leg===1&&g.ball.n===0&&e.live){           // first bounce of the trainee's shot
      if(isOut(G.court(),e.x,e.z))return;const z=d.zone,inside=!z||Math.abs(e.x-z.x)<z.w+.15&&Math.abs(e.z-z.z)<z.h+.15;
      if(c==='frapper')end(true,d.shot.quality>=.9?'PARFAIT':'BIEN JOUÉ');
      else if(c==='viser')end(inside,inside?'BIEN VISÉ':'GARDE LA DIRECTION EN RELÂCHANT');
      else if(c==='doser'){const soft=d.shot.power<=.6;end(soft===z.soft,soft===z.soft?'BIEN DOSÉ':z.soft?'TROP FORT : RELÂCHE PLUS TÔT':'TROP DOUX : APPUIE PLUS LONGTEMPS')}
      else if(c==='plonger')end(d.shot.dive,d.shot.dive?'QUEL PLONGEON !':'IL FALLAIT PLONGER');
      else end(d.shot.power>=FULL,d.shot.power>=FULL?'QUELLE FORCE !':'ATTENDS QUE LA JAUGE SOIT PLEINE')}
    else if(n==='drillend'){const w=e.why;
      end(false,d.shot?(w==='chapa'?'TROP BAS : LA PELOTE A TOUCHÉ LA TÔLE':w==='out'?'LA PELOTE EST SORTIE':'PRESQUE : ON RECOMMENCE'):w==='body'?'ÉCARTE-TOI DE LA PELOTE':!d.swung?'MAINTIENS, PUIS RELÂCHE':d.near>G.style().reach+.45?'TROP LOIN : RAPPROCHE-TOI':d.late?'TROP TARD : RELÂCHE PLUS TÔT':'TROP TÔT : ATTENDS LA PELOTE')}});
  return Object.assign(d,{bus,on_:k=>bus.push(k),cur,go,skip:()=>go(d.ix+1),
    start(ix=0,base=false){d.base=base;g.drill=d;g.hero=0;g.mode='player';g.callout=null;const S=[[0,.62],[2.3,.34],[4.2,.12],[4.2,.2]];g.players.forEach((p,i)=>{p.tx=S[i][0]*SX;p.tz=S[i][1]*L;p.goal='BASE';p.plan=null;p.swing=null;p.mood=null;p.role=i===0?'AR':i===1?'AV':p.role});G.placeAll();g.ball=null;go(ix)},
    step(dt){const p=me(),b=g.ball;d.msgT+=dt;d.t-=dt;
      if(d.state==='move'){if(hyp(p.x-d.zone.x,p.z-d.zone.z)<d.zone.w){d.done++;say('BIEN',true);emit('good',{done:d.done});if(d.done>=cur().need)pass();else setup()}}
      else if(d.state==='wait'){if(d.t<=0){if(d.next){d.next=false;setup();d.t=.35}else if(hyp(coach().vx,coach().vz)<1&&p.down<=0)ball()}}
      else if(d.state==='pass'){if(d.t<=0)go(d.ix+1)}
      else if(d.state==='ball'){if(b?.live&&g.turn===0){if(p.plan)d.plan=p.plan.t;if(b.leg>=1&&b.y<2.6)d.near=Math.min(d.near,hyp(b.x-p.x,b.z-p.z));
          const left=d.plan!=null?d.plan-g.t:9,help=(cur().id==='frapper'&&d.done<2)||d.miss>1||cur().id==='fond';d.cue=!help||p.swing?'':p.charge>=0?(left<.16?'RELÂCHE !':''):left<(cur().id==='fond'?1:.75)&&left>.1?'MAINTIENS':''}else d.cue='';
        if(g.phaseT>7)end(false,'PRESQUE : ON RECOMMENCE')}}});
}

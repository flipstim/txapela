/* ============================================================
   1. SIMULATION: ball physics, umpire, footwork, tactics.
   No rendering in here. The live ball and every AI prediction
   run the same stepBall(), so nobody ever cheats.
   Axes: x = left(-)/right(+), y = up, z = distance from the frontis.
   ============================================================ */
const R=.1,TEMPO=.72,GRAV=10.5*TEMPO*TEMPO,H=1/120;
// TEMPO slows the ball without changing its trajectories: speeds x TEMPO, gravity x TEMPO squared (1 = original pace)
let W=11,HW=5.5,L=21,FALTA=6.3,PASA=15.1,SX=1,LX=-5.5;   // current court size and service lines (metres, scaled for the screen)
function setDims(c){W=c.w;HW=W/2;L=c.l;SX=HW/5.5;LX=-HW+(c.gal?c.gal.w:0);FALTA=L*(c.falta||.3);PASA=L*(c.pasa||.72);SERVE.z=[(FALTA+1.6)/L,(PASA-1.8)/L]}
/* wl / wr / wb: is there a left wall, a right wall, a back wall? Where there is none, the ball is out past the line. */
const FRONT={spec:'front',type:'fronton',w:13,l:20,ped:.9,chapa:.75,top:7.4,left:0,run:1.1},
  GAUCHE={spec:'gauche',type:'fronton',hall:true,w:10.5,l:23,wl:true,wb:true,roof:10.6,cuadro:3.5/36,falta:14/36,pasa:24.5/36,chapa:.75,top:7.8,left:7.8,grip:.92,run:1.04},
  JAI={spec:'jaialai',type:'fronton',hall:true,w:11,l:29,wl:true,wb:true,roof:12,cuadro:.075,falta:.3,pasa:.525,chapa:.9,top:9,left:9,grip:.93,run:1.2},
  /* trinquet: gallery on the left (low wall, nets above it, sloping roof) and the 45 degree tambour next to the xilo */
  TRI={spec:'trinquet',type:'trinquet',hall:true,w:11.8,l:21,wl:true,wr:true,wb:true,roof:9.2,chapa:.75,grip:.92,run:1,xilo:{x0:4.2,x1:5.12,y0:1.1,y1:2},tamb:.55,
    gal:{w:1.25,wall:1,y0:1.9,y1:2.25}};
const COURTS=[
  {...FRONT,id:'village',name:'FRONTON DE VILLAGE',pace:1,floorE:.74,grip:.9,wallE:.84},
  {...FRONT,id:'mouille',name:'FRONTON MOUILLÉ',pace:1.05,floorE:.66,grip:.97,wallE:.82,wet:true},
  {...GAUCHE,id:'gauche',name:'MUR À GAUCHE',pace:1.02,floorE:.76,wallE:.86},
  {...GAUCHE,id:'gauche2',name:'MUR À GAUCHE - FINALE',pace:1.08,floorE:.77,wallE:.87},
  {...JAI,id:'jaialai',name:'CANCHA JAI ALAI',pace:1,floorE:.78,wallE:.88},
  {...JAI,id:'jaialai2',name:'JAI ALAI - FINALE',pace:1.06,floorE:.79,wallE:.89},
  {...TRI,id:'finale',name:'TRINQUET',pace:1.02,top:7.8,left:7.8,floorE:.77,wallE:.88},
];
/* what can be played where; the first style listed is the default */
const SPECS=[
  {id:'front',name:'FRONTON',courts:[0,1],styles:['cuero']},
  {id:'gauche',name:'MUR À GAUCHE',courts:[2,3],styles:['pala','cuero']},
  {id:'jaialai',name:'JAI ALAI',courts:[4,5],styles:['chistera']},
  {id:'trinquet',name:'TRINQUET',courts:[6],styles:['mano','cuero']},
];
/* opponents only: your partner always plays at the middle level.
   run: speed, react: extra reaction time (s), err: shot error, aggr: how hard it looks for the open court, window: extra timing help for you (s) */
const LEVELS=[
  {id:'debutant',name:'DÉBUTANT',run:.8,react:.16,err:1.8,aggr:.35,window:.07},
  {id:'confirme',name:'CONFIRMÉ',run:1,react:0,err:1,aggr:1,window:0},
  {id:'champion',name:'CHAMPION',run:1.12,react:-.06,err:.62,aggr:1.5,window:0},
];
const JAI_LEVELS=LEVELS.map(l=>({...l,run:l.run**1.7,err:l.err**1.6}));    // the long cancha evens players out, so the gap is widened there
const DEMO=[0,3,2,1];                                                      // specialty order of the self-playing demo
const STYLES=[
  {id:'pala',name:'PALA CORTA',speed:24,reach:1.3,spin:1,run:1},
  {id:'cuero',name:'PALETA',speed:26,reach:1.3,spin:1.3,run:1.03},
  {id:'mano',name:'MAIN NUE',speed:21.5,reach:1.1,spin:.7,run:1.08},
  {id:'chistera',name:'CHISTERA',speed:27.5,reach:1.5,spin:1.6,run:1},
];
const TEAMS=['GORRI','BERDE'],TEAMFR=['ROUGES','VERTS'];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot;
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const EB=.52;                                                              // the back wall absorbs about half of the pace
/* ...and it never sends the ball past half court before its second bounce */
function backCap(b,c){const vi=Math.sqrt(b.vy*b.vy+2*GRAV*Math.max(0,b.y-R)),t=(b.vy+vi)/GRAV+(b.n?0:c.grip*2*c.floorE*vi/GRAV);return L*.47/Math.max(t,.25)}
/* Advance the ball by one substep. ev(name) is called for each contact. */
function stepBall(b,c,ev){
  b.vy-=(GRAV+b.sy)*H;b.vx+=b.sx*.5*H;
  const px=b.x,py=b.y;
  b.x+=b.vx*H;b.y+=b.vy*H;b.z+=b.vz*H;
  if(!b.gone){
    if(b.z<R&&b.vz<0&&Math.abs(b.x)<=HW+R){                               // frontis
      if(b.y>c.top+(c.ped?c.ped*Math.max(0,1-(b.x/2.6)**2):0)){if(c.hall){b.z=R;b.vz*=-.5}else b.gone=true;ev("over")}
      else{const X=c.xilo;
        if(X&&b.leg===0&&b.x>X.x0&&b.x<X.x1&&b.y>X.y0&&b.y<X.y1){b.gone='xilo';b.vz*=.12;b.vx*=.1;b.vy*=.1;ev('xilo')}
        else{b.z=R;const low=b.y<c.chapa;b.vz*=low?-.4:-c.wallE;b.vx=b.vx*.93+b.sx*.35;b.vy*=.93;b.sx*=.6;ev(low?'chapa':'frontis')}}}
    if(c.hall&&b.z<R&&b.vz<0&&b.x>HW+R){b.z=R;b.vz*=-.35;ev('mur')}             // canvas hung beside the frontis
    if(c.wl&&b.x<-HW+R&&b.vx<0&&b.z>-R&&b.z<L+.2){                               // left wall
      if(b.y>c.left){b.x=-HW+R;b.vx*=-.5;ev('over')}else{b.x=-HW+R;b.vx*=-.8;b.vz*=.96;b.sx*=-.4;ev('mur')}}
if(c.gal&&b.x<LX+R){                                                    // trinquet gallery
      const q=c.gal,sl=(q.y1-q.y0)/q.w,top=q.y0+sl*clamp(LX-b.x,0,q.w);
      if(b.y<top+R){
        if(px>=LX+R-1e-6&&py<q.y0+R){                                       // face: solid low wall, or a net that swallows the pace
          const net=py>q.wall;b.x=LX+R;b.vx=Math.abs(b.vx)*(net?.32:.78);if(net){b.vz*=.6;b.vy*=.6}ev(net?'filet':'muret')}
        else{const n=hyp(sl,1),nx=sl/n,ny=1/n,vn=b.vx*nx+b.vy*ny;b.y=top+R;if(vn<0){b.vx-=1.55*vn*nx;b.vy-=1.55*vn*ny;b.vx+=.25*TEMPO;if(vn<-.6)ev('toit')}}
      }}
    if(c.tamb&&b.z<c.tamb+R*1.42&&b.x-b.z>HW-c.tamb-R*1.42&&b.vx-b.vz>0){    // tambour: throws the ball across the court
      const over=b.x-b.z-(HW-c.tamb-R*1.42),t=b.vx;b.x-=over/2;b.z+=over/2;const low=b.y<c.chapa,e=low?.4:c.wallE;b.vx=b.vz*e;b.vz=t*e;ev(low?'chapa':b.y>c.top?'over':'frontis')}
    {
      if(c.wr&&b.x>HW-R&&b.vx>0){b.x=HW-R;b.vx*=-.78;b.vz*=.95;b.sx*=-.4;ev('parea')}
      if(c.wb&&b.z>L-R&&b.vz>0&&b.x<HW+.3){b.z=L-R;b.vx*=.8;b.vy*=.85;b.vz=-Math.min(b.vz*EB,backCap(b,c));ev('errebot')}
      if(c.roof&&b.y>c.roof&&b.vy>0){b.vy*=-.4;ev('over')}
    }
  }else if(b.gone==='xilo'){                                              // rattles inside the niche
    const X=c.xilo;b.z=clamp(b.z,-.6,-.05);b.x=clamp(b.x,X.x0+R,X.x1-R);if(b.y<X.y0+R){b.y=X.y0+R;b.vy*=-.3;b.vx*=.8}
    return;
  }
  if(b.y<R&&b.vy<0){                                                      // floor
    b.y=R;const s=Math.abs(b.vy);b.vy*=-c.floorE;if(b.vy<.35*TEMPO)b.vy=0;
    b.vx=b.vx*c.grip+b.sx*.4;b.vz*=c.grip;b.sx*=.5;b.sy*=.4;ev('sol',s)}
  if(Math.abs(b.x)>HW+3.1){b.x=Math.sign(b.x)*(HW+3.1);b.vx*=-.3}         // stands / rear barrier
  if(b.z>L+3.1){b.z=L+3.1;b.vz*=-.3}
}
const isOut=(c,x,z)=>x>HW||z>L||x<-HW||z<0;

/* Roll a copy of the ball forward to its second floor bounce. */
function predict(b0,c,maxT=4/TEMPO){
  const b={...b0},out={path:[],b1:null,b2:null,frontisT:-1,fault:null,end:0};let t=0,leg=b.leg,n=b.n;
  while(t<maxT&&!out.b2&&!out.fault){
    for(let k=0;k<2;k++){t+=H;stepBall(b,c,e=>{
      if(e==='frontis'&&leg===0){leg=1;b.leg=1;out.frontisT=t;out.wy=b.y;out.wx=b.x}
      else if((e==='chapa'||e==='sol')&&leg===0)out.fault=e;
      else if(e==='over'||(e==='xilo'))out.fault=out.fault||e;
      else if(e==='errebot')out.back=true;
      else if(e==='sol'){n++;b.n=n;if(n===1){out.b1={t,x:b.x,z:b.z};leg=2}else if(n===2)out.b2={t,x:b.x,z:b.z}}
    });if(out.fault||out.b2)break}
    out.path.push({t,x:b.x,y:b.y,z:b.z,leg});
  }
  out.end=t;return out;
}

/* Tactical targets: where the first bounce should land, and how. */
const INTENTS={
  pase:   {x:[-2.5,2.5],z:[.55,.7],wy:[2.4,5],s:[.8,1],risk:0},
  fondo:  {x:[-4,3.6],z:[.76,.92],wy:[2.6,5.6],s:[.92,1.12],risk:.12},
  lob:    {x:[-3,3],z:[.72,.88],wy:[5,6.9],s:[.6,.85],risk:.1},
  txoko:  {x:[-4.8,-3.6],z:[.16,.3],wy:[1.05,2],s:[.42,.7],risk:.34},
  dejada: {x:[1.8,4.4],z:[.13,.26],wy:[1.02,1.8],s:[.36,.62],risk:.38},
  cortada:{x:[-3.8,3.8],z:[.32,.46],wy:[1.02,1.7],s:[.95,1.2],risk:.3},
  angulo: {x:[3.7,4.9],z:[.32,.62],wy:[1.4,4],s:[.75,1.05],risk:.44},
  xilo:   {x:[-9,9],z:[-1,2],wy:[1.35,1.8],s:[.8,1.1],risk:.5,xilo:1},
};
const SERVE={x:[-3.2,1],z:[.38,.63],wy:[2.4,4.6],s:[.8,.98],risk:0};
/* full charge: off the frontis, all the way to the back wall, then back into court; z is where it lands on the way back (half court at most) */
const REBOTE={x:[-3,3],z:[.55,.74],wy:[2.2,6.6],s:[.95,1.3],risk:.1,rebote:1},FULL=.92;
const CEREMONY=5;                                                          // seconds of prize-giving before the score card
const TITLE={errebot:'ERREBOT',txoko:'TXOKO',dejada:'DEJADA',cortada:'CORTADA',angulo:'GANTXO',lob:'GOITIK',fondo:'ATZE',pase:'PUNTUA'};

function createGame(opts={}){
  const bus=[];const on=f=>bus.push(f);const emit=(n,d={})=>{for(const f of bus)f(n,d)};
  let rnd=mulberry(opts.seed??1337);const R01=()=>rnd(),RR=(a,b)=>a+(b-a)*rnd(),RN=()=>(rnd()+rnd()+rnd()+rnd()-2)*.86;
  const g={t:0,mode:'attract',phase:'title',phaseT:0,courtIx:0,styleIx:0,lock:null,spec:0,tier:0,matchNo:1,seed:opts.seed??1337,
    score:[0,0],sets:[0,0],streak:{team:-1,n:0},best:0,need:1,official:false,assist:false,user:false,level:1,history:[],away:false,rally:0,longest:0,rotations:0,switches:0,winners:0,xilos:0,faults:0,hits:0,
    server:0,players:[],ball:null,turn:0,callout:null,hero:0,idle:99,idleTotal:99,progress:0,watchdogs:0,sinceSwap:9,manualSwap:9,personality:[{},{}],freshPending:false,drill:null,lets:0,pointsPlayed:0};
  const court=()=>COURTS[g.courtIx],style=()=>STYLES[g.styleIx];
  const mk=(id,team,role,num)=>({id,team,role,num,x:0,z:0,vx:0,vz:0,yaw:Math.PI,tx:0,tz:0,goal:'BASE',swing:null,lungeT:-1,lungeCd:0,lx:0,lz:0,recover:0,flinch:0,charge:-1,react:0,split:0,mood:null,plan:null,squeak:0,step:0,lunges:0,mom:0,down:0,fall:null});
  g.players=[mk('G1',0,'AV',0),mk('G2',0,'AR',1),mk('U1',1,'AV',2),mk('U2',1,'AR',3)];
  const mates=p=>g.players.find(q=>q.team===p.team&&q!==p),byRole=(t,r)=>g.players.find(q=>q.team===t&&q.role===r);
  const setPhase=(p)=>{g.phase=p;g.phaseT=0;g.progress=g.t};
  const say=(text,sub,team,dur=1.3)=>{g.callout={text,sub,team,t:g.t,dur};emit('callout',g.callout)};
  const input={mx:0,mz:0};

  function rollPersonality(){
    for(const t of[0,1]){const p={};for(const k in INTENTS)p[k]=RR(-.25,.3);p.aggr=RR(.8,1.25);p.split=RR(.4,.5);p.name=['ATTAQUE','CONTRE','MUR','VARIE'][Math.floor(R01()*4)];
      if(p.name==='ATTAQUE'){p.cortada+=.3;p.aggr+=.2}if(p.name==='CONTRE'){p.lob+=.35;p.fondo+=.2}if(p.name==='MUR'){p.txoko+=.35}g.personality[t]=p}
  }
  /* base formation: receivers centred, serving side staggered so four players never share a spot */
  function base(p){
    const recv=g.turn===p.team,av=p.role==='AV',s=g.personality[p.team].split||.45;
    let x=av?(recv?.9:-1.7):(recv?-.9:1.6),z=(av?(recv?.36:.27):(recv?.7:.8))*L;
    x*=SX;if(!av)z+=(s-.45)*8;else z+=(s-.45)*5;return{x,z};
  }
  function serveSpots(){
    const s=g.server,srv=byRole(s,g.serveRole||'AR');g.srv=srv;
    for(const p of g.players){p.mood=null;p.swing=null;p.plan=null;p.charge=-1;p.goal='PLACE';
      if(p===srv){p.tx=.6;p.tz=L*.5;p.goal='SERVICE'}
      else if(p.team===s){p.tx=(p.role==='AV'?-2.6:2.6)*SX;p.tz=(p.role==='AV'?.3:.78)*L}
      else{p.tx=p.role==='AV'?-2.3:-1;p.tz=(p.role==='AV'?.42:.72)*L;if(p.role==='AR'&&srv.role==='AR')p.tx=-1.6}}
  }
  function holdBall(){const p=g.srv,b=handSpot(p);g.ball={x:b.x,y:1.05,z:b.z,vx:0,vy:0,vz:0,sx:0,sy:0,leg:0,n:0,gone:false,held:true,last:p.team,by:p,intent:'serve',live:false,power:1}}
  const handSpot=p=>({x:clamp(p.x+.62,LX+.2,HW-.2),z:p.z-.3});
  function startServe(){setPhase('serve');g.rally=0;g.stage='walk';g.turn=1-g.server;serveSpots();g.ball&&(g.ball.dead=true);emit('serve')}

  function newMatch(first){
    g.score=[0,0];g.sets=[0,0];g.history=[];g.streak={team:-1,n:0};g.longest=0;g.rotations=0;g.switches=0;g.winners=0;g.xilos=0;g.faults=0;g.hits=0;g.pointsPlayed=0;g.card=null;
    fitStyle();
    rollPersonality();g.server=R01()<.5?0:1;emit('match');
  }
  function placeAll(){for(const p of g.players){p.x=p.tx;p.z=p.tz;p.vx=p.vz=0;p.lungeT=-1;p.flinch=0;p.recover=0;p.mom=0;p.down=0;p.fall=null;p.yaw=Math.PI}}
  /* a locked choice always wins; otherwise keep the style if the court allows it */
  function fitStyle(){const a=SPECS[g.spec].styles,cur=g.lock?g.lock.style:STYLES[g.styleIx].id,id=a.includes(cur)?cur:a[0];g.styleIx=STYLES.findIndex(q=>q.id===id)}
  const sister=()=>{const a=SPECS[g.spec].courts;return a[(a.indexOf(g.courtIx)+1)%a.length]};   // the other court of the same specialty
  function afterMatch(){if(g.lock)return sister();const n=DEMO[(DEMO.indexOf(g.spec)+1)%DEMO.length],a=SPECS[n].styles;g.styleIx=STYLES.findIndex(q=>q.id===a[g.matchNo%a.length]);return SPECS[n].courts[0]}
  function choose(spec,styleId,mode={}){g.drill=null;g.user=!!mode.user;g.official=!!mode.official;g.level=mode.level??1;g.away=false;if(mode.need)g.need=mode.need;g.spec=spec;const a=SPECS[spec].styles;g.lock={spec,style:a.includes(styleId)?styleId:a[0]};g.pendingRot=null;newMatch();setCourt(SPECS[spec].courts[0]);g.ball=null;serveSpots();placeAll();g.callout=null;if(g.official)say('MANCHE 1','EN 15 POINTS',-1,1.8);startServe()}
  function setCourt(i){g.courtIx=(i+COURTS.length)%COURTS.length;g.spec=SPECS.findIndex(q=>q.courts.includes(g.courtIx));setDims(court());fitStyle();emit('court',{court:court()})}
  function rotate(t,why){const a=byRole(t,'AV'),b=byRole(t,'AR');a.role='AR';b.role='AV';g.rotations++;emit('rotate',{team:t,why})}

  function award(team,text,why){
    if(g.phase!=='rally')return;if(g.drill){g.ball.live=false;emit('drillend',{team,why});return}
    const loser=1-team;g.score[team]++;g.pointsPlayed++;g.longest=Math.max(g.longest,g.rally);
    if(g.streak.team===team)g.streak.n++;else g.streak={team,n:1};g.best=Math.max(g.best,g.streak.n);
    if(why==='winner'){g.winners++}else if(why==='xilo'){g.xilos++;g.winners++}else g.faults++;
    g.ball.live=false;g.lastPoint={team,text,why};
    for(const p of g.players){p.goal=p.team===team?'FETE':'SOUFFLE';p.mood=p.team===team?'cheer':'slump';p.swing=p.swing&&p.swing.t>0?p.swing:null;p.plan=null;p.charge=-1;p.tx=p.x;p.tz=p.z}
    say(text,g.official&&g.score[team]===target()-1?'BALLE DE '+(g.sets[team]===g.need-1?'PARTIE':'MANCHE'):'POINT '+TEAMFR[team],team,1.5);emit('point',{team,text,why});setPhase('point');
    // rotation: on side-out for the new servers, and every 2 points for the pair that keeps serving
    if(team!==g.server){g.server=team;g.pendingRot=team}else if(g.pointsPlayed%2===0)g.pendingRot=loser;
    g.serveRole=R01()<.7?'AR':'AV';g.fell=false;falls();
  }
  /* a pilotari who is hit hard, or whose dive came too late, goes down: only once the point is over, so no rally is ever changed by it */
  function falls(){for(const p of g.players){const f=p.fall;p.fall=null;let d=null;
    if(f&&g.t-f.t<.05)d=f;else if(p.team!==g.lastPoint.team&&(p.lungeT>=0||p.recover>.1))d={kind:'dive',x:p.vx,z:p.vz,y:1.05,v:hyp(p.vx,p.vz)};
    if(d){p.down=1.75;p.lungeT=-1;p.recover=0;p.swing=null;g.fell=true;emit('fall',{p,...d})}}}
  function letBall(txt){if(g.drill){g.ball.live=false;emit('drillend',{team:1,why:'let'});return}say(txt,'',-1,1);g.ball.live=false;g.lets++;for(const p of g.players)p.swing=null;startServe()}

  const lv=p=>(court().spec==='jaialai'?JAI_LEVELS:LEVELS)[g.user&&p.team===1?g.level:1];
  /* prize-giving: the winning pair walks to the middle and receives the txapela, the others stand aside */
  function podium(w){if(g.ball)g.ball.dead=true;let i=0,j=0;for(const p of g.players){p.plan=null;p.swing=null;p.charge=-1;p.goal=p.team===w?'TXAPELA':'SOUFFLE';if(p.team===w){p.tx=i++?.85:-.85;p.tz=L*.42}else{p.tx=j++?-3.3:-2.5;p.tz=L*.42+(j===1?-2.6:-1.2)}}}
  /* official match: two manches of 15 points, then a belle of 10; the demo and the short format play to 3 */
  const target=()=>!g.official?3:g.sets[0]+g.sets[1]===2?10:15;
  function afterPoint(){
    const s=g.score,goal=target(),w=s[0]>=goal?0:s[1]>=goal?1:-1;
    if(w>=0){g.sets[w]++;g.history.push([...s]);emit('set',{team:w});
      if(g.sets[w]>=g.need){g.card={court:court().name,style:style().name,sets:[...g.sets],score:[...s],level:g.user?LEVELS[g.level].name:null,scores:g.history.map(q=>q.join('-')),spec:SPECS[g.spec].name,winner:w,longest:g.longest,rotations:g.rotations,switches:g.switches,xilos:g.xilos,winners:g.winners};g.callout=null;setPhase('result');podium(w);for(const p of g.players)p.mood=p.team===w?'cheer':'slump';emit('result',g.card);return}
      setPhase('travel');g.travelTo=sister();g.travelled=false;return}
    if(g.pendingRot!=null){rotate(g.pendingRot,'service');say('ROTATION','AV / AR',g.pendingRot,.9);g.pendingRot=null}
    startServe();
  }

  /* -------- umpire: what each live contact means -------- */
  function umpire(e,s){
    const b=g.ball,c=court();emit('contact',{e,x:b.x,y:b.y,z:b.z,s:s/TEMPO,v:hyp(b.vx,b.vy,b.vz)/TEMPO,vx:b.vx/TEMPO,vy:b.vy/TEMPO,vz:b.vz/TEMPO,live:b.live});
    if(!b.live)return;const other=1-b.last;
    if(e==='frontis'){if(b.leg===0){b.leg=1;b.n=0;g.progress=g.t;replan(true)}}
    else if(e==='chapa'){if(b.leg===0)award(other,'TXAPA','chapa')}
    else if(e==='xilo')award(b.last,'XILO','xilo');
    else if(e==='over')award(other,'KANPO','out');
    else if(e==='parea'){if(b.leg===1&&b.n===0&&!b.parea){b.parea=true;emit('parea')}}
    else if(e==='sol'){g.progress=g.t;
      if(b.leg===0)award(other,'FALTA','short');
      else if(b.n===0){b.n=1;b.leg=2;
        if(isOut(c,b.x,b.z))award(other,'KANPO','out');
        else if(b.intent==='serve'&&b.z>PASA)award(other,'PASSE','serve');
        else if(b.intent==='serve'&&b.z<FALTA)award(other,'FALTA','serve');}
      else{b.n=2;award(b.last,b.parea?'PAREA':(TITLE[b.intent]||'PUNTUA'),'winner')}}
  }

  /* -------- chistera: the ball is caught in the basket, swung back and thrown in one movement -------- */
  const CARRY=.44;
  function catchBall(p,q,human){
    const b=g.ball,s=p.swing;s.carry={t:0,q,human,x:b.x-p.x,y:b.y,z:b.z-p.z,stretch:clamp((hyp(b.x-p.x,b.z-p.z)-1.05)/.7,0,1)+(p.lungeT>=0?.35:0)};
    b.vin=hyp(b.vx,b.vy,b.vz);b.carry=p;const v=b.vin/TEMPO;b.vx=b.vy=b.vz=0;p.plan=null;p.goal='FRAPPE';g.incoming=null;g.progress=g.t;emit('catch',{p,x:b.x,y:b.y,z:b.z,v});coverage(p,null);
  }
  function stepCarry(p,dt){
    const b=g.ball,s=p.swing,c=s.carry;c.t+=dt;s.t=0;const u=clamp(c.t/CARRY,0,1),sd=s.side,A=[c.x,c.y,c.z],B=[.95*sd,1.75,.75],C=[.75*sd,1.5,-.55];   // catch point, back of the swing, release point
    const k=u<.5?u*2:u*2-1,e=u<.5?Math.sin(k*Math.PI/2):k*k,P=u<.5?A:B,Q=u<.5?B:C;
    b.x=clamp(p.x+lerp(P[0],Q[0],e),(court().wl?LX:-HW-3)+.12,(court().wr?HW:HW+3)-.12);b.y=lerp(P[1],Q[1],e);b.z=clamp(p.z+lerp(P[2],Q[2],e),.3,L+(court().wb?-.12:3));
    if(u>=1){b.carry=null;s.carry=null;p.catchStretch=c.stretch;strike(p,c.q,c.human)}
  }
  /* -------- shot making: sample launches through the real physics -------- */
  function planShot(p,b,intent,power=1,free){
    const c=court(),I=intent==='serve'?SERVE:intent==='errebot'?REBOTE:INTENTS[intent]||INTENTS.pase,sp=style().speed*TEMPO*c.pace*power,serve=intent==='serve';
    const tx=Math.max(LX+.35,free?.x??RR(I.x[0],I.x[1])*SX),tz=free?.z??RR(I.z[0],I.z[1])*L;let best=null,bc=1e9;
    const aimx=I.xilo?(c.xilo?(c.xilo.x0+c.xilo.x1)/2:0):tx;
    const others=g.players.filter(q=>q!==p);
    const tryIt=(wx,wy,s)=>{
      const v0=sp*s,dz=Math.max(b.z,.4),t=hyp(dz,wx-b.x)/v0,q={x:b.x,y:b.y,z:b.z,vx:(wx-b.x)/t,vz:-dz/t,vy:(wy-b.y+.5*GRAV*t*t)/t,sx:0,sy:0,leg:0,n:0,gone:false};
      if(Math.abs(q.vy)>15)return;
      const r=predict(q,c,3.2/TEMPO);let cost;
      if(I.xilo)cost=r.fault==='xilo'?s*.2:20+Math.abs(wx-aimx);
      else if(r.fault||!r.b1)cost=60;
      else if(I.rebote)cost=(r.back&&r.b2?Math.abs(r.b2.z-tz)+Math.max(0,L*.5-r.b2.z)*6+Math.abs(r.b2.x-tx)*.25:30+Math.max(0,L-r.b1.z))+(isOut(c,r.b1.x,r.b1.z)?25:0)+(c.wr?0:Math.max(0,r.b1.x-HW+.6)*8)+Math.max(0,c.chapa+.4-r.wy)*30+Math.max(0,r.wy-c.top+.6)*20;
      else{cost=hyp(r.b1.x-tx,(r.b1.z-tz))+(isOut(c,r.b1.x,r.b1.z)?25:0)+Math.max(0,c.chapa+.32-r.wy)*30+Math.max(0,r.wy-c.top+.5)*20;
        cost+=((c.wr?0:Math.max(0,r.b1.x-HW+.45))+(c.wl?0:Math.max(0,-r.b1.x-HW+.45))+(c.wb?0:Math.max(0,r.b1.z-L+.7)))*8;
        const k1=c.top/7.4,W1=I.wy[1]*k1;cost+=(wy>W1?wy-W1:wy<I.wy[0]?I.wy[0]-wy:0)*.8;
        if(serve){cost+=r.b1.z>PASA-.6||r.b1.z<FALTA+.6?15:0}
      }
      if(cost<bc+4)for(const k of r.path){if(k.y>2||(r.b1&&k.t>r.b1.t))break;for(const o of others)if(hyp(k.x-o.x,k.z-o.z)<.8&&k.t>.02){cost+=5;break}}
      if(cost<bc){bc=cost;best={wx,wy,s,v:q}}
    };
    for(let i=0;i<70;i++)tryIt(clamp(aimx*(I.xilo?1:RR(.1,1.1))+b.x*RR(-.1,.35)*(I.xilo?0:1)+RR(-.6,.6),-HW+.2,HW-.2),RR(I.wy[0],I.wy[1]*c.top/7.4),RR(I.s[0],I.s[1]));
    if(best)for(let i=0;i<36;i++){const k=i<18?1:.35;tryIt(clamp(best.wx+RR(-.8,.8)*k,-HW+.1,HW-.1),best.wy+RR(-.7,.7)*k,clamp(best.s+RR(-.14,.14)*k,.3,I.rebote?1.45:1.25))}
    if(!best){const t=b.z/(sp*.9);best={v:{vx:-b.x*.5/t,vz:-b.z/t,vy:(3.2-b.y+.5*GRAV*t*t)/t},s:.9}}
    return{...best,cost:bc,intent};
  }
  /* how much time would the best-placed opponent have to spare on this shot? */
  function rivalSlack(p,b,v){
    const r=predict({...b,...v,leg:0,n:0,gone:false},court(),3.2/TEMPO);if(r.fault||!r.b1)return 1.5;let best=-2;
    for(const o of g.players)if(o.team!==p.team)for(let i=0;i<r.path.length;i+=3){const k=r.path[i];if(k.leg<1||k.y<.35||k.y>2.2||k.z<.6)continue;best=Math.max(best,k.t-Math.max(0,hyp(k.x-o.x,k.z-o.z)-.9)/(RUN*style().run*court().run*lv(o).run)-.32-lv(o).react)}
    return best;
  }
  function chooseIntent(p,b,stretch){
    const c=court(),P=g.personality[p.team],opp=g.players.filter(q=>q.team!==p.team),heat=clamp(g.rally/5,0,1)*P.aggr;const rank=[];
    for(const k in INTENTS){const I=INTENTS[k];if(k==='xilo'&&(!c.xilo||b.z>L*.75||g.rally<3))continue;
      const x=(I.x[0]+I.x[1])/2*SX,z=(I.z[0]+I.z[1])/2*L;let open=99;for(const o of opp)open=Math.min(open,hyp((o.x-x)*1.1,(o.z-z)*.8));
      let v=(I.xilo?.35:clamp(open/9,0,1)*.9*(.35+.65*heat))+(P[k]||0)*.7+RR(-.26,.26)-I.risk*(1.25-1.2*heat)-stretch*(I.risk*1.4);
      if(p.role==='AV'&&(k==='txoko'||k==='dejada'||k==='cortada'||k==='angulo'))v+=.2;
      if(p.role==='AR'&&(k==='fondo'||k==='lob'||k==='pase'))v+=.14;if(p.role==='AR'&&(k==='dejada')&&b.z>L*.6)v-=.35;
      if(stretch>.6&&k==='lob')v+=.35;rank.push([v,k])}
    return rank.sort((a,b)=>b[0]-a[0]).slice(0,3);
  }
  /* training: the partner sends a clean, slow ball that lands where it is asked to */
  function feed(p,at,power){const b=g.ball={x:clamp(p.x+.7,LX+.2,HW-.2),y:1.1,z:p.z-.35,vx:0,vy:0,vz:0,sx:0,sy:0,leg:0,n:0,gone:false},s=planShot(p,b,'pase',power,at).v,sp=hyp(s.vx,s.vy,s.vz);
    Object.assign(b,{vx:s.vx,vy:s.vy,vz:s.vz,held:false,live:true,last:1,by:p,intent:'pase',parea:false,power:sp});p.swing={t:0,side:1,over:false,human:false,hit:true,missed:false};g.turn=0;g.rally=0;setPhase('rally');
    emit('strike',{p,intent:'pase',speed:sp/TEMPO,x:b.x,y:b.y,z:b.z,human:false,stretch:0,quality:1,serve:false,volley:false,dive:false,vin:0,power:0,risk:0,vx:b.vx/TEMPO,vy:b.vy/TEMPO,vz:b.vz/TEMPO});replan(true)}
  function strike(p,quality,human){
    const b=g.ball,st=style(),serve=!!b.held||b.serving;let stretch=p.catchStretch??(clamp((hyp(b.x-p.x,b.z-p.z)-.95)/.7,0,1)+(p.lungeT>=0?.35:0)),intent,free;p.catchStretch=undefined;const volley=b.leg===1&&b.n===0,dive=p.lungeT>=0||p.recover>0,vin=(b.vin??hyp(b.vx,b.vy,b.vz))/TEMPO;b.vin=undefined;
    if(serve){intent='serve'}
    else if(human){
      const mx=input.mx,mz=input.mz,pw=p.power||0;
      intent=mz<-.4?(pw>.5?'cortada':(mx<-.3?'txoko':'dejada')):mz>.4?(pw>.6?'fondo':'lob'):pw>.6?'fondo':'pase';
      if(court().xilo&&pw>.75&&mx>.4&&mz<-.3)intent='xilo';
      const full=pw>=FULL&&mz>=-.4;if(full&&court().wb)intent='errebot';
      const I=intent==='errebot'?REBOTE:full?{...INTENTS.fondo,z:[.88,.95]}:INTENTS[intent];if(intent!=='xilo')free={x:Math.abs(mx)>.3?mx*4.2*SX:clamp(p.x*.4+RR(-1.5,1.5),-4,4),z:RR(I.z[0],I.z[1])*L};
      stretch+=1-quality;
    }
    let shot;
    if(!serve&&!human){                                                    // compare three ideas, keep the one that hurts most
      const heat=clamp(g.rally/6,.1,1)*g.personality[p.team].aggr*lv(p).aggr;let bv=-99;
      for(const[val,k]of chooseIntent(p,b,stretch)){const s=planShot(p,b,k,1);if(!s.v)continue;const w=val-Math.min(s.cost,20)*.09-rivalSlack(p,b,s.v)*1.5*heat;if(w>bv){bv=w;shot=s;intent=k}}
    }else shot=planShot(p,b,intent,human?lerp(.86,1.16,p.power||0):1,free);        // the charge gauge is real strength
    const v=shot.v;
    // execution error grows with stretch, rally length and risk
    const risk=(INTENTS[intent]?.risk||0),e=(serve?.007:.017)*(1+stretch*2.6+Math.min((g.rally/3.4)**2*.6,5)+risk*1.6)*(human?.8:lv(p).err);
    const sp=hyp(v.vx,v.vy,v.vz);
    b.vx=v.vx+RN()*sp*e*1.1;b.vy=v.vy+RN()*sp*e*1.25;b.vz=v.vz*(1+RN()*e*1.6);
    b.sx=clamp((shot.wx??0)-b.x,-3,3)*.25*st.spin*(intent==='cortada'||intent==='angulo'?1:.3);b.sy=0;
    b.leg=0;b.n=0;b.gone=false;b.held=false;b.serving=false;b.live=true;b.last=p.team;b.by=p;b.intent=intent;b.parea=false;b.power=sp;
    if(g.phase==='serve'){g.phase='rally';g.phaseT=0}
    g.rally++;g.hits++;g.turn=1-p.team;g.progress=g.t;g.incoming=null;
    p.swing.hit=true;p.plan=null;p.goal='REPLI';
    for(const q of g.players){q.react=q.team===g.turn?RR(.15,.27)+lv(q).react:RR(.2,.32);if(q!==p&&!q.swing)q.split=.32}
    emit('strike',{p,intent,speed:sp/TEMPO,x:b.x,y:b.y,z:b.z,human,stretch,quality,serve,volley,dive,vin,power:human?p.power||0:0,risk,vx:b.vx/TEMPO,vy:b.vy/TEMPO,vz:b.vz/TEMPO});
    replan(true);
  }

  /* -------- team tactics -------- */
  const RUN=3.4;
  function replan(fresh){
    const b=g.ball;if(!b||!b.live||b.carry)return;
    const pr=predict(b,court());g.incoming=pr;g.incomingT=g.t;
    if(g.drill&&g.turn)return;                                               // training: nobody answers
    const t=g.turn,team=g.drill?[g.players[0]]:g.players.filter(p=>p.team===t),mid=L*.52;
    const willFault=!!pr.fault||(pr.b1&&b.n===0&&isOut(court(),pr.b1.x,pr.b1.z));
    const lets=pr.fault||(willFault&&(Math.abs(pr.b1.x)>HW+.35||pr.b1.z>L+.35));  // clearly long or wide: leave it
    const opt=team.map(p=>{
      let best=null;const run=RUN*style().run*court().run*lv(p).run*(hero(p)?1.25:1);
      for(const k of pr.path){if(k.leg<1||k.y<.35||k.y>2.25||k.z<.5)continue;
        for(const side of[1,-1]){const sx=k.x-.74*side,sz=k.z+.22;if(sx<LX+(court().wl?.35:-2)||sx>HW+(court().wr?-.35:2)||sz>L+(court().wb?-.35:2)||sz<.7)continue;
          const d=hyp(sx-p.x,sz-p.z),need=Math.max(0,d-.22)/run+Math.max(p.react,0)+.1+p.recover*.6,slack=k.t-need;
          let cost=k.t*.55+Math.abs(k.y-1.05)*.45+(k.leg===1?(p.role==='AV'?-.28:.3):0)+(side<0?.06:0);
          if(slack<.12)cost+=(.12-slack)*7;if(slack<-.32)cost+=6;
          if(p.role==='AV'&&k.z>mid)cost+=(k.z-mid)*.06;if(p.role==='AR'&&k.z<mid)cost+=(mid-k.z)*.08;
          if(!best||cost<best.cost)best={cost,t:g.t+k.t,x:sx,z:sz,bx:k.x,by:k.y,bz:k.z,side,slack}}}
      return{p,best};
    }).filter(o=>o.best);
    const cur=team.find(p=>p.goal==='FRAPPE');
    let pick=null;for(const o of opt){const c=o.best.cost-(o.p===cur?.35:0);if(!pick||c<pick.c)pick={c,...o}}
    if(!pick||lets){for(const p of team){if(!p.swing||p.swing.t>.05||!p.swing.human){p.plan=null}p.goal=lets?'LAISSE':'COUVRE'}
      if(!lets&&team.length){const p=pick?.p||team[0]}
      coverage(null,pr);return}
    const p=pick.p,m=mates(p),pl=pick.best;
    if(!p.swing||p.swing.hit)p.plan=pl;else if(p.swing&&p.swing.t<-.12&&!p.swing.human){p.plan=pl;p.swing.t=g.t-pl.t}
    if(cur&&cur!==p){cur.plan=null;if(cur.swing&&!cur.swing.hit&&!cur.swing.human)cur.swing=null}
    if(p.goal!=='FRAPPE'){p.goal='FRAPPE';p.callT=g.t}
    const deep=pl.bz>L*.55,short=pl.bz<L*.38;
    if(((p.role==='AV'&&deep)||(p.role==='AR'&&short))&&fresh&&pr.b1&&!g.drill){ // pulled out of zone: swap coverage
      p.role=p.role==='AV'?'AR':'AV';m.role=p.role==='AV'?'AR':'AV';g.switches++;emit('call',{p,text:'¡MÍA!'});emit('call',{p:m,text:'¡A LA TUYA!',small:1});
      say('SWITCH',p.role==='AR'?'AVANT > ARRIÈRE':'ARRIÈRE > AVANT',t,.8);emit('switch',{team:t})
    }else if(fresh&&b.leg===1&&g.t-(p.lastCall||-9)>1.2&&Math.abs((opt[0]?.best.cost??0)-(opt[1]?.best.cost??9))<1.1){p.lastCall=g.t;emit('call',{p,text:'¡MÍA!'})}
    coverage(p,pr);
  }
  function coverage(attacker,pr){if(g.drill)return;
    for(const p of g.players){if(p===attacker)continue;if(p.swing&&!p.swing.hit&&p.swing.human)continue;
      if(p.goal!=='LAISSE'||attacker)p.goal=p.team===g.turn&&attacker?'COUVRE':'BASE';
      let q=base(p);
      if(attacker&&p.team===attacker.team){const pl=attacker.plan||attacker;const front=pl.z>L*.5;q={x:clamp(-pl.x*.45,-3*SX,3*SX),z:front?L*.33:L*.74};if(Math.abs(pl.z-q.z)<4)q.z=front?L*.24:L*.86}
      else{const b=pr?.b1;if(b)q.x+=clamp(b.x*.12,-.6,.6)}
      if(attacker&&p.team!==attacker.team){const pl=attacker.plan||attacker,dx=q.x-pl.x,dz=q.z-pl.z,d=hyp(dx,dz);if(d<2.7){q.x=clamp(pl.x+(dx>=0?2.5:-2.5),LX+.8,HW-.8);if(Math.abs(q.x-pl.x)<1.8)q.z=pl.z+(dz>=0?2.6:-2.6)}}
      p.tx=clamp(q.x,LX+.6,HW-.6);p.tz=clamp(q.z,1.6,L-.7);
    }
  }
  const hero=p=>g.mode==='player'&&g.players[g.hero]===p;

  /* -------- movement: one code path for AI and human -------- */
  function startSwing(p,t,side,by,human){p.swing={t,side,over:by>1.75,human,hit:false,missed:false};emit('windup',{p})}
  function doLunge(p,dx,dz){const d=hyp(dx,dz);if(p.lungeT>=0||p.lungeCd>0||d<.01)return false;p.lungeT=0;p.lungeCd=.95;p.lx=dx/d;p.lz=dz/d;p.lunges++;emit('lunge',{p});return true}
  function stepPlayer(p,dt){
    const c=court(),b=g.ball,me=hero(p);let wx=0,wz=0,max=RUN*style().run*court().run*lv(p).run;
    const auto=me&&g.assist&&p.plan&&hyp(input.mx,input.mz)<.2;if(auto)max*=1.25;   // touch play: with the stick released, your pilotari runs to the ball on its own
    p.react-=dt;p.lungeCd-=dt;p.split-=dt;p.flinch-=dt;p.recover=Math.max(0,p.recover-dt);
    if(me&&!auto&&g.phase!=='serve'&&g.phase!=='travel'&&g.phase!=='result'||(me&&g.phase==='serve'&&p!==g.srv)){wx=input.mx;wz=input.mz;const l=hyp(wx,wz);if(l>1){wx/=l;wz/=l}wx*=max*1.32;wz*=max*1.32}
    else{
      let tx=p.tx,tz=p.tz;if(p.plan){tx=p.plan.x;tz=p.plan.z}
      const waiting=p.react>0&&g.phase==='rally'&&!!p.plan;const dx=tx-p.x,dz=tz-p.z,d=hyp(dx,dz);
      if(d>.04&&!waiting){let s=Math.min(max*(p.plan?1:g.phase==='rally'?.8:.92),d*9);
        if(p.plan){const left=p.plan.t-g.t;if(left>0&&d/left<s&&d/left>1.2)s=Math.max(d/left*1.12,Math.min(s,2.4))
          if(!p.swing?.hit&&d>.5&&left>0&&left<.34&&(d-.35)/max>left)doLunge(p,dx,dz)}
        wx=dx/d*s;wz=dz/d*s}
      if(!p.plan&&g.phase==='rally'&&!waiting){                               // clear the ball lane and the striker's lane
        if(g.incoming){const el=g.t-g.incomingT;for(let i=0;i<g.incoming.path.length;i+=4){const k=g.incoming.path[i];if(k.t<el||k.t>el+1.1)continue;if(k.y<2.1){const ax=p.x-k.x,az=p.z-k.z,q=hyp(ax,az);if(q<1.2){const f=(1.2-q)*9/(q+.1),sg=ax===0?1:Math.sign(ax);wx+=sg*f*Math.max(Math.abs(ax),.45);wz+=az*f*.4}}}}
        for(const o of g.players)if(o!==p&&o.plan){const ex=o.plan.x-o.x,ez=o.plan.z-o.z,l=hyp(ex,ez)||1,u=clamp(((p.x-o.x)*ex+(p.z-o.z)*ez)/(l*l),0,1),ax=p.x-o.x-ex*u,az=p.z-o.z-ez*u,q=hyp(ax,az);if(q<1.5){const f=(1.5-q)*5/(q+.1);wx+=ax*f;wz+=az*f}}
      }
      for(const o of g.players)if(o!==p){const ax=p.x-o.x,az=p.z-o.z,q=hyp(ax,az);if(q<1.1&&q>.001){const f=(1.1-q)*(p.plan?2:5)/q;wx+=ax*f-(p.plan?az*f*.6:0);wz+=az*f+(p.plan?ax*f*.6:0)}}
    }
    if(p.swing?.carry){wx*=.45;wz*=.45}
    if(p.swing&&p.swing.hit&&p.swing.t<.22){wx*=.35;wz*=.35}
    if(p.recover>0){wx*=.35;wz*=.35}if(p.flinch>0){wx*=.2;wz*=.2}
    if(p.charge>=0){wx*=.72;wz*=.72}
    /* momentum: a run builds up over half a second and is lost in turns and stops */
    const v0=hyp(p.vx,p.vz),l=hyp(wx,wz),along=v0>.3&&l>.3?(wx*p.vx+wz*p.vz)/(l*v0):v0>.3?-1:0;p.mom=clamp(p.mom+(along>.7&&v0>2?dt/.5:along<.2?-dt/.12:-dt/.5),0,1);
    if(p.down>0){p.down-=dt;wx=wz=0}
    const cap=max*(me?1.25:1.05)*(.97+.07*p.mom);if(l>cap){wx*=cap/l;wz*=cap/l}
    if(p.lungeT>=0){p.lungeT+=dt;const s=11.5*(1-p.lungeT/.34*.55);wx=p.lx*s;wz=p.lz*s;p.vx=wx;p.vz=wz;if(p.lungeT>.3){p.lungeT=-1;p.recover=.34}}
    else{                                                                  // explosive first step, less push near top speed, and a real slide when braking
      const wet=court().wet,sp0=Math.min(1,v0/(max*1.05)),ax=wx-p.vx,az=wz-p.vz,q=hyp(ax,az),brake=l<v0*.6||along<0,a=(brake?(wet?21:30):lerp(wet?34:48,wet?20:27,sp0))*dt;if(q>a){if(q>5.5&&g.t-p.squeak>.35){p.squeak=g.t;emit('squeak',{p})}p.vx+=ax/q*a;p.vz+=az/q*a}else{p.vx=wx;p.vz=wz}}
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    const xr=c.wr?HW-.34:HW+2.3,xl=c.wl?LX+.34:-HW-2.3,zr=c.wb?L-.34:L+2.3;   // solid walls
    if(p.x<xl){p.x=xl;p.vx=Math.max(0,p.vx)}if(p.x>xr){p.x=xr;p.vx=Math.min(0,p.vx)}
    if(p.z<.4){p.z=.4;p.vz=Math.max(0,p.vz)}if(p.z>zr){p.z=zr;p.vz=Math.min(0,p.vz)}
    // facing
    const sp=hyp(p.vx,p.vz),ttc=p.plan?p.plan.t-g.t:9;let want;
    if(p.swing||ttc<.42)want=Math.PI+(p.swing?.side<0?.25:-.25);
    else if(g.phase==='result'&&sp<1.2)want=.84;                             // face the camera
    else if(g.phase==='point'||g.phase==='result')want=p.mood==='cheer'?Math.atan2(mates(p).x-p.x,mates(p).z-p.z):Math.PI*.8;
    else if(sp>3.4)want=Math.atan2(p.vx,p.vz);
    else if(b&&!b.dead)want=b.leg===0&&!b.held&&g.phase==='rally'?Math.PI:Math.atan2(b.x-p.x,b.z-p.z-3);else want=Math.PI;
    let d=(want-p.yaw)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;p.yaw+=d*Math.min(1,dt*13);
    p.step+=sp*dt;if(p.step>1.15){p.step=0;emit('step',{p})}
    // swing clock
    if(!p.swing&&p.plan&&g.phase==='rally'&&!me&&ttc<=.36&&g.turn===p.team)startSwing(p,-ttc,p.plan.side,p.plan.by,false);
    if(me&&p.plan&&!p.swing&&p.charge<0)p.preview=true;
    if(p.swing?.carry){stepCarry(p,dt)}
    else if(p.swing){const s=p.swing;s.t+=dt;
      const help=s.human&&g.user?LEVELS[g.level].window:0,lo=s.human?-.1:0,hi=s.human?.17+help:.1;
      if(!s.hit&&!s.missed&&s.t>=lo&&g.phase==='rally'&&b.live&&b.leg>=1&&g.turn===p.team){
        const dx=b.x-p.x,dz=b.z-p.z,d=hyp(dx,dz),reach=style().reach+(p.lungeT>=0||p.recover>0?.55:0)+(s.human?.32:.06);
        if(d<reach&&b.y<2.6&&b.y>.08){if(!s.human||s.t>=0||hyp(dx+b.vx*.04,dz+b.vz*.04)>d){
          s.side=dx>=-.05?1:-1;s.over=b.y>1.8;const q=s.human?clamp(1.15-Math.abs(d-.8)*.7-Math.abs(b.y-1.05)*.35-Math.abs(s.t-.03)*1.6,0,1):1;s.t=0;if(style().id==='chistera')catchBall(p,q,s.human);else strike(p,q,s.human)}}
      }
      if(!s.hit&&!s.missed&&s.t>hi&&!s.carry){s.missed=true;p.plan=null;emit('whiff',{p})}
      if(s.t>(s.hit?.42:.3))p.swing=null;
    }
  }
  function separate(){const P=g.players;for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=P[i],b=P[j],dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz)||.01;if(d<.72){const m=(.72-d)/2,nx=dx/d,nz=dz/d;a.x-=nx*m;a.z-=nz*m;b.x+=nx*m;b.z+=nz*m;const c=court();for(const p of[a,b]){p.x=clamp(p.x,c.wl?LX+.34:-HW-2.3,c.wr?HW-.34:HW+2.3);p.z=clamp(p.z,.4,c.wb?L-.34:L+2.3)}}}}
  function bodies(){                                                        // the ball never passes through a pilotari
    const b=g.ball;if(!b||b.held||b.serving||b.dead||b.gone)return;
    for(const p of g.players){if(g.drill&&p!==g.players[0]||b.y>1.75||(p===b.by&&b.leg===0))continue;const dx=b.x-p.x,dz=b.z-p.z,d=hyp(dx,dz);if(d>.29)continue;
      if(g.phase==='rally'&&b.live&&b.leg>=1&&p.team===g.turn&&(p.goal==='FRAPPE'||p.swing)&&d>.2){continue}
      const nx=dx/(d||1),nz=dz/(d||1);b.x=p.x+nx*.36;b.z=p.z+nz*.36;const vn=b.vx*nx+b.vz*nz;if(vn<0){b.vx-=1.5*vn*nx;b.vz-=1.5*vn*nz;b.vx*=.6;b.vz*=.6}
      if(-vn>3*TEMPO){p.flinch=.45;if(-vn>8*TEMPO)p.fall={kind:'ball',t:g.t,x:-nx*-vn*.16,z:-nz*-vn*.16,y:b.y,v:-vn/TEMPO};emit('body',{p,b,x:b.x,y:b.y,z:b.z,v:-vn/TEMPO})}
      if(b.live&&g.phase==='rally'&&-vn>.5){
        if(b.leg===0){if(p.team===b.last)award(1-b.last,'TOUCHÉ','body');else{letBall('BERRIZ');return}}
        else award(p.team===g.turn?1-p.team:g.turn,'TOUCHÉ','body')}
      return}
  }

  /* -------- serve: hold, drop, strike on the rise -------- */
  function stepServe(dt){
    const p=g.srv,b=g.ball,me=hero(p);
    if(g.stage==='walk'){const ready=g.players.every(q=>hyp(q.x-q.tx,q.z-q.tz)<.35||hero(q)),near=hyp(p.x-p.tx,p.z-p.tz)<.15;if((ready&&near&&g.phaseT>.25)||(near&&g.phaseT>1.3)){g.stage='hold';g.stageT=0;holdBall()}else if(g.phaseT>4){p.tx=p.x;p.tz=clamp(p.z,L*.4,L*.6)}}
    else if(g.stage==='hold'){const h=handSpot(p);b.x=h.x;b.z=h.z;b.y=1.05;g.stageT+=dt;if(g.stageT>(me?2.2:.2)||(me&&g.serveGo)){g.serveGo=false;b.held=false;b.serving=true;b.vy=-2.6*TEMPO;g.stage='drop';g.stageT=0;emit('toss')}}
    else if(g.stage==='drop'){g.stageT+=dt;
      if(!p.swing&&b.vy>0){const up=b.vy/GRAV;startSwing(p,-Math.max(.12,up*.9),1,b.y,false);p.serveSwing=true}
      if(p.swing&&p.swing.t>=0&&!p.swing.hit){p.swing.t=0;strike(p,1,false)}
      if(g.stageT>2)startServe()}
  }

  function step(dt){
    if(g.drill){g.idle=g.idleTotal=0}
    g.t+=dt;g.phaseT+=dt;g.idle+=dt;g.idleTotal+=dt;g.sinceSwap+=dt;g.manualSwap+=dt;
    if(g.mode==='player'&&g.idle>4){g.mode='attract';g.freshPending=!g.user;g.away=g.user;for(const p of g.players)if(p.charge>=0)p.charge=-1;input.mx=input.mz=0;replan(false);emit('mode')}
    if(g.away&&g.idleTotal>30){g.away=false;emit('away')}                  // a real match is never thrown away: it pauses
    if(g.callout&&g.t-g.callout.t>g.callout.dur)g.callout=null;
    if(g.mode==='player'&&g.manualSwap>2.5&&g.phase==='rally'&&g.turn===0){const q=g.players.find(p=>p.team===0&&p.goal==='FRAPPE');if(q&&g.players[g.hero]!==q&&g.players[g.hero].charge<0&&!g.players[g.hero].swing&&g.sinceSwap>.5){g.hero=g.players.indexOf(q);g.sinceSwap=0;emit('swap',{auto:true})}}
    if(g.mode==='player'){buffered();const h=g.players[g.hero];if(h.charge>=0)h.charge=Math.min(1,h.charge+dt/.7)}
    for(const p of g.players)stepPlayer(p,dt);separate();
    const b=g.ball;
    if(b&&!b.held&&!b.dead&&!b.carry)for(let i=0;i<Math.round(dt/H);i++){stepBall(b,court(),umpire);bodies();if(b.held||b.dead)break}
    if(g.phase==='title'){if(g.phaseT>.2)startServe()}
    else if(g.phase==='serve')stepServe(dt);
    else if(g.phase==='rally'){if(!g.lastPlan||g.t-g.lastPlan>.16){g.lastPlan=g.t;replan(false)}}
    else if(g.phase==='point'){
      if(g.freshPending&&g.idleTotal>14&&g.phaseT>.8){g.freshPending=false;g.need=1;g.lock=null;g.seed=(g.seed*16807+11)%2147483647;rnd=mulberry(g.seed);newMatch();say('BERRIZ','NOUVELLE PARTIE',-1,1);startServe();emit('fresh')}
      else if(g.phaseT>(g.fell?1.75:.95))afterPoint()}
    else if(g.phase==='travel'){if(!g.travelled&&g.phaseT>.55){g.travelled=true;setCourt(g.travelTo);g.score=[0,0];rotate(0,'manche');rotate(1,'manche');g.pendingRot=null;g.ball=null;g.turn=1-g.server;serveSpots();placeAll();(target()===10?say('LA BELLE','EN 10 POINTS',-1,1.8):say(court().name,'MANCHE '+(g.sets[0]+g.sets[1]+1),-1,1.4))}if(g.phaseT>1.1)startServe()}
    else if(g.phase==='result'){
      const end=g.user?CEREMONY+12:CEREMONY+4.6;
      if(g.phaseT>end-.5&&!g.travelled2){g.travelled2=true;emit('wipe')}
      if(g.phaseT>end){g.travelled2=false;g.matchNo++;g.need=2;g.tier=Math.min(3,g.tier+1);g.seed=(g.seed*16807+11)%2147483647;rnd=mulberry(g.seed);const nx=afterMatch();setCourt(nx);newMatch();g.ball=null;g.pendingRot=null;g.turn=1-g.server;serveSpots();placeAll();say(court().name,style().name,-1,1.4);startServe()}}
    if((g.phase==='rally'||g.phase==='serve')&&g.t-g.progress>6&&!g.drill){g.watchdogs++;g.progress=g.t;for(const p of g.players){p.swing=null;p.plan=null;p.goal='BASE'}emit('watchdog');startServe()}
    if(g.drill)g.drill.step(dt);
  }
  /* -------- human input -------- */
  /* a press that comes a little early is kept and played as soon as the body is free */
  let buf=null,dive=null;
  function buffered(){const p=g.players[g.hero];
    if(buf&&(buf.p!==p||g.t-buf.t>.3))buf=null;if(dive&&(dive.p!==p||g.t-dive.t>.2))dive=null;
    if(buf&&!p.swing&&p.charge<0){const h=buf.held;buf=null;p.charge=0;if(!h)release()}
    if(dive&&p.lungeCd<=0&&p.lungeT<0){dive=null;lunge()}}
  function takeOver(){if(g.mode==='player')return false;const r=g.players.filter(p=>p.team===0),b=g.ball;let h=r.find(p=>p.goal==='FRAPPE');if(!h)h=b?r.sort((a,c)=>hyp(a.x-b.x,a.z-b.z)-hyp(c.x-b.x,c.z-b.z))[0]:r[0];g.hero=g.players.indexOf(h);g.mode='player';g.manualSwap=9;g.idle=0;g.idleTotal=0;if(h.swing&&!h.swing.hit&&g.phase==='rally')h.swing.human=true;emit('mode');return true}
  const touch=()=>{g.idle=0;g.idleTotal=0};
  const press=()=>{touch();const p=g.players[g.hero];if(g.phase==='result'){const end=(g.user?CEREMONY+12:CEREMONY+4.6)-.55;if(g.phaseT>CEREMONY+.4)g.phaseT=Math.max(g.phaseT,end);return}if(g.phase==='serve'&&p===g.srv){g.serveGo=true;return}if(!p.swing)p.charge=0;else buf={p,t:g.t,held:true}};
  const release=()=>{const p=g.players[g.hero];if(buf)buf.held=false;if(p.charge<0)return;p.power=p.charge;p.charge=-1;if(!p.swing){const b=g.ball;startSwing(p,-.11,b&&b.x<p.x-.05?-1:1,b?b.y:1,true)}};
  const lunge=()=>{touch();const p=g.players[g.hero];let x=input.mx,z=input.mz;if(hyp(x,z)<.2){if(p.plan){x=p.plan.x-p.x;z=p.plan.z-p.z}else{x=0;z=-1}}if(!doLunge(p,x,z)&&p.lungeT<0)dive={p,t:g.t}};
  const swap=()=>{touch();if(g.drill)return;const p=g.players[g.hero];p.charge=-1;g.hero=g.players.indexOf(mates(p));g.sinceSwap=0;g.manualSwap=0;emit('swap',{})};

  setDims(court());newMatch(true);serveSpots();placeAll();g.turn=1-g.server;
  return{g,on,step,feed,choose,target,sister,input,takeOver,touch,press,release,lunge,swap,setCourt,court,style,predict,startServe,newMatch,rotate,award,serveSpots,placeAll,setPhase,emit,mates,reseed:s=>{g.seed=s;rnd=mulberry(s);rollPersonality()}};
}

/* ============================================================
   4. HUD: broadcast graphics, drawn as text at screen resolution.
   Positions are in small units (6 x 7 per letter), scaled by `hs`.
   ============================================================ */
const hudC=document.getElementById('hud'),hx=hudC.getContext('2d');let hs=3,hudW=1,hudH=1;const RC='RC,"Roboto Condensed","Arial Narrow",Arial,sans-serif',CZ='CinzelC,Cinzel,Georgia,serif';
const INK='#0b0c12',CREAM='#f3e6c8',DIM='#a89f8c',RED='#ea4f3d',GREEN='#3fbf78',GOLD='#f2b457';
function px(t,x,y,col=CREAM,k=1,al=0,shadow=true,max=1e9){
  t=TX.t(t).toUpperCase();const box=(t.length*6-1)*k,big=k>=2&&/[A-Z]{2}/.test(t),sz=big?k*8.6:k*9.3;hx.font=(big?'700 ':'600 ')+sz+'px '+(big?CZ:RC);hx.textAlign=['left','center','right'][al];hx.textBaseline='alphabetic';
  if(big){hx.shadowColor='rgba(0,0,0,.75)';hx.shadowBlur=9*hs}else if(shadow){hx.shadowColor='rgba(0,0,0,.6)';hx.shadowBlur=2*hs}
  hx.fillStyle=col;hx.fillText(t,x,y+7*k-.2,Math.min(max,box*1.06));hx.shadowBlur=0;hx.shadowColor='transparent';return Math.min(box,hx.measureText(t).width)}
const plate=(x,y,w,h,a=.72)=>{const g=hx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,`rgba(20,23,32,${a*.86})`);g.addColorStop(1,`rgba(7,8,13,${a})`);hx.fillStyle=g;hx.beginPath();hx.roundRect(x,y,w,h,1.6);hx.fill();hx.fillStyle='rgba(243,230,200,.16)';hx.fillRect(x+1.6,y,w-3.2,.35)};
/* page labels: <i data-t="TEXTE" data-k="2"> */
function pxDom(el){el.textContent=TX.t(el.dataset.t);el.style.setProperty('--k',el.dataset.k||2)}
let hintT=0;const gauge={v:0,t:0};
/* style score: what is banked, what the rally is worth so far, and the way to the next multiplier */
const TIER=['#f3e6c8','#7fe0a4','#f2b457','#ff9a3d','#ff6a4a'];
function drawFlow(g,F,m,small,proj){
  if(g.mode==='player'&&!g.drill){const y=m+(small?64:44),col=TIER[F.mult-1],n=STEPS[F.mult],a=STEPS[F.mult-1],W1=small?58:66,up=Math.max(0,1-F.upT/.35);
    if(!(small&&hintT>0)&&(F.total||F.pot||F.combo||F.lostT<1)){plate(m,y,W1,F.pot||F.lostT<.9?31:20,.62);px('TXALO',m+4,y+4,DIM,.8);px(Math.round(F.shown),m+W1-4,y+4,F.bankT<.6?GOLD:CREAM,1,2);
      hx.save();hx.translate(m+4,y+17);hx.scale(1+up*.5,1+up*.5);px('X'+F.mult,0,-3.5,col,1);hx.restore();const X=m+18,L_=W1-22;hx.fillStyle='#343743';hx.fillRect(X,y+15.4,L_,1.8);hx.fillStyle=col;hx.fillRect(X,y+15.4,L_*(n?clamp((F.combo-a)/(n-a),0,1):1),1.8);
      if(F.pot)px('+'+F.pot,m+W1-4,y+21,col,1,2);else if(F.lostT<.9&&F.lost){hx.globalAlpha=1-F.lostT/.9;px('-'+F.lost,m+W1-4,y+21+F.lostT*5,RED,1,2);hx.globalAlpha=1}}}
  /* said above the pilotari who did it: the shot on one line, a new multiplier on the line above */
  const touch=document.body.classList.contains('touch');
  if(!g.drill)for(const q of F.pops){const s=proj(q.x,2.28,q.z),u=q.t/q.d,e=1-(1-Math.min(1,u*3.2))**3,k=q.k*(q.t<.09?.4+q.t/.09*.85:1.25-.25*Math.min(1,(q.t-.09)/.12)),t=(q.text?TX.t(q.text):'')+(q.text&&q.num?' ':'')+q.num,hw=t.length*3.1*k+4,y0=s.y-(touch?36:25)-q.slot*13-7*e;                  // no room above: said under the feet
    hx.save();hx.globalAlpha=Math.min(1,(1-u)*3.2);hx.translate(clamp(s.x+q.vx*e,hw,hudW-hw),clamp(y0<m+(small?95:44)?proj(q.x,0,q.z).y+16+q.slot*13+5*e:y0,m+38,hudH-8));hx.rotate(q.r);hx.scale(k,k);px(t,0,-3.5,q.col,1,1);hx.restore()}
}
function drawHud(g,G,proj,calls,sound,pad,markT=9,F=null){
  const w=hudW,h=hudH,m=Math.max(5,pad);hx.clearRect(0,0,w,h);const small=w<330;
  const dr=g.drill;
  if(g.phase!=='result'&&!dr){
    // score plate
    plate(m,m,small?96:104,27);[[RED,'ROUGES'],[GREEN,'VERTS']].forEach(([c,n],i)=>{const y=m+4+i*11;hx.fillStyle=c;hx.fillRect(m+3,y,4,7);px(n,m+11,y,g.server===i?CREAM:DIM);for(let k=0;k<g.need;k++){hx.fillStyle=k<g.sets[i]?GOLD:'#4a4d5a';hx.beginPath();hx.arc(m+57+k*7,y+3.5,1.9,0,7);hx.fill()}px(g.score[i],m+(small?93:98),y,c,1,2)});
    if(g.streak.n>1&&g.phase!=='title')px('SÉRIE X'+g.streak.n,m+3,m+32,g.streak.team?GREEN:RED);
    // court, role, rally
    const X=w-m,tn=TX.t(small?SPECS[g.spec].name:G.court().name),er=TX.t('ÉCH '+String(g.rally).padStart(2,'0'));const wd=Math.max(tn.length*6+7,er.length*6+27,74);plate(X-wd,m,wd,27);px(tn,X-4,m+4,CREAM,1,2);
    const p=g.mode==='player'?g.players[g.hero]:g.players.find(q=>q.goal==='FRAPPE')||g.srv||g.players[0];const role=TX.t(p.role),rw=role.length>2?20:15;
    hx.fillStyle=g.mode==='player'?GOLD:p.team?GREEN:RED;hx.fillRect(X-wd+4,m+14,rw,10);px(role,X-wd+4+rw/2,m+16,INK,1,1,false,rw-3);px(er,X-4,m+15,g.rally>9?GOLD:DIM,1,2);
    if(g.mode==='player')px(G.style().name,X-4,m+32,DIM,1,2);
  }
  if(hintT>0&&!dr&&g.mode==='player'&&g.phase!=='result'&&!(!small&&document.body.classList.contains('touch')&&g.callout)){const L0=document.body.classList.contains('touch')?['MAINTIENS FRAPPER,','RELÂCHE SUR LA PELOTE']:['ESPACE : FRAPPER   MAJ : PLONGER','TAB : AUTRE JOUEUR   H : AIDE'].map(TX.t);const wd=Math.max(...L0.map(t=>t.length))*6+8,y=document.body.classList.contains('touch')?(small?m+72:m):h-m-(small?52:30);plate(Math.round(w/2-wd/2),y,wd,27,.8);L0.forEach((t,i)=>px(t,w/2,y+4+i*12,i?DIM:CREAM,1,1))}
  /* arrow above the pilotari under control; at the edge of the screen it points to him when he is out of view */
  const hero=g.mode==='player'&&g.phase!=='result'?g.players[g.hero]:null,touch=document.body.classList.contains('touch');let top=0;
  if(hero){const q=proj(hero.x,2.28,hero.z),pop=Math.max(0,1-markT/.45),k=(touch?1.25:1)*(1+pop*.9),x=clamp(q.x,m+9,w-m-9),y=clamp(q.y-3-Math.abs(Math.sin(g.t*4.2))*1.6,m+44,h-m-12),out=Math.hypot(x-q.x,y-q.y)>14,a=out?Math.atan2(q.y-y,q.x-x)-Math.PI/2:0;
    hx.save();hx.translate(x,y);hx.rotate(a);hx.scale(k,k);hx.beginPath();hx.moveTo(0,0);hx.lineTo(-6,-8);hx.lineTo(0,-5.6);hx.lineTo(6,-8);hx.closePath();hx.lineJoin='round';hx.strokeStyle='rgba(8,8,12,.92)';hx.lineWidth=2.6;hx.stroke();hx.fillStyle='#ffc94d';hx.fill();hx.restore();top=9*k+2;
    if(!(hero.charge>=0)&&(touch||markT<2.5)&&!out){const W2=23;plate(Math.round(x-W2/2),Math.round(y-top-12),W2,12,.85);px('TOI',x+.5,Math.round(y-top-9.5),GOLD,1,1,false);top+=13}}
  for(const c of calls){const q=proj(c.p.x,2.25,c.p.z);if(c.p===hero)q.y-=top;const a=c.t/c.d;hx.globalAlpha=Math.min(1,(1-a)*5);const k=c.small?1:1,tw=c.text.length*6*k+5,y=q.y-9-Math.min(1,c.t*9)*3;plate(Math.round(q.x-tw/2),Math.round(y-3),tw,13,.8);px(c.text,q.x+.5,y,c.p.team?GREEN:RED,k,1,false);hx.globalAlpha=1}
  const c=g.callout;
  if(c&&g.phase!=='result'){const a=g.t-c.t,k=2,col=c.team===0?RED:c.team===1?GREEN:GOLD;const kk=Math.min(k,Math.floor((w-10)/(TX.t(c.text).length*6)))||1,y=small?m+46:m+6;hx.globalAlpha=Math.min(1,a*9);px(c.text,w/2,y+3*(1-Math.min(1,a*5)),col,kk,1);if(c.sub)px(c.sub,w/2,y+kk*7+6,CREAM,1,1);hx.globalAlpha=1}
  if(g.official&&!dr&&g.phase!=='result'&&g.streak.n<2)px('EN '+G.target(),m+3,m+32,DIM);
  /* charge gauge above the controlled pilotari: ten steps, the mark at 6 is where a shot becomes a strong one */
  /* training: the word to follow right now, above the gauge */
  if(dr?.cue&&hero){const q=proj(hero.x,2.28,hero.z),t=TX.t(dr.cue),go=dr.cue!=='MAINTIENS',k=go?1.7:1.3,wd=t.length*6*k+12,X=clamp(q.x,wd/2+3,w-wd/2-3),Y=Math.max(m,q.y-top-15-k*9);plate(X-wd/2,Y-3,wd,k*7+7,.92);hx.fillStyle=go?GREEN:GOLD;hx.fillRect(X-wd/2,Y-3,2.5,k*7+7);hx.fillRect(X+wd/2-2.5,Y-3,2.5,k*7+7);px(t,X,Y,go?GREEN:GOLD,k,1)}
  if(g.mode==='player'&&g.phase==='rally'){const p=g.players[g.hero],on=p.charge>=0,sw=p.swing&&(p.swing.human||p.swing.carry?.human);
    if(on)gauge.v=p.charge,gauge.t=.45;else if(sw)gauge.v=p.power||0;
    if(on||(gauge.t>0&&sw&&!F?.pops.length)){const q=proj(p.x,2.28,p.z);q.y-=top+3;const n=10,W1=n*5+3,X=clamp(Math.round(q.x-W1/2),2,w-W1-2),Y=Math.max(2,Math.round(q.y)-10),full=gauge.v>=1;
      plate(X,Y,W1,11,.88);if(full&&(g.t*12|0)%2){hx.fillStyle=CREAM;hx.fillRect(X+1,Y,W1-2,1);hx.fillRect(X+1,Y+10,W1-2,1)}
      for(let i=0;i<n;i++){const lit=gauge.v*n>i+.05;hx.fillStyle=lit?(i<6?CREAM:i<9?GREEN:RED):'#343743';hx.fillRect(X+2+i*5,Y+2.5,4.4,6)}hx.fillStyle=GOLD;hx.fillRect(X+1+30,Y-2,1,3);hx.fillRect(X+1+30,Y+10,1,3)}}
  if(g.phase==='result'&&g.card&&g.phaseT<CEREMONY){const c=g.card.winner?GREEN:RED,t='TXAPELDUNAK';if(g.phaseT>1.9){const k=Math.max(1,Math.min(g.phaseT<2?5:4,Math.floor((w-12)/(t.length*6))));const y=Math.round(h*(w>h?.095:.05))+4;px(t,w/2,y,GOLD,k,1);px(TEAMFR[g.card.winner],w/2,y+k*7+8,c,2,1)}}
  else if(g.phase==='result'&&g.card){const r=g.card,W0=Math.min(w-10,210),H0=(r.level?137:126)+(F?.total?11:0),side=w>h*1.15&&w>330,x=side?Math.round(w*.05):Math.round((w-W0)/2),y=side?Math.round((h-H0)/2):h-H0-m-(document.body.classList.contains('touch')?62:26),cx=x+W0/2;plate(x,y,W0,H0,.9);const col=r.winner?GREEN:RED;hx.fillStyle=col;hx.fillRect(x+1,y,W0-2,2);
    px(TEAMFR[r.winner]+' GAGNENT',cx,y+9,col,W0>200?2:1,1,true,W0-12);px(r.sets[0]+' - '+r.sets[1],cx,y+30,CREAM,2,1);px(r.scores.join('   '),cx,y+49,GOLD,1,1);
    [['ÉCHANGE LE PLUS LONG',r.longest],['ROTATIONS / SWITCHS',r.rotations+' / '+r.switches],['XILO / GAGNANTS',r.xilos+' / '+r.winners],['JEU',(W0>200?TX.t(r.spec)+' / ':'')+TX.t(r.style)],...(r.level?[['ADVERSAIRES',r.level]]:[]),...(F?.total?[[F.record?'TXALO - RECORD':'TXALO',F.total]]:[])].forEach(([a,b],i)=>{px(a,x+8,y+63+i*11,DIM);px(b,x+W0-8,y+63+i*11,CREAM,1,2,true,W0*.5)});
    const nx=COURTS[g.lock?G.sister():SPECS[DEMO[(DEMO.indexOf(g.spec)+1)%DEMO.length]].courts[0]].name;px(g.mode==='player'?(document.body.classList.contains('touch')?'FRAPPER':'ESPACE')+' : PARTIE SUIVANTE':'SUITE : '+nx,cx,y+H0-12,GOLD,1,1,true,W0-8)}
  if(F&&g.phase!=='result')drawFlow(g,F,m,small,proj);
  if(!sound&&!small&&!document.body.classList.contains('touch'))px('CLIC = SON',w-m,h-m-8,DIM,1,2);
}

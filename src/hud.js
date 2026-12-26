/* ============================================================
   3. PIXEL HUD: own 5x7 bitmap font on one small canvas.
   ============================================================ */
const FONT=(()=>{const f={},s=`A7C1211127C B7F49494936 C3E41414122 D7F4141413E E7F49494941 F7F09090901 G3E41415173 H7F0808087F I00417F4100 J2040413F01 K7F08142241 L7F40404040 M7F021C027F N7F0408107F O3E4141413E P7F09090906 Q3E4151215E R7F09192946 S2649494932 T03017F0103 U3F4040403F V1F2040201F W3F4038403F X6314081463 Y0304780403 Z6159494D43 03E5149453E 100427F4000 27249494946 32141494D33 41814127F10 52745454539 63C4A494931 74121110907 83649494936 9464949291E :0000140000 -0808080808 !00005F0000 .0060600000 /2010080402 >0041221408 <0814224100 +08083E0808 '0008070300 =1414141414 ¡00007D0000 ↑04027F0204 ↓10207F2010 ←081C2A0808 →08082A1C08 ,0050300000`.split(' ');
  for(const e of s){const b=[];for(let i=1;i<11;i+=2)b.push(parseInt(e.slice(i,i+2),16));f[e[0]]=b}return f})();
const ACC={'Í':['I',1],'É':['E',1],'È':['E',2],'Ê':['E',3],'À':['A',2],'Â':['A',3],'Á':['A',1],'Ñ':['N',3]};
const hudC=document.getElementById('hud'),hx=hudC.getContext('2d');let hs=3;
const INK='#0b0c12',CREAM='#f3e6c8',DIM='#a89f8c',RED='#d9523c',BLUE='#6f9bd6',GOLD='#f2b457';
function px(t,x,y,col=CREAM,k=1,al=0,shadow=true){
  t=String(t).toUpperCase();const w=(t.length*6-1)*k;x=Math.round(al===1?x-w/2:al===2?x-w:x);y=Math.round(y);
  for(const pass of shadow?[1,0]:[0]){hx.fillStyle=pass?INK:col;let X=x+(pass?k:0),Y=y+(pass?k:0);
    for(const ch0 of t){const a=ACC[ch0],g=FONT[a?a[0]:ch0];if(g)for(let c=0;c<5;c++)for(let r=0;r<7;r++)if(g[c]>>r&1)hx.fillRect(X+c*k,Y+r*k,k,k);
      if(a){const q=a[1]===1?[[3,-3],[2,-2]]:a[1]===2?[[1,-3],[2,-2]]:[[2,-3],[1,-2],[3,-2]];for(const[c,r]of q)hx.fillRect(X+c*k,Y+r*k,k,k)}X+=6*k}}
  return w;
}
const plate=(x,y,w,h,a=.72)=>{hx.fillStyle=`rgba(11,12,18,${a})`;hx.fillRect(x+1,y,w-2,h);hx.fillRect(x,y+1,w,h-2)};
/* same bitmap font inside the page: <i data-t="TEXTE"> becomes a crisp canvas */
function pxDom(el){const t=el.dataset.t.toUpperCase(),k=+(el.dataset.k||2),w=t.length*6,c=document.createElement('canvas');c.width=w;c.height=12;c.style.width=w*k+'px';const x=c.getContext('2d');
  [...t].forEach((ch,i)=>{const a=ACC[ch],g=FONT[a?a[0]:ch];const dot=(a,b)=>{x.fillStyle='#07080c';x.fillRect(i*6+a+1,b+5,1,1)},ink=(a,b)=>{x.fillStyle=getComputedStyle(el).color;x.fillRect(i*6+a,b+4,1,1)};
    const each=f=>{if(g)for(let c=0;c<5;c++)for(let r=0;r<7;r++)if(g[c]>>r&1)f(c,r);if(a)for(const[c,r]of a[1]===1?[[3,-3],[2,-2]]:a[1]===2?[[1,-3],[2,-2]]:[[2,-3],[1,-2],[3,-2]])f(c,r)};if(!el.closest('kbd,[aria-pressed=true]'))each(dot);each(ink)});
  el.replaceChildren(c);el.setAttribute('role','img');el.setAttribute('aria-label',el.dataset.t)}
let hintT=0;const gauge={v:0,t:0};
function drawHud(g,G,proj,calls,sound,pad){
  const w=hudC.width,h=hudC.height,m=Math.max(5,pad);hx.clearRect(0,0,w,h);const small=w<330;
  if(g.phase!=='result'){
    // score plate
    plate(m,m,small?96:104,27);[[RED,'ROUGES'],[BLUE,'BLEUS']].forEach(([c,n],i)=>{const y=m+4+i*11;hx.fillStyle=c;hx.fillRect(m+3,y,4,7);px(n,m+11,y,g.server===i?CREAM:DIM);for(let k=0;k<g.need;k++){hx.fillStyle=k<g.sets[i]?GOLD:'#3a3c46';hx.fillRect(m+54+k*7,y+1,5,5)}px(g.score[i],m+(small?93:98),y,c,1,2)});
    if(g.streak.n>1&&g.phase!=='title')px('SÉRIE X'+g.streak.n,m+3,m+32,g.streak.team?BLUE:RED);
    // court, role, rally
    const X=w-m,tn=small?SPECS[g.spec].name:G.court().name;const wd=Math.max(tn.length*6+7,74);plate(X-wd,m,wd,27);px(tn,X-4,m+4,CREAM,1,2);
    const p=g.mode==='player'?g.players[g.hero]:g.players.find(q=>q.goal==='FRAPPE')||g.srv||g.players[0];const role=p.role;
    hx.fillStyle=g.mode==='player'?GOLD:p.team?BLUE:RED;hx.fillRect(X-wd+4,m+14,15,10);px(role,X-wd+6,m+16,INK,1,0,false);px('ÉCH '+String(g.rally).padStart(2,'0'),X-4,m+15,g.rally>9?GOLD:DIM,1,2);
    if(g.mode==='player')px(G.style().name,X-4,m+32,DIM,1,2);
  }
  for(const c of calls){const q=proj(c.p.x,2.25,c.p.z);const a=c.t/c.d;if(a>.8&&(c.t*30|0)%2)continue;const k=c.small?1:1,tw=c.text.length*6*k+5,y=q.y-9-Math.min(1,c.t*9)*3;plate(Math.round(q.x-tw/2),Math.round(y-3),tw,13,.8);px(c.text,q.x+.5,y,c.p.team?BLUE:RED,k,1,false)}
  const c=g.callout;
  if(c&&g.phase!=='result'){const a=g.t-c.t,k=a<.07?3:2,col=c.team===0?RED:c.team===1?BLUE:GOLD;const kk=Math.min(k,Math.floor((w-10)/(c.text.length*6)))||1,y=small?m+46:m+6;px(c.text,w/2,y,col,kk,1);if(c.sub)px(c.sub,w/2,y+kk*7+6,CREAM,1,1)}
  if(hintT>0&&g.mode==='player'&&g.phase!=='result'){const L0=document.body.classList.contains('touch')?['MAINTIENS FRAPPER,','RELÂCHE SUR LA PELOTE']:['ESPACE : FRAPPER   MAJ : PLONGER','TAB : AUTRE JOUEUR   H : AIDE'];const wd=Math.max(...L0.map(t=>t.length))*6+8,y=document.body.classList.contains('touch')?(small?m+72:m+34):h-m-(small?52:30);plate(Math.round(w/2-wd/2),y,wd,27,.8);L0.forEach((t,i)=>px(t,w/2,y+4+i*12,i?DIM:CREAM,1,1))}
  if(g.official&&g.phase!=='result'&&g.streak.n<2)px('EN '+G.target(),m+3,m+32,DIM);
  /* charge gauge above the controlled pilotari: ten steps, the mark at 6 is where a shot becomes a strong one */
  if(g.mode==='player'&&g.phase==='rally'){const p=g.players[g.hero],on=p.charge>=0,sw=p.swing&&(p.swing.human||p.swing.carry?.human);
    if(on)gauge.v=p.charge,gauge.t=.45;else if(sw)gauge.v=p.power||0;
    if(on||(gauge.t>0&&sw)){const q=proj(p.x,2.5,p.z),n=10,W1=n*5+3,X=clamp(Math.round(q.x-W1/2),2,w-W1-2),Y=Math.max(2,Math.round(q.y)-10),full=gauge.v>=1;
      plate(X,Y,W1,11,.88);if(full&&(g.t*12|0)%2){hx.fillStyle=CREAM;hx.fillRect(X+1,Y,W1-2,1);hx.fillRect(X+1,Y+10,W1-2,1)}
      for(let i=0;i<n;i++){const lit=gauge.v*n>i+.05;hx.fillStyle=lit?(i<6?CREAM:i<9?GOLD:RED):'#343743';hx.fillRect(X+2+i*5,Y+2,4,7)}hx.fillStyle=GOLD;hx.fillRect(X+1+30,Y-2,1,3);hx.fillRect(X+1+30,Y+10,1,3)}}
  if(g.phase==='result'&&g.card&&g.phaseT<CEREMONY){const c=g.card.winner?BLUE:RED,t='TXAPELDUNAK';if(g.phaseT>1.9){const k=Math.max(1,Math.min(g.phaseT<2?5:4,Math.floor((w-12)/(t.length*6))));px(t,w/2,m+6,GOLD,k,1);px(TEAMFR[g.card.winner],w/2,m+6+k*7+8,c,2,1)}}
  else if(g.phase==='result'&&g.card){const r=g.card,W0=Math.min(w-10,210),H0=r.level?137:126,side=w>h*1.15&&w>330,x=side?Math.round(w*.05):Math.round((w-W0)/2),y=side?Math.round((h-H0)/2):h-H0-m-(document.body.classList.contains('touch')?62:26),cx=x+W0/2;plate(x,y,W0,H0,.9);const col=r.winner?BLUE:RED;hx.fillStyle=col;hx.fillRect(x+1,y,W0-2,2);
    px(TEAMFR[r.winner]+' GAGNENT',cx,y+9,col,W0>200?2:1,1);px(r.sets[0]+' - '+r.sets[1],cx,y+30,CREAM,2,1);px(r.scores.join('   '),cx,y+49,GOLD,1,1);
    [['ÉCHANGE LE PLUS LONG',r.longest],['ROTATIONS / SWITCHS',r.rotations+' / '+r.switches],['XILO / GAGNANTS',r.xilos+' / '+r.winners],['JEU',(W0>200?r.spec+' / ':'')+r.style],...(r.level?[['ADVERSAIRES',r.level]]:[])].forEach(([a,b],i)=>{px(a,x+8,y+63+i*11,DIM);px(b,x+W0-8,y+63+i*11,CREAM,1,2)});
    const nx=COURTS[g.lock?G.sister():SPECS[DEMO[(DEMO.indexOf(g.spec)+1)%DEMO.length]].courts[0]].name;px(g.mode==='player'?(document.body.classList.contains('touch')?'FRAPPER':'ESPACE')+' : PARTIE SUIVANTE':'SUITE : '+nx,cx,y+H0-12,GOLD,1,1)}
  if(!sound&&!small&&!document.body.classList.contains('touch'))px('CLIC = SON',w-m,h-m-8,DIM,1,2);
}

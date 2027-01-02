/* ============================================================
   1b. FEEL, THE NUMBERS: no rendering in here either.
   Every effect of the game (shake, freeze, particles, sound...)
   takes its strength from energy(), which is the kinetic energy
   of the ball. The style score lives here too: it rewards skill
   and never touches the score of the match.
   ============================================================ */
const VREF=30;                                                             // m/s: a very hard shot is worth 1
const energy=v=>clamp((v/VREF)**2,0,1.5);
/* small natural variation, never from the random stream of the simulation */
const vary=(v,k=.12)=>v*(1+(Math.random()+Math.random()-1)*k);
/* picks an item, never the same one twice in a row */
const fresh=(()=>{const last=new Map();return(a,key=a)=>{let i=Math.random()*a.length|0;if(a.length>1&&i===last.get(key))i=(i+1)%a.length;last.set(key,i);return a[i]}})();
/* how long the picture freezes on an impact (s), and how hard the camera is pushed (m) */
const freezeOf=E=>.014+.062*Math.min(E,1.25),pushOf=E=>.03+.17*Math.min(E,1.3);

const STEPS=[0,2,4,7,11],FLOW_KEY='txapela.txalo';
/* Good shots in a row raise the multiplier. What they earn waits in a pot during the rally:
   the pot is banked if the point is won and lost with the point, so a bold shot is a real bet. */
function createFlow(G,store={}){
  let best=0;try{best=+(store.get?.(FLOW_KEY)||0)||0}catch{}
  const f={combo:0,mult:1,pot:0,total:0,best,record:false,heat:0,tension:0,longest:0,perfect:0,shown:0,bankT:9,lostT:9,upT:9};const bus=[];
  const emit=(n,d={})=>{for(const k of bus)k(n,d)},multOf=c=>{let m=1;STEPS.forEach((s,i)=>{if(c>=s)m=i+1});return m};
  const setCombo=c=>{const m=f.mult;f.combo=c;f.mult=multOf(c);f.longest=Math.max(f.longest,c);if(f.mult>m){f.upT=0;emit('up',{mult:f.mult})}};
  G.on((n,d)=>{const g=G.g;
    if(n==='strike'&&d.human&&d.p.team===0&&!d.serve){
      const q=d.quality,E=energy(d.speed),grade=q>=.9?3:q>=.7?2:1,full=d.power>=FULL,bold=d.risk>=.3;if(grade===3)f.perfect++;
      setCombo(grade===1?f.combo:f.combo+(grade===3?2:1));
      const gain=Math.round((8+18*q*q+45*d.risk*(.6+.4*q)+(d.dive?22:0)+(d.volley?14:0)+(full?16:0)+18*E)*f.mult/5)*5;f.pot+=gain;
      emit('shot',{...d,grade,gain,E,full,bold,mult:f.mult,name:d.dive?'SAUVETAGE':grade===3?'PARFAIT':full?'PLEINE PUISSANCE':d.volley?'VOLÉE':bold?'RISQUÉ':grade===2?'BIEN':''})}
    else if(n==='whiff'&&d.p.team===0&&g.mode==='player'&&d.p===g.players[g.hero]){f.pot=Math.round(f.pot/10)*5;setCombo(STEPS[Math.max(0,f.mult-2)]);emit('slip')}
    else if(n==='point'&&(f.pot||f.combo)){
      if(d.team===0){const k=d.why==='winner'||d.why==='xilo'?1.5:1,sum=Math.round(f.pot*k/5)*5;f.total+=sum;f.bankT=0;f.bank=sum;if(sum)emit('bank',{sum,k,mult:f.mult});if(f.total>f.best){f.record=f.best>0;f.best=f.total;try{store.set?.(FLOW_KEY,f.best)}catch{}}}
      else{f.lost=f.pot;f.lostT=0;if(f.pot)emit('lost',{sum:f.pot});setCombo(STEPS[Math.max(0,f.mult-2)])}
      f.pot=0}
    else if(n==='match'){f.combo=0;f.mult=1;f.pot=f.total=f.longest=f.perfect=f.shown=0;f.record=false;f.bankT=f.lostT=f.upT=9}});
  return Object.assign(f,{on:k=>bus.push(k),
    /* heat drives everything that grows: length of the rally, multiplier, what the point is worth */
    update(dt){const g=G.g,live=g.phase==='rally',t=G.target(),big=g.phase!=='result'&&Math.max(...g.score)>=t-1;f.tension=lerp(f.tension,big?1:Math.max(...g.score)/t*.4,1-Math.exp(-dt*1.5));
      const want=clamp((live?1-Math.exp(-g.rally/9):0)*.62+(g.mode==='player'?(f.mult-1)*.09:0)+(big?.18:0),0,1);f.heat=lerp(f.heat,want,1-Math.exp(-dt*(want>f.heat?3:.9)));
      f.shown=lerp(f.shown,f.total,1-Math.exp(-dt*7));f.bankT+=dt;f.lostT+=dt;f.upT+=dt}});
}

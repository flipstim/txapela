/* ============================================================
   4. SOUND AND MUSIC: everything synthesised with Web Audio
   after a click. Strength, pitch and brightness follow the
   energy of the impact; two sounds are never quite the same.
   ============================================================ */
const SFX=(()=>{
  let ac=null,out,verb,send,noise,amb=null,P=null,J=1,JV=1,whoosh=null,murmur=null,mus=null;const now=()=>ac.currentTime;
  function start(){if(ac){ac.resume?.().catch?.(()=>{});return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
    out=ac.createDynamicsCompressor();out.threshold.value=-14;const m=ac.createGain(),lim=ac.createDynamicsCompressor();m.gain.value=.8;lim.threshold.value=-4;lim.knee.value=2;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.08;out.connect(m).connect(lim).connect(ac.destination);
    noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    verb=ac.createConvolver();send=ac.createGain();send.connect(verb).connect(out);room('fronton');
    whoosh=bed(1400,2.2);murmur=bed(620,.7);mus=createMusic(ac,out,noise,send)}
  /* endless filtered noise whose level is driven every frame: air around the ball, voices of the public */
  function bed(f0,q){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),p=ac.createStereoPanner();s.buffer=noise;s.loop=true;f.type='bandpass';f.frequency.value=f0;f.Q.value=q;g.gain.value=0;s.connect(f).connect(g).connect(p).connect(out);s.start(0,Math.random());return{f,g,p}}
  /* places the next sounds on the court and gives them their own small differences */
  function at(pan,near,fn){if(!ac||ac.state!=='running')return;const g=ac.createGain(),p=ac.createStereoPanner();g.gain.value=near;p.pan.value=Math.max(-.8,Math.min(.8,pan));g.connect(p).connect(out);P=g;J=vary(1,.07);JV=vary(1,.16);try{fn()}finally{P=null;J=JV=1}}
  function room(type,wet){if(!ac)return;const len=type==='trinquet'?1.5:.7,n=ac.sampleRate*len,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,type==='trinquet'?2.6:4)}verb.buffer=b;send.gain.value=type==='trinquet'?.42:.16;
    if(amb){amb.g.gain.setTargetAtTime(0,now(),.3);const o=amb;setTimeout(()=>{try{o.s.stop()}catch{}},1500)}
    const s=ac.createBufferSource();s.buffer=noise;s.loop=true;const f=ac.createBiquadFilter();f.type=wet?'highpass':'lowpass';f.frequency.value=wet?2600:type==='trinquet'?170:320;const g=ac.createGain();g.gain.value=0;g.gain.setTargetAtTime(wet?.022:type==='trinquet'?.09:.05,now(),.8);s.connect(f).connect(g).connect(out);s.start();amb={s,g}}
  const env=(g,v,a,d)=>{const t=now();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
  function burst(v,d,type,f0,q=1,f1){if(!ac||ac.state!=='running')return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;f.type=type;f.frequency.setValueAtTime(f0*J,now());if(f1)f.frequency.exponentialRampToValueAtTime(f1*J,now()+d);f.Q.value=q;env(g,v*JV,.001,d);s.connect(f).connect(g);g.connect(P||out);g.connect(send);s.start(now(),Math.random());s.stop(now()+d+.05)}
  function tone(v,d,type,f0,f1,a=.001,delay=0){if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain(),t=now()+delay;o.type=type;v*=JV;o.frequency.setValueAtTime(f0*J,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1*J,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);o.connect(g);g.connect(P||out);g.connect(send);o.start(t);o.stop(t+a+d+.05)}
  return{start,room,at,get music(){return mus},pause(b){if(ac)(b?ac.suspend():ac.resume())?.catch?.(()=>{})},
    /* every frame: v = speed of the ball (m/s), pan, near; heat = tension of the rally */
    air(v,pan,near,heat,hall){if(!ac||ac.state!=='running')return;const t=now(),e=energy(v);whoosh.g.gain.setTargetAtTime(.05*e*near,t,.03);whoosh.f.frequency.setTargetAtTime(500+70*v,t,.03);whoosh.p.pan.setTargetAtTime(Math.max(-.7,Math.min(.7,pan)),t,.04);murmur.g.gain.setTargetAtTime(.006+.05*heat*heat*(hall?1:.8)*(.85+.15*Math.sin(t*1.7)+.1*Math.sin(t*2.9)),t,.35);murmur.f.frequency.setTargetAtTime(520+420*heat,t,.4)},
    /* rewards: a rising figure on the notes of the music */
    reward(n,big){const S=[0,2,4,7,9,12,14,16,19],b=294*2**((mus?.key||0)/12);for(let i=0;i<(big?4:2);i++){const f=b*2**(S[Math.min(S.length-1,n+i*(big?2:1))]/12);tone(.13,.32,'triangle',f*2,f*2,.002,i*.055);tone(.05,.2,'sine',f*4,f*4,.002,i*.055)}},
    lost(){tone(.12,.3,'triangle',330,220);tone(.1,.4,'triangle',247,165,.002,.09)},
    fall(p){tone(.75*p,.16,'sine',110,42);burst(.4*p,.09,'lowpass',420);burst(.18*p,.35,'bandpass',900,.8,300)},get on(){return!!ac&&ac.state==='running'},
    /* txalaparta: two players on wooden planks, speeding up */
    txalaparta(){const n=[330,392,440,523];let t=1.2;for(let i=0;i<34&&t<5;i++){const f=n[(i*7+(i%3))%4];tone(.3,.11,'triangle',f,f*.96,.001,t);tone(.12,.05,'sine',f*2.7,f*2.6,.001,t);t+=i%2?lerp(.3,.13,i/34):lerp(.16,.09,i/34)}},
    basket(){burst(.4,.05,'bandpass',760,1.4);burst(.22,.14,'bandpass',2600,2,1300);tone(.25,.07,'triangle',260,140)},
    pala(E,style){const p=.42+.62*E,b=.75+.5*E;if(style==='chistera'){burst(.42*p,.2,'bandpass',900*b,1.6,3000*b);tone(.2*p,.06,'triangle',420,180);return}const hand=style==='mano';burst(.55*p,.035,'highpass',(hand?900:1900)*b);burst(.7*p,.05+.03*E,'bandpass',(hand?420:980)*b,2.2);tone(.6*p,.07+.05*E,'sine',(hand?240:620)*b,hand?90:210);if(E>.8)tone(.35*(E-.6),.2,'sine',120,48)},
    wall(E){const p=.22+.6*E,b=.75+.6*E;burst(.5*p,.04+.03*E,'bandpass',620*b,1.4);tone(.5*p,.08+.06*E,'sine',210*b,75);if(E>.7)tone(.3*(E-.5),.22,'sine',90,40)},floor(p){burst(.22*p,.04,'lowpass',900);tone(.28*p,.07,'sine',170,70)},wood(p){tone(.4*p,.08,'triangle',340,190);burst(.2*p,.04,'bandpass',800,2)},
    net(p){burst(.3*p,.16,'bandpass',2100,1.2,500);burst(.14*p,.22,'highpass',3200)},
    chapa(E=1){const m=.6+.5*E;for(const[f,v,d]of[[186,.4,.5],[291,.3,.42],[437,.22,.34],[713,.16,.26],[1180,.1,.18]])tone(v*m,d,'triangle',f,f*.97);burst(.5,.07,'bandpass',1500,1)},
    xilo(){[1318,1760,2637].forEach((f,i)=>tone(.24,.7,'sine',f,f*.998,.002,i*.07));tone(.3,.16,'triangle',330,180)},
    squeak(wet){tone(.05,.09,'sawtooth',wet?900:1500+Math.random()*500,wet?1300:2300,.01);burst(.06,.08,'bandpass',wet?1400:2900,6)},step(v){burst(.05*v,.035,'lowpass',420)},
    shout(team,hi){const f=(team?150:128)*(hi?1.35:1);if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';const t=now();o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*1.35,t+.08);o.frequency.linearRampToValueAtTime(f*.9,t+.24);env(g,.5,.02,.24);for(const[q,v]of[[700,1],[1250,.6],[2600,.2]]){const b=ac.createBiquadFilter(),k=ac.createGain();b.type='bandpass';b.frequency.value=q;b.Q.value=7;k.gain.value=v*.5;o.connect(b).connect(k).connect(g)}g.connect(out);g.connect(send);o.start();o.stop(t+.32)},
    crowd(v){burst(.16*v,1.3,'bandpass',900,.7,600);for(let i=0;i<7;i++)setTimeout(()=>burst(.05*v,.03,'bandpass',1500+Math.random()*900,2),200+Math.random()*700)},
    whiff(){burst(.13,.14,'bandpass',900,1.4,2200)},body(){tone(.5,.12,'sine',150,60);burst(.3,.05,'lowpass',500)}};
})();

/* ---------- adaptive music ----------
   Txalaparta, tamboril, bass, drone and txistu, played by rule and never recorded.
   Calm moments use the 5/8 of the zortziko; the rally moves to a 6/8 that gains speed and voices with the tension. */
function createMusic(ac,out,noise,send){
  const bus=ac.createGain(),tone_=ac.createBiquadFilter(),duck=ac.createGain();bus.gain.value=0;tone_.type='lowpass';tone_.frequency.value=9000;bus.connect(tone_).connect(duck).connect(out);const wet=ac.createGain();wet.gain.value=.25;duck.connect(wet).connect(send);
  const L={};for(const n of['drone','wood','drum','bass','lead']){const g=L[n]=ac.createGain();g.gain.value=0;g.connect(bus)}
  const SC=[0,2,4,5,7,9,10],hz=d=>{const o=Math.floor(d/7),i=((d%7)+7)%7;return 146.83*2**(o+(SC[i]+m.key)/12)};                  // D mixolydian
  const PROG=[[0,0,6,0],[0,3,6,4],[0,6,3,0],[0,4,3,6]],rnd=Math.random;
  const m={on:true,I:0,want:0,key:0,keyTo:0,bar:0,step:0,next:0,meter:5,prog:PROG[0],motif:[],vol:.5,bars:0,level:{}};
  const newMotif=()=>{let d=7+[0,2,4][rnd()*3|0];const a=[];for(let i=0;i<12;i++){a.push(rnd()<(i%3?.42:.9)?d:null);d=Math.max(5,Math.min(13,d+[-2,-1,-1,1,1,2][rnd()*6|0]))}return a};m.motif=newMotif();let motB=newMotif();
  function osc(type,f,t,v,a,d,to,f1){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);o.connect(g).connect(to);o.start(t);o.stop(t+a+d+.03);return o}
  function hiss(t,v,d,f,q,to){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(to);s.start(t,rnd()*1.5);s.stop(t+d+.02)}
  const plank=(t,i,v)=>{const f=[262,311,349,415][i]*vary(1,.012);osc('triangle',f,t,.34*v,.001,.1,L.wood,f*.97);osc('sine',f*2.71,t,.13*v,.001,.045,L.wood);hiss(t,.12*v,.02,1900,1,L.wood)};
  const txistu=(t,d,len,v)=>{const f=hz(d+7)*vary(1,.004),o=osc('triangle',f,t,.2*v,.025,len,L.lead),q=osc('sine',f*2,t,.05*v,.02,len*.8,L.lead),l=ac.createOscillator(),k=ac.createGain();l.frequency.value=5.4;k.gain.setValueAtTime(0,t);k.gain.linearRampToValueAtTime(f*.007,t+.16);l.connect(k);k.connect(o.frequency);k.connect(q.frequency);l.start(t);l.stop(t+len+.05);hiss(t,.03*v,.05,f*2,3,L.lead)};
  function tick(t,e){const M=m.meter,s=m.step,I=m.I,j=t+(rnd()-.5)*.008,root=m.prog[m.bar%4];
    const acc=M===5?[1,.35,.7,.3,.75][s]:[1,.3,.45,.85,.3,.5][s];
    /* two txalapartari answer each other, and leave holes when it is calm */
    if(rnd()<acc*.55+I*.55){plank(j,(s+m.bar+(rnd()<.25?1:0))%4,acc*vary(.8,.25));if(I>.35&&rnd()<I*.55)plank(j+e*.5,(s*3+1)%4,.45*vary(1,.3))}
    if(s===0||(M===6&&s===3)||(M===5&&s===2&&I>.2)){osc('sine',s?150:120,j,.5*(s?.6:1),.002,.16,L.drum,46);hiss(j,.1,.04,300,.8,L.drum)}
    if(I>.5&&acc<.6&&rnd()<I*.8)hiss(j,.09*vary(1,.4),.035,3200,1.2,L.drum);
    if(I>.8&&s===M-1&&m.bar%4===3)for(let k=0;k<3;k++)hiss(j+k*e/3,.12+.04*k,.05,1500,1,L.drum);
    if(s===0||(M===6?s===3||(I>.65&&s===5):s===3)){const f=hz(root-7+(s===3&&rnd()<.4?4:0));osc('triangle',f,j,.42,.004,e*1.6,L.bass);osc('sine',f/2*(f>90?1:2),j,.3,.004,e*1.4,L.bass)}
    if(s===0){for(const[d,v]of[[root,.12],[root+4,.08],[root+7,.05]]){const o=osc('sawtooth',hz(d),j,v*.5,e*.9,e*M*.95,dron),x=osc('triangle',hz(d)*1.003,j,v,e*.9,e*M*.95,dron)}}
    const mot=m.bar%4===2?motB:m.motif,n=mot[(s+(m.bar%2)*M)%12];if(n!=null&&(acc>.5||I>.72)&&rnd()<.9)txistu(j,n+(m.bar%4===3&&s===0?0:0),e*(acc>.6?1.5:.8),acc*.6+.4)}
  const dron=ac.createBiquadFilter();dron.type='lowpass';dron.frequency.value=700;dron.connect(L.drone);
  const set=(p,v,k=.5)=>p.setTargetAtTime(v,ac.currentTime,k);
  setInterval(()=>{if(ac.state!=='running')return;const now=ac.currentTime;if(!m.on||m.vol<.001){m.next=0;return}if(m.next<now)m.next=now+.06;
    while(m.next<now+.16){const bpm=104+46*m.I,e=60/bpm/(m.meter===5?1.7:2);tick(m.next,e);m.next+=e;if(++m.step>=m.meter){m.step=0;m.bar++;
      /* changes only happen on a bar line, so nothing ever sounds cut */
      if(m.meter===5?m.I>.34:m.I<.2)m.meter=m.meter===5?6:5;m.key=m.keyTo;if(m.bar%4===0)m.prog=fresh(PROG,'prog');if(m.bar%8===0){m.motif=motB;motB=newMotif()}}}},45);
  return Object.assign(m,{bus,duck,L,
    /* I: 0 calm to 1 decisive; k: overall level (menu, play, pause) */
    drive(I,k,dt){m.I=lerp(m.I,I,1-Math.exp(-dt*(I>m.I?1.6:.55)));m.vol=m.on?k:0;const i=m.I,u=(a,b)=>clamp((i-a)/(b-a),0,1);const v=m.level={drone:.5-.2*u(.5,1),wood:.35+.45*u(.05,.5),drum:.15+.65*u(.18,.6),bass:.25+.5*u(.15,.5),lead:.26*(1-u(.12,.3))+.6*u(.55,.85)};
      if((m.k_=(m.k_||0)+dt)>.1){m.k_=0;for(const n in v)set(L[n].gain,v[n],.4);set(bus.gain,m.vol,.25);set(tone_.frequency,1800+8500*Math.max(i,k<.2?0:.35),.4)}},
    /* the music bows for a moment under a decisive impact */
    dip(d=.35,len=.5){const g=duck.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(1-d,t+.03);g.linearRampToValueAtTime(1,t+.03+len)}})}

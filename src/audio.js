/* ============================================================
   4. SOUND: everything synthesised with Web Audio after a click.
   ============================================================ */
const SFX=(()=>{
  let ac=null,out,verb,send,noise,amb=null;const now=()=>ac.currentTime;
  function start(){if(ac){ac.resume?.().catch?.(()=>{});return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
    out=ac.createDynamicsCompressor();out.threshold.value=-14;const m=ac.createGain();m.gain.value=.8;out.connect(m).connect(ac.destination);
    noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    verb=ac.createConvolver();send=ac.createGain();send.connect(verb).connect(out);room('fronton')}
  function room(type,wet){if(!ac)return;const len=type==='trinquet'?1.5:.7,n=ac.sampleRate*len,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,type==='trinquet'?2.6:4)}verb.buffer=b;send.gain.value=type==='trinquet'?.42:.16;
    if(amb){amb.g.gain.setTargetAtTime(0,now(),.3);const o=amb;setTimeout(()=>{try{o.s.stop()}catch{}},1500)}
    const s=ac.createBufferSource();s.buffer=noise;s.loop=true;const f=ac.createBiquadFilter();f.type=wet?'highpass':'lowpass';f.frequency.value=wet?2600:type==='trinquet'?170:320;const g=ac.createGain();g.gain.value=0;g.gain.setTargetAtTime(wet?.022:type==='trinquet'?.09:.05,now(),.8);s.connect(f).connect(g).connect(out);s.start();amb={s,g}}
  const env=(g,v,a,d)=>{const t=now();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
  function burst(v,d,type,f0,q=1,f1){if(!ac||ac.state!=='running')return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;f.type=type;f.frequency.setValueAtTime(f0,now());if(f1)f.frequency.exponentialRampToValueAtTime(f1,now()+d);f.Q.value=q;env(g,v,.001,d);s.connect(f).connect(g);g.connect(out);g.connect(send);s.start(now(),Math.random());s.stop(now()+d+.05)}
  function tone(v,d,type,f0,f1,a=.001,delay=0){if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain(),t=now()+delay;o.type=type;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);o.connect(g);g.connect(out);g.connect(send);o.start(t);o.stop(t+a+d+.05)}
  return{start,room,get on(){return!!ac&&ac.state==='running'},
    /* txalaparta: two players on wooden planks, speeding up */
    txalaparta(){const n=[330,392,440,523];let t=1.2;for(let i=0;i<34&&t<5;i++){const f=n[(i*7+(i%3))%4];tone(.3,.11,'triangle',f,f*.96,.001,t);tone(.12,.05,'sine',f*2.7,f*2.6,.001,t);t+=i%2?lerp(.3,.13,i/34):lerp(.16,.09,i/34)}},
    basket(){burst(.4,.05,'bandpass',760,1.4);burst(.22,.14,'bandpass',2600,2,1300);tone(.25,.07,'triangle',260,140)},
    pala(p,style){if(style==='chistera'){burst(.42*p,.2,'bandpass',900,1.6,3000);tone(.2*p,.06,'triangle',420,180);return}const hand=style==='mano';burst(.55*p,.035,'highpass',hand?900:1900);burst(.7*p,.06,'bandpass',hand?420:980,2.2);tone(.6*p,.09,'sine',hand?240:620,hand?90:210);},
    wall(p){burst(.5*p,.05,'bandpass',620,1.4);tone(.5*p,.1,'sine',210,75)},floor(p){burst(.22*p,.04,'lowpass',900);tone(.28*p,.07,'sine',170,70)},wood(p){tone(.4*p,.08,'triangle',340,190);burst(.2*p,.04,'bandpass',800,2)},
    net(p){burst(.3*p,.16,'bandpass',2100,1.2,500);burst(.14*p,.22,'highpass',3200)},
    chapa(){for(const[f,v,d]of[[186,.4,.5],[291,.3,.42],[437,.22,.34],[713,.16,.26],[1180,.1,.18]])tone(v,d,'triangle',f,f*.97);burst(.5,.07,'bandpass',1500,1)},
    xilo(){[1318,1760,2637].forEach((f,i)=>tone(.24,.7,'sine',f,f*.998,.002,i*.07));tone(.3,.16,'triangle',330,180)},
    squeak(wet){tone(.05,.09,'sawtooth',wet?900:1500+Math.random()*500,wet?1300:2300,.01);burst(.06,.08,'bandpass',wet?1400:2900,6)},step(v){burst(.05*v,.035,'lowpass',420)},
    shout(team,hi){const f=(team?150:128)*(hi?1.35:1);if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';const t=now();o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*1.35,t+.08);o.frequency.linearRampToValueAtTime(f*.9,t+.24);env(g,.5,.02,.24);for(const[q,v]of[[700,1],[1250,.6],[2600,.2]]){const b=ac.createBiquadFilter(),k=ac.createGain();b.type='bandpass';b.frequency.value=q;b.Q.value=7;k.gain.value=v*.5;o.connect(b).connect(k).connect(g)}g.connect(out);g.connect(send);o.start();o.stop(t+.32)},
    crowd(v){burst(.16*v,1.3,'bandpass',900,.7,600);for(let i=0;i<7;i++)setTimeout(()=>burst(.05*v,.03,'bandpass',1500+Math.random()*900,2),200+Math.random()*700)},
    whiff(){burst(.13,.14,'bandpass',900,1.4,2200)},body(){tone(.5,.12,'sine',150,60);burst(.3,.05,'lowpass',500)}};
})();

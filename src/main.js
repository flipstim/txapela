/* ============================================================
   5. RENDERER, PILOTARI, POST-PROCESS, INPUT, MAIN LOOP
   ============================================================ */
(async()=>{
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const canvas=document.getElementById('c');
const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.toneMapping=T.NoToneMapping;renderer.info.autoReset=false;
const scene=new T.Scene();scene.background=new T.Color('#0c1019');
const FOV=13,camera=new T.PerspectiveCamera(FOV,1,30,130),vcam=new T.PerspectiveCamera(),AZ=.84,EL=.63;
const camDir=new T.Vector3(Math.sin(AZ)*Math.cos(EL),Math.sin(EL),Math.cos(AZ)*Math.cos(EL));

/* lights: constant count, so changing court never recompiles shaders */
const hemi=new T.HemisphereLight('#8291b8','#40383a',1);scene.add(hemi);
const moon=new T.DirectionalLight('#8fb0e8',1);moon.position.set(-9,12,-10);scene.add(moon);
const fill=new T.DirectionalLight('#d9c6ac',.5);fill.position.copy(camDir).multiplyScalar(20);fill.position.x+=6;scene.add(fill);
const spots=[0,1,2].map(()=>{const s=new T.SpotLight('#fff',1,46,.8,.55,2);s.castShadow=true;s.shadow.mapSize.set(1024,1024);s.shadow.camera.near=1;s.shadow.camera.far=34;s.shadow.bias=-.0006;s.shadow.normalBias=.03;scene.add(s,s.target);return s});
camera.layers.enable(1);let court=null;
function loadCourt(){
  court?.userData.dispose();const c=G.court();court=buildCourt(c);scene.add(court);const u=court.userData;
  u.lamps.forEach((l,i)=>{const s=spots[i];s.position.set(...l.p);s.target.position.set(...l.t);s.color.set(l.col);s.intensity=l.I;s.angle=l.ang;s.penumbra=l.pen;s.shadow.needsUpdate=true});
  hemi.color.set(u.hemi[0]);hemi.groundColor.set(u.hemi[1]);hemi.intensity=u.hemi[2];moon.intensity=u.moon;for(const h of u.halos)h.quaternion.copy(camera.quaternion);crowd(0,true);SFX.room(c.hall?'trinquet':'fronton',c.wet);setView();for(let i=0;i<DUST;i++){parts[i].x=rr(-HW,HW);parts[i].z=rr(0,L)}
}
const dummy=new T.Object3D();let cheer=0;
function crowd(t,force){if(!force&&cheer<=0)return;const u=court.userData;u.seats.forEach(([x,y,z,back],i)=>{const j=cheer>0?Math.max(0,Math.sin(t*11+i*1.7))*.28*Math.min(1,cheer):0;dummy.position.set(x,y+j,z);dummy.rotation.set(0,Math.sin(i*3.1)*.2+(back?Math.PI:0),0);dummy.scale.setScalar(.95+(i%5)*.03);dummy.updateMatrix();u.cb.setMatrixAt(i,dummy.matrix);u.ch.setMatrixAt(i,dummy.matrix)});u.cb.instanceMatrix.needsUpdate=u.ch.instanceMatrix.needsUpdate=true}

/* ---------- pilotari: rigged GLB, one skeleton clone + mixer each ---------- */
const stage=(v,l)=>window.__load?window.__load(v,l):Promise.resolve();
const bytes=Uint8Array.from(atob(document.getElementById('glb').textContent.trim()),c=>c.charCodeAt(0));
const gltf=await new T.GLTFLoader().parseAsync(bytes.buffer,'');
const CL=Object.fromEntries(gltf.animations.map(c=>[c.name,c]));
const LOWER=['Idle','Run','Shuffle','Split','Lunge','Stride','Stand','Hop'],UPPER=['ArmsReady','ArmsRun','Forehand','Backhand','Overhead','Bounce','Flinch','Cheer','Slump'];
const mWood=new T.MeshStandardMaterial({color:'#a8733f',roughness:.55}),mGrip=new T.MeshStandardMaterial({color:'#2a211c',roughness:.9}),mLeather=new T.MeshStandardMaterial({color:'#7a3b22',roughness:.7}),mWick=new T.MeshStandardMaterial({color:'#fff',vertexColors:true,roughness:.8,side:T.DoubleSide}),mTape=new T.MeshStandardMaterial({color:'#e9e1cf',roughness:.95});
function bladeShape(w0,w1,l){const s=new T.Shape();s.moveTo(-w0,0);s.bezierCurveTo(-w0,-l*.35,-w1,-l*.45,-w1,-l*.78);s.bezierCurveTo(-w1,-l*1.04,w1,-l*1.04,w1,-l*.78);s.bezierCurveTo(w1,-l*.45,w0,-l*.35,w0,0);return s}
function tools(){
  const mk=(...m)=>{const g=new T.Group();for(const x of m){x.castShadow=true;g.add(x)}return g};
  const M=(g,m,y=0,rx=0)=>{const q=new T.Mesh(g,m);q.position.y=y;q.rotation.x=rx;return q};
  const ext=(s,d)=>{const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8});g.translate(0,0,-d/2);return g};
  /* chistera: a curved wicker gutter that leaves the glove and hooks forward */
  const N=14,K=8,bp=[],bc=[],bi=[],w1=new T.Color('#d2a45c'),w2=new T.Color('#9c6e35');
  for(let i=0;i<=N;i++){const u=i/N,th=u*2.05,R0=.4,cy=-R0*Math.sin(th)-.02,cz=R0*(1-Math.cos(th)),wd=lerp(.062,.1,Math.sin(u*2.6)),dp=lerp(.05,.1,Math.sin(u*2.8)),ny=Math.sin(th+Math.PI/2),nz=Math.cos(th+Math.PI/2)*-1;
    for(let k=0;k<=K;k++){const a=Math.PI*k/K,o=-Math.sin(a)*dp,oy=-Math.sin(th)*o*-1,oz=-Math.cos(th)*o*-1;bp.push(Math.cos(a)*wd,cy-oy*-1,cz+oz);const c=(i%2^k%2)?w1:w2;bc.push(c.r,c.g,c.b)}}
  for(let i=0;i<N;i++)for(let k=0;k<K;k++){const a=i*(K+1)+k,b=a+K+1;bi.push(a,b,a+1,a+1,b,b+1)}
  const bask=new T.BufferGeometry();bask.setAttribute('position',new T.Float32BufferAttribute(bp,3));bask.setAttribute('color',new T.Float32BufferAttribute(bc,3));bask.setIndex(bi);bask.computeVertexNormals();
  const cup=new T.Object3D();cup.position.set(0,-.4,.36);const chis=mk(M(bask,mWick),M(new T.SphereGeometry(.066,8,6),mGrip,.0));chis.add(cup);chis.userData.cup=cup;
  return[mk(M(new T.CylinderGeometry(.026,.03,.22,8),mGrip,.02),M(ext(bladeShape(.035,.115,.56),.05),mWood,-.08)),mk(M(new T.CylinderGeometry(.024,.027,.24,8),mGrip,.02),M(ext(bladeShape(.03,.105,.54),.03),mLeather,-.1)),mk(M(new T.SphereGeometry(.062,8,6),mTape,.0)),chis];
}
/* protections: helmet for pala, paleta and chistera, plus goggles with the pala and the paleta; bare hands only get tape */
const mLens=new T.MeshStandardMaterial({color:'#20303c',roughness:.15,metalness:.3}),mStrap=new T.MeshStandardMaterial({color:'#17181c',roughness:.9});
function protections(team){
  const shell=new T.MeshStandardMaterial({color:team?'#2f62b8':'#c22f22',roughness:.42}),band=new T.MeshStandardMaterial({roughness:.5}),helmet=new T.Group(),goggles=new T.Group();
  const P=(g,m,x,y,z,o=helmet)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=o===helmet;o.add(q);return q};
  P(new T.SphereGeometry(.172,16,9,0,Math.PI*2,0,Math.PI*.52),shell,0,.17,-.012).scale.set(.93,1,1.06);                         // shell
  P(new T.BoxGeometry(.06,.02,.3),band,0,.338,-.012);for(const z of[.115,-.14])P(new T.BoxGeometry(.06,.1,.02),band,0,.285,z).rotation.x=z>0?-.75:.75;   // stripe in the role colour
  P(new T.CylinderGeometry(.166,.17,.035,16,1,true),band,0,.165,-.012).scale.set(.95,1,1.08);
  for(const x of[-1,1])P(new T.BoxGeometry(.035,.12,.11),shell,.142*x,.1,-.01);P(new T.BoxGeometry(.24,.1,.05),shell,0,.105,-.145);   // ear and neck guards
  P(new T.TorusGeometry(.128,.011,5,18),mStrap,0,.127,-.004,goggles).rotation.x=Math.PI/2;for(const x of[-1,1])P(new T.BoxGeometry(.085,.052,.03),mLens,.05*x,.127,.125,goggles);
  return{helmet,goggles,band}}
/* the txapela: a wide black beret with its stalk and a gold embroidered edge */
const mFelt=new T.MeshStandardMaterial({color:'#15151a',roughness:.95}),mGold=new T.MeshStandardMaterial({color:'#e8b04a',roughness:.5,emissive:'#e8b04a',emissiveIntensity:.35});
function txapela(){const g=new T.Group(),M=(o,m,y,sx=1,sy=1,sz=1)=>{const q=new T.Mesh(o,m);q.position.y=y;q.scale.set(sx,sy,sz);q.castShadow=true;g.add(q)};
  M(new T.SphereGeometry(.29,20,10),mFelt,.055,1,.26,1);M(new T.CylinderGeometry(.135,.13,.06,16),mFelt,0);const e=new T.TorusGeometry(.283,.011,5,28);e.rotateX(Math.PI/2);M(e,mGold,.052);M(new T.CylinderGeometry(.012,.018,.07,6),mFelt,.155);g.rotation.z=.12;g.visible=false;return g}
const TINT={shirt:{AV:'#f1e9d8',AR:'#c9cdd0'},sash:['#c22f22','#2f62b8'],acc:{AV:'#f0a63c',AR:'#4fb0a4'}};
const actors=G0().map(p=>{
  const root=T.cloneSkinned(gltf.scene),mix=new T.AnimationMixer(root),A={},mats={};
  root.traverse(o=>{if(o.isSkinnedMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;const n=o.material.name;if(n!=='Body'){o.material=o.material.clone();mats[n]=o.material}}});
  mats.Gerriko.color.set(TINT.sash[p.team]);mats.Gerriko.emissive?.set(TINT.sash[p.team]);mats.Gerriko.emissiveIntensity=.22;
  for(const n in CL){const a=mix.clipAction(CL[n]);a.play();a.paused=true;a.weight=0;A[n]=a}
  const B={};root.traverse(o=>{if(o.isBone||o.name==='ToolSocket')B[o.name]=o});const tl=tools();tl.forEach(t=>B.ToolSocket.add(t));const pr=protections(p.team);const tx=txapela();B.head.add(pr.helmet,pr.goggles,tx);root.scale.setScalar(1.06);scene.add(root);
  const ring=new T.Mesh(new T.RingGeometry(.44,.54,28),new T.MeshBasicMaterial({color:'#f2b457',transparent:true,opacity:0,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;ring.renderOrder=2;scene.add(ring);
  return{p,root,mix,A,B,mats,tl,pr,tx,ring,w:Object.fromEntries(Object.keys(CL).map(k=>[k,0])),ph:Math.random(),px:p.x,pz:p.z,py:p.yaw,aim:new T.Vector3(),aw:0,role:null}
});
function G0(){return G.g.players}
const setTool=()=>actors.forEach(a=>{const st=G.style().id;a.tl.forEach((t,i)=>t.visible=i===G.g.styleIx);a.pr.helmet.visible=st!=='mano';a.pr.goggles.visible=st==='pala'||st==='cuero'});setTool();
const v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),m4=new T.Matrix4(),IDQ=new T.Quaternion();
function animate(a,dt,al,time){
  const p=a.p,g=G.g,x=lerp(a.px,p.x,al),z=lerp(a.pz,p.z,al);a.x=x;a.z=z;a.root.position.set(x,0,z);a.root.rotation.y=p.yaw;
  const sp=hyp(p.vx,p.vz),fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),f=p.vx*fx+p.vz*fz,s=p.vx*fz-p.vz*fx,L0={},U={};
  const mv=clamp((sp-.5)/1.6,0,1),fr=Math.abs(f)/(Math.abs(f)+Math.abs(s)+.01),run=mv*clamp((fr-.32)*3,0,1),sh=mv-run;
  a.ph+=dt*(.35+sp*.36)*(run>.4&&f<0?-1:1);
  L0.Run=run;L0.Shuffle=sh;L0.Idle=1-mv;U.ArmsRun=run*.9;U.ArmsReady=1-run*.9;
  const only=(o,k,w)=>{for(const n in o)o[n]*=1-w;o[k]=(o[k]||0)+w};
  const win=g.phase==='result'&&g.card?.winner===p.team;                     // prize-giving: the txapela comes down onto the head, then they celebrate
  if(win){const c=g.phaseT-2-(p.num%2)*.22,bare=G.style().id==='mano';a.tx.visible=c>-.75;a.tx.position.set(0,.262+(c<0?c*c*4.2:Math.abs(Math.sin(c*14))*.05*Math.exp(-c*7)),-.01);a.pr.helmet.visible=!bare&&c<-.75;a.pr.goggles.visible=!bare&&c<-.75&&G.style().id!=='chistera'}
  else if(a.tx.visible){a.tx.visible=false;setTool()}
  if(win&&g.phaseT<2.5){only(L0,'Stand',1-mv)}
  else if(p.mood==='cheer'){only(L0,'Hop',1-mv);only(U,'Cheer',1)}else if(p.mood==='slump'){only(L0,'Stand',1-mv);only(U,'Slump',1)}
  if(p.split>0&&mv<.7){only(L0,'Split',1);a.A.Split.time=clamp(.4*(1-p.split/.32),0,.4)}
  if(p.lungeT>=0||p.recover>0){only(L0,'Lunge',1);a.A.Lunge.time=p.lungeT>=0?clamp(p.lungeT/.3*.4,0,.4):.4+.2*(1-p.recover/.34)}
  const b=g.ball;if(g.phase==='serve'&&p===g.srv&&b&&(b.held||b.serving)&&!p.swing){only(U,'Bounce',1);a.A.Bounce.time=.45}
  let aw=0;
  if(p.charge>=0){only(U,b&&b.x<p.x-.05?'Backhand':'Forehand',1);a.A.Forehand.time=a.A.Backhand.time=.3+.06*p.charge}
  if(p.swing){const w=p.swing,n=w.over?'Overhead':w.side>0?'Forehand':'Backhand',t=w.t;const u=w.carry?clamp(w.carry.t/.44,0,1):0;const clip=w.carry?lerp(.5,.35,Math.sin(u*Math.PI)):t<0?lerp(.0,.42,clamp((t+.36)/.27,0,1))+(t>-.09?(t+.09)/.09*.08:0):.5+t*1.15;const k=clamp((t+.36)/.1,0,1)*clamp((.42-t)/.12,0,1);only(U,n,k);a.A[n].time=clamp(clip,0,1);if(sp<3&&p.lungeT<0&&p.recover<=0){only(L0,'Stride',k*.9);a.A.Stride.time=clamp((t+.3)/.6,0,1)*.59}
    if(w.carry){aw=1-.55*Math.sin(u*Math.PI);a.aim.set(b.x,b.y,b.z);a.A.Stride.time=u*.59}
    else aw=t<0?clamp((t+.1)/.1,0,1):clamp(1-t/.13,0,1);if(!w.hit&&b&&!w.carry)a.aim.set(b.x,b.y,b.z)}
  if(p.flinch>0){only(U,'Flinch',clamp(p.flinch*5,0,1));a.A.Flinch.time=clamp(.5-p.flinch,0,.49)}
  const k=1-Math.exp(-dt*22);
  for(const set of[[LOWER,L0],[UPPER,U]]){let sum=0;for(const n of set[0]){a.w[n]=lerp(a.w[n],set[1][n]||0,k);sum+=a.w[n]}for(const n of set[0])a.A[n].weight=a.w[n]/(sum||1)}
  const loop=(n,u)=>{const d=CL[n].duration;a.A[n].time=((u%1)+1)%1*d};loop('Run',a.ph);loop('ArmsRun',a.ph);loop('Shuffle',a.ph*1.15);loop('Idle',time*.95+a.p.num*.3);loop('ArmsReady',time*.95+a.p.num*.3);loop('Hop',time*1.7+a.p.num*.4);loop('Cheer',time*1.5+a.p.num*.4);loop('Slump',time*.6);loop('Stand',time*.6);
  a.mix.update(0);
  if(aw>0){                                                               // reach: arm + tool point exactly at the ball at contact
    a.root.updateMatrixWorld(true);const up=a.B.upperArmR;up.getWorldPosition(v1);v2.copy(a.aim).sub(v1).normalize().negate();v3.set(0,0,-1).addScaledVector(v2,v2.z).normalize();const x3=new T.Vector3().crossVectors(v2,v3);m4.makeBasis(x3,v2,v3);q1.setFromRotationMatrix(m4);up.parent.getWorldQuaternion(q2).invert();q3.multiplyQuaternions(q2,q1);up.quaternion.slerp(q3,aw);a.B.foreArmR.quaternion.slerp(IDQ,aw);a.B.handR.quaternion.slerp(IDQ,aw)}
  if(a.role!==p.role){a.role=p.role;a.mats.Accent.color.set(TINT.acc[p.role]);a.mats.Accent.emissive.set(TINT.acc[p.role]);a.mats.Accent.emissiveIntensity=.35;a.mats.Shirt.color.set(TINT.shirt[p.role]);a.pr.band.color.set(TINT.acc[p.role])}
  const me=g.mode==='player'&&g.players[g.hero]===p,act=p.goal==='FRAPPE'&&g.phase==='rally';a.ring.position.set(x,.025,z);const op=me?.95:act?.42:.0;a.ring.material.opacity=lerp(a.ring.material.opacity,op,.2);a.ring.material.color.set(me?'#ffd27a':p.team?'#6f9bd6':'#d9523c');a.ring.scale.setScalar(me?1.05+.07*Math.sin(time*7)+(p.charge>0?p.charge*.5:0):1);
}

/* ---------- ball, trail, landing mark ---------- */
const ballM=new T.MeshStandardMaterial({color:'#fff6df',roughness:.6,emissive:'#ffe2a8',emissiveIntensity:.85}),ball=new T.Mesh(new T.SphereGeometry(.135,16,12),ballM);ball.castShadow=true;scene.add(ball);
const TR=20,trailM=new T.MeshBasicMaterial({color:'#ffdf9e',transparent:true,opacity:.33,depthWrite:false,blending:T.AdditiveBlending}),trail=new T.InstancedMesh(new T.SphereGeometry(.12,8,6),trailM,TR);trail.frustumCulled=false;scene.add(trail);const hist=[];
const blob=new T.Mesh(new T.CircleGeometry(.2,18),new T.MeshBasicMaterial({color:'#050508',transparent:true,opacity:.5,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.renderOrder=1;scene.add(blob);
const rings=Array.from({length:14},()=>{const m=new T.Mesh(new T.RingGeometry(.7,1,26),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));m.visible=false;scene.add(m);return{m,t:9,d:.3,s:1}});let ri=0;
function ring(x,y,z,n,col,s=.8,d=.28){const r=rings[ri=(ri+1)%rings.length];r.t=0;r.d=d;r.s=s;r.m.visible=true;r.m.material.color.set(col);r.m.position.set(x,y,z);r.m.rotation.set(n==='y'?-Math.PI/2:0,n==='x'?Math.PI/2:0,0)}

/* ---------- particles: chalk, chips, splashes and floating dust ---------- */
const PN=420,pa={pos:new Float32Array(PN*3),col:new Float32Array(PN*4),size:new Float32Array(PN)},parts=Array.from({length:PN},()=>({l:0}));let pi_=0;
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pa.pos,3).setUsage(T.DynamicDrawUsage));pg.setAttribute('col',new T.BufferAttribute(pa.col,4).setUsage(T.DynamicDrawUsage));pg.setAttribute('size',new T.BufferAttribute(pa.size,1).setUsage(T.DynamicDrawUsage));
const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:1}},vertexShader:'attribute vec4 col;attribute float size;uniform float k;varying vec4 c;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.,size*k);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec4 c;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.2,d));}'});
const pts=new T.Points(pg,pm);pts.frustumCulled=false;scene.add(pts);const DUST=90,col0=new T.Color();
for(let i=0;i<DUST;i++)parts[i]={dust:1,l:1,x:rr(-HW,HW),y:rr(.5,6.5),z:rr(0,L),a:rr(0,6),s:rr(.02,.05)};
function puff(n,x,y,z,o){for(let i=0;i<n;i++){pi_=(pi_+1)%(PN-DUST);const k=o.v||2,c=col0.set(Array.isArray(o.c)?pick(o.c):o.c);parts[DUST+pi_]={l:rr(.6,1)*(o.l||.5),L:o.l||.5,x,y,z,vx:rr(-1,1)*k+(o.dx||0),vy:rr(-.2,1)*k+(o.dy||0),vz:rr(-1,1)*k+(o.dz||0),g:o.g??3,s:rr(.6,1.3)*(o.s||.09),grow:o.grow||0,r:c.r,gg:c.g,b:c.b,al:o.a??.8}}}
function stepParts(dt,t){for(let i=0;i<PN;i++){const p=parts[i],o=i*3,q=i*4;if(p.dust){p.x+=Math.sin(t*.3+p.a)*dt*.12;p.y+=Math.cos(t*.23+p.a*2)*dt*.08;pa.pos[o]=p.x;pa.pos[o+1]=p.y;pa.pos[o+2]=p.z;pa.col.set([1,.84,.6,.12+.16*Math.sin(t*.8+p.a*3)**2],q);pa.size[i]=p.s;continue}
  if(p.l<=0){pa.size[i]=0;pa.col[q+3]=0;pa.pos[o+1]=-50;continue}p.l-=dt;p.vy-=p.g*dt;const d=Math.exp(-dt*3);p.vx*=d;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.03){p.y=.03;p.vy*=-.3}p.s+=p.grow*dt;pa.pos[o]=p.x;pa.pos[o+1]=p.y;pa.pos[o+2]=p.z;pa.col.set([p.r,p.gg,p.b,p.al*clamp(p.l/p.L*1.6,0,1)],q);pa.size[i]=p.s}
  for(const a of['position','col','size'])pg.attributes[a].needsUpdate=true}

/* ---------- post: half-res nearest, light Bayer dither, tilt-shift, vignette, grain ---------- */
let rt=null,rm=null;const post=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tD:{value:null},tZ:{value:null},res:{value:new T.Vector2()},fy:{value:.48},near:{value:camera.near},far:{value:camera.far},fd:{value:70},time:{value:0},wipe:{value:0},ex:{value:1.02}},
  vertexShader:'varying vec2 vu;void main(){vu=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;uniform sampler2D tD,tZ;uniform vec2 res;uniform float fy,near,far,fd,time,wipe,ex;varying vec2 vu;
  float dist(vec2 u){float z=texture2D(tZ,u).r*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
  float band(float y){return smoothstep(.27,.56,abs(y-fy));}
  float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
  float bayer(vec2 a){return b2(a*.25)*.0625+b2(a*.5)*.25+b2(a);}
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){
    vec2 px=floor(vu*res)+.5,u=px/res;vec3 c=texture2D(tD,u).rgb;
    float bd=band(u.y);
    if(bd>.01){                                   // lens blur: screen band x distance from the focal plane
      float dz=abs(dist(u)-fd),r=bd*mix(.55,1.,smoothstep(2.,14.,dz))*res.y*.0105;vec3 s=c;float w=1.;
      for(int i=0;i<14;i++){float fi=float(i)+.5,a=fi*2.39996,q=sqrt(fi/14.);vec2 v=u+vec2(cos(a),sin(a))*q*r/res;float k=.15+band(v.y);s+=min(texture2D(tD,v).rgb,vec3(3.))*k;w+=k;}
      c=s/w;}
    c=film(c*ex);float l=dot(c,vec3(.299,.587,.114));
    c=mix(vec3(l),c,.96);c=mix(c,c*vec3(.86,.97,1.2)+vec3(.002,.005,.013),(1.-smoothstep(.0,.3,l))*.75);c*=mix(vec3(1.),vec3(1.045,1.,.93),smoothstep(.35,.85,l));
    vec2 q=u-.5;c*=1.-dot(q,q)*.78;
    c=pow(c,vec3(1./2.2));c+=(hash(px+fract(time)*61.)-.5)*.022;
    float N=30.;c=floor(c*N+bayer(px))/N;
    if(wipe>0.){float e=(u.x*res.x/res.y+u.y)*.5,edge=wipe*2.4-.2;c*=wipe>=1.?0.:smoothstep(0.,.02,e-edge+bayer(px)*.05);}
    gl_FragColor=vec4(c,1.);}`});
const pScene=new T.Scene(),pCam=new T.PerspectiveCamera(),quad=new T.Mesh(new T.PlaneGeometry(2,2),post);quad.frustumCulled=false;pScene.add(quad);
const COARSE=matchMedia('(pointer:coarse)').matches;let qual=COARSE?1:0,viewH=17;const QH=[540,450,360];
/* longer or wider courts get a slightly wider view */
function setView(){const asp=innerWidth/Math.max(1,innerHeight);viewH=clamp(23.5/asp,17.6,28)*((W*.74+L*.67)/22.2)**.8;pm.uniforms.k.value=(rt?.height||400)/viewH}
function resize(){
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),pr=Math.min(devicePixelRatio||1,1.5);renderer.setPixelRatio(pr);renderer.setSize(w,h,false);
  const rh=Math.round(clamp(h*pr/2,Math.min(330,h*pr),QH[qual])),rw=Math.max(1,Math.round(rh*w/h));rt?.depthTexture?.dispose();rt?.dispose();
  const dt=new T.DepthTexture(rw,rh,T.UnsignedIntType);rt=new T.WebGLRenderTarget(rw,rh,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,type:T.HalfFloatType,depthTexture:dt,samples:qual<2?4:0});
  rm?.dispose();rm=new T.WebGLRenderTarget(Math.max(1,rw>>1),Math.max(1,rh>>1),{minFilter:T.LinearFilter,magFilter:T.LinearFilter,type:T.HalfFloatType});MIRROR.tR.value=rm.texture;post.uniforms.tD.value=rt.texture;post.uniforms.tZ.value=dt;post.uniforms.res.value.set(rw,rh);
  camera.aspect=w/h;setView();
  hs=Math.max(document.body.classList.contains('touch')&&w>=600?2:1,Math.round(Math.min(h/250,w/250)*(w<500?1.35:1)));hudC.width=Math.ceil(w/hs);hudC.height=Math.ceil(h/hs);hudC.style.width=hudC.width*hs+'px';hudC.style.height=hudC.height*hs+'px';
  if(court)for(const x of court.userData.halos)x.quaternion.copy(camera.quaternion);
}
const camT=new T.Vector3(0,1.4,L*.46),kick=new T.Vector3();let shake=0,cerK=0,cardK=0,introK=0;const inDir=new T.Vector3();
function moveCam(dt,snap){
  const g=G.g,b=g.ball;let cx=0,cz=0;for(const p of g.players){cx+=p.x/4;cz+=p.z/4}if(b&&!b.dead){cx=lerp(cx,clamp(b.x,-HW,HW),.3);cz=lerp(cz,clamp(b.z,0,L),.3)}
  const tall=camera.aspect<1,k=tall?.9:.55,res=g.phase==='result'&&!homeOpen,tx=res?0:lerp(0,cx,k*.8),tz=res?L*.42:lerp(L*.45,cz,k),s=snap?1:1-Math.exp(-dt*2.6);camT.x=lerp(camT.x,tx,s);camT.z=lerp(camT.z,tz,s);camT.y=2.2;
  cerK=lerp(cerK,res?1:0,snap&&!res?1:1-Math.exp(-dt*1.9));cardK=lerp(cardK,res&&g.phaseT>CEREMONY-.25?1:0,snap&&!res?1:1-Math.exp(-dt*5));
  const wide=camera.aspect>1.15,D=viewH*(1+(wide?.3:.12)*homeK)*(1-.52*cerK)/2/Math.tan(FOV*Math.PI/360);kick.multiplyScalar(Math.exp(-dt*13));shake*=Math.exp(-dt*11);const sh=calm?0:shake;
  let dir=camDir,d1=D;
  if(introK>0){                                                            // opening move: from the floor of the court up to the playing view
    introK=Math.max(0,introK-dt/3.6);const e=introK*introK*(3-2*introK),el=EL-.4*e,az=AZ+.22*e;dir=inDir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));d1=D*(1-.5*e)}
  camera.position.copy(camT).addScaledVector(dir,d1);camera.lookAt(camT);camera.position.addScaledVector(kick,calm?.2:1);camera.position.x+=Math.sin(simT*91)*sh;camera.position.y+=Math.sin(simT*77+1)*sh;
  camera.near=Math.max(5,d1-34);camera.far=D+45;const off=homeK*.2+cardK*.23+(!wide&&document.body.classList.contains('touch')?.1*(1-homeK)*(1-cardK):0);   // portrait phones: court lifted above the buttons
  if(off>.0005){const w=innerWidth||1,h=innerHeight||1;camera.setViewOffset(w,h,wide?-w*off:0,wide?0:h*off,w,h)}else if(camera.view?.enabled)camera.clearViewOffset();camera.updateProjectionMatrix();post.uniforms.near.value=camera.near;post.uniforms.far.value=camera.far;post.uniforms.fd.value=d1;camera.updateMatrixWorld();
}
const proj=(x,y,z)=>{v1.set(x,y,z).project(camera);return{x:(v1.x*.5+.5)*hudC.width,y:(-v1.y*.5+.5)*hudC.height}};

/* ---------- game events -> feel ---------- */
let stop=0,wipe=0,wipeDir=0,calls=[],simT=0;const CHALK=['#fff4dc','#e8d6b2','#cbb894'];
const hitstop=s=>{stop=Math.max(stop,s)};
G.on((n,d)=>{const g=G.g;
  if(n==='strike'){const a=actors.find(a=>a.p===d.p);a.aim.set(d.x,d.y,d.z);const pw=clamp(d.speed/26,.45,1.2),hot=d.intent==='cortada'||d.speed>26;hitstop(hot?.075:.045);kick.set(-.03,.02,-.12).multiplyScalar(pw*(hot?2:1));if(hot)shake=.05;ring(d.x,d.y,d.z,'z','#ffe9b8',.55*pw,.2);puff(hot?16:9,d.x,d.y,d.z,{c:CHALK,v:2.2*pw,l:.4,s:.07,dz:-2});if(court.userData.rain)puff(6,d.x,d.y,d.z,{c:'#b8c8dc',v:2.6,l:.3,s:.05,g:8});SFX.pala(pw,G.style().id)}
  else if(n==='contact'){const v=clamp(d.v/22,.2,1.1);
    if(d.e==='frontis'){ring(d.x,d.y,.03,'z','#ffe9c4',.5*v+.15,.24);puff(7,d.x,d.y,.1,{c:CHALK,v:1.5*v,l:.5,s:.1,dz:1.2,grow:.12,a:.55});SFX.wall(v)}
    else if(d.e==='mur'){ring(-HW+.02,d.y,d.z,'x','#ffe9c4',.4*v,.22);puff(4,-HW+.1,d.y,d.z,{c:CHALK,v:1.2,l:.4,s:.08,dx:1});SFX.wall(v*.8)}
    else if(d.e==='parea'||d.e==='errebot'){const q=court.userData.ghost?.[d.e];if(q){q.uniforms.h.value.set(d.x,d.y,d.z);q.uniforms.a.value=1}ring(d.x,d.y,d.z,d.e==='parea'?'x':'z','#ffe0a0',.5*v,.26);SFX.wood(v)}
    else if(d.e==='toit'){ring(d.x,d.y,d.z,'y','#ffe9c4',.35*v+.1,.22);puff(3,d.x,d.y,d.z,{c:CHALK,v:1,l:.35,s:.06});SFX.wood(v)}
    else if(d.e==='muret'||d.e==='filet'){ring(LX+.03,d.y,d.z,'x','#ffe9c4',.35*v+.1,.22);if(d.e==='muret')SFX.wall(v*.8);else SFX.net(v)}
    else if(d.e==='sol'){if(d.s>1.2){ring(d.x,.03,d.z,'y',court.userData.rain?'#9fb6d6':'#ffe9c4',clamp(d.s/9,.15,.6),.3);puff(court.userData.rain?9:4,d.x,.05,d.z,{c:court.userData.rain?'#aebfd6':CHALK,v:court.userData.rain?1.8:1,l:.4,s:.07,dy:1,g:court.userData.rain?8:2});SFX.floor(clamp(d.s/8,.1,1))}}
    else if(d.e==='chapa'&&d.live){hitstop(.1);shake=.09;kick.set(0,-.05,.2);puff(24,d.x,d.y,.12,{c:['#ffdf9a','#ffb060','#cfc8ba'],v:3.4,l:.5,s:.06,dz:2,g:8});ring(d.x,d.y,.08,'z','#ffb060',.9,.35);SFX.chapa()}
    else if(d.e==='xilo'){hitstop(.13);shake=.09;puff(34,d.x,d.y,.2,{c:['#ffe39a','#fff6da','#f2b457'],v:4,l:.8,s:.08,dz:3});ring(d.x,d.y,.05,'z','#ffd27a',1.5,.5);ring(d.x,d.y,.05,'z','#fff0c8',.8,.35);SFX.xilo()}}
  else if(n==='point'){cheer=1.6;SFX.crowd(/2$|finale/.test(COURTS[g.courtIx].id)?1.3:.8);if(d.why==='winner'){hitstop(.09);shake=Math.max(shake,.05)}}
  else if(n==='call'){calls=calls.filter(c=>c.p!==d.p);calls.push({p:d.p,text:d.text,small:d.small,t:0,d:.75});ring(d.p.x,.04,d.p.z,'y',d.p.team?'#6f9bd6':'#d9523c',1.1,.4);SFX.shout(d.p.team,d.small)}
  else if(n==='switch')hitstop(.04);
  else if(n==='lunge'){puff(10,d.p.x,.08,d.p.z,{c:court.userData.rain?'#9fb0c6':CHALK,v:1.4,l:.6,s:.14,grow:.2,a:.4});SFX.squeak(COURTS[g.courtIx].wet)}
  else if(n==='squeak'){puff(3,d.p.x,.05,d.p.z,{c:CHALK,v:.8,l:.45,s:.1,grow:.16,a:.3});SFX.squeak(COURTS[g.courtIx].wet)}
  else if(n==='step')SFX.step(.8);else if(n==='whiff')SFX.whiff();
  else if(n==='body'){hitstop(.08);shake=.07;puff(12,d.x,d.y,d.z,{c:CHALK,v:2,l:.4,s:.07});SFX.body()}
  else if(n==='set'){cheer=3;SFX.crowd(1.6);wipeDir=1}else if(n==='wipe')wipeDir=1;
  else if(n==='result'){wipeDir=0;wipe=0;cheer=7;SFX.txalaparta()}
  else if(n==='court'){needCourt=true;wipeDir=-1;wipe=1;setTool()}
  else if(n==='match'){setTool()}
  else if(n==='away')openHome();
  else if(n==='catch'){ring(d.x,d.y,d.z,'z','#ffe9b8',.4,.2);puff(6,d.x,d.y,d.z,{c:CHALK,v:1.2,l:.35,s:.06});kick.set(0,-.03,.05);SFX.basket()}
});
let needCourt=false;

/* ---------- home screen: name, keys, style; the demo keeps playing behind ---------- */
const $=i=>document.getElementById(i),home=$('home'),helpB=$('help');let homeOpen=true,homeK=1,held=false,specSel=0,official=true,level=1;const styleSel=SPECS.map(s=>s.styles[0]);
document.querySelectorAll('[data-t]').forEach(pxDom);
function setTitle(t){const el=$('name');el.dataset.t=t;const box=Math.min(innerWidth-40,innerWidth>innerHeight*1.15?innerWidth*.44:620);el.dataset.k=Math.max(2,Math.min(8,Math.floor(box/(t.length*6)),innerWidth>innerHeight*1.15?Math.floor(innerHeight/85):8));pxDom(el)}
const press_=(row,i)=>row.querySelectorAll('button').forEach((b,k)=>{b.setAttribute('aria-pressed',k===i);pxDom(b.firstElementChild)});
/* the instruments on offer follow the specialty; the court behind the page changes with the choice */
function pickSpec(i,show=true){specSel=i;press_($('specs'),i);const S=SPECS[i];$('styles').innerHTML=S.styles.map(id=>`<button><i data-t="${STYLES.find(s=>s.id===id).name}"></i></button>`).join('');press_($('styles'),S.styles.indexOf(styleSel[i]));if(show)preview()}
function pickStyle(k){styleSel[specSel]=SPECS[specSel].styles[k];press_($('styles'),k);preview()}
function preview(){if(!held){stop=0;calls=[];G.choose(specSel,styleSel[specSel])}}
function pickLevel(k){level=k;press_($('level'),k)}
function pickFmt(k){official=k===0;press_($('fmt'),k)}
function openHome(){if(homeOpen)return;homeOpen=true;held=G.g.mode==='player'||G.g.user;for(const k in keys)keys[k]=false;G.g.players.forEach(p=>p.charge=-1);home.hidden=false;helpB.hidden=pad.hidden=true;stick.on=false;$('resume').hidden=!held;$('watch').hidden=held;{const t=$('play').firstElementChild;t.dataset.t=held?'Nouvelle partie':'Jouer';t.dataset.k=held?2:3;pxDom(t)}(held?$('resume'):$('play')).focus({preventScroll:true})}
function closeHome(){homeOpen=false;if(held&&G.g.mode!=='player'){G.takeOver();hintT=6;armed=true}held=false;home.hidden=true;helpB.hidden=pad.hidden=false;canvas.focus({preventScroll:true});if(G.g.mode==='player')G.touch()}
function sound(){if(!SFX.on){SFX.start();setTimeout(()=>SFX.room(G.court().hall?'trinquet':'fronton',G.court().wet),60)}}
function play(){const g=G.g;sound();G.reseed(Date.now()%2147483647);g.tier=0;g.freshPending=false;stop=0;calls=[];held=false;G.choose(specSel,styleSel[specSel],{user:true,official,level,need:2});closeHome();if(g.mode!=='player')G.takeOver();g.idle=g.idleTotal=-5;hintT=8;armed=true}
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchMode()},true);$('play').onclick=play;$('watch').onclick=()=>{sound();closeHome()};$('resume').onclick=closeHome;helpB.onclick=openHome;for(const[id,f]of[['level',pickLevel],['fmt',pickFmt],['styles',pickStyle],['specs',pickSpec]])$(id).onclick=e=>{const b=e.target.closest('button');if(b)f([...$(id).children].indexOf(b))};
const relay=()=>setTitle($('name').dataset.t);relay();addEventListener('resize',relay);pickSpec(0,false);pickFmt(0);pickLevel(1);if(self===top)$('play').focus({preventScroll:true}); // browsers refuse unasked focus inside a frame

/* ---------- input: first press only hands over control ---------- */
const keys={};let armed=true,padPrev={};
const MOVE={KeyW:1,KeyA:1,KeyS:1,KeyD:1,ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1},USE={...MOVE,Space:1,ShiftLeft:1,ShiftRight:1,Tab:1,KeyE:1};
const stick={on:false,id:-1,x0:0,y0:0,x:0,y:0};
/* screen-space stick -> court axes */
function toCourt(sx,sy){const rx=Math.cos(AZ),rz=-Math.sin(AZ),ux=-Math.sin(AZ),uz=-Math.cos(AZ);return[sx*rx+sy*ux,sx*rz+sy*uz]}
/* a sandboxed frame may forbid gamepads: getGamepads() then throws, so ask once and give up quietly */
let padOK=!!navigator.getGamepads;
function getPad(){if(!padOK)return null;try{for(const g of navigator.getGamepads())if(g&&g.connected)return g}catch{padOK=false}return null}
function readMove(){if((stick.on||G.g.players[G.g.hero].charge>=0)&&G.g.mode==='player')G.touch();if(homeOpen){const a=!!getPad()?.buttons[0]?.pressed;if(a&&!padPrev.a){padPrev={a};held?closeHome():play();return}padPrev={a};return}
  let x=0,y=0;if(keys.KeyD||keys.ArrowRight)x++;if(keys.KeyA||keys.ArrowLeft)x--;if(keys.KeyW||keys.ArrowUp)y++;if(keys.KeyS||keys.ArrowDown)y--;if(stick.on){x+=stick.x;y+=stick.y}
  const gp=getPad();
  if(gp){const dz=v=>Math.abs(v)>.25?v:0;const ax=dz(gp.axes[0]||0)+(gp.buttons[15]?.pressed?1:0)-(gp.buttons[14]?.pressed?1:0),ay=-dz(gp.axes[1]||0)+(gp.buttons[12]?.pressed?1:0)-(gp.buttons[13]?.pressed?1:0);const now={a:gp.buttons[0]?.pressed,b:gp.buttons[1]?.pressed||gp.buttons[5]?.pressed,y:gp.buttons[2]?.pressed||gp.buttons[3]?.pressed};
    if(ax||ay||now.a||now.b||now.y){if(G.g.mode!=='player'){G.takeOver();armed=!(now.a||now.b||now.y)}}
    if(!now.a&&!now.b&&!now.y&&!armed&&!Object.values(keys).some(Boolean))armed=true;
    if(armed&&G.g.mode==='player'){if(now.a&&!padPrev.a)G.press();if(!now.a&&padPrev.a)G.release();if(now.b&&!padPrev.b)G.lunge();if(now.y&&!padPrev.y)G.swap()}padPrev=now;x+=ax;y+=ay}
  const l=hyp(x,y);if(l>1){x/=l;y/=l}if(l>.1&&G.g.mode==='player')G.touch();if(Object.keys(USE).some(k=>keys[k])&&G.g.mode==='player')G.touch();
  if(G.g.mode==='player'&&!script){const[a,b]=toCourt(x,y);G.input.mx=a;G.input.mz=b}}
let script=null;
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(homeOpen){if(/^Digit[1-4]$/.test(e.code))pickSpec(+e.code[5]-1);else if((e.code==='Escape'||e.code==='KeyH')&&!e.repeat)closeHome();else if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&!e.target.closest?.('button')){e.preventDefault();held?closeHome():play()}return}
  if((e.code==='KeyH'||e.code==='Escape')&&!e.repeat){openHome();return}
  const first=G.g.mode!=='player';if(USE[e.code])e.preventDefault();if(e.repeat)return;
  if(!USE[e.code]&&!first)return;keys[e.code]=true;
  if(first){G.takeOver();hintT=6;armed=!!MOVE[e.code];return}                     // no stray swing on the hand-over press
  if(e.code==='Space')G.press();else if(e.code.startsWith('Shift')){readMove();G.lunge()}else if(e.code==='Tab'||e.code==='KeyE')G.swap()});
addEventListener('keyup',e=>{keys[e.code]=false;if(G.g.mode==='player'&&e.code==='Space')G.release();armed=true});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;stick.on=false;stick.x=stick.y=0;knob.style.transform='';hit.classList.remove('on');G.g.players.forEach(p=>p.charge=-1)});
/* mouse: press and release anywhere on the court to strike */
canvas.addEventListener('pointerdown',e=>{sound();if(e.pointerType==='touch'){touchMode();stickDown(e);return}
  try{canvas.setPointerCapture(e.pointerId)}catch{}if(G.g.mode!=='player'){G.takeOver();hintT=6;return}stick.sw=e.pointerId;G.press()});
const pup=e=>{if(e.pointerId===stick.sw){stick.sw=-1;G.release()}};
canvas.addEventListener('pointerup',pup);canvas.addEventListener('pointercancel',pup);addEventListener('contextmenu',e=>e.preventDefault());
/* touch: on-screen stick and buttons. The stick also catches any drag that starts on the left half of the court */
const pad=$('pad'),base=$('stick'),knob=$('knob'),hit=$('bhit');let touchOn=false;
function touchMode(){if(touchOn)return;touchOn=true;document.body.classList.add('touch');G.g.assist=true;resize()}
const mine=()=>{if(G.g.mode!=='player'){G.takeOver();hintT=6;return true}return false};
function stickDown(e){e.preventDefault();mine();if(stick.on||e.clientX>innerWidth*.56)return;const q=base.getBoundingClientRect(),onPad=e.currentTarget===base;
  Object.assign(stick,{on:true,id:e.pointerId,x0:onPad?q.left+q.width/2:e.clientX,y0:onPad?q.top+q.height/2:e.clientY,x:0,y:0});try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}stickMove(e)}
function stickMove(e){if(!stick.on||e.pointerId!==stick.id)return;const x=(e.clientX-stick.x0)/44,y=(e.clientY-stick.y0)/44,l=Math.max(1,hyp(x,y));stick.x=x/l;stick.y=-y/l;knob.style.transform=`translate(${stick.x*34}px,${-stick.y*34}px)`}
function stickUp(e){if(e.pointerId!==stick.id)return;stick.on=false;stick.id=-1;stick.x=stick.y=0;knob.style.transform=''}
for(const o of[base,canvas]){o.addEventListener('pointermove',stickMove);o.addEventListener('pointerup',stickUp);o.addEventListener('pointercancel',stickUp)}
base.addEventListener('pointerdown',stickDown);
let hitId=-1;
hit.addEventListener('pointerdown',e=>{e.preventDefault();sound();try{hit.setPointerCapture(e.pointerId)}catch{}if(G.g.phase==='result'){mine();G.press();return}mine();hitId=e.pointerId;hit.classList.add('on');G.press()});
const hitUp=e=>{if(e.pointerId!==hitId)return;hitId=-1;hit.classList.remove('on');G.release()};hit.addEventListener('pointerup',hitUp);hit.addEventListener('pointercancel',hitUp);
for(const[id,f]of[['bdive',()=>{readMove();G.lunge()}],['bswap',()=>G.swap()]])$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(!mine())f()});

/* ---------- loop ---------- */
const DT=1/60;let acc=0,paused=false;const timer=new T.Timer();timer.connect(document);
const pb={x:0,y:0,z:0};
function simStep(){const b=G.g.ball;for(const a of actors){a.px=a.p.x;a.pz=a.p.z}if(b){pb.x=b.x;pb.y=b.y;pb.z=b.z;pb.b=b}G.step(DT);simT+=DT;if(G.g.phase==='travel'&&needCourt)for(const a of actors){a.px=a.p.x;a.pz=a.p.z}}
function render(dt,al){
  const g=G.g,t=simT;if(needCourt){needCourt=false;loadCourt();hist.length=0;for(const a of actors){a.px=a.p.x;a.pz=a.p.z}moveCam(0,true)}
  if(wipeDir)wipe=clamp(wipe+wipeDir*dt*(wipeDir>0?2.4:2),0,1);if(wipe===0&&wipeDir<0)wipeDir=0;post.uniforms.wipe.value=wipe;
  for(const a of actors)animate(a,dt,al,t);
  const b=g.ball;ball.visible=blob.visible=!!b&&!b.dead;
  if(b){const same=pb.b===b,x=same?lerp(pb.x,b.x,al):b.x,y=same?lerp(pb.y,b.y,al):b.y,z=same?lerp(pb.z,b.z,al):b.z;ball.position.set(x,y,z);if(b.carry){const a=actors.find(q=>q.p===b.carry),c=b.carry.swing?.carry;if(c){a.tl[3].userData.cup.getWorldPosition(v1);ball.position.lerp(v1,clamp(Math.min(c.t,.44-c.t)/.07,0,1))}}const f=clamp(y/7,0,1);blob.position.set(x,.028,z);blob.scale.setScalar(1+f*1.3);blob.material.opacity=.55*(1-f*.75);if(Math.abs(x)>HW+3||z<0)blob.visible=false;
    if(!b.held&&!b.dead&&!b.carry&&dt>0){const l=hist[0];if(!l||hyp(l.x-x,l.y-y,l.z-z)>.02)hist.unshift({x,y,z})}else hist.pop();if(hist.length>TR)hist.length=TR}
  const heat=clamp(g.rally/14,0,1),n=8+Math.round(heat*12);trailM.color.setRGB(1,.86-.3*heat,.6-.42*heat);trailM.opacity=.2+.2*heat;ballM.emissive.setRGB(1,.86-.18*heat,.62-.3*heat);
  for(let i=0;i<TR;i++){const h=hist[Math.min(i,hist.length-1)];dummy.rotation.set(0,0,0);dummy.scale.setScalar(h&&i<n&&i<hist.length&&b&&b.live?1-i/n:0.0001);if(h)dummy.position.set(h.x,h.y,h.z);dummy.updateMatrix();trail.setMatrixAt(i,dummy.matrix)}trail.instanceMatrix.needsUpdate=true;
  for(const r of rings)if(r.m.visible){r.t+=dt;const k=r.t/r.d;if(k>=1){r.m.visible=false;continue}r.m.scale.setScalar(r.s*(.25+.75*Math.sqrt(k)));r.m.material.opacity=(1-k)*.85}
  if(g.phase==='result'&&g.phaseT>2&&g.phaseT<CEREMONY+1.5&&Math.random()<dt*34)puff(3,rr(-3.5,3.5),rr(4,5.2),L*.42+rr(-3,3),{c:['#c22f22','#f3ead4','#2f8a53','#e8b04a'],v:.5,l:3.2,s:.085,g:1.1,a:.95});   // paper confetti
  stepParts(dt,t);gauge.t-=dt;if(cheer>0){crowd(t);cheer-=dt;if(cheer<=0){cheer=0;crowd(t,true)}}
  const u=court.userData;if(u.rain){u.rain.uniforms.t.value=t;if(Math.random()<dt*46)puff(1,rr(-HW,HW+2),.04,rr(0,L),{c:'#a9bbd4',v:.5,l:.25,s:.05,dy:.8,g:6,a:.5})}
  if(u.ghost)for(const k in u.ghost){const q=u.ghost[k].uniforms.a;q.value*=Math.exp(-dt*3.2)}
  // slow breathing of the lamps
  u.lamps.forEach((l,i)=>spots[i].intensity=l.I*(1+.018*Math.sin(t*(2.1+i)+i*2)));
  calls=calls.filter(c=>(c.t+=dt)<c.d);moveCam(dt);
  post.uniforms.time.value=(t*7)%1;renderer.info.reset();
  const mir=u.mirror&&qual<2;MIRROR.on.value=mir?1:0;
  if(mir){                                                                 // same view from under the floor; shadow maps are drawn once for both passes
    camera.getWorldDirection(v2);vcam.position.set(camera.position.x,-camera.position.y,camera.position.z);vcam.up.set(0,1,0);v1.copy(vcam.position).add(v3.set(v2.x,-v2.y,v2.z));vcam.lookAt(v1);vcam.projectionMatrix.copy(camera.projectionMatrix);vcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);vcam.updateMatrixWorld();MIRROR.mR.value.multiplyMatrices(vcam.projectionMatrix,vcam.matrixWorldInverse);
    renderer.setRenderTarget(rm);renderer.render(scene,vcam);renderer.shadowMap.autoUpdate=false}
  renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.shadowMap.autoUpdate=true;renderer.setRenderTarget(null);renderer.render(pScene,pCam);
  if(homeOpen)hx.clearRect(0,0,hudC.width,hudC.height);else drawHud(g,G,proj,calls,SFX.on,8/hs+2);
}
let ft=0,fn=0,cool=4;
function frame(){
  timer.update();const real=timer.getDelta(),dt=clamp(real,0,.1);
  if(!paused){readMove();let sdt=dt;if(stop>0){const s=Math.min(stop,dt);stop-=s;sdt-=s}if(held)sdt=0;acc+=sdt;hintT-=dt;if(touchOn){const p=G.g.players[G.g.hero];hit.style.setProperty('--c',G.g.mode==='player'&&p.charge>=0?p.charge:0)}homeK=lerp(homeK,homeOpen?1:0,calm?1:1-Math.exp(-dt*5));let n=0;while(acc>=DT&&n<8){acc-=DT;n++;simStep();if(stop>0){acc=0;break}}if(n>=8)acc=0;render(held?0:dt,held||stop>0?1:clamp(acc/DT,0,1));}
  // adaptive quality: drop resolution, then shadow detail, if a sustained average misses the budget
  if(real>0&&real<.25&&!document.hidden){ft+=real;fn++}if(ft>2.5){const avg=ft/fn;ft=fn=0;if(cool>0)cool-=2.5;else if(avg>1/48&&qual<2){qual++;cool=5;if(qual===2)for(const s of spots){s.shadow.mapSize.set(512,512);s.shadow.map?.dispose();s.shadow.map=null}resize()}}
}

/* ---------- test contract ---------- */
const R2=v=>Math.round(v*100)/100;
window.__game={
  version:'0.7.1',three:T.REVISION,renderer,scene,
  state(){const g=G.g,b=g.ball;return{t:R2(g.t),home:homeOpen,touch:touchOn,assist:g.assist,mode:g.mode,phase:g.phase,specialty:SPECS[g.spec].id,level:LEVELS[g.level].id,user:g.user,official:g.official,target:G.target(),history:g.history.map(q=>[...q]),carrying:g.ball?.carry?.id??null,courtType:G.court().type,court:G.court().id,style:G.style().id,score:[...g.score],sets:[...g.sets],match:g.matchNo,server:g.server,turn:g.turn,rally:g.rally,longest:Math.max(g.longest,g.rally),rotations:g.rotations,switches:g.switches,streak:{...g.streak},tier:g.tier,winners:g.winners,xilos:g.xilos,faults:g.faults,lets:g.lets,watchdogs:g.watchdogs,seed:g.seed,idle:R2(g.idleTotal),controlled:g.mode==='player'?g.players[g.hero].id:null,callout:g.callout?.text??null,lastPoint:g.lastPoint??null,quality:qual,
    ball:b?{x:R2(b.x),y:R2(b.y),z:R2(b.z),vx:R2(b.vx),vy:R2(b.vy),vz:R2(b.vz),live:!!b.live,leg:b.leg,bounces:b.n,intent:b.intent}:null,
    players:g.players.map(p=>({id:p.id,team:TEAMS[p.team],role:p.role,x:R2(p.x),z:R2(p.z),goal:p.goal,swinging:!!p.swing,lunging:p.lungeT>=0,charge:p.charge})),goals:Object.fromEntries(g.players.map(p=>[p.id,p.goal]))}},
  act(name,a={}){const g=G.g;switch(name){
    case'advance':{const n=Math.round((a.seconds??1)/DT);for(let i=0;i<n;i++){if(script){G.input.mx=script.x;G.input.mz=script.z;G.touch()}simStep()}stop=0;calls=[];return this.state()}
    case'pause':paused=true;break;case'resume':paused=false;break;case'render':render(a.dt??DT,1);break;
    case'court':{const i=typeof a.court==='string'?COURTS.findIndex(c=>c.id===a.court):a.index??0;G.setCourt(i);g.ball=null;G.serveSpots();G.placeAll();G.startServe();break}
    case'choose':{const i=SPECS.findIndex(s=>s.id===a.specialty);if(i<0)return{error:'unknown specialty'};G.choose(i,a.style);break}
    case'style':{const i=typeof a.style==='string'?STYLES.findIndex(s=>s.id===a.style):a.index??0;g.styleIx=i;setTool();break}
    case'seed':G.reseed(a.seed??1);break;case'takeOver':G.takeOver();break;case'move':G.takeOver();script=a.x||a.z?{x:a.x||0,z:a.z||0}:null;G.input.mx=a.x||0;G.input.mz=a.z||0;G.touch();break;
    case'press':G.takeOver();G.press();break;case'release':G.release();break;case'swing':G.takeOver();G.press();G.release();break;case'lunge':G.takeOver();G.lunge();break;case'swap':G.takeOver();G.swap();break;
    case'score':g.score=[...a.score];if(a.sets)g.sets=[...a.sets];break;
    case'point':if(g.phase==='serve'){g.phase='rally';g.ball??={x:0,y:1,z:5,vx:0,vy:0,vz:0,sx:0,sy:0,leg:0,n:0}}G.award(a.team??0,a.text??'PUNTUA',a.why??'winner');break;
    case'endMatch':g.need=2;g.sets=[1,1];g.score=a.team===1?[0,2]:[2,0];return this.act('point',{team:a.team??0});
    case'play':play();break;case'home':a.open===false?closeHome():openHome();if(a.now)homeK=homeOpen?1:0;break;case'title':setTitle(a.text);break;
    case'serve':G.startServe();break;case'release-control':g.idle=99;script=null;break;case'reset':G.newMatch();G.startServe();break;case'quality':qual=clamp(a.level??0,0,2);resize();break;
    default:return{error:'unknown action',actions:['advance','pause','resume','render','court','choose','style','seed','takeOver','move','press','release','swing','lunge','swap','point','endMatch','serve','release-control','reset','quality','play','home','title']}}return this.state()}
};
await stage(.55,'TRAÇAGE DU FRONTON');resize();loadCourt();moveCam(0,true);addEventListener('resize',resize);
await stage(.78,'ENTRÉE DU PUBLIC');
if(renderer.extensions.has('KHR_parallel_shader_compile'))try{await Promise.race([renderer.compileAsync(scene,camera),new Promise(r=>setTimeout(r,4000))])}catch{}
await stage(.9,'LA PARTIE VA COMMENCER');render(0,1);await stage(1);
if(COARSE)touchMode();await window.__curtain?.();

/* one bad frame must never freeze the match: report it once, reset the rally, carry on */
const seen=new Set();let bad=0;
renderer.setAnimationLoop(()=>{try{frame();bad=0}catch(e){if(!seen.has(e.message)){seen.add(e.message);console.error('Txapela:',e)}acc=0;stop=0;renderer.setRenderTarget(null);if(++bad===3)try{G.startServe()}catch{}}});
{const b=document.getElementById('boot');document.body.classList.add('open');home.classList.add('on');introK=calm?0:1;timer.reset?.();
  if(b){b.classList.add('out');b.querySelector('video')?.pause();setTimeout(()=>b.remove(),calm?0:1250)}}
})().catch(e=>{window.__fail?.('CE JEU A BESOIN DE WEBGL 2 POUR DÉMARRER');console.error(e)});

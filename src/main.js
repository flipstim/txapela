/* ============================================================
   5. RENDERER, PILOTARI, POST-PROCESS, INPUT, MAIN LOOP
   ============================================================ */
(async()=>{
await Promise.race([Promise.all([document.fonts.load('600 20px RC','A1'),document.fonts.load('700 20px CinzelC','A1')]).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* choices of the settings page; strong movements of the picture start off for people whose system asks for less motion */
const save=(k,v)=>{try{localStorage.setItem('txapela.'+k,v)}catch{}},load=k=>{try{return localStorage.getItem('txapela.'+k)}catch{return null}};
const prefs={music:load('music')!=='0',fx:load('fx')?load('fx')==='1':!calm};const FX=()=>prefs.fx?1:.18;
const FLOW=createFlow(G,{get:k=>localStorage.getItem(k),set:(k,v)=>localStorage.setItem(k,v)});FLOW.pops=[];
const canvas=document.getElementById('c');
const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.toneMapping=T.NoToneMapping;renderer.info.autoReset=false;
const scene=new T.Scene();scene.background=new T.Color('#05060a');scene.fog=new T.FogExp2('#0a0c11',.006);
const FOV=24,camera=new T.PerspectiveCamera(FOV,1,4,330),vcam=new T.PerspectiveCamera(),AZ=.84,EL=.56;
const camDir=new T.Vector3(Math.sin(AZ)*Math.cos(EL),Math.sin(EL),Math.cos(AZ)*Math.cos(EL));

/* lights: constant count, so changing court never recompiles shaders */
const hemi=new T.HemisphereLight('#8291b8','#40383a',1);scene.add(hemi);
const moon=new T.DirectionalLight('#8fb0e8',1);moon.position.set(-9,12,-10);scene.add(moon);
const fill=new T.DirectionalLight('#d9c6ac',.16);fill.position.copy(camDir).multiplyScalar(20);fill.position.x+=6;scene.add(fill);
const spots=[0,1,2].map(()=>{const s=new T.SpotLight('#fff',1,46,.8,.55,2);s.castShadow=true;s.shadow.mapSize.set(2048,2048);s.shadow.radius=2.2;s.shadow.camera.near=1;s.shadow.camera.far=34;s.shadow.bias=-.0006;s.shadow.normalBias=.03;scene.add(s,s.target);return s});
camera.layers.enable(1);let court=null,env=null;const film=createFilm(renderer,scene,spots);
function loadCourt(){
  court?.userData.dispose();const c=G.court();court=buildCourt(c);scene.add(court);const u=court.userData;
  u.lamps.forEach((l,i)=>{const s=spots[i];s.position.set(...l.p);s.distance=l.far?0:46;s.shadow.camera.near=l.near||1;s.shadow.camera.far=l.far||34;s.target.position.set(...l.t);s.color.set(l.col);s.intensity=l.I;s.angle=l.ang;s.penumbra=l.pen;s.shadow.needsUpdate=true});
  env?.dispose();env=envMap(renderer,u.env);scene.environment=env.texture;scene.environmentIntensity=u.envI;scene.fog.color.set(u.fog[0]);scene.fog.density=u.fog[1];film.look(u.look);hemi.color.set(u.hemi[0]);hemi.groundColor.set(u.hemi[1]);hemi.intensity=u.hemi[2];moon.intensity=u.moon;for(const h of u.halos)h.quaternion.copy(camera.quaternion);crowd(0,true);SFX.room(c.hall?'trinquet':'fronton',c.wet);setView();for(let i=0;i<DUST;i++){parts[i].x=rr(-HW,HW);parts[i].z=rr(0,L)}
}
const dummy=new T.Object3D();let cheer=0;
function crowd(t,force){if(!force&&cheer<=0)return;const u=court.userData;u.seats.forEach(([x,y,z,back],i)=>{const j=cheer>0?Math.max(0,Math.sin(t*11+i*1.7))*.28*Math.min(1,cheer):0;dummy.position.set(x,y+j,z);dummy.rotation.set(0,Math.sin(i*3.1)*.2+(back||0)*Math.PI,0);dummy.scale.setScalar(.95+(i%5)*.03);dummy.updateMatrix();u.cb.setMatrixAt(i,dummy.matrix);u.ch.setMatrixAt(i,dummy.matrix)});u.cb.instanceMatrix.needsUpdate=u.ch.instanceMatrix.needsUpdate=true}

/* ---------- pilotari: rigged GLB, one skeleton clone + mixer each ---------- */
const stage=(v,l)=>window.__load?window.__load(v,l):Promise.resolve();
const bytes=new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(document.getElementById('glb').textContent.trim()),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
/* undo the neighbour differences written by make-pilotari.mjs */
{const V=new DataView(bytes.buffer),jl=V.getUint32(12,true),J=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jl))),o0=28+jl;for(const a of J.accessors){const big=a.componentType===5122||a.componentType===5123;if(!big&&a.componentType!==5121)continue;const v=J.bufferViews[a.bufferView],k=a.type==='SCALAR'?3:4,n=a.count*(a.type==='SCALAR'?1:4),o=o0+(v.byteOffset||0)+(a.byteOffset||0),m=n/k,src=bytes.slice(o,o+n*(big?2:1));
  for(let c=0;c<k;c++){let q=0,x=c*m;for(let i=c;i<n;i+=k,x++){const z=big?src[x]|src[n+x]<<8:src[x];q=q+(z>>>1^-(z&1))&(big?65535:255);if(big){bytes[o+i*2]=q&255;bytes[o+i*2+1]=q>>8}else bytes[o+i]=q}}}}
const gltf=await new T.GLTFLoader().parseAsync(bytes.buffer,'');
const CL=Object.fromEntries(gltf.animations.map(c=>[c.name,c]));
const LOWER=['Idle','Run','Shuffle','Split','Lunge','Stride','Stand','Hop'],UPPER=['ArmsReady','ArmsRun','Forehand','Backhand','Overhead','Bounce','Flinch','Cheer','Slump'];
const SM=(o,q)=>surface(new T.MeshStandardMaterial(o),q||{s:5,n:.3}),woodT=(()=>{const t=canvasTex(256,1024,(x,w,h)=>{x.fillStyle='#a56f3a';x.fillRect(0,0,w,h);for(let i=0;i<420;i++){const X=rr(0,w),c=pick(['#7d4d22','#c08a4c','#8f5c2b','#d19c5c','#6b3f1b']);x.strokeStyle=rgba(c,rr(.12,.4));x.lineWidth=rr(.6,2.6);x.beginPath();x.moveTo(X,0);x.bezierCurveTo(X+rr(-14,14),h*.3,X+rr(-14,14),h*.7,X+rr(-9,9),h);x.stroke()}for(let i=0;i<60;i++){x.fillStyle=rgba('#2b1608',rr(.08,.3));x.beginPath();x.ellipse(rr(0,w),rr(h*.3,h),rr(1,4),rr(4,16),0,0,7);x.fill()}speck(x,w,h,12)},{rep:1});t.repeat.set(3.6,1.55);return t})(),mWood=SM({map:woodT,bumpMap:woodT,bumpScale:.0008,color:'#ffffff',roughness:.4},{s:6,n:.03,r:.3,a:.1}),mGrip=SM({color:'#2a211c',roughness:.9}),mLeather=SM({map:woodT,bumpMap:woodT,bumpScale:.0008,color:'#a8653f',roughness:.42},{s:6,n:.03,r:.3,a:.1}),wickT=canvasTex(256,512,(x,w,h)=>{x.fillStyle='#3a2412';x.fillRect(0,0,w,h);for(let r=0;r<44;r++)for(let k=0;k<15;k++){const up=(r+k)%2,X=k*17.1,Y=r*11.7,g=x.createLinearGradient(0,Y,0,Y+11);g.addColorStop(0,up?'#7a5226':'#4a2f16');g.addColorStop(.45,up?pick(['#cf9f5c','#c08d4a','#d8ab68']):'#8a6030');g.addColorStop(1,up?'#6d4820':'#3e2712');x.fillStyle=g;x.fillRect(X+.6,Y+.6,16,10.4)}for(const k of[0,5,10,14]){x.fillStyle='#8b5d2c';x.fillRect(k*17.1+3,0,9,h);x.fillStyle='rgba(255,220,160,.35)';x.fillRect(k*17.1+5,0,2,h)}}),mWick=SM({map:wickT,bumpMap:wickT,bumpScale:.02,roughness:.58,side:T.DoubleSide},{s:12,n:.3,a:.3}),mTape=SM({color:'#e9e1cf',roughness:.95});
function bladeShape(w0,w1,l){const s=new T.Shape();s.moveTo(-w0,0);s.bezierCurveTo(-w0,-l*.35,-w1,-l*.45,-w1,-l*.78);s.bezierCurveTo(-w1,-l*1.04,w1,-l*1.04,w1,-l*.78);s.bezierCurveTo(w1,-l*.45,w0,-l*.35,w0,0);return s}
const CHIS=.84;                                                           // brings the chistera to about 60 cm in a straight line
function tools(){
  const mk=(...m)=>{const g=new T.Group();for(const x of m){x.castShadow=true;g.add(x)}return g};
  const M=(g,m,y=0,rx=0)=>{const q=new T.Mesh(g,m);q.position.y=y;q.rotation.x=rx;return q};
  const ext=(s,d)=>{const g=new T.ExtrudeGeometry(s,{depth:d-.012,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:4,curveSegments:40});g.translate(0,0,-d/2);return g};
  /* chistera: a curved wicker gutter that leaves the glove and hooks forward */
  const N=30,K=14,bp=[],bc=[],bi=[];
  for(let i=0;i<=N;i++){const u=i/N,th=u*2.05,R0=.4,cy=-R0*Math.sin(th)-.02,cz=R0*(1-Math.cos(th)),wd=lerp(.062,.1,Math.sin(u*2.6)),dp=lerp(.05,.1,Math.sin(u*2.8)),ny=Math.sin(th+Math.PI/2),nz=Math.cos(th+Math.PI/2)*-1;
    for(let k=0;k<=K;k++){const a=Math.PI*k/K,o=-Math.sin(a)*dp,oy=-Math.sin(th)*o*-1,oz=-Math.cos(th)*o*-1;bp.push(Math.cos(a)*wd,cy-oy*-1,cz+oz);bc.push(k/K,u)}}
  for(let i=0;i<N;i++)for(let k=0;k<K;k++){const a=i*(K+1)+k,b=a+K+1;bi.push(a,b,a+1,a+1,b,b+1)}
  const bask=new T.BufferGeometry();bask.setAttribute('position',new T.Float32BufferAttribute(bp,3));bask.setAttribute('uv',new T.Float32BufferAttribute(bc,2));bask.setIndex(bi);bask.computeVertexNormals();
  const cup=new T.Object3D();cup.position.set(0,-.4,.36);const chis=mk(M(bask,mWick),M(new T.SphereGeometry(.066,8,6),mGrip,.0));chis.add(cup);chis.userData.cup=cup;
  /* true sizes (FIPV rules), in metres once the 1.06 of the body is undone: length, width, thickness */
  const bat=(len,w,d,mat)=>{const k=1/1.06,top=.05,neck=-.085,l=(len*k-top+neck-.006)/.975;return mk(M(new T.CylinderGeometry(.0155,.0175,.15,28),mGrip,top-.075),M(ext(bladeShape(.014,w*k/2-.006,l),d*k),mat,neck))};
  chis.scale.setScalar(CHIS);
  return[bat(.51,.115,.045,mWood),bat(.50,.135,.03,mLeather),mk(M(new T.SphereGeometry(.05,28,20),mTape,.0)),chis];
}
/* the txapela: a wide black beret with its stalk and a gold embroidered edge */
const mFelt=SM({color:'#15151a',roughness:.95},{s:9,n:.8,a:.5}),mGold=new T.MeshStandardMaterial({color:'#e8b04a',roughness:.5,emissive:'#e8b04a',emissiveIntensity:.12,metalness:.8});
function txapela(){const g=new T.Group(),M=(o,m,y,sx=1,sy=1,sz=1)=>{const q=new T.Mesh(o,m);q.position.y=y;q.scale.set(sx,sy,sz);q.castShadow=true;g.add(q)};
  M(new T.SphereGeometry(.29,40,18),mFelt,.075,1,.36,.98);M(new T.CylinderGeometry(.135,.13,.06,30),mFelt,0);const e=new T.TorusGeometry(.142,.008,8,56);e.rotateX(Math.PI/2);M(e,mGold,.012);M(new T.CylinderGeometry(.012,.018,.07,6),mFelt,.19);g.rotation.z=.12;g.scale.setScalar(.66);g.visible=false;return g}
const TINT={shirt:{AV:'#f3efe4',AR:'#eceae0'},sash:['#c41e1a','#008043'],acc:{AV:'#efb13a',AR:'#f6f1e4'},skin:['#ffffff','#f4dccb','#fff2e8','#e6c6b0'],hair:['#ffffff','#5a5048','#ffd9a8','#8a8078'],strand:['#1d120b','#0f0b09','#4a2f17','#241c17'],iris:['#5a3418','#3f5a6a','#4a5a30','#3a2212'],beard:[.9,.35,.65,1]};
/* decals in the colours of the team: number and name on the back, a lauburu crest on the chest */
const backs=n=>canvasTex(512,1024,(x)=>{const c=TINT.sash[n>1?1:0],F='RC,"Arial Narrow",Arial,sans-serif';x.clearRect(0,0,512,1024);x.fillStyle=c;x.textAlign='center';x.font='700 68px '+F;x.fillText(['GORRI','GORRI','BERDE','BERDE'][n],256,96);x.font='700 400px '+F;x.fillText(String(n%2+1),256,432);
  x.save();x.translate(128,768);x.scale(1,2);x.beginPath();x.moveTo(-92,-96);x.lineTo(92,-96);x.lineTo(92,20);x.quadraticCurveTo(88,84,0,116);x.quadraticCurveTo(-88,84,-92,20);x.closePath();x.fill();x.lineWidth=7;x.strokeStyle='#e8c16a';x.stroke();x.fillStyle='#fff';x.translate(0,-4);x.scale(1.15,1.15);for(let k=0;k<4;k++){x.save();x.rotate(k*Math.PI/2);x.beginPath();x.moveTo(0,0);x.arc(0,-26,26,Math.PI/2,-Math.PI/2,true);x.arc(0,-39,13,-Math.PI/2,Math.PI/2);x.arc(0,-13,13,-Math.PI/2,Math.PI/2,true);x.fill();x.restore()}x.restore()});
const POSED=['hips','spine','chest','neck','head','upperArmL','foreArmL','handL','upperArmR','foreArmR','handR','thighL','shinL','footL','thighR','shinR','footR'];
const marks=createMarks(scene);
const actors=G0().map(p=>{
  const root=T.cloneSkinned(gltf.scene),mix=new T.AnimationMixer(root),A={},mats={};
  const n4=p.team*2+(p.num+1)%2,C=h=>new T.Color(h),acc=C('#fff'),K={acc,team:C(TINT.sash[p.team]),hair:C(TINT.strand[n4]),iris:C(TINT.iris[n4]),beard:TINT.beard[n4]},pt=(paint,o={},q={})=>({s:9,n:.1,r:.12,a:.05,...o,skin:{cloth:1,paint,...K,...q}});
  const SK={Shirt:pt('Shirt',{},{back:backs(n4)}),Body:pt('Body'),Gerriko:pt('Gerriko'),Accent:pt('Accent'),Skin:pt('Skin',{n:.05,r:.2},{cloth:0}),Hair:pt('Hair',{n:.2}),Eyes:pt('Eyes',{n:0,r:0,a:0}),Shoes:pt('Shoes'),Helmet:pt('Helmet',{n:.012,r:.1,a:.04}),Band:pt('Band',{n:.02}),Strap:pt('Strap'),Frame:pt('Strap',{n:0}),Lens:pt('Lens',{n:0,r:0,a:0})},parts_=[],pr={helmet:{visible:true},goggles:{visible:true}},PART={Helmet:'helmet',Band:'helmet',Strap:'helmet',Frame:'goggles',Lens:'goggles'},shared={};
  root.traverse(o=>{if(!o.isSkinnedMesh)return;const[n,lod='']=o.material.name.split('_'),n0=n;o.frustumCulled=false;o.receiveShadow=true;o.castShadow=!['Lens','Eyes','Strap','Frame'].includes(n0);
    let m=shared[n];if(!m){m=o.material.clone();surface(m,SK[n]);(mats[n]??=[]).push(m);shared[n]=m}o.material=m;if(n==='Lens'){m.transparent=true;m.opacity=.2;m.depthWrite=false}
    parts_.push({o,mid:lod==='mid',part:PART[n]})});
  const show=near=>{for(const q of parts_)q.o.visible=(!q.part||pr[q.part].visible)&&q.mid!==near};
  for(const m of mats.Gerriko)m.color.set(TINT.sash[p.team]);for(const m of mats.Skin)m.color.set(TINT.skin[n4]);for(const m of mats.Hair)m.color.set(TINT.hair[n4]);for(const m of mats.Helmet)m.color.set(p.team?'#00793f':'#b81a18');for(const m of[...mats.Strap,...mats.Frame])m.color.set('#101114');for(const m of mats.Lens)m.color.set('#a9c4d8');
  for(const n in CL){const a=mix.clipAction(CL[n]);a.play();a.paused=true;a.weight=0;A[n]=a}
  const B={};root.traverse(o=>{if(o.isBone||o.name==='ToolSocket')B[o.name]=o});const tl=tools();tl.forEach(t=>B.ToolSocket.add(t));const tx=txapela();B.head.add(tx);root.scale.setScalar(1.06);scene.add(root);
  const ring=new T.Mesh(new T.RingGeometry(.5,.545,64),new T.MeshBasicMaterial({color:'#f2b457',transparent:true,opacity:0,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;ring.renderOrder=2;scene.add(ring);
  return{p,acc,root,mix,A,B,mats,tl,pr,tx,show,ring,w:Object.fromEntries(Object.keys(CL).map(k=>[k,0])),ph:Math.random(),px:p.x,pz:p.z,py:p.yaw,aim:new T.Vector3(),aw:0,role:null,rag:ragdoll(),rise:0,keep:POSED.map(n=>B[n].quaternion.clone()),hip:B.hips.position.clone(),sv:[0,0],tx_:spring(13,.5),tz_:spring(13,.5),hy:spring(9,.8),hp:spring(9,.8),rc:spring(17,.34),rx:spring(15,.4),fat:0,br:Math.random()*6,rib:createRibbon(scene,12,'#ffe6b0'),tip:new T.Vector3(),tipOK:false}
});
function G0(){return G.g.players}
const setTool=()=>actors.forEach(a=>{const st=G.style().id;a.tl.forEach((t,i)=>t.visible=i===G.g.styleIx);a.pr.helmet.visible=st!=='mano';a.pr.goggles.visible=st==='pala'||st==='cuero'});setTool();
const v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),m4=new T.Matrix4(),IDQ=new T.Quaternion();
function animate(a,dt,al,time){
  const p=a.p,g=G.g,x=lerp(a.px,p.x,al),z=lerp(a.pz,p.z,al);a.x=x;a.z=z;a.root.position.set(x,0,z);{const w=(cineP===p||cine&&p.team===cineP.team)&&cineK>0?cineK*cineK*(3-2*cineK):0,d=((cineAz+.42-p.yaw+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;a.yaw=p.yaw+d*w}
  const sp=hyp(p.vx,p.vz),fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),f=p.vx*fx+p.vz*fz,s=p.vx*fz-p.vz*fx,L0={},U={};
  const mv=clamp((sp-.5)/1.6,0,1),fr=Math.abs(f)/(Math.abs(f)+Math.abs(s)+.01),run=mv*clamp((fr-.32)*3,0,1),sh=mv-run;
  a.ph+=dt*(.35+sp*.36)*(run>.4&&f<0?-1:1);
  L0.Run=run;L0.Shuffle=sh;L0.Idle=1-mv;U.ArmsRun=run*.9;U.ArmsReady=1-run*.9;
  const only=(o,k,w)=>{for(const n in o)o[n]*=1-w;o[k]=(o[k]||0)+w};
  const win=g.phase==='result'&&g.card?.winner===p.team;                     // prize-giving: the txapela comes down onto the head, then they celebrate
  if(win){const c=g.phaseT-2-(p.num%2)*.22,bare=G.style().id==='mano';a.tx.visible=c>-.75;a.tx.position.set(0,.238+(c<0?c*c*4.2:Math.abs(Math.sin(c*14))*.05*Math.exp(-c*7)),-.01);a.pr.helmet.visible=!bare&&c<-.75;a.pr.goggles.visible=!bare&&c<-.75&&G.style().id!=='chistera'}
  else if(a.tx.visible){a.tx.visible=false;setTool()}
  if(win&&g.phaseT<2.5){only(L0,'Stand',1-mv)}
  else if(p.mood==='cheer'){only(L0,'Hop',1-mv);only(U,'Cheer',1)}else if(p.mood==='slump'){only(L0,'Stand',1-mv);only(U,'Slump',1)}
  if(p.split>0&&mv<.7){only(L0,'Split',1);a.A.Split.time=clamp(.4*(1-p.split/.32),0,.4)}
  if(p.lungeT>=0||p.recover>0){only(L0,'Lunge',1);a.A.Lunge.time=p.lungeT>=0?clamp(p.lungeT/.3*.4,0,.4):.4+.2*(1-p.recover/.34)}
  if(a.rise>0&&a.rise<.75){only(L0,'Lunge',1);a.A.Lunge.time=.4}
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
  for(let i=0;i<POSED.length;i++)a.B[POSED[i]].quaternion.copy(a.keep[i]);a.B.hips.position.copy(a.hip);                     // start from the pose of the clips, not from last frame's additions
  a.mix.update(0);for(let i=0;i<POSED.length;i++)a.keep[i].copy(a.B[POSED[i]].quaternion);a.hip.copy(a.B.hips.position);
  body(a,dt,sp,win);a.show((cineK>.02||zoomK>1.25)&&Math.hypot(p.x-look.x,p.z-look.z)<3.2||cerK>.12&&g.card?.winner===p.team);
  if(aw>0){                                                               // reach: arm + tool point exactly at the ball at contact
    a.root.updateMatrixWorld(true);const up=a.B.upperArmR;up.getWorldPosition(v1);v2.copy(a.aim).sub(v1).normalize().negate();v3.set(0,0,-1).addScaledVector(v2,v2.z).normalize();const x3=new T.Vector3().crossVectors(v2,v3);m4.makeBasis(x3,v2,v3);q1.setFromRotationMatrix(m4);up.parent.getWorldQuaternion(q2).invert();q3.multiplyQuaternions(q2,q1);up.quaternion.slerp(q3,aw);a.B.foreArmR.quaternion.slerp(IDQ,aw);a.B.handR.quaternion.slerp(IDQ,aw)}
  /* the pilotari is on the ground: the physics holds the body, then hands it back while he gets up */
  if(a.rag.on){const T0=1.12,T1=1.72;a.rag.step(dt,limits());if(a.rag.contact>1.2&&a.rag.t-(a.thud||-1)>.12){const E=energy(a.rag.contact*2.6);a.thud=a.rag.t;snd(x,z,()=>SFX.fall(.4+E));spray(4+8*E,x,.05,z,0,1,0,a.rag.contact,{c:ground(),l:.7,s:.13,grow:.3,a:.35,g:1.2});shakeAt(x,z,0,-1,0,.05*E+.012,7,9)}
    const k=a.rag.t<T0?1:1-ez((a.rag.t-T0)/(T1-T0));a.rise=a.rag.t<T0?0:(a.rag.t-T0)/(T1-T0);if(k<=0||g.phase==='travel'){a.rag.stop();a.rise=0;a.thud=-1}else{a.root.updateMatrixWorld(true);a.rag.pose(a.B,k)}}
  swoosh(a,dt);
  if(a.role!==p.role){a.role=p.role;for(const m of a.mats.Accent)m.color.set(TINT.acc[p.role]);for(const m of a.mats.Shirt)m.color.set(TINT.shirt[p.role]);for(const m of a.mats.Band)m.color.set(TINT.acc[p.role]);a.acc.set(TINT.acc[p.role])}
  const me=g.mode==='player'&&g.players[g.hero]===p,act=p.goal==='FRAPPE'&&g.phase==='rally';a.ring.position.set(x,.025,z);const op=(!me&&act?.26:.0)*(1-cineK)*(1-cerK);a.ring.material.opacity=lerp(a.ring.material.opacity,op,.2);a.ring.material.color.set(me?'#ffd27a':p.team?'#3fbf78':'#d9523c');a.ring.scale.setScalar(me?1.05+.07*Math.sin(time*7)+(p.charge>0?p.charge*.5:0):1);
}

const ez=k=>k<=0?0:k>=1?1:k*k*(3-2*k),YUP=new T.Vector3(0,1,0),qA=new T.Quaternion(),qB=new T.Quaternion(),vA=new T.Vector3(),vB=new T.Vector3(),LIM={x0:0,x1:0,z0:0,z1:0,wet:false};
function limits(){const c=G.court();LIM.x0=c.wl?LX:-HW-2.9;LIM.x1=c.wr?HW:HW+2.9;LIM.z0=0;LIM.z1=c.wb?L:L+2.9;LIM.wet=!!c.wet;return LIM}
const add=(bone,x,y,z,w=1)=>{bone.quaternion.premultiply(qA.setFromEuler(eA.set(x*w,y*w,z*w)))},eA=new T.Euler();
/* what the clips cannot know: weight carried into starts and stops, eyes on the ball, breath, recoil of the hit */
function body(a,dt,sp,win){
  const p=a.p,B=a.B,g=G.g,b=g.ball,k=1-Math.exp(-dt*8);a.sv[0]=lerp(a.sv[0],p.vx,k);a.sv[1]=lerp(a.sv[1],p.vz,k);const q=(p.lungeT>=0||p.recover>0)?.25:1;
  const lx=clamp((p.vx-a.sv[0])*.075+p.vx*.016,-.24,.24)*q,lz=clamp((p.vz-a.sv[1])*.075+p.vz*.016,-.24,.24)*q;a.tx_.to(lx,dt);a.tz_.to(lz,dt);
  const n=hyp(a.tx_.x,a.tz_.x);a.root.quaternion.setFromAxisAngle(YUP,a.yaw);if(n>1e-4)a.root.quaternion.premultiply(qB.setFromAxisAngle(vA.set(a.tz_.x/n,0,-a.tx_.x/n),Math.min(n,.34)));
  let hy=0,hp=0;if(b&&!b.dead&&!win&&!a.rag.on){const dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz);let y=(Math.atan2(dx,dz)-a.yaw)%6.28318;if(y>Math.PI)y-=6.28318;if(y<-Math.PI)y+=6.28318;const w=d<.5?.2:Math.abs(y)>2.3?.25:1;hy=clamp(y,-1.05,1.05)*w;hp=clamp(Math.atan2(b.y-1.7,Math.max(d,.8)),-.5,.55)*w}
  a.hy.to(hy,dt);a.hp.to(hp,dt);add(B.neck,-a.hp.x*.3,a.hy.x*.32,0);add(B.head,-a.hp.x*.5,a.hy.x*.45,0);if(p.lungeT<0)add(B.chest,0,a.hy.x*.1,0);
  a.fat=clamp(a.fat+(sp*.035-.055)*dt,0,1);a.br+=dt*(1.7+3.4*a.fat);const br=Math.sin(a.br)*(.01+.035*a.fat);add(B.chest,-br,0,0);add(B.head,br*.8,0,0);add(B.spine,.05*a.fat*(sp<1?1:0),0,0);
  const r=a.rc.to(0,dt),x=a.rx.to(0,dt);if(Math.abs(r)+Math.abs(x)>1e-4){add(B.spine,x*.5,r*.45,0);add(B.chest,x*.4,r*.55,r*.12);add(B.head,-x*.35,-r*.6,0)}}
/* the air cut by the instrument, bright in proportion to the energy of its tip */
function swoosh(a,dt){const w=a.p.swing,t=a.tl[G.g.styleIx];if(!w||w.t<-.16||w.t>.24||dt<=0||G.g.styleIx===2){a.tipOK=false;if(dt>0&&a.rib.mesh.visible)a.rib.push(vA.copy(a.tip),vB.copy(a.tip),0);return}
  a.root.updateMatrixWorld(true);const ch=G.g.styleIx===3;t.localToWorld(vA.set(0,ch?-.1:-.13,ch?.02:0));t.localToWorld(vB.set(0,ch?-.4:-.43,ch?.4:0));const v=a.tipOK?vB.distanceTo(a.tip)/dt:0;a.tip.copy(vB);a.tipOK=true;a.rib.color.setRGB(1,.86-.3*FLOW.heat,.62-.38*FLOW.heat);a.rib.push(vA,vB,clamp((v/20)**2,0,1)*(.75+.9*FLOW.heat))}

/* ---------- ball, trail, landing mark ---------- */
const ballM=new T.MeshStandardMaterial({color:'#fbf3e0',roughness:.55,emissive:'#ffe2a8',emissiveIntensity:.42}),ball=new T.Mesh(new T.SphereGeometry(.118,48,32),surface(ballM,{s:9,n:.5}));ball.castShadow=true;scene.add(ball);
const TR=22,trailM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:new T.Color('#ffdf9e')},k:{value:.5}},vertexShader:'attribute vec2 e;varying vec2 v;void main(){v=e;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float k;varying vec2 v;void main(){float a=1.-abs(v.y);gl_FragColor=vec4(c*k*a*a*pow(1.-v.x,1.7),1.);}'});
const trP=new Float32Array(TR*6),trE=new Float32Array(TR*4),trG=new T.BufferGeometry();trG.setAttribute('position',new T.BufferAttribute(trP,3).setUsage(T.DynamicDrawUsage));trG.setAttribute('e',new T.BufferAttribute(trE,2).setUsage(T.DynamicDrawUsage));trG.setIndex(Array.from({length:TR-1},(_,i)=>[i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2]).flat());
const trail=new T.Mesh(trG,trailM);trail.frustumCulled=false;scene.add(trail);const hist=[];
const blob=new T.Mesh(new T.CircleGeometry(.17,28),new T.MeshBasicMaterial({color:'#050508',transparent:true,opacity:.5,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.renderOrder=1;scene.add(blob);
const rings=Array.from({length:14},()=>{const m=new T.Mesh(new T.RingGeometry(.86,1,56),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));m.visible=false;scene.add(m);return{m,t:9,d:.3,s:1}});let ri=0;
function ring(x,y,z,n,col,s=.8,d=.28){const r=rings[ri=(ri+1)%rings.length];r.t=0;r.d=d;r.s=s;r.m.visible=true;r.m.material.color.set(col);r.m.position.set(x,y,z);r.m.rotation.set(n==='y'?-Math.PI/2:0,n==='x'?Math.PI/2:0,0)}

/* ---------- particles: chalk, chips, splashes and floating dust ---------- */
const PN=560,pa={pos:new Float32Array(PN*3),col:new Float32Array(PN*4),size:new Float32Array(PN)},parts=Array.from({length:PN},()=>({l:0}));let pi_=0;
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pa.pos,3).setUsage(T.DynamicDrawUsage));pg.setAttribute('col',new T.BufferAttribute(pa.col,4).setUsage(T.DynamicDrawUsage));pg.setAttribute('size',new T.BufferAttribute(pa.size,1).setUsage(T.DynamicDrawUsage));
const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:1}},vertexShader:'attribute vec4 col;attribute float size;uniform float k;varying vec4 c;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*k*projectionMatrix[1][1]/gl_Position.w,1.,140.);}',fragmentShader:'varying vec4 c;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.05,d));}'});
const pts=new T.Points(pg,pm);pts.frustumCulled=false;scene.add(pts);const DUST=90,col0=new T.Color();
for(let i=0;i<DUST;i++)parts[i]={dust:1,l:1,x:rr(-HW,HW),y:rr(.5,6.5),z:rr(0,L),a:rr(0,6),s:rr(.02,.05)};
function puff(n,x,y,z,o){for(let i=0;i<n;i++){pi_=(pi_+1)%(PN-DUST);const k=o.v||2,c=col0.set(Array.isArray(o.c)?pick(o.c):o.c);parts[DUST+pi_]={l:rr(.6,1)*(o.l||.5),L:o.l||.5,x,y,z,vx:rr(-1,1)*k+(o.dx||0),vy:rr(-.2,1)*k+(o.dy||0),vz:rr(-1,1)*k+(o.dz||0),g:o.g??3,s:rr(.6,1.3)*(o.s||.09),grow:o.grow||0,r:c.r,gg:c.g,b:c.b,al:o.a??.8}}}
/* debris thrown by an impact: mostly away from the surface, part of it carried along by the ball (v: its velocity in m/s) */
function spray(n,x,y,z,nx,ny,nz,sp,o,v){n=Math.round(vary(n,.25));const tx=v?v.x-(v.x*nx+v.y*ny+v.z*nz)*nx:0,ty=v?v.y-(v.x*nx+v.y*ny+v.z*nz)*ny:0,tz=v?v.z-(v.x*nx+v.y*ny+v.z*nz)*nz:0;
  for(let i=0;i<n;i++){pi_=(pi_+1)%(PN-DUST);const c=col0.set(Array.isArray(o.c)?pick(o.c):o.c),u=Math.random()**2,a=sp*(.05+.24*u),w=sp*.1,m=.06+.2*u,H_=o.hot||1;
    parts[DUST+pi_]={l:rr(.55,1)*(o.l||.5),L:o.l||.5,x,y,z,vx:nx*a+tx*m+rr(-w,w),vy:ny*a+ty*m+rr(-w,w),vz:nz*a+tz*m+rr(-w,w),g:o.g??3,dr:o.dr??2.4,s:(o.s||.08)*rr(.5,1.35),grow:o.grow||0,r:c.r*H_,gg:c.g*H_,b:c.b*H_,al:o.a??.8}}}
function stepParts(dt,t){const q0=G.g.ball,bv=q0&&!q0.held&&!q0.dead&&!q0.carry?q0:null,wl=G.court().wl;for(let i=0;i<PN;i++){const p=parts[i],o=i*3,q=i*4;if(p.dust){                                                          // hanging dust, pushed aside by the wake of the ball
    if(bv){const X=p.x-bv.x,Y=p.y-bv.y,Z=p.z-bv.z,d=X*X+Y*Y+Z*Z;if(d<1.7){const f=(1.7-d)*dt*1.6;p.vx=(p.vx||0)+(bv.vx*.5+X*3)*f;p.vy=(p.vy||0)+(bv.vy*.5+Y*3)*f;p.vz=(p.vz||0)+(bv.vz*.5+Z*3)*f}}
    if(p.vx){const e=Math.exp(-dt*2.2);p.x+=p.vx*dt;p.y=clamp(p.y+p.vy*dt,.2,8);p.z+=p.vz*dt;p.vx*=e;p.vy*=e;p.vz*=e;if(Math.abs(p.x)>HW+2)p.x*=.98;if(p.z<0||p.z>L+2)p.z=clamp(p.z,.1,L+2)}
    p.x+=Math.sin(t*.3+p.a)*dt*.12;p.y+=Math.cos(t*.23+p.a*2)*dt*.08;pa.pos[o]=p.x;pa.pos[o+1]=p.y;pa.pos[o+2]=p.z;pa.col.set([1,.84,.6,.05+.1*Math.sin(t*.8+p.a*3)**2],q);pa.size[i]=p.s;continue}
  if(p.l<=0){if(p.l>-9){p.l=-9;pa.size[i]=0;pa.col[q+3]=0;pa.pos[o+1]=-50}continue}p.l-=dt;p.vy-=p.g*dt;const d=Math.exp(-dt*(p.dr??3));p.vx*=d;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.03){p.y=.03;p.vy*=-.35;p.vx*=.6;p.vz*=.6}if(p.z<.03&&p.vz<0){p.z=.03;p.vz*=-.4}if(wl&&p.x<-HW+.03&&p.vx<0){p.x=-HW+.03;p.vx*=-.4}p.s+=p.grow*dt;pa.pos[o]=p.x;pa.pos[o+1]=p.y;pa.pos[o+2]=p.z;pa.col.set([p.r,p.gg,p.b,p.al*clamp(p.l/p.L*1.6,0,1)],q);pa.size[i]=p.s}
  for(const a of['position','col','size'])pg.attributes[a].needsUpdate=true}

/* ---------- post: half-res nearest, light Bayer dither, tilt-shift, vignette, grain ---------- */
const COARSE=matchMedia('(pointer:coarse)').matches;let qual=COARSE?1:0,lockQ=false,viewH=17;const QH=COARSE?[1080,960,820,720]:[1440,1200,1000,820];
/* longer or wider courts get a slightly wider view */
function setView(){const asp=innerWidth/Math.max(1,innerHeight);viewH=clamp(23.5/asp,17.6,28)*((W*.74+L*.67)/22.2)**.8;viewH*=.97;pm.uniforms.k.value=film.size[1]/2}
function resize(){
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),pr=Math.min(devicePixelRatio||1,2);renderer.setPixelRatio(pr);renderer.setSize(w,h,false);
  const rh=Math.round(Math.min(h*pr,QH[qual])),rw=Math.max(1,Math.round(rh*w/h));film.resize(rw,rh,qual);
  /* full bodies up close, middle ones in play, light ones only ever for shadows and reflections */
  const sm=[2048,2048,1024,512][qual];for(const s of spots)if(s.shadow.mapSize.x!==sm){s.shadow.mapSize.set(sm,sm);s.shadow.map?.dispose();s.shadow.map=null}
  if(court)for(const m of court.userData.cones)m.visible=qual>1;
  camera.aspect=w/h;setView();
  hs=Math.max(document.body.classList.contains('touch')&&w>=600?2:1,Math.round(Math.min(h/250,w/250)*(w<500?1.35:1)));hudW=Math.ceil(w/hs);hudH=Math.ceil(h/hs);hudC.width=Math.ceil(hudW*hs*pr);hudC.height=Math.ceil(hudH*hs*pr);hudC.style.width=hudW*hs+'px';hudC.style.height=hudH*hs+'px';hx.setTransform(hs*pr,0,0,hs*pr,0,0);
  if(court)for(const x of court.userData.halos)x.quaternion.copy(camera.quaternion);
}
let cine=null,cineK=0,zoom=1,zoomK=1;
const camT=new T.Vector3(0,1.4,L*.46),kick=new T.Vector3(),rigX=spring(3.3,1),rigZ=spring(3.3,1),punch=spring(15,.45),kx=spring(17,.55),ky=spring(17,.55),kz=spring(17,.55);let pace=0,cerK=0,cardK=0,introK=0;const zoomP=new T.Vector3(),inDir=new T.Vector3(),look=new T.Vector3();let cineP={x:0,z:0},cineA=AZ,cineT=0,cineAz=AZ;
/* the pilotari under control: a gold disc on the ground, never thinner than a few pixels, edged in dark so it reads on any floor */
const mark=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{o:{value:0},p:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float o,p;varying vec2 v;void main(){float r=length(v),f=fwidth(r),w=max(.055,1.7*f),d=abs(r-.8);float g=1.-smoothstep(w-f*.5,w+f*.5,d),k=1.-smoothstep(w+max(.05,1.5*f)-f*.5,w+max(.05,1.5*f)+f*.5,d),i=smoothstep(.8,.1,r)*.16+smoothstep(.45,.8,r)*step(r,.8)*.2;vec3 c=mix(vec3(.012,.01,.008),vec3(1.5,.86,.2)*(1.+.35*p),g);float a=max(max(g,k*.72),i);if(k<.01)c=vec3(1.3,.8,.25);gl_FragColor=vec4(c,a*o);}'}));mark.rotation.x=-Math.PI/2;mark.renderOrder=3;mark.layers.set(1);scene.add(mark);let markId=-1,markT=9;
function moveMark(dt){const g=G.g,on=g.mode==='player'&&!homeOpen&&g.phase!=='result',a=actors.find(a=>a.p===g.players[g.hero]);if(g.hero!==markId){markId=g.hero;markT=0}markT+=dt;const u=mark.material.uniforms,pop=Math.max(0,1-markT/.45);u.o.value=lerp(u.o.value,on?1-cineK:0,Math.min(1,dt*10+.05));mark.visible=u.o.value>.01;u.p.value=pop;
  mark.position.set(a.root.position.x,.03,a.root.position.z);const small=Math.min(innerWidth,innerHeight)<520;mark.scale.setScalar((small?2.15:1.75)*(1+pop*pop*1.1+.03*Math.sin(simT*6)))}
function moveCam(dt,snap){
  const g=G.g,b=g.ball;let cx=0,cz=0;for(const p of g.players){cx+=p.x/4;cz+=p.z/4}const live=b&&!b.dead&&!b.held&&!b.carry&&g.phase==='rally',fr=(1-homeK)*FX(),tl=camera.aspect<1?.5:1;let ax=0,az_=0;
  if(b&&!b.dead){cx=lerp(cx,clamp(b.x,-HW,HW),.3);cz=lerp(cz,clamp(b.z,0,L),.3);if(live){ax=clamp(b.vx*.13,-1.1,1.1)*fr*tl;az_=clamp(b.vz*.055,-.9,.9)*fr*tl}}   // look where the ball is going
  const tall=camera.aspect<1,k=tall?.9:.55,res=g.phase==='result'&&!homeOpen,tx=res?0:lerp(0,cx,k*.8),tz=res?L*.42:lerp(L*.45,cz,k),o=(tall?.3:.8)*(1-homeK)*(res?0:1),X=tx+o+(res?0:ax),Z=tz-o*1.05+(res?0:az_);if(snap){rigX.set(X);rigZ.set(Z);pace=0;film.blurOn.cut=true}else if(dt>0){rigX.to(X,dt);rigZ.to(Z,dt)}camT.set(rigX.x,2.2,rigZ.x);
  cerK=lerp(cerK,res?1:0,snap&&!res?1:1-Math.exp(-dt*1.9));cardK=lerp(cardK,res&&g.phaseT>CEREMONY-.25?1:0,snap&&!res?1:1-Math.exp(-dt*5));
  const wide=camera.aspect>1.15,ease=k=>k*k*(3-2*k),hk=ease(homeK),ck=ease(cerK),D=viewH*(1-(wide?.14:.0)*hk)*(1-.67*ck)/2/Math.tan(FOV*Math.PI/360);kick.set(kx.to(0,dt),ky.to(0,dt),kz.to(0,dt));SHAKE.step(dt);const sh=FX()*(1-homeK*.8);
  pace=lerp(pace,live?Math.min(1.2,hyp(b.vx,b.vy,b.vz)/TEMPO/VREF):0,1-Math.exp(-dt*3.2));
  let el=lerp(lerp(EL,.4,hk),.24,ck),az=AZ+hk*.2*Math.sin(simT*.055)+ck*(.1+.02*g.phaseT),d1=D,ap=.006+.012*hk+.016*ck,mx=.0045+.004*hk+.008*ck;
  if(introK>0){                                                            // opening move: from the floor of the court up to the playing view
    introK=Math.max(0,introK-dt/3.6);const e=ease(introK);el-=.36*e;az+=.3*e;d1*=1-.5*e;ap+=.02*e;mx+=.006*e}
  /* only on the point that wins a set (the last one goes to the ceremony): slow motion, long lens, shallow focus on one of the winners */
  if(cine&&g.phase!=='point')cine=null;cineK=lerp(cineK,cine?1:0,snap?1:1-Math.exp(-dt*(cine?7:4.5)));if(cineK<.002)cineK=0;
  look.copy(camT);zoomK=lerp(zoomK,homeOpen||res?1:zoom,snap?1:1-Math.exp(-dt*7));if(zoomK>1.002){const f=(zoomK-1)/3,q=g.mode==='player'?g.players[g.hero]:g.players.find(p=>p.goal==='FRAPPE')||g.players[0];d1/=zoomK;look.lerp(zoomP.lerp(v3.set(q.x,1.15,q.z),snap?1:1-Math.exp(-dt*5)),Math.min(1,f*2.2));el=lerp(el,.3,f);ap+=.02*f;mx+=.005*f}else zoomP.copy(camT);
  if(cineK>0){const q=cineP,e=ease(cineK);cineT=Math.min(3,cineT+dt);look.lerp(v3.set(q.x,1.2,q.z),e);cineAz=cineA+cineT*.1;el=lerp(el,.16,e);az=lerp(az,cineA+cineT*.1,e);d1=lerp(d1,(wide?12.5:14)-cineT*.5,e);ap=lerp(ap,.034,e);mx=lerp(mx,.011,e)}
  const dir=inDir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
  camera.position.copy(look).addScaledVector(dir,d1);camera.lookAt(look);const near_=Math.min(1,d1/40+.25);camera.position.addScaledVector(kick,sh*near_);camera.position.x+=SHAKE.x*sh*near_;camera.position.y+=SHAKE.y*sh*near_;camera.position.z+=SHAKE.z*sh*near_;
  /* the lens opens with the speed of the ball, and the camera banks a little when it has to swing across */
  const play=(1-homeK)*(1-cineK)*(1-cerK)*FX()/Math.max(1,zoomK);camera.fov=FOV*(1+(.075*pace*pace+punch.to(0,dt))*play);camera.rotateZ((clamp((rigX.v*.8-rigZ.v*.6)*.0035,-.014,.014)+SHAKE.roll)*play);
  camera.near=Math.max(.8,Math.min(d1-34,d1*.3));camera.far=330;const off=homeK*.2+cardK*.23+(!wide&&document.body.classList.contains('touch')?.1*(1-homeK)*(1-cardK):0);   // portrait phones: court lifted above the buttons
  if(off>.0005){const w=innerWidth||1,h=innerHeight||1;camera.setViewOffset(w,h,wide?-w*off:0,wide?0:h*off,w,h)}else if(camera.view?.enabled)camera.clearViewOffset();camera.updateProjectionMatrix();{const l=film.lens.uniforms,f=film.fin.uniforms;l.fd.value=d1;l.ap.value=ap;l.mx.value=mx;l.dz.value=lerp(1.2,.75,cineK);{const u=court?.userData,e=Math.max(cineK,ck*.8,(zoomK-1)/4);fill.intensity=lerp(.16,1.7,e);fill.position.set(Math.sin(az+.6)*12,5.5,Math.cos(az+.6)*12);moon.intensity=lerp(u?.moon||0,2.2,e);moon.position.set(lerp(-9,-Math.sin(az-.5)*12,e),lerp(12,7,e),lerp(-10,-Math.cos(az-.5)*12,e))}f.bars.value=(1-homeK)*Math.max(cineK*.17,cerK*.12*(1-cardK))*(wide?1:.4)}camera.updateMatrixWorld();
}
const proj=(x,y,z)=>{v1.set(x,y,z).project(camera);return{x:(v1.x*.5+.5)*hudW,y:(-v1.y*.5+.5)*hudH}};

/* ---------- game events -> feel ---------- */
let stop=0,ease_=0,wipe=0,wipeDir=0,calls=[],simT=0;const CHALK=['#fff4dc','#e8d6b2','#cbb894'],WATER=['#aebfd6','#9fb6d6','#c4d2e4'],GOLDS=['#ffe39a','#fff6da','#f2b457'],EMBER=['#ffdf9a','#ffb060','#ff8a3a'];
const ground=()=>court.userData.rain?WATER:CHALK;
/* every call below takes E, the kinetic energy of the impact, so a soft drop shot whispers and a full charge shakes the court */
const hitstop=s=>{stop=Math.max(stop,s*(prefs.fx?1:.6))};
const near=(x,z)=>1/(1+((x-look.x)**2+(z-look.z)**2)/260),panOf=(x,z)=>((x-look.x)*Math.cos(AZ)-(z-look.z)*Math.sin(AZ))/11;
const snd=(x,z,fn)=>SFX.at(panOf(x,z),near(x,z),fn);
const shakeAt=(x,z,dx,dy,dz,a,f,k,r)=>SHAKE.hit(dx,dy,dz,a*near(x,z)*(homeOpen?.3:1),f,k,r);
const push=(x,y,z,m)=>{const l=hyp(x,y,z)||1,w=17*2.1*m*(homeOpen?.3:1);kx.v+=x/l*w;ky.v+=y/l*w;kz.v+=z/l*w};
const buzz=E=>{if(!prefs.fx)return;try{if(touchOn)navigator.vibrate?.(Math.round(6+26*E));getPad()?.vibrationActuator?.playEffect?.('dual-rumble',{duration:50+90*E,strongMagnitude:clamp(E*.8,0,1),weakMagnitude:clamp(.2+E*.5,0,1)})?.catch?.(()=>{})}catch{}};
let squash=0;const sqN=new T.Vector3(0,0,1),bV=new T.Vector3();const flat=(x,y,z,E)=>{squash=Math.min(.55,.2+.4*E);sqN.set(x,y,z)};
G.on((n,d)=>{const g=G.g,hot=FLOW.heat;
  if(n==='strike'){const a=actors.find(a=>a.p===d.p);a.aim.set(d.x,d.y,d.z);const E=energy(d.speed),mine=d.human?1:.55,l=hyp(d.vx,d.vy,d.vz)||1,nx=d.vx/l,ny=d.vy/l,nz=d.vz/l,V={x:d.vx,y:d.vy,z:d.vz};
    /* freeze: the ball changes speed from vin to speed, so both count */
    hitstop(vary(freezeOf((E+energy(d.vin||0)*.4)*mine),.18));if(d.human)ease_=.1*Math.min(1,E);
    push(nx,ny,nz,pushOf(E)*mine);if(E>.55)shakeAt(d.x,d.z,nx,.3,nz,.05*(E-.4)*mine,13,12,.35);punch.v+=.3*E*mine;flat(nx,ny,nz,E);
    a.rc.v+=(d.p.swing?.side<0?-1:1)*vary(2+5*E,.3);a.rx.v+=vary(1+3*E,.3);
    ring(d.x,d.y,d.z,'z','#ffe9b8',vary(.28+.42*E,.2),.16+.08*E);spray(5+16*E+6*hot,d.x,d.y,d.z,nx,ny,nz,d.speed*.55,{c:CHALK,l:.42,s:.06,g:4},V);if(court.userData.rain)spray(4+8*E,d.x,d.y,d.z,nx,ny+.4,nz,d.speed*.5,{c:WATER,l:.35,s:.045,g:9},V);
    snd(d.x,d.z,()=>SFX.pala(E,G.style().id));if(d.human)buzz(E)}
  else if(n==='contact'){const E=energy(d.v),V={x:d.vx,y:d.vy,z:d.vz},Z=d.e;
    /* a mark of chalk or leather stays where the ball hit, drawn out in the direction it was sliding */
    const smear=(tx,ty,k)=>{const l=hyp(tx,ty)||1,r=.09+.1*E,q=r*(1+Math.min(1.2,l/22));return[tx/l*q,ty/l*q,-ty/l*r,tx/l*r,k]};
    if(Z==='frontis'){flat(0,0,1,E);ring(d.x,d.y,.03,'z','#ffe9c4',vary(.18+.5*E,.2),.2+.08*E);spray(4+13*E+5*hot,d.x,d.y,.08,0,0,1,d.v*.6,{c:CHALK,l:.6,s:.09,grow:.14,a:.5,g:2.4},V);const q=smear(d.vx,d.vy,(COURTS[g.courtIx].hall?.9:-.3)*(.35+.5*E));marks.add(d.x,d.y,.02,[q[0],q[1],0],[q[2],q[3],0],q[4]);
      if(d.live){push(0,0,-1,pushOf(E)*.35);if(E>.6)shakeAt(d.x,1,0,.2,1,.06*(E-.45),8,9,.25)}snd(d.x,0,()=>SFX.wall(E))}
    else if(Z==='mur'){flat(1,0,0,E);ring(-HW+.02,d.y,d.z,'x','#ffe9c4',.15+.4*E,.22);spray(3+9*E,-HW+.08,d.y,d.z,1,0,0,d.v*.5,{c:CHALK,l:.5,s:.08,g:2.4,a:.55},V);const q=smear(d.vz,d.vy,.5*(.35+.5*E));marks.add(-HW+.02,d.y,d.z,[0,q[1],q[0]],[0,q[3],q[2]],q[4]);snd(d.x,d.z,()=>SFX.wall(E*.8))}
    else if(Z==='parea'||Z==='errebot'){const G_=court.userData.ghost?.[Z];if(G_){G_.uniforms.h.value.set(d.x,d.y,d.z);G_.uniforms.a.value=.35+E}ring(d.x,d.y,d.z,Z==='parea'?'x':'z','#ffe0a0',.2+.5*E,.26);if(E>.3)shakeAt(d.x,d.z,Z==='parea'?1:0,.1,Z==='parea'?0:1,.05*E,7,9,.2);snd(d.x,d.z,()=>SFX.wood(.35+.7*E))}
    else if(Z==='toit'){ring(d.x,d.y,d.z,'y','#ffe9c4',.12+.35*E,.22);spray(2+5*E,d.x,d.y,d.z,0,1,0,d.v*.4,{c:CHALK,l:.4,s:.06},V);snd(d.x,d.z,()=>SFX.wood(.35+.7*E))}
    else if(Z==='muret'||Z==='filet'){ring(LX+.03,d.y,d.z,'x','#ffe9c4',.12+.35*E,.22);snd(d.x,d.z,()=>Z==='muret'?SFX.wall(E*.8):SFX.net(.35+.7*E))}
    else if(Z==='sol'){if(d.s>1.2){const F=energy(d.s*2.2),wet=court.userData.rain;flat(0,1,0,F);ring(d.x,.03,d.z,'y',wet?'#9fb6d6':'#ffe9c4',vary(.14+.4*F,.2),.24+.1*F);spray((wet?6:3)+9*F,d.x,.05,d.z,0,1,0,d.s*(wet?1.1:.7),{c:ground(),l:.42,s:.065,g:wet?9:3},V);if(d.live||F>.15){const q=smear(d.vx,d.vz,wet?-.25:.35*(.3+.6*F));marks.add(d.x,.02,d.z,[q[0],0,q[1]],[q[2],0,q[3]],q[4])}snd(d.x,d.z,()=>SFX.floor(clamp(.15+F,.1,1)))}}
    else if(Z==='chapa'&&d.live){hitstop(vary(.05+.06*E,.15));shakeAt(d.x,1,0,.15,1,.05+.08*E,24,8,.6);push(0,-.2,1,.1+.12*E);punch.v+=.4*E;spray(16+16*E,d.x,d.y,.1,0,.3,1,d.v*.9,{c:EMBER,l:.55,s:.05,g:9.8,hot:2.2,dr:1.2},V);ring(d.x,d.y,.08,'z','#ffb060',.5+.5*E,.35);snd(d.x,2,()=>SFX.chapa(E));SFX.music?.dip(.5,.6)}
    else if(Z==='xilo'){hitstop(.13);shakeAt(d.x,1,0,.6,1,.1,9,7,.3);spray(36,d.x,d.y,.2,0,.4,1,14,{c:GOLDS,l:.95,s:.075,g:4,hot:1.8},null);ring(d.x,d.y,.05,'z','#ffd27a',1.5,.5);ring(d.x,d.y,.05,'z','#fff0c8',.8,.35);SFX.xilo();SFX.music?.dip(.6,.9)}}
  else if(n==='point'){if(!homeOpen&&prefs.fx&&g.score[d.team]>=G.target()&&g.sets[d.team]+1<g.need){const q=g.players.filter(p=>p.team===d.team);cineP=q[Math.random()*2|0]||q[0];cine=1;cineT=0;cineA=clamp(.35+cineP.z/L*1.0,.35,1.35)}
    /* the louder the rally was, the louder the public */
    cheer=1+1.2*hot;SFX.crowd((/2$|finale/.test(COURTS[g.courtIx].id)?1:.65)+.9*hot);if(d.why==='winner'){hitstop(.05+.05*hot);shakeAt(look.x,look.z,0,1,0,.02+.05*hot,9,8)}}
  else if(n==='call'){calls=calls.filter(c=>c.p!==d.p);calls.push({p:d.p,text:d.text,small:d.small,t:0,d:.75});ring(d.p.x,.04,d.p.z,'y',d.p.team?'#3fbf78':'#d9523c',1.1,.4);SFX.shout(d.p.team,d.small)}
  else if(n==='switch')hitstop(.03);
  else if(n==='lunge'){const p=d.p;spray(10,p.x,.08,p.z,-p.lx*.6,.5,-p.lz*.6,9,{c:ground(),l:.7,s:.14,grow:.25,a:.4,g:1.5});skid(p,p.lx,p.lz,.75);push(p.lx,-.3,p.lz,.05);snd(p.x,p.z,()=>SFX.squeak(COURTS[g.courtIx].wet))}
  else if(n==='squeak'){const p=d.p,v=hyp(p.vx,p.vz)||1;spray(2+energy(v*4)*6,p.x,.05,p.z,p.vx/v*.5,.4,p.vz/v*.5,v*1.6,{c:ground(),l:.5,s:.1,grow:.18,a:.32,g:1.5});skid(p,p.vx/v,p.vz/v,.25+.06*v);snd(p.x,p.z,()=>SFX.squeak(COURTS[g.courtIx].wet))}
  else if(n==='step'){const v=hyp(d.p.vx,d.p.vz);snd(d.p.x,d.p.z,()=>SFX.step(.4+.16*v));if(v>3.6)spray(1.4,d.p.x,.04,d.p.z,0,1,0,2.4,{c:ground(),l:.4,s:.07,grow:.14,a:.25,g:1.5})}
  else if(n==='whiff')snd(d.p.x,d.p.z,()=>SFX.whiff());
  else if(n==='body'){const E=energy(d.v),a=actors.find(a=>a.p===d.p);hitstop(.03+.07*E);shakeAt(d.x,d.z,1,.4,0,.04+.07*E,6,8,.3);spray(6+12*E,d.x,d.y,d.z,0,.4,0,d.v*.4,{c:CHALK,l:.45,s:.07});a.rc.v+=vary(8*E+3,.3)*(Math.random()<.5?-1:1);a.rx.v-=4+6*E;snd(d.x,d.z,()=>SFX.body())}
  else if(n==='fall'){const a=actors.find(a=>a.p===d.p),f=d.kind==='ball'?1:0;a.root.updateMatrixWorld(true);a.rag.start(a.B,{x:d.p.vx,z:d.p.vz},f?d:{...d,x:0,z:0});a.thud=-1}
  else if(n==='set'){cheer=3;SFX.crowd(1.6);wipeDir=1}else if(n==='wipe')wipeDir=1;
  else if(n==='result'){wipeDir=0;wipe=0;cheer=7;SFX.txalaparta()}
  else if(n==='court'){needCourt=true;wipeDir=-1;wipe=1;setTool()}
  else if(n==='match'){setTool();FLOW.pops.length=0}
  else if(n==='away')openHome();
  else if(n==='catch'){const E=energy(d.v);ring(d.x,d.y,d.z,'z','#ffe9b8',.2+.3*E,.2);spray(3+6*E,d.x,d.y,d.z,0,.3,1,d.v*.3,{c:CHALK,l:.35,s:.06});push(0,-.5,1,.02+.05*E);snd(d.x,d.z,()=>SFX.basket())}
});
/* rubber left on the ground by a braking shoe, as long as the slide was fast */
function skid(p,x,z,l){marks.add(p.x-x*l*.4,.02,p.z-z*l*.4,[x*l,0,z*l],[-z*.05,0,x*.05],court.userData.rain?-.12:-.3)}
/* rewards: said, shown and heard in the same instant, and larger with every step of the multiplier */
const TIERS=['#f3e6c8','#7fe0a4','#f2b457','#ff9a3d','#ff6a4a'],popAt=(p,text,num,col,k,d,id)=>{if(homeOpen)return;const P=FLOW.pops;for(let i=P.length-1;i>=0;i--)if(P[i].id===id)P.splice(i,1);P.push({p,x:p.x,z:p.z,text,num,col,k:vary(k,.05),d,t:0,id,slot:id==='up'?1:0,r:rr(-.045,.045),vx:rr(-3,3)})};
FLOW.on((n,d)=>{const g=G.g,m=FLOW.mult;
  if(n==='shot'){hintT=Math.min(hintT,.4);const p=d.p,c=TIERS[m-1],strong=d.grade===3||d.dive||d.full||d.bold;
    popAt(p,strong?d.name:'','+'+d.gain,d.grade===3||d.dive?(m>3?c:'#f2b457'):c,.95+.09*m,.85,'shot');
    if(d.grade===3){spray(5+4*m,d.x,d.y,d.z,0,.5,0,7+3*m,{c:GOLDS,l:.6,s:.05,g:5,hot:1.3+.25*m});ring(d.x,d.y,d.z,'z',c,.55+.14*m,.3);SFX.reward(m-1,false)}
    if(d.dive){ring(p.x,.05,p.z,'y','#f2b457',1.6,.45);cheer=Math.max(cheer,.5);SFX.crowd(.35+.1*m)}else if(m>=3&&d.grade===3){cheer=Math.max(cheer,.25+.08*m);SFX.crowd(.12*m)}}
  else if(n==='up'){const p=g.players[g.hero];popAt(p,'TXALO X'+d.mult,'',TIERS[d.mult-1],1.15+.1*d.mult,1.05,'up');ring(p.x,.05,p.z,'y',TIERS[d.mult-1],1.2+.35*d.mult,.5);SFX.reward(d.mult,true);if(SFX.music)SFX.music.keyTo=[0,0,2,2,4][d.mult-1]}
  else if(n==='slip'||n==='lost'){if(SFX.music)SFX.music.keyTo=[0,0,2,2,4][m-1];if(n==='lost'&&d.sum>=60)SFX.lost()}
  else if(n==='bank'){SFX.reward(Math.min(5,1+d.mult),true)}});
let needCourt=false;

/* ---------- guided training: panel, target on the ground, keys in the words of the device in hand ---------- */
const DRILL=createDrill(G),zoneM=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{s:{value:new T.Vector2(1,1)},r:{value:0},t:{value:0},a:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec2 s;uniform float r,t,a;varying vec2 v;void main(){vec2 q=v*s;float d=r>.5?s.x-length(q):min(s.x-abs(q.x),s.y-abs(q.y));if(d<0.)discard;float e=1.-smoothstep(.07,.11,d),w=.5+.5*sin(t*4.);gl_FragColor=vec4(vec3(.16,.95,.45)*(1.+e*.6),a*max(e*.95,.13+.09*w+.12*exp(-d*2.5)));}'}),zoneQ=new T.Mesh(new T.PlaneGeometry(2,2),zoneM);zoneQ.rotation.x=-Math.PI/2;zoneQ.position.y=.035;zoneQ.renderOrder=2;zoneQ.visible=false;scene.add(zoneQ);
function drawZone(dt,t){const z=G.g.drill?DRILL.zone:null,u=zoneM.uniforms;u.a.value=lerp(u.a.value,z?1:0,1-Math.exp(-dt*9));if(z){zoneQ.position.x=z.x;zoneQ.position.z=z.z;zoneQ.scale.set(z.w,z.h,1);u.s.value.set(z.w,z.h);u.r.value=z.round?1:0}u.t.value=t;zoneQ.visible=u.a.value>.02&&!homeOpen}
const dtext=()=>{const k=touchOn?1:0;switch(DRILL.cur().id){case'bouger':return['REJOINS LES CERCLES AVEC LES FLÈCHES.','REJOINS LES CERCLES AVEC LE STICK.'][k];case'frapper':return['MAINTIENS ESPACE, RELÂCHE QUAND LA PELOTE ARRIVE SUR TOI.','MAINTIENS FRAPPER, RELÂCHE QUAND LA PELOTE ARRIVE SUR TOI.'][k];case'viser':return'POINTE VERS LA ZONE VERTE AU MOMENT DE RELÂCHER.';
  case'doser':return DRILL.zone&&!DRILL.zone.soft?'COUP FORT : RELÂCHE APRÈS LE TRAIT DORÉ DE LA JAUGE.':'COUP DOUX : RELÂCHE AVANT LE TRAIT DORÉ DE LA JAUGE.';case'plonger':return['TROP LOIN ? MAJ POUR PLONGER, ET FRAPPE EN MÊME TEMPS.','TROP LOIN ? TOUCHE PLONGER, ET FRAPPE EN MÊME TEMPS.'][k];default:return'APPUIE TÔT, ATTENDS QUE LA JAUGE SOIT PLEINE, PUIS RELÂCHE.'}};
/* sentence case on screen; the dictionary is in capitals like the rest of the game */
const low=t=>{const s=TX.t(t).toLowerCase();return s.replace(/(^[¡¿]?|[.?!:]\s+[¡¿]?)(\p{L})/gu,(m,a,b)=>a+(a.startsWith(':')?b:b.toUpperCase()))};
let drillKey='';
function drillPanel(){const on=!!G.g.drill&&!homeOpen,el=$('drill');if(el.hidden===on){el.hidden=!on;document.body.classList.toggle('drill',on);if(!on)document.body.classList.remove('plonger')}if(!on)return;const d=DRILL,end=d.state==='end',msg=d.msgT<2.4?d.msg:'',key=[d.ix,d.done,d.state==='end',msg,dtext(),TX.lang].join();if(key===drillKey)return;drillKey=key;document.body.classList.toggle('plonger',!end&&d.cur().id==='plonger');
  const T_=(e,t,k)=>{e.textContent=t;e.style.setProperty('--k',k)};T_($('dtitle'),(end?'':(d.ix+1)+'/'+DRILLS.length+'  ')+TX.t(end?'ENTRAÎNEMENT TERMINÉ':d.cur().title),2);T_($('dtext').firstElementChild,end?'':low(dtext()),2);T_($('dmsg').firstElementChild,end?'':TX.t(msg),2.1);$('dmsg').className=d.good?'good':'';
  $('dpips').innerHTML=end?'':Array.from({length:d.cur().need},(_,i)=>`<b${i<d.done?' class="on"':''}></b>`).join('');$('dskip').hidden=$('dtext').hidden=$('dmsg').hidden=end;$('dend').hidden=!end;if(end)$('dplay').focus({preventScroll:true})}
function train(){const g=G.g;sound();G.reseed(Date.now()%2147483647);stop=0;calls=[];held=false;g.freshPending=false;G.choose(specSel,styleSel[specSel],{user:true,level:0,need:2});g.callout=null;DRILL.start(0,touchOn);drillKey='';closeHome();armed=true;hintT=0}
function quitDrill(){const g=G.g;g.assist=DRILL.base;g.mode='attract';G.input.mx=G.input.mz=0;G.choose(specSel,styleSel[specSel]);openHome()}
DRILL.on_((n,e)=>{const p=G.g.players[0];if(n==='good'){SFX.reward(Math.min(6,e.done),false);ring(p.x,.05,p.z,'y','#35c777',1.3,.45);spray(10,p.x,1.2,p.z,0,1,0,8,{c:GOLDS,l:.7,s:.05,g:5,hot:1.4})}else if(n==='pass'){SFX.reward(4,true);SFX.crowd(.7);cheer=Math.max(cheer,1)}else if(n==='bad')SFX.lost();else if(n==='end'){if(load('drill')!=='1')pickLevel(0);save('drill',1);                // a first match is played against beginners
    cheer=3;SFX.crowd(1.2);SFX.txalaparta()}});

/* ---------- home screen: name, keys, style; the demo keeps playing behind ---------- */
const $=i=>document.getElementById(i),home=$('home'),helpB=$('help');let homeOpen=true,homeK=1,held=false,specSel=0,official=true,level=1;const styleSel=SPECS.map(s=>s.styles[0]);
TX.apply();
const press_=(row,i)=>row.querySelectorAll('button').forEach((b,k)=>{b.setAttribute('aria-pressed',k===i);pxDom(b.firstElementChild)});
/* the instruments on offer follow the specialty; the court behind the page changes with the choice */
function pickSpec(i,show=true){specSel=i;press_($('specs'),i);const S=SPECS[i];$('styles').innerHTML=S.styles.map(id=>`<button><i data-t="${STYLES.find(s=>s.id===id).name}"></i></button>`).join('');press_($('styles'),S.styles.indexOf(styleSel[i]));if(show)preview()}
function pickStyle(k){styleSel[specSel]=SPECS[specSel].styles[k];press_($('styles'),k);preview()}
function preview(){if(!held){stop=0;calls=[];G.choose(specSel,styleSel[specSel])}}
function pickLevel(k){level=k;press_($('level'),k)}
function pickFmt(k){official=k===0;press_($('fmt'),k)}
/* settings and about pages, shown in place of the menu */
let page=null,relAsked=false;const pressLang=()=>{for(const b of $('lang').children)b.setAttribute('aria-pressed',b.value===TX.lang)};
function showPage(p){const was=page;page=p;$('menu').hidden=!!p;for(const s of document.querySelectorAll('.page'))s.hidden=s.id!==p;for(const b of $('nav').children)b.setAttribute('aria-pressed',b.dataset.page===p);home.scrollTop=0;if(p==='about')release();
  if(p)$(p).querySelector(p==='settings'?'[aria-pressed=true]':'.back').focus({preventScroll:true});else if(was)$('nav').querySelector(`[data-page=${was}]`).focus({preventScroll:true})}
/* the version is the latest release on GitHub; the one known when the game was built stays on screen if GitHub cannot be reached */
async function release(){if(relAsked)return;relAsked=true;try{const r=await fetch('https://api.github.com/repos/flipstim/txapela/releases/latest',{headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout?.(5000)});if(!r.ok)return;const v=/^v?(\d[\w.+-]*)$/.exec((await r.json()).tag_name||'');if(v)$('ver').textContent=v[1]}catch{relAsked=false}}
pressLang();$('lang').onclick=e=>{const b=e.target.closest('button');if(b){TX.set(b.value);pressLang()}};
const pressPref=()=>{for(const id of['music','fx'])press_($(id),prefs[id]?0:1)};pressPref();for(const id of['music','fx'])$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;prefs[id]=b===$(id).children[0];save(id,prefs[id]?1:0);pressPref();sound();if(id==='fx'&&prefs.fx)SHAKE.hit(0,1,0,.1,9,8)};
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)showPage(page===b.dataset.page?null:b.dataset.page)};for(const b of document.querySelectorAll('.back'))b.onclick=()=>showPage(null);
function openHome(){if(homeOpen)return;homeOpen=true;cine=null;held=G.g.mode==='player'||G.g.user;for(const k in keys)keys[k]=false;G.g.players.forEach(p=>p.charge=-1);home.hidden=false;helpB.hidden=pad.hidden=true;stick.on=false;$('resume').hidden=!held;$('watch').hidden=held;{const t=$('play').firstElementChild;t.dataset.t=held?'Nouvelle partie':'Jouer';t.dataset.k=held?2:3;pxDom(t)}(held?$('resume'):$('play')).focus({preventScroll:true})}
function closeHome(){if(page)showPage(null);homeOpen=false;if(held&&G.g.mode!=='player'){G.takeOver();hintT=6;armed=true}held=false;home.hidden=true;helpB.hidden=pad.hidden=false;canvas.focus({preventScroll:true});if(G.g.mode==='player')G.touch()}
function sound(){if(!SFX.on){SFX.start();setTimeout(()=>SFX.room(G.court().hall?'trinquet':'fronton',G.court().wet),60)}}
function play(){const g=G.g;sound();G.reseed(Date.now()%2147483647);g.tier=0;g.freshPending=false;stop=0;calls=[];held=false;G.choose(specSel,styleSel[specSel],{user:true,official,level,need:2});closeHome();if(g.mode!=='player')G.takeOver();g.idle=g.idleTotal=-5;hintT=8;armed=true}
addEventListener('wheel',e=>{if(homeOpen)return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),1,4)},{passive:false});addEventListener('keydown',e=>{if(homeOpen||e.ctrlKey||e.metaKey)return;if(e.key==='+'||e.key==='=')zoom=Math.min(4,zoom*1.25);else if(e.key==='-')zoom=Math.max(1,zoom/1.25)});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchMode()},true);$('play').onclick=play;$('watch').onclick=()=>{sound();closeHome()};$('resume').onclick=closeHome;$('train').onclick=train;$('dskip').onclick=()=>{DRILL.skip();canvas.focus({preventScroll:true})};$('dplay').onclick=play;$('dagain').onclick=()=>{DRILL.start(0,DRILL.base);canvas.focus({preventScroll:true})};$('dquit').onclick=quitDrill;helpB.onclick=openHome;for(const[id,f]of[['level',pickLevel],['fmt',pickFmt],['styles',pickStyle],['specs',pickSpec]])$(id).onclick=e=>{const b=e.target.closest('button');if(b)f([...$(id).children].indexOf(b))};
pickSpec(0,false);pickFmt(0);pickLevel(1);if(self===top)$('play').focus({preventScroll:true}); // browsers refuse unasked focus inside a frame

/* ---------- input: first press only hands over control ---------- */
const keys={};let armed=true,padPrev={};
const MOVE={KeyW:1,KeyA:1,KeyS:1,KeyD:1,ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1},USE={...MOVE,Space:1,ShiftLeft:1,ShiftRight:1,Tab:1,KeyE:1};
const stick={on:false,id:-1,x0:0,y0:0,x:0,y:0};
/* screen-space stick -> court axes */
function toCourt(sx,sy){const rx=Math.cos(AZ),rz=-Math.sin(AZ),ux=-Math.sin(AZ),uz=-Math.cos(AZ);return[sx*rx+sy*ux,sx*rz+sy*uz]}
/* a sandboxed frame may forbid gamepads: getGamepads() then throws, so ask once and give up quietly */
let padOK=!!navigator.getGamepads;
function getPad(){if(!padOK)return null;try{for(const g of navigator.getGamepads())if(g&&g.connected)return g}catch{padOK=false}return null}
function readMove(){if((stick.on||G.g.players[G.g.hero].charge>=0)&&G.g.mode==='player')G.touch();if(homeOpen){const a=!!getPad()?.buttons[0]?.pressed;if(a&&!padPrev.a&&!page){padPrev={a};held?closeHome():play();return}padPrev={a};return}
  let x=0,y=0;if(keys.KeyD||keys.ArrowRight)x++;if(keys.KeyA||keys.ArrowLeft)x--;if(keys.KeyW||keys.ArrowUp)y++;if(keys.KeyS||keys.ArrowDown)y--;if(stick.on){x+=stick.x;y+=stick.y}
  const gp=getPad();
  if(gp){const dz=v=>Math.abs(v)>.25?v:0;const ax=dz(gp.axes[0]||0)+(gp.buttons[15]?.pressed?1:0)-(gp.buttons[14]?.pressed?1:0),ay=-dz(gp.axes[1]||0)+(gp.buttons[12]?.pressed?1:0)-(gp.buttons[13]?.pressed?1:0);const now={a:gp.buttons[0]?.pressed,b:gp.buttons[1]?.pressed||gp.buttons[5]?.pressed,y:gp.buttons[2]?.pressed||gp.buttons[3]?.pressed};
    if(ax||ay||now.a||now.b||now.y){if(G.g.mode!=='player'){G.takeOver();armed=!(now.a||now.b||now.y)}}
    if(!now.a&&!now.b&&!now.y&&!armed&&!Object.values(keys).some(Boolean))armed=true;
    if(armed&&G.g.drill&&DRILL.state==='end'&&now.a&&!padPrev.a){padPrev=now;play();return}
    if(armed&&G.g.mode==='player'){if(now.a&&!padPrev.a)G.press();if(!now.a&&padPrev.a)G.release();if(now.b&&!padPrev.b)G.lunge();if(now.y&&!padPrev.y)G.swap()}padPrev=now;x+=ax;y+=ay}
  const l=hyp(x,y);if(l>1){x/=l;y/=l}if(l>.1&&G.g.mode==='player')G.touch();if(Object.keys(USE).some(k=>keys[k])&&G.g.mode==='player')G.touch();
  if(G.g.mode==='player'&&!script){const[a,b]=toCourt(x,y);G.input.mx=a;G.input.mz=b}}
let script=null;
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(homeOpen){if(page){if(e.code==='Escape'&&!e.repeat)showPage(null);return}if(/^Digit[1-4]$/.test(e.code))pickSpec(+e.code[5]-1);else if((e.code==='Escape'||e.code==='KeyH')&&!e.repeat)closeHome();else if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&!e.target.closest?.('button')){e.preventDefault();held?closeHome():play()}return}
  if(G.g.drill&&DRILL.state==='end'){if(e.code==='Escape')quitDrill();return}                 // the buttons of the last panel keep their keys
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
function touchMode(){if(touchOn)return;touchOn=true;document.body.classList.add('touch');G.g.assist=true;DRILL.base=true;resize()}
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
function simStep(){const b=G.g.ball;for(const a of actors){a.px=a.p.x;a.pz=a.p.z}if(b){pb.x=b.x;pb.y=b.y;pb.z=b.z;pb.b=b}G.step(DT);FLOW.update(DT);simT+=DT;if(G.g.phase==='travel'&&needCourt)for(const a of actors){a.px=a.p.x;a.pz=a.p.z}}
const b2=x=>x*x;
function render(dt,al,gd=dt){                                              // dt: time of the picture, gd: time of the game (0 while an impact is frozen)
  const g=G.g,t=simT;if(needCourt){needCourt=false;loadCourt();hist.length=0;marks.clear();for(const a of actors){a.px=a.p.x;a.pz=a.p.z;a.rag.stop();a.rise=0;a.rib.reset()}moveCam(0,true)}
  if(wipeDir)wipe=clamp(wipe+wipeDir*dt*(wipeDir>0?2.4:2),0,1);if(wipe===0&&wipeDir<0)wipeDir=0;film.fin.uniforms.wipe.value=wipe;
  marks.t=t;for(const a of actors)animate(a,gd,al,t);
  const b=g.ball;ball.visible=blob.visible=!!b&&!b.dead;
  if(b){const same=pb.b===b,x=same?lerp(pb.x,b.x,al):b.x,y=same?lerp(pb.y,b.y,al):b.y,z=same?lerp(pb.z,b.z,al):b.z;ball.position.set(x,y,z);if(b.carry){const a=actors.find(q=>q.p===b.carry),c=b.carry.swing?.carry;if(c){a.tl[3].userData.cup.getWorldPosition(v1);ball.position.lerp(v1,clamp(Math.min(c.t,.44-c.t)/.07,0,1))}}const f=clamp(y/7,0,1);blob.position.set(x,.028,z);blob.scale.setScalar(1+f*1.3);blob.material.opacity=.55*(1-f*.75);if(Math.abs(x)>HW+3||z<0)blob.visible=false;
    if(!b.held&&!b.dead&&!b.carry&&dt>0){const l=hist[0];if(!l||hyp(l.x-x,l.y-y,l.z-z)>.02)hist.unshift({x,y,z})}else hist.pop();if(hist.length>TR)hist.length=TR}
  /* the ball stretches along its path with its speed, and flattens for an instant against what it hits */
  if(b){squash*=Math.exp(-gd*26);bV.set(b.vx,b.vy,b.vz);const v=bV.length(),fast=b.held||b.dead||b.carry?0:Math.min(.55,v*.0085*b2(FX()));if(squash>.04&&!b.held){ball.quaternion.setFromUnitVectors(v3.set(0,0,1),sqN);ball.scale.set(1+squash*.4,1+squash*.4,1-squash)}else if(fast>.02){ball.quaternion.setFromUnitVectors(v3.set(0,0,1),bV.divideScalar(v));ball.scale.set(1-fast*.18,1-fast*.18,1+fast)}else ball.scale.setScalar(1)}
  const heat=FLOW.heat,vE=b?energy(hyp(b.vx,b.vy,b.vz)/TEMPO):0,n=7+Math.round(heat*7+vE*7);trailM.uniforms.c.value.setRGB(1,.8-.34*heat,.5-.38*heat);trailM.uniforms.k.value=(b&&b.live?.18+.55*vE+.6*heat:0);ballM.emissive.setRGB(1,.86-.18*heat,.62-.3*heat);
  /* motion trail: a ribbon facing the camera */
  for(let i=0;i<TR;i++){const N=Math.max(1,Math.min(n,hist.length)),k=Math.min(i,N-1),h=hist[k]||ball.position,q=hist[Math.min(k+1,N-1)]||h,o=k&&k===N-1?hist[k-1]:h;v1.set(o.x-q.x,o.y-q.y,o.z-q.z);v2.set(h.x,h.y,h.z).sub(camera.position);v3.crossVectors(v1,v2);if(v3.lengthSq()<1e-8)v3.set(0,1e-4,0);v3.normalize().multiplyScalar((.1+.03*heat)*(1-.75*k/N));
    trP.set([h.x+v3.x,h.y+v3.y,h.z+v3.z,h.x-v3.x,h.y-v3.y,h.z-v3.z],i*6);trE.set([k/N,1,k/N,-1],i*4)}trG.attributes.position.needsUpdate=trG.attributes.e.needsUpdate=true;
  moveMark(dt);drawZone(dt,t);
  for(const r of rings)if(r.m.visible){r.t+=dt;const k=r.t/r.d;if(k>=1){r.m.visible=false;continue}r.m.scale.setScalar(r.s*(.25+.75*Math.sqrt(k)));r.m.material.opacity=(1-k)*.4}
  if(g.phase==='result'&&g.phaseT>2&&g.phaseT<CEREMONY+1.5&&Math.random()<dt*34)puff(3,rr(-3.5,3.5),rr(4,5.2),L*.42+rr(-3,3),{c:['#c22f22','#f3ead4','#2f8a53','#e8b04a'],v:.5,l:3.2,s:.085,g:1.1,a:.95});   // paper confetti
  stepParts(gd<dt?gd+(dt-gd)*.15:dt,t);gauge.t-=dt;for(const q of FLOW.pops)q.t+=dt;while(FLOW.pops[0]&&FLOW.pops[0].t>FLOW.pops[0].d)FLOW.pops.shift();if(cheer>0){crowd(t);cheer-=dt;if(cheer<=0){cheer=0;crowd(t,true)}}
  const u=court.userData;MIRROR.t.value=t;if(u.sky)u.sky.uniforms.t.value=t;if(u.rain){u.rain.uniforms.t.value=t;if(Math.random()<dt*46)puff(1,rr(-HW,HW+2),.04,rr(0,L),{c:'#a9bbd4',v:.5,l:.25,s:.05,dy:.8,g:6,a:.5})}
  if(u.ghost)for(const k in u.ghost){const q=u.ghost[k].uniforms.a;q.value*=Math.exp(-dt*3.2)}
  // slow breathing of the lamps
  u.lamps.forEach((l,i)=>spots[i].intensity=l.I*(1+(l.fixed?0:.012)*Math.sin(t*(2.1+i)+i*2)));
  calls=calls.filter(c=>(c.t+=dt)<c.d);moveCam(dt);
  {const m=film.mblur.uniforms,B_=film.blurOn;B_.k=prefs.fx?1-homeK*.7:0;B_.dt=dt;actors.forEach((a,i)=>m.pl.value[i].set(a.x,a.z,gd>0&&!a.rag.on?a.p.vx/TEMPO:0,gd>0&&!a.rag.on?a.p.vz/TEMPO:0));film.fin.uniforms.ca_.value=Math.min(.02,SHAKE.level*.09)*FX()}
  renderer.info.reset();
  const mir=u.mirror&&qual<3;MIRROR.on.value=mir?1:0;
  if(mir){                                                                 // same view from under the floor; shadow maps are drawn once for both passes
    camera.getWorldDirection(v2);vcam.position.set(camera.position.x,-camera.position.y,camera.position.z);vcam.up.set(0,1,0);v1.copy(vcam.position).add(v3.set(v2.x,-v2.y,v2.z));vcam.lookAt(v1);vcam.projectionMatrix.copy(camera.projectionMatrix);vcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);vcam.updateMatrixWorld();MIRROR.mR.value.multiplyMatrices(vcam.projectionMatrix,vcam.matrixWorldInverse);
    renderer.setRenderTarget(film.mirror);renderer.render(scene,vcam);renderer.shadowMap.autoUpdate=false}
  renderer.setRenderTarget(film.main);renderer.render(scene,camera);renderer.shadowMap.autoUpdate=true;film.draw(camera,t);
  hudC.style.opacity=1-cineK*.85;if(homeOpen)hx.clearRect(0,0,hudW,hudH);else drawHud(g,G,proj,calls,SFX.on,8/hs+2,markT,FLOW);drillPanel();
}
/* sound and music follow the ball and the tension of the match */
let hear=0;
function listen(dt){if(!SFX.on)return;const g=G.g,b=g.ball,fly=b&&!b.held&&!b.dead&&!b.carry&&!held;if(++hear%3===0)SFX.air(fly?hyp(b.vx,b.vy,b.vz)/TEMPO:0,b?panOf(b.x,b.z):0,b?near(b.x,b.z):0,held?0:FLOW.heat,G.court().hall);
  const m=SFX.music;if(m){m.on=prefs.music;m.drive(held?0:homeOpen?.22:g.phase==='result'?.62:g.phase==='rally'?.22+.78*FLOW.heat:.12+.45*FLOW.heat,held?.16:homeOpen?.6:g.phase==='result'&&g.phaseT<3?.15:.54,dt)}}
document.addEventListener('visibilitychange',()=>SFX.pause(document.hidden));
let ft=0,fn=0,cool=4;
function frame(){
  timer.update();const real=timer.getDelta(),dt=clamp(real,0,.1);
  if(!paused){readMove();let sdt=dt;if(stop>0){const s=Math.min(stop,dt);stop-=s;sdt-=s}else if(ease_>0){ease_-=dt;sdt*=.55}if(G.g.drill)sdt*=DRILL.slow;if(held)sdt=0;if(cine)sdt*=.36;const g0=sdt;acc+=sdt;hintT-=dt;if(touchOn){const p=G.g.players[G.g.hero];hit.style.setProperty('--c',G.g.mode==='player'&&p.charge>=0?p.charge:0)}homeK=lerp(homeK,homeOpen?1:0,calm?1:1-Math.exp(-dt*5));let n=0;while(acc>=DT&&n<8){acc-=DT;n++;simStep();if(stop>0){acc=0;break}}if(n>=8)acc=0;render(held?0:dt,held||stop>0?1:clamp(acc/DT,0,1),held?0:g0);listen(dt)}
  // adaptive quality: drop resolution, then shadow detail, if a sustained average misses the budget
  if(real>0&&real<.25&&!document.hidden){ft+=real;fn++}if(ft>1.2){const avg=ft/fn;ft=fn=0;if(cool>0)cool-=1.2;else if(avg>1/45&&qual<3&&!lockQ){qual=Math.min(3,qual+(avg>1/22?2:1));cool=2.4;resize()}}
}

/* ---------- test contract ---------- */
const R2=v=>Math.round(v*100)/100;
window.__game={
  lang:TX.lang,version:'0.12.0',three:T.REVISION,renderer,scene,
  state(){const g=G.g,b=g.ball;return{drill:g.drill?{id:DRILL.cur().id,done:DRILL.done,state:DRILL.state,balls:DRILL.balls,msg:DRILL.msg,cue:DRILL.cue,zone:DRILL.zone,plan:g.players[0].plan&&{x:g.players[0].plan.x,z:g.players[0].plan.z,left:g.players[0].plan.t-g.t}}:null,flow:{combo:FLOW.combo,mult:FLOW.mult,pot:FLOW.pot,total:FLOW.total,best:FLOW.best,heat:R2(FLOW.heat)},prefs:{...prefs},down:actors.filter(a=>a.rag.on).map(a=>a.p.id),fov:R2(camera.fov),shake:Math.round(SHAKE.level*1e3)/1e3,music:SFX.music?{I:R2(SFX.music.I),meter:SFX.music.meter,bar:SFX.music.bar}:null,slow:!!cine,t:R2(g.t),home:homeOpen,touch:touchOn,assist:g.assist,mode:g.mode,phase:g.phase,specialty:SPECS[g.spec].id,level:LEVELS[g.level].id,user:g.user,official:g.official,target:G.target(),history:g.history.map(q=>[...q]),carrying:g.ball?.carry?.id??null,courtType:G.court().type,court:G.court().id,style:G.style().id,score:[...g.score],sets:[...g.sets],match:g.matchNo,server:g.server,turn:g.turn,rally:g.rally,longest:Math.max(g.longest,g.rally),rotations:g.rotations,switches:g.switches,streak:{...g.streak},tier:g.tier,winners:g.winners,xilos:g.xilos,faults:g.faults,lets:g.lets,watchdogs:g.watchdogs,seed:g.seed,idle:R2(g.idleTotal),controlled:g.mode==='player'?g.players[g.hero].id:null,callout:g.callout?.text??null,lastPoint:g.lastPoint??null,quality:qual,
    ball:b?{x:R2(b.x),y:R2(b.y),z:R2(b.z),vx:R2(b.vx),vy:R2(b.vy),vz:R2(b.vz),live:!!b.live,leg:b.leg,bounces:b.n,intent:b.intent}:null,
    players:g.players.map(p=>({id:p.id,team:TEAMS[p.team],role:p.role,x:R2(p.x),z:R2(p.z),goal:p.goal,swinging:!!p.swing,lunging:p.lungeT>=0,charge:p.charge})),goals:Object.fromEntries(g.players.map(p=>[p.id,p.goal]))}},
  act(name,a={}){const g=G.g;switch(name){
    case'advance':{const n=Math.round((a.seconds??1)/DT);for(let i=0;i<n;i++){if(script){G.input.mx=script.x;G.input.mz=script.z;G.touch()}simStep()}stop=0;calls=[];FLOW.pops.length=0;return this.state()}
    case'pause':paused=true;break;case'resume':paused=false;break;case'render':render(a.dt??DT,1);break;case'step':{let n=a.n??1;while(n-->0){simStep();render(DT,1)}stop=0;break}
    case'prefs':Object.assign(prefs,a);pressPref();break;case'flow':FLOW.combo=a.combo??FLOW.combo;FLOW.mult=a.mult??FLOW.mult;FLOW.pot=a.pot??FLOW.pot;FLOW.total=a.total??FLOW.total;break;case'fall':{const p=g.players.find(p=>p.id===(a.id||'U1'));p.down=1.75;G.emit('fall',{p,kind:a.kind||'ball',x:a.x??2,z:a.z??3,y:a.y??1.3,v:a.v??25});break}
    case'quality':qual=clamp(a.level??0,0,3);lockQ=true;resize();break;
    case'court':{const i=typeof a.court==='string'?COURTS.findIndex(c=>c.id===a.court):a.index??0;G.setCourt(i);g.ball=null;G.serveSpots();G.placeAll();G.startServe();break}
    case'choose':{const i=SPECS.findIndex(s=>s.id===a.specialty);if(i<0)return{error:'unknown specialty'};G.choose(i,a.style);break}
    case'style':{const i=typeof a.style==='string'?STYLES.findIndex(s=>s.id===a.style):a.index??0;g.styleIx=i;setTool();break}
    case'seed':G.reseed(a.seed??1);break;case'takeOver':G.takeOver();break;case'move':G.takeOver();script=a.x||a.z?{x:a.x||0,z:a.z||0}:null;G.input.mx=a.x||0;G.input.mz=a.z||0;G.touch();break;
    case'press':G.takeOver();G.press();break;case'release':G.release();break;case'swing':G.takeOver();G.press();G.release();break;case'lunge':G.takeOver();G.lunge();break;case'swap':G.takeOver();G.swap();break;
    case'score':g.score=[...a.score];if(a.sets)g.sets=[...a.sets];break;
    case'point':if(g.phase==='serve'){g.phase='rally';g.ball??={x:0,y:1,z:5,vx:0,vy:0,vz:0,sx:0,sy:0,leg:0,n:0}}G.award(a.team??0,a.text??'PUNTUA',a.why??'winner');break;
    case'endMatch':g.need=2;g.sets=[1,1];g.score=a.team===1?[0,2]:[2,0];return this.act('point',{team:a.team??0});
    case'play':play();break;case'train':train();if(a.ix)DRILL.go(a.ix);break;case'lang':TX.set(a.lang);pressLang();break;case'page':showPage(a.page??null);break;case'zoom':zoom=zoomK=clamp(a.level??1,1,4);break;case'home':a.open===false?closeHome():openHome();if(a.now)homeK=homeOpen?1:0;break;
    case'serve':G.startServe();break;case'release-control':g.idle=99;script=null;break;case'reset':G.newMatch();G.startServe();break;
    default:return{error:'unknown action',actions:['advance','pause','resume','render','court','choose','style','seed','takeOver','move','press','release','swing','lunge','swap','point','endMatch','serve','release-control','reset','quality','play','home','title']}}return this.state()}
};
await stage(.55,'TRAÇAGE DU FRONTON');resize();loadCourt();moveCam(0,true);addEventListener('resize',resize);
await stage(.78,'ENTRÉE DU PUBLIC');
if(renderer.extensions.has('KHR_parallel_shader_compile'))try{await Promise.race([renderer.compileAsync(scene,camera),new Promise(r=>setTimeout(r,4000))])}catch{}
await stage(.9,'LA PARTIE VA COMMENCER');render(0,1);
/* behind the opening, time a few real frames and pick the image quality this device can hold */
{const gl=renderer.getContext(),px1=new Uint8Array(4),sync=()=>{renderer.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px1)};
  while(qual<3){render(0,1);sync();const t=performance.now();for(let i=0;i<2;i++){render(0,1);sync()}const ms=(performance.now()-t)/2;if(ms<17)break;qual=Math.min(3,qual+(ms>32?2:1));resize();await stage(.95)}}
await stage(1);
if(COARSE)touchMode();await window.__curtain?.();

/* one bad frame must never freeze the match: report it once, reset the rally, carry on */
const seen=new Set();let bad=0;
renderer.setAnimationLoop(()=>{try{frame();bad=0}catch(e){if(!seen.has(e.message)){seen.add(e.message);console.error('Txapela:',e)}acc=0;stop=0;renderer.setRenderTarget(null);if(++bad===3)try{G.startServe()}catch{}}});
{const b=document.getElementById('boot');document.body.classList.add('open');home.classList.add('on');introK=calm?0:1;timer.reset?.();
  if(b){b.classList.add('out');b.querySelector('video')?.pause();setTimeout(()=>b.remove(),calm?0:1250)}}
})().catch(e=>{window.__fail?.('CE JEU A BESOIN DE WEBGL 2 POUR DÉMARRER');console.error(e)});

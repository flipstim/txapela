// Builds pilotari.glb: one skinned pilotari, 4 materials, ~14 clips split into lower-body and upper-body layers.
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import fs from 'node:fs';
const D=Math.PI/180;
// name:[parent, absolute bind position]. Faces +Z, so the RIGHT hand is on -X.
const J={hips:[null,0,.96,0],spine:['hips',0,1.08,0],chest:['spine',0,1.26,0],neck:['chest',0,1.5,0],head:['neck',0,1.58,0]};
for(const [s,k] of [['L',1],['R',-1]]){
  J['upperArm'+s]=['chest',.23*k,1.45,0];J['foreArm'+s]=['upperArm'+s,.25*k,1.17,0];J['hand'+s]=['foreArm'+s,.26*k,.92,0];
  J['thigh'+s]=['hips',.105*k,.93,0];J['shin'+s]=['thigh'+s,.11*k,.5,0];J['foot'+s]=['shin'+s,.11*k,.09,0];
}
const names=Object.keys(J), idx=Object.fromEntries(names.map((n,i)=>[n,i]));
const mats={Body:{c:[1,1,1]},Shirt:{c:[1,1,1]},Gerriko:{c:[1,1,1]},Accent:{c:[1,1,1]}};
const parts={};for(const m in mats)parts[m]={pos:[],col:[],jo:[],we:[],ix:[]};
const lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
const SKIN=lin('#c58e6b'),SKIN2=lin('#b67d5b'),PANTS=lin('#e4dccb'),PANTS2=lin('#cfc6b4'),HAIR=lin('#2a1c14'),SHOE=lin('#d8d0c0'),SOLE=lin('#6b4a30'),W=[1,1,1];
// stations: [y, rx, rz, {bone:weight}, color, cx=0, cz=0]
function tube(mat,st,seg=12){
  const p=parts[mat],base=p.pos.length/3;
  st.forEach(([y,rx,rz,w,c=W,cx=0,cz=0])=>{
    const e=Object.entries(w);while(e.length<4)e.push([e[0][0],0]);
    for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2;p.pos.push(cx+Math.cos(a)*rx,y,cz+Math.sin(a)*rz);p.col.push(...c);p.jo.push(...e.map(q=>idx[q[0]]));p.we.push(...e.map(q=>q[1]));}
  });
  for(let s=0;s<st.length-1;s++)for(let i=0;i<seg;i++){const a=base+s*seg+i,b=base+s*seg+(i+1)%seg,c=a+seg,d=b+seg;p.ix.push(a,b,c,b,d,c);} // stations run top -> bottom
}
// pelvis + torso
tube('Body',[[1.06,.001,.001,{hips:1},PANTS],[1.06,.16,.115,{hips:.7,spine:.3},PANTS],[.98,.19,.135,{hips:1},PANTS],[.9,.185,.135,{hips:1},PANTS],[.84,.09,.09,{hips:1},PANTS2],[.83,.001,.001,{hips:1},PANTS2]]);
tube('Shirt',[[1.535,.001,.001,{chest:1}],[1.53,.085,.075,{chest:1}],[1.5,.16,.1,{chest:1}],[1.46,.225,.125,{chest:1}],[1.38,.228,.14,{chest:1}],[1.27,.21,.138,{chest:.6,spine:.4}],[1.16,.182,.124,{spine:1}],[1.08,.172,.12,{spine:.6,hips:.4}],[1.03,.16,.11,{hips:1}]]);
tube('Gerriko',[[1.125,.165,.11,{spine:.7,hips:.3}],[1.12,.193,.137,{spine:.7,hips:.3}],[1.065,.197,.143,{spine:.5,hips:.5}],[1.005,.2,.147,{hips:1}],[1.0,.17,.11,{hips:1}]]);
tube('Gerriko',[[1.05,.045,.02,{hips:1},W,.2,.03],[.9,.05,.018,{hips:.8,thighL:.2},W,.225,.035],[.72,.058,.016,{hips:.35,thighL:.65},W,.235,.04],[.7,.001,.001,{hips:.3,thighL:.7},W,.235,.04]],6);
// neck, head
tube('Body',[[1.6,.06,.062,{head:1},SKIN2],[1.55,.062,.064,{neck:1},SKIN2],[1.49,.07,.07,{chest:1},SKIN2]]);
tube('Body',[[1.875,.001,.001,{head:1},HAIR],[1.868,.06,.07,{head:1},HAIR,0,-.01],[1.84,.1,.118,{head:1},HAIR,0,-.012],[1.79,.12,.138,{head:1},HAIR,0,-.012],[1.765,.122,.14,{head:1},HAIR,0,-.01]]);
tube('Body',[[1.78,.116,.128,{head:1},SKIN],[1.71,.112,.126,{head:1},SKIN],[1.65,.1,.115,{head:1},SKIN],[1.6,.068,.088,{head:1},SKIN,0,.015],[1.585,.001,.001,{head:1},SKIN,0,.015]]);
tube('Body',[[1.76,.1,.05,{head:1},HAIR,0,-.092],[1.66,.09,.045,{head:1},HAIR,0,-.085],[1.63,.001,.001,{head:1},HAIR,0,-.07]],8);
tube('Body',[[1.73,.012,.012,{head:1},SKIN,0,.125],[1.69,.026,.034,{head:1},SKIN,0,.13],[1.675,.001,.001,{head:1},SKIN,0,.12]],6);
for(const s of[-1,1])tube('Body',[[1.735,.017,.012,{head:1},HAIR,.045*s,.118],[1.708,.017,.012,{head:1},HAIR,.045*s,.12]],6);
tube('Accent',[[1.805,.118,.134,{head:1}],[1.8,.129,.147,{head:1}],[1.757,.13,.148,{head:1}],[1.752,.118,.134,{head:1}]],14);
for(const[s,k]of[['L',1],['R',-1]]){
  const U='upperArm'+s,F='foreArm'+s,H='hand'+s,T='thigh'+s,S='shin'+s,O='foot'+s,x=.23*k,x2=.25*k,x3=.26*k,h=.11*k;
  tube('Shirt',[[1.525,.001,.001,{[U]:.5,chest:.5},W,x-.02*k],[1.51,.05,.055,{[U]:.6,chest:.4},W,x-.01*k],[1.46,.078,.08,{[U]:.85,chest:.15},W,x],[1.36,.08,.08,{[U]:1},W,x],[1.27,.084,.084,{[U]:1},W,x+.01*k],[1.268,.05,.05,{[U]:1},W,x+.01*k]],10);
  tube('Body',[[1.32,.054,.056,{[U]:1},SKIN,x+.01*k],[1.21,.05,.052,{[U]:.8,[F]:.2},SKIN,x2],[1.16,.05,.05,{[U]:.4,[F]:.6},SKIN,x2],[1.1,.053,.053,{[F]:1},SKIN,x2],[.95,.036,.038,{[F]:1},SKIN,x3],[.92,.036,.042,{[H]:1},SKIN2,x3],[.86,.042,.056,{[H]:1},SKIN2,x3],[.8,.034,.046,{[H]:1},SKIN2,x3],[.775,.001,.001,{[H]:1},SKIN2,x3]],9);
  tube('Accent',[[1.0,.036,.036,{[F]:1},W,x3],[.995,.049,.05,{[F]:1},W,x3],[.955,.047,.048,{[F]:1},W,x3],[.95,.036,.036,{[F]:1},W,x3]],9);
  tube('Body',[[.97,.06,.08,{hips:.7,[T]:.3},PANTS,h*.9],[.9,.107,.122,{hips:.35,[T]:.65},PANTS,h],[.78,.108,.118,{[T]:1},PANTS,h],[.62,.094,.1,{[T]:1},PANTS,h],[.53,.084,.09,{[T]:.75,[S]:.25},PANTS,h],[.47,.084,.09,{[T]:.25,[S]:.75},PANTS,h],[.34,.086,.092,{[S]:1},PANTS,h],[.15,.082,.09,{[S]:1},PANTS2,h],[.148,.04,.04,{[S]:1},PANTS2,h]],10);
  tube('Body',[[.17,.04,.045,{[S]:.5,[O]:.5},SKIN2,h],[.1,.045,.06,{[O]:1},SKIN2,h,.01]],8);
  tube('Body',[[.115,.02,.05,{[O]:1},SHOE,h,.0],[.1,.052,.12,{[O]:1},SHOE,h,.05],[.055,.06,.158,{[O]:1},SHOE,h,.06],[.035,.064,.165,{[O]:1},SOLE,h,.06],[.0,.062,.162,{[O]:1},SOLE,h,.06],[-.001,.001,.001,{[O]:1},SOLE,h,.06]],12);
}
// ---------- clips ----------
const sin=Math.sin,PI2=Math.PI*2,mx=Math.max;
const clips={};
const key=(name,dur,keys)=>clips[name]={dur,keys}; // keys:[[t,{bone:[x,y,z]deg, hipsY, hipsZ}]]
const cyc=(name,dur,n,f)=>key(name,dur,Array.from({length:n+1},(_,i)=>[dur*i/n,f(i/n*PI2)]));
cyc('Run',.62,16,a=>({thighL:[-14-42*sin(a),0,3],thighR:[-14+42*sin(a),0,-3],shinL:[14+72*mx(0,Math.cos(a))**1.2,0,0],shinR:[14+72*mx(0,-Math.cos(a))**1.2,0,0],footL:[-4-16*sin(a),0,0],footR:[-4+16*sin(a),0,0],spine:[13,9*sin(a),0],hipsY:-.055+.045*Math.abs(Math.cos(a))}));
cyc('Shuffle',.5,12,a=>({thighL:[-30,0,16+12*sin(a)],thighR:[-30,0,-16+12*sin(a)],shinL:[46+18*mx(0,Math.cos(a)),0,0],shinR:[46+18*mx(0,-Math.cos(a)),0,0],footL:[-16,0,-12],footR:[-16,0,12],spine:[14,0,2*sin(a)],hipsY:-.12+.03*Math.abs(sin(a))}));
cyc('Idle',1.1,10,a=>({thighL:[-34-3*sin(a),0,13],thighR:[-30-3*sin(a),0,-13],shinL:[52+5*sin(a),0,0],shinR:[50+5*sin(a),0,0],footL:[-18,0,-12],footR:[-20,0,12],spine:[16,0,2*sin(a)],hipsY:-.105-.012*sin(a)}));
key('Split',.4,[[0,{thighL:[-30,0,8],thighR:[-30,0,-8],shinL:[50,0,0],shinR:[50,0,0],footL:[-18,0,0],footR:[-18,0,0],spine:[16,0,0],hipsY:-.1}],[.14,{thighL:[-10,0,16],thighR:[-10,0,-16],shinL:[20,0,0],shinR:[20,0,0],footL:[24,0,0],footR:[24,0,0],spine:[8,0,0],hipsY:.09}],[.28,{thighL:[-52,0,24],thighR:[-52,0,-24],shinL:[78,0,0],shinR:[78,0,0],footL:[-24,0,-20],footR:[-24,0,20],spine:[20,0,0],hipsY:-.24}],[.4,{thighL:[-34,0,14],thighR:[-34,0,-14],shinL:[52,0,0],shinR:[52,0,0],footL:[-18,0,-12],footR:[-18,0,12],spine:[16,0,0],hipsY:-.11}]]);
key('Lunge',.6,[[0,{thighL:[-30,0,6],thighR:[10,0,-6],shinL:[40,0,0],shinR:[30,0,0],footL:[-8,0,0],footR:[10,0,0],spine:[20,0,0],hipsY:-.08}],[.16,{thighL:[-92,0,8],thighR:[42,0,-10],shinL:[76,0,0],shinR:[22,0,0],footL:[10,0,0],footR:[34,0,0],spine:[42,0,0],hipsY:-.42}],[.4,{thighL:[-96,0,8],thighR:[44,0,-10],shinL:[84,0,0],shinR:[20,0,0],footL:[8,0,0],footR:[36,0,0],spine:[46,0,0],hipsY:-.46}],[.6,{thighL:[-50,0,10],thighR:[-6,0,-10],shinL:[70,0,0],shinR:[50,0,0],footL:[-18,0,0],footR:[-10,0,0],spine:[24,0,0],hipsY:-.18}]]);
key('Stride',.6,[[0,{thighL:[-28,0,12],thighR:[-20,0,-14],shinL:[42,0,0],shinR:[46,0,0],footL:[-14,0,-10],footR:[-20,0,12],spine:[12,0,0],hipsY:-.1}],[.3,{thighL:[-48,0,14],thighR:[8,0,-18],shinL:[48,0,0],shinR:[26,0,0],footL:[-2,0,-12],footR:[-2,0,14],spine:[16,0,0],hipsY:-.15}],[.6,{thighL:[-44,0,12],thighR:[20,0,-12],shinL:[52,0,0],shinR:[34,0,0],footL:[-10,0,-10],footR:[24,0,10],spine:[18,0,0],hipsY:-.14}]]);
// upper layer: chest, neck, head, arms
const up=(c,ua,fa,ub,fb,h=[0,0,0],hr=[0,0,0])=>({chest:c,upperArmR:ua,foreArmR:fa,upperArmL:ub,foreArmL:fb,head:h,handR:hr});
cyc('ArmsReady',1.1,8,a=>up([4,-8,0],[-30+3*sin(a),0,-20],[-78,0,0],[-38+3*sin(a),0,18],[-72,0,0],[-14,6,0],[-30,0,0]));
cyc('ArmsRun',.62,12,a=>up([2,-14*sin(a),0],[-10-34*sin(a),0,-14],[-82,0,0],[-10+34*sin(a),0,14],[-86,0,0],[-10,8*sin(a),0],[-20,0,0]));
key('Forehand',1,[[0,up([4,-14,0],[-20,0,-28],[-72,0,0],[-44,0,20],[-60,0,0],[-10,14,0],[-20,0,0])],[.34,up([2,-58,-4],[62,0,-66],[-52,0,0],[-70,0,34],[-28,0,0],[-6,46,0],[-24,0,0])],[.42,up([4,-46,-4],[34,0,-70],[-44,0,0],[-60,0,38],[-34,0,0],[-6,38,0],[-30,0,0])],[.5,up([8,6,-4],[-46,0,-52],[-10,0,0],[-20,0,40],[-60,0,0],[-6,0,0],[0,0,0])],[.62,up([10,44,0],[-100,0,8],[-34,0,0],[10,0,34],[-70,0,0],[-6,-30,0],[10,0,0])],[.78,up([8,52,0],[-122,0,34],[-82,0,0],[10,0,30],[-70,0,0],[-8,-34,0],[0,0,0])],[1,up([4,10,0],[-50,0,-6],[-80,0,0],[-30,0,18],[-70,0,0],[-12,0,0],[-20,0,0])]]);
key('Backhand',1,[[0,up([4,14,0],[-40,0,4],[-78,0,0],[-34,0,20],[-66,0,0],[-10,-12,0],[-20,0,0])],[.34,up([4,66,4],[-62,0,46],[-88,0,0],[-50,0,-6],[-80,0,0],[-6,-52,0],[-10,0,0])],[.42,up([4,56,4],[-60,0,40],[-70,0,0],[-40,0,8],[-70,0,0],[-6,-44,0],[-10,0,0])],[.5,up([8,18,2],[-62,0,16],[-10,0,0],[0,0,30],[-50,0,0],[-6,-12,0],[0,0,0])],[.64,up([4,-26,-2],[-66,0,-62],[-12,0,0],[34,0,40],[-40,0,0],[-6,16,0],[0,0,0])],[.8,up([2,-34,-2],[-56,0,-88],[-34,0,0],[30,0,34],[-46,0,0],[-6,20,0],[0,0,0])],[1,up([4,-8,0],[-34,0,-24],[-78,0,0],[-34,0,18],[-70,0,0],[-12,0,0],[-20,0,0])]]);
key('Overhead',1,[[0,up([0,-14,0],[-40,0,-28],[-90,0,0],[-60,0,20],[-50,0,0],[-24,10,0])],[.34,up([-16,-40,-8],[-150,0,-40],[-112,0,0],[-140,0,14],[-14,0,0],[-34,30,0],[-20,0,0])],[.5,up([10,4,4],[-168,0,-12],[-8,0,0],[-60,0,24],[-60,0,0],[-16,0,0])],[.66,up([30,34,4],[-80,0,18],[-14,0,0],[0,0,24],[-70,0,0],[-6,-20,0])],[1,up([6,6,0],[-44,0,-10],[-78,0,0],[-34,0,18],[-70,0,0],[-12,0,0])]]);
key('Bounce',.9,[[0,up([14,8,0],[-14,0,-30],[-60,0,0],[-46,0,10],[-46,0,0],[14,-10,0])],[.45,up([18,8,0],[0,0,-34],[-56,0,0],[-34,0,6],[-30,0,0],[18,-10,0])],[.9,up([14,-10,0],[14,0,-46],[-60,0,0],[-54,0,14],[-50,0,0],[8,4,0])]]);
key('Flinch',.5,[[0,up([0,0,0],[-40,0,-20],[-80,0,0],[-40,0,20],[-80,0,0])],[.12,up([-26,20,10],[-120,0,-30],[-120,0,0],[-130,0,30],[-110,0,0],[24,-20,0])],[.5,up([4,0,0],[-34,0,-20],[-80,0,0],[-38,0,18],[-72,0,0])]]);
cyc('Cheer',.7,8,a=>up([-8,6*sin(a),0],[-165+10*sin(a),0,-22],[-22-20*sin(a),0,0],[-160-10*sin(a),0,24],[-30+20*sin(a),0,0],[-20,0,0]));
cyc('Slump',1.6,6,a=>up([22+2*sin(a),0,0],[-6,0,-14],[-20,0,0],[8,0,34],[-98,0,0],[26,8*sin(a),0]));
cyc('Stand',1.6,6,a=>({thighL:[-4,0,8],thighR:[-2,0,-8],shinL:[8,0,0],shinR:[6,0,0],footL:[-4,0,-8],footR:[-4,0,8],spine:[2,0,1.5*sin(a)],hipsY:-.012}));
cyc('Hop',.6,8,a=>{const u=mx(0,sin(a));return{thighL:[-24+18*u,0,10],thighR:[-24+18*u,0,-10],shinL:[42-30*u,0,0],shinR:[42-30*u,0,0],footL:[-14+38*u,0,0],footR:[-14+38*u,0,0],spine:[4,0,0],hipsY:-.08+.26*u}});

// ---------- write glTF ----------
const doc=new Document();const buf=doc.createBuffer();const scene=doc.createScene('Pilotari');
const nodes={};for(const n of names){const[p,x,y,z]=J[n];const q=p?J[p]:[0,0,0,0];const o=doc.createNode(n).setTranslation([x-q[1],y-q[2],z-q[3]]);nodes[n]=o;if(p)nodes[p].addChild(o);}
nodes.handR.addChild(doc.createNode('ToolSocket').setTranslation([0,-.075,0]));
const rig=doc.createNode('Rig').addChild(nodes.hips);scene.addChild(rig);
const acc=(a,t)=>doc.createAccessor().setBuffer(buf).setType(t).setArray(a);
const ibm=[];for(const n of names){const[,x,y,z]=J[n];ibm.push(1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1);}
const skin=doc.createSkin('Skin').setSkeleton(nodes.hips).setInverseBindMatrices(acc(new Float32Array(ibm),'MAT4'));names.forEach(n=>skin.addJoint(nodes[n]));
let tris=0;
for(const m in parts){const p=parts[m];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p.pos,3));g.setIndex(p.ix);g.computeVertexNormals();tris+=p.ix.length/3;
  const mat=doc.createMaterial(m).setRoughnessFactor(m==='Body'?.85:.9).setMetallicFactor(0);
  const prim=doc.createPrimitive().setMaterial(mat).setIndices(acc(new Uint16Array(p.ix),'SCALAR'))
   .setAttribute('POSITION',acc(new Float32Array(p.pos),'VEC3')).setAttribute('NORMAL',acc(new Float32Array(g.attributes.normal.array),'VEC3'))
   .setAttribute('COLOR_0',acc(new Float32Array(p.col),'VEC3'))
   .setAttribute('JOINTS_0',acc(new Uint8Array(p.jo),'VEC4')).setAttribute('WEIGHTS_0',acc(new Float32Array(p.we),'VEC4'));
  rig.addChild(doc.createNode(m).setMesh(doc.createMesh(m).addPrimitive(prim)).setSkin(skin));}
const e=new THREE.Euler(),q=new THREE.Quaternion();
for(const c in clips){const{keys}=clips[c];const an=doc.createAnimation(c);const T=acc(new Float32Array(keys.map(k=>k[0])),'SCALAR');
  const add=(node,path,arr,type)=>{const s=doc.createAnimationSampler().setInput(T).setOutput(acc(new Float32Array(arr),type)).setInterpolation('LINEAR');an.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s));};
  for(const b of Object.keys(keys[0][1])){if(b==='hipsY'){add(nodes.hips,'translation',keys.flatMap(k=>[0,.96+k[1].hipsY,0]),'VEC3');continue;}
    add(nodes[b],'rotation',keys.flatMap(k=>{const v=k[1][b]||[0,0,0];q.setFromEuler(e.set(v[0]*D,v[1]*D,v[2]*D));return[q.x,q.y,q.z,q.w]}),'VEC4');}}
const glb=await new NodeIO().writeBinary(doc);fs.writeFileSync('out/pilotari.glb',glb);console.log('glb',glb.length,'tris',tris,'clips',Object.keys(clips).length);

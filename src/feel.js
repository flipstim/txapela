/* ============================================================
   4b. FEEL, THE BODIES: springs, camera shake, ragdoll, marks
   left on the walls and the ribbon of a swing. Everything is
   allocated once and reused.
   ============================================================ */
/* damped spring, stable at any frame rate; z < 1 overshoots a little */
function spring(w,z=1,x=0){return{x,v:0,to(t,dt){const n=Math.max(1,Math.ceil(dt*w/.5)),h=dt/n;for(let i=0;i<n;i++){this.v+=(w*w*(t-this.x)-2*z*w*this.v)*h;this.x+=this.v*h}return this.x},set(v){this.x=v;this.v=0;return v}}}

/* camera shake: each impact pushes the camera along its own direction and rings at the pitch of what was hit */
const SHAKE=(()=>{const S=Array.from({length:7},()=>({a:0,t:9,x:0,y:0,z:0,f:10,k:9,p:0,r:0}));let i=0;return{x:0,y:0,z:0,roll:0,level:0,
  /* direction, amplitude (m), pitch (Hz), damping (1/s), roughness */
  hit(x,y,z,a,f=11,k=10,r=.3){const l=Math.hypot(x,y,z)||1,s=S[i=(i+1)%S.length];Object.assign(s,{x:x/l,y:y/l,z:z/l,a:vary(a,.25),f:vary(f,.2),k:vary(k,.15),t:0,p:Math.random()*.5,r})},
  step(dt){this.x=this.y=this.z=this.roll=this.level=0;for(const s of S){if(s.t>1.2)continue;s.t+=dt;const e=s.a*Math.exp(-s.t*s.k),w=Math.cos(6.283*s.f*s.t+s.p),n=Math.sin(s.t*s.f*17.3+s.p*40)*s.r;this.x+=s.x*w*e+n*e*.5;this.y+=s.y*w*e+Math.sin(s.t*s.f*13.1+s.p*90)*s.r*e*.5;this.z+=s.z*w*e;this.roll+=n*e*.05;this.level+=e}}}})();

/* ---------- ragdoll: 16 points and the links between them (Verlet integration) ---------- */
const RN_=['hips','chest','neck','head','upperArmL','foreArmL','handL','upperArmR','foreArmR','handR','thighL','shinL','footL','thighR','shinR','footR'],
  RR_=[.12,.13,.09,.12,.09,.05,.045,.09,.05,.045,.1,.065,.07,.1,.065,.07],
  RL_=[[0,1],[1,2],[2,3],[1,4],[1,7],[4,7],[2,4],[2,7],[0,10],[0,13],[10,13],[1,10],[1,13],[4,10],[7,13],[4,13],[7,10],[3,4,.25],[3,7,.25],[4,5],[5,6],[7,8],[8,9],[10,11],[11,12],[13,14],[14,15]],
  /* never closer than: knees, feet, foot to hip, hand to shoulder, elbows and hands to the trunk */
  RM_=[[11,14,.17],[12,15,.16],[12,10,.42],[15,13,.42],[6,4,.2],[9,7,.2],[5,0,.22],[8,0,.22],[6,1,.2],[9,1,.2],[6,0,.2],[9,0,.2],[3,0,.5],[11,1,.33],[14,1,.33]];
function ragdoll(){
  const N=16,P=new Float32Array(N*3),Q=new Float32Array(N*3),D=new Float32Array(RL_.length);let on=false,t=0,acc=0,energy_=0;
  const o={P,get on(){return on},get t(){return t},get energy(){return energy_},contact:0,
    /* bones: current world positions; v: velocity of the body; hit: impulse with a height */
    start(B,v,hit){const q=new T.Vector3();for(let i=0;i<N;i++){B[RN_[i]].getWorldPosition(q);P[i*3]=q.x;P[i*3+1]=q.y;P[i*3+2]=q.z}
      for(let i=0;i<RL_.length;i++){const[a,b]=RL_[i];D[i]=Math.hypot(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2])}
      const h=1/120;for(let i=0;i<N;i++){const y=P[i*3+1],w=hit?Math.exp(-(((y-hit.y)/.45)**2)):0,k=.35+.65*w;
        /* a dive keeps its speed at the hips and the feet lag behind; a blow is strongest where the ball landed */
        const drag=hit.kind==='dive'?clamp(y/1,.35,1.1):.75+.25*k,jx=(Math.random()-.5)*.5,jz=(Math.random()-.5)*.5;
        Q[i*3]=P[i*3]-(v.x*drag+(hit.kind==='dive'?0:hit.x*k*1.6)+jx)*h;Q[i*3+1]=P[i*3+1]-((hit.kind==='dive'?.5:1.1*k)+(Math.random()-.5)*.3)*h;Q[i*3+2]=P[i*3+2]-(v.z*drag+(hit.kind==='dive'?0:hit.z*k*1.6)+jz)*h}
      on=true;t=0;acc=0;o.contact=0},
    stop(){on=false},
    step(dt,lim){if(!on)return;t+=dt;acc=Math.min(acc+dt,.05);const h=1/120;o.contact=0;
      while(acc>=h){acc-=h;energy_=0;
        for(let i=0;i<N*3;i++){const x=P[i],v=(x-Q[i])*.996;Q[i]=x;P[i]=x+v-(i%3===1?9.8*h*h:0);energy_+=v*v}
        for(let it=0;it<7;it++){
          for(let i=0;i<RL_.length;i++){const l=RL_[i],a=l[0]*3,b=l[1]*3,x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,m=(d-D[i])/d*.5*(l[2]||1);P[a]+=x*m;P[a+1]+=y*m;P[a+2]+=z*m;P[b]-=x*m;P[b+1]-=y*m;P[b+2]-=z*m}
          for(const l of RM_){const a=l[0]*3,b=l[1]*3,x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6;if(d<l[2]){const m=(d-l[2])/d*.5;P[a]+=x*m;P[a+1]+=y*m;P[a+2]+=z*m;P[b]-=x*m;P[b+1]-=y*m;P[b+2]-=z*m}}
          for(let i=0;i<N;i++){const j=i*3,r=RR_[i];if(P[j+1]<r){const vy=Q[j+1]-P[j+1];if(it===0&&vy>.012)o.contact=Math.max(o.contact,vy/h);P[j+1]=r;const fr=lim.wet?.05:.16;Q[j]+=(P[j]-Q[j])*fr;Q[j+2]+=(P[j+2]-Q[j+2])*fr}
            if(P[j]<lim.x0+r)P[j]=lim.x0+r;else if(P[j]>lim.x1-r)P[j]=lim.x1-r;if(P[j+2]<lim.z0+r)P[j+2]=lim.z0+r;else if(P[j+2]>lim.z1-r)P[j+2]=lim.z1-r}}}},
    /* turn the points back into bone rotations, mixed into the animated pose by k */
    pose(B,k){const p=o.v??=RN_.map(()=>new T.Vector3());for(let i=0;i<N;i++)p[i].set(P[i*3],P[i*3+1],P[i*3+2]);
      const basis=(x,y)=>{_y.copy(y).normalize();_z.crossVectors(x,_y).normalize();_x.crossVectors(_y,_z);return _m.makeBasis(_x,_y,_z)};
      const hq=_q[0].setFromRotationMatrix(basis(_a.subVectors(p[10],p[13]),_b.subVectors(p[1],p[0]))),cq=_q[1].setFromRotationMatrix(basis(_a.subVectors(p[4],p[7]),_b.subVectors(p[2],p[1]))),dq=_q[2].setFromRotationMatrix(basis(_a.subVectors(p[4],p[7]),_b.subVectors(p[3],p[2])));
      const rig=B.hips.parent;rig.updateWorldMatrix(true,false);rig.getWorldQuaternion(_r).invert();
      const put=(n,world,inv)=>{B[n].quaternion.slerp(_s.multiplyQuaternions(inv,world),k)};
      B.hips.position.lerp(rig.worldToLocal(_a.copy(p[0])),k);put('hips',hq,_r);
      const sq=_q[3].copy(hq).slerp(cq,.5);put('spine',sq,_i.copy(hq).invert());put('chest',cq,_i.copy(sq).invert());const nq=_q[4].copy(cq).slerp(dq,.5);put('neck',nq,_i.copy(cq).invert());put('head',dq,_i.copy(nq).invert());
      /* limbs hang along -y at rest: the shortest turn from the parent keeps them from twisting */
      const limb=(n,par,a,b,out)=>{_a.subVectors(p[b],p[a]).normalize();_b.set(0,-1,0).applyQuaternion(par);out.setFromUnitVectors(_b,_a).multiply(par);put(n,out,_i.copy(par).invert())};
      limb('upperArmL',cq,4,5,_q[5]);limb('foreArmL',_q[5],5,6,_q[6]);limb('upperArmR',cq,7,8,_q[5]);limb('foreArmR',_q[5],8,9,_q[6]);limb('thighL',hq,10,11,_q[5]);limb('shinL',_q[5],11,12,_q[6]);limb('thighR',hq,13,14,_q[5]);limb('shinR',_q[5],14,15,_q[6])}};
  const _x=new T.Vector3(),_y=new T.Vector3(),_z=new T.Vector3(),_a=new T.Vector3(),_b=new T.Vector3(),_m=new T.Matrix4(),_r=new T.Quaternion(),_s=new T.Quaternion(),_i=new T.Quaternion(),_q=Array.from({length:7},()=>new T.Quaternion());
  return o}

/* ---------- marks: chalk left by the ball on the walls, rubber and dust left by the shoes ---------- */
function createMarks(scene,N=56){
  const g=new T.InstancedBufferGeometry(),pl=new T.PlaneGeometry(1,1);g.index=pl.index;g.setAttribute('position',pl.attributes.position);g.setAttribute('uv',pl.attributes.uv);g.instanceCount=N;
  const A=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(N*k),k).setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a},pos=A('ip',3),ax=A('iu',3),ay=A('iv',3),inf=A('ii',3);   // info: strength, seed, birth
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,side:T.DoubleSide,uniforms:{t:{value:0}},   // multiplies what is under it, so it takes the light of the wall
    vertexShader:'attribute vec3 ip,iu,iv,ii;uniform float t;varying vec2 v;varying float k,s;void main(){v=uv*2.-1.;s=ii.y;float a=t-ii.z;k=ii.x*clamp(1.-a/16.,0.,1.);gl_Position=k==0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(ip+iu*position.x+iv*position.y,1.);}',
    fragmentShader:'uniform float t;varying vec2 v;varying float k,s;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float r=length(v)+(n(v*3.+s)-.5)*.5,a=smoothstep(1.,.25,r)*(.55+.6*n(v*9.+s*3.));gl_FragColor=vec4(vec3(1.+a*k),1.);}'});
  const q=new T.Mesh(g,m);q.frustumCulled=false;q.renderOrder=1;scene.add(q);let i=0;const upd=[pos,ax,ay,inf];
  return{mesh:q,set t(v){m.uniforms.t.value=v},clear(){inf.array.fill(0);inf.needsUpdate=true},
    /* u, w: the two half axes of the mark; k > 0 chalk (lighter), k < 0 rubber or water (darker) */
    add(x,y,z,u,w,k){i=(i+1)%N;pos.setXYZ(i,x,y,z);ax.setXYZ(i,...u);ay.setXYZ(i,...w);inf.setXYZ(i,k,Math.random()*50,m.uniforms.t.value);for(const a of upd)a.needsUpdate=true}}}

/* ---------- ribbon: the surface swept by a moving edge, as bright as the edge is fast ---------- */
function createRibbon(scene,N,color){
  const p=new Float32Array(N*6),e=new Float32Array(N*4),k=new Float32Array(N*2),g=new T.BufferGeometry(),B=(a,n)=>new T.BufferAttribute(a,n).setUsage(T.DynamicDrawUsage);g.setAttribute('position',B(p,3));g.setAttribute('e',B(e,2));g.setAttribute('k',B(k,1));g.setIndex(Array.from({length:N-1},(_,i)=>[i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2]).flat());
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:new T.Color(color)}},vertexShader:'attribute vec2 e;attribute float k;varying vec3 v,w;void main(){v=vec3(e,k);w=(viewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying vec3 v,w;void main(){vec3 n=cross(dFdx(w),dFdy(w));float f=smoothstep(.04,.3,abs(n.z)/max(length(n),1e-9));gl_FragColor=vec4(c*f*v.z*pow(clamp(1.-v.x,0.,1.),1.6)*smoothstep(0.,.75,v.y)*(1.-smoothstep(.9,1.02,v.y)),1.);}'});
  const q=new T.Mesh(g,m);q.frustumCulled=false;q.visible=false;scene.add(q);let n=0,quiet=9;
  return{mesh:q,color:m.uniforms.c.value,reset(){n=0;q.visible=false},
    push(a,b,s){for(let i=Math.min(n,N-1);i>0;i--){p.copyWithin(i*6,i*6-6,i*6);k.copyWithin(i*2,i*2-2,i*2)}p[0]=a.x;p[1]=a.y;p[2]=a.z;p[3]=b.x;p[4]=b.y;p[5]=b.z;k[0]=k[1]=s;n=Math.min(N,n+1);quiet=s>.01?0:quiet+1;q.visible=quiet<N;
      for(let i=n;i<N;i++){p.copyWithin(i*6,n*6-6,n*6);k[i*2]=k[i*2+1]=0}for(let i=0;i<N;i++){e[i*4]=e[i*4+2]=i/(N-1);e[i*4+1]=0;e[i*4+3]=1}if(q.visible)for(const a of['position','e','k'])g.attributes[a].needsUpdate=true}}}

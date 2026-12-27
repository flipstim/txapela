// Builds pilotari.glb: one sculpted, skinned pilotari and 17 clips split into lower-body and upper-body layers.
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import fs from 'node:fs';import zlib from 'node:zlib';
const D=Math.PI/180;
// name:[parent, absolute bind position]. Faces +Z, so the RIGHT hand is on -X.
const J={hips:[null,0,.96,0],spine:['hips',0,1.08,0],chest:['spine',0,1.26,0],neck:['chest',0,1.5,0],head:['neck',0,1.58,0]};
for(const [s,k] of [['L',1],['R',-1]]){
  J['upperArm'+s]=['chest',.23*k,1.45,0];J['foreArm'+s]=['upperArm'+s,.25*k,1.17,0];J['hand'+s]=['foreArm'+s,.26*k,.92,0];
  J['thigh'+s]=['hips',.105*k,.93,0];J['shin'+s]=['thigh'+s,.11*k,.5,0];J['foot'+s]=['shin'+s,.11*k,.09,0];
}
const names=Object.keys(J), idx=Object.fromEntries(names.map((n,i)=>[n,i]));
/* ---------- body: sculpted as signed distance fields, meshed with surface nets ----------
   The arms are sculpted 48 degrees away from the trunk (so sleeves and chest never fuse) and
   folded back to the bind pose afterwards. x is mirrored: every field sees |x|. */
const {min,max,abs,hypot,sin:S_,cos:C_,sqrt,exp,PI}=Math,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,bell=(v,c,w)=>exp(-(((v-c)/w)**2));
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz,k0=hypot(a,b,c),k1=hypot(a/rx,b/ry,c/rz);return k1<1e-6?-min(rx,ry,rz):k0*(k0-1)/k1};
const cone=(x,y,z,ax,ay,az,ra,bx,by,bz,rb)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,t=cl(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz));return hypot(x-ax-dx*t,y-ay-dy*t,z-az-dz*t)-mix(ra,rb,t)};
const rbox=(x,y,z,cx,cy,cz,hx,hy,hz,r)=>{const a=abs(x-cx)-hx+r,b=abs(y-cy)-hy+r,c=abs(z-cz)-hz+r;return hypot(max(a,0),max(b,0),max(c,0))+min(max(a,b,c),0)-r};
const hash=(x,y,z)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z);let r=0;for(let i=0;i<8;i++)r+=hash(X+(i&1),Y+(i>>1&1),Z+(i>>2))*(i&1?u:1-u)*(i&2?v:1-v)*(i&4?w:1-w);return r*2-1};
const SHX=.215,SHY=1.45,AO=48*D,ca=C_(AO),sa=S_(AO);
const toArm=(x,y)=>{const dx=x-SHX,dy=y-SHY;return[SHX+dx*ca+dy*sa,SHY-dx*sa+dy*ca]};   // sculpt pose -> arm hanging down
/* --- skin --- */
function headF(x,y,z){
  let d=ell(x,y,z,0,1.757,-.014,.0765,.093,.098);
  d=smin(d,ell(x,y,z,0,1.682,.026,.056,.062,.066),.05);d=smin(d,ell(x,y,z,0,1.632,.062,.026,.019,.022),.035);         // jaw, chin
  d=smin(d,ell(x,y,z,.046,1.698,.05,.022,.017,.024),.03);d=smin(d,ell(x,y,z,.054,1.652,.012,.014,.026,.03),.03);       // cheekbone, jaw angle
  d=smin(d,cone(x,y,z,0,1.745,.083,.009,.044,1.744,.071,.008),.016);                                                 // brow
  d=smax(d,-ell(x,y,z,.031,1.722,.1,.018,.0125,.02),.014);                                                             // sockets
  d=smin(d,cone(x,y,z,.017,1.727,.0855,.0052,.045,1.725,.074,.0048),.007);d=smax(d,-ell(x,y,z,.0065,1.6815,.101,.0036,.0026,.006),.003);d=smin(d,cone(x,y,z,.02,1.684,.082,.007,.034,1.662,.066,.008),.016);d=smax(d,-cone(x,y,z,0,1.676,.107,.0024,0,1.667,.104,.0028),.006);d=smin(d,cone(x,y,z,.019,1.7135,.082,.003,.042,1.7145,.073,.003),.006);                                            // eyelid
  d=smin(d,cone(x,y,z,0,1.735,.083,.0075,0,1.692,.108,.0115),.013);d=smin(d,ell(x,y,z,.0115,1.686,.097,.0085,.007,.01),.008);
  d=smin(d,ell(x,y,z,0,1.6625,.0885,.025,.0055,.0085),.007);d=smin(d,ell(x,y,z,0,1.6515,.0865,.021,.0065,.0085),.007);d=smax(d,-ell(x,y,z,0,1.6572,.098,.027,.0016,.012),.003);
  let e=ell(x,y,z,.078,1.71,-.008,.0095,.027,.0165);e=smax(e,-ell(x,y,z,.0895,1.711,-.003,.008,.017,.0095),.006);d=smin(d,e,.008);
  return d}
const neckF=(x,y,z)=>smin(smin(cone(x,y,z,0,1.64,-.022,.053,0,1.46,-.03,.062),cone(x,y,z,.045,1.665,-.018,.014,.012,1.485,.03,.012),.02),cone(x,y,z,.03,1.56,-.045,.028,.15,1.475,-.035,.03),.05);
const skinHead=(x,y,z)=>smin(headF(x,y,z),neckF(x,y,z),.02);
function hair(x,y,z){const n=noise(x*90,y*34,z*60)*.0028+noise(x*30,y*18,z*22)*.004;let d=ell(x,y,z,0,1.764,-.02,.0825,.098,.103)-n;d=smin(d,ell(x,y,z,0,1.7,-.062,.063,.055,.045)-n,.03);
  const line=.052-ss(1.79,1.70,y)*.062+ss(1.775,1.83,y)*.045;return smax(smax(d,z-line-n*2,.01),1.655-y+n*3,.01)}
function armSkin(X,y,z){                                                    // X,y already in arm space
  let d=cone(X,y,z,.232,1.3,0,.045,.25,1.18,0,.041);d=smin(d,cone(X,y,z,.25,1.17,0,.042,.262,.95,0,.0255),.03);d=smin(d,ell(X,y,z,.245,1.1,-.004,.037,.075,.042),.03);
  d=smin(d,ell(X,y,z,.236,1.27,.018,.036,.07,.034),.03);d=smin(d,ell(X,y,z,.24,1.27,-.022,.034,.075,.03),.02);
  return smax(d,.925-y,.004)}
/* closed fist: palm, back of the hand, four fingers of three phalanges wrapped on the handle, thumb over them */
function hand(X,y,z){let d=cone(X,y,z,.2602,.99,0,.0268,.2645,.915,0,.0262);d=smin(d,ell(X,y,z,.2765,.866,-.001,.0185,.046,.038),.022);d=smin(d,ell(X,y,z,.266,.874,-.018,.019,.034,.021),.016);
  let f=1;for(let i=0;i<4;i++){const t=(i-1.4)/2,yy=.8955-.0197*i,k=1-.07*t*t-(i===3?.09:0),K=[.2815-.002*t*t,yy,.031-.004*t*t],A=[.2585,yy-.001,.0475-.003*t*t],B=[.2305,yy-.001,.034],C=[.2285,yy,.0085];
    let q=cone(X,y,z,...K,.0118*k,...A,.0108*k);q=smin(q,cone(X,y,z,...A,.0108*k,...B,.0099*k),.003);q=smin(q,cone(X,y,z,...B,.0099*k,...C,.0086*k),.003);q=smin(q,ell(X,y,z,.2835,yy,.031,.0098,.0088,.0105),.005);f=smin(f,q,.0032)}
  d=smin(d,f,.0075);let h=cone(X,y,z,.274,.905,-.022,.0145,.25,.917,-.0325,.0122);h=smin(h,cone(X,y,z,.25,.917,-.0325,.0122,.2265,.911,-.017,.0108),.004);h=smin(h,cone(X,y,z,.2265,.911,-.017,.0108,.2195,.905,.008,.0092),.004);
  return smax(smin(d,h,.006),y-.975,.003)}
/* --- clothes --- */
const trunk=(x,y,z)=>{let d=ell(x,y,z,0,1.32,-.004,.176,.2,.108);d=smin(d,ell(x,y,z,.075,1.36,.05,.09,.07,.058),.05);d=smin(d,ell(x,y,z,.085,1.38,-.055,.085,.1,.048),.05);d=smin(d,ell(x,y,z,0,1.12,0,.142,.15,.1),.1);d=smin(d,cone(x,y,z,.03,1.505,-.02,.055,.19,1.462,-.008,.05),.05);return d};
function shirt(x,y,z){const[X,Y]=toArm(x,y),ph=Math.atan2(z,x);
  let slv=cone(X,Y,z,.208,1.442,-.004,.066,.238,1.27,0,.068);slv=smin(slv,ell(X,Y,z,.218,1.42,-.004,.062,.075,.067),.03);slv+=.0035*S_(Y*62+z*40+noise(X*18,Y*18,z*18)*2.2)*ss(1.45,1.36,Y);
  slv=smax(slv,1.268-Y,.012);
  let t=trunk(x,y,z)-.013;const n=noise(x*9+4,y*9,z*9);
  t-=.0075*bell(y,1.115,.05)*(.35+S_(ph*11+n*3+y*14));t-=.012*bell(y,1.135,.035);                                                // blouses over the sash
  t-=.0045*S_((y*1.1-x*.9)*46+n*4)*ss(1.42,1.3,y)*ss(.02,.1,x);t-=.003*n;
  let d=smin(t,slv,.035);d=smax(d,1.045-y,.01);
  const nk=cone(x,y,z,0,1.6,-.012,.073,0,1.47,-.02,.07);return smax(d,-nk,.012)}
function trousers(x,y,z){const n=noise(x*8,y*8+9,z*8);let hip=ell(x,y,z,0,.965,-.006,.172,.125,.122);hip=smin(hip,ell(x,y,z,.075,.91,-.06,.085,.085,.07),.06);
  let l=cone(x,y,z,.088,.9,-.004,.104,.108,.5,.004,.072);l=smin(l,cone(x,y,z,.108,.5,.004,.071,.11,.13,-.004,.064),.03);l=smin(l,ell(x,y,z,.112,.36,-.032,.062,.12,.058),.05);
  const ph=Math.atan2(z,x-.11);l-=.0075*S_(y*70+S_(ph*2)*1.8+n*3)*bell(y,.5,.075)*(.55-.45*C_(ph-PI/2));l-=.009*S_(y*88+S_(ph+1)*2+n*3)*bell(y,.165,.05);l-=.0045*S_(ph*4+n*3+y*9)*bell(y,.7,.13);l-=.004*n;
  l=smax(l,.098-y+.012*S_(ph),.008);
  let d=smin(hip,l,.045);d-=.005*S_((y-.86)*60+x*50+n*2)*bell(y,.85,.05)*bell(x,.05,.07);return smax(d,y-1.075,.006)}
const tail=(x,y,z)=>{const u=cl((1.05-y)/.36),X=x-.178-.02*u,Z=z-.05-.012*S_(y*26)*u;const a=.35;const qx=X*C_(a)+Z*S_(a),qz=-X*S_(a)+Z*C_(a);return smax(hypot(max(abs(qx)-.0045,0),max(abs(qz-.004*S_(y*60))-.034-.012*u,0))-.0045-.0022*S_(qz*230),abs(y-.885)-.175,.006)};
function shoe(x,y,z){const X=x-.11;let d=smin(ell(X,y,z,0,.055,.115,.047,.043,.095),ell(X,y,z,0,.062,-.012,.041,.056,.068),.05);d=smin(d,cone(X,y,z,0,.09,.0,.042,0,.13,-.012,.041),.03);d=smin(d,ell(X,y,z,0,.07,.05,.036,.05,.06),.03);
  const sole=smax(smin(ell(X,.02,z,0,.02,.11,.054,.06,.108),ell(X,.02,z,0,.02,-.02,.046,.06,.072),.05),abs(y-.018)-.0175,.005);d=smax(d,.022-y,.004);for(let i=0;i<4;i++)d=smin(d,cone(X,y,z,-.02,.098-.011*i,.055+.022*i,.0035,.02,.098-.011*i,.055+.022*i,.0035),.003);return min(d,sole)}
/* --- protections, all fixed to the head --- */
const brimY=z=>1.778-.086*ss(.062,-.02,z)-.02*ss(-.03,-.1,z)+.018*bell(z,-.055,.02);
function helmet(x,y,z){let d=ell(x,y,z,0,1.772,-.014,.0995,.108,.12);d=smin(d,ell(x,y,z,.082,1.722,-.012,.019,.044,.04),.02);d=smax(d,brimY(z)-y,.007);
  for(const[a,b,w]of[[.032,.004,.0075],[.058,-.004,.007]])d=smax(d,-smax(ell(x,y,z,a,1.845-b*0-a*.35,-.01,w,.06,.072),-(hypot(x/.0995,(y-1.772)/.108,(z+.014)/.12)-.94)*.1,.004),.005);
  d=smax(d,-ell(x,y,z,.105,1.716,-.012,.012,.014,.013),.004);
  return smin(d,smax(ell(x,y,z,0,1.782,.088,.078,.0085,.044),-(z-.05),.01),.007)}
const gogY=x=>.0205-.009*bell(x,0,.014)-.004*ss(.05,.085,x);
const socks=(x,y,z)=>cone(x,y,z,.11,.24,-.008,.043,.11,.09,-.006,.038);

/* --- colour: albedo with baked occlusion --- */
const lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
const SKIN=lin('#c98d69'),LIP=lin('#a55c4c'),BEARD=lin('#7d5a47'),HAIR=lin('#231710'),WHITE=lin('#e9e6e0'),IRIS=lin('#2c1c12'),PANTS=lin('#ece6d8'),SHOE=lin('#f1eee6'),SOLE=lin('#8d8f94'),LACE=lin('#c9c5ba'),W=[1,1,1],mx3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function faceCol(x,y,z){const ax=abs(x);const c=SKIN;
  return mx3(c,[c[0]*1.12,c[1]*.82,c[2]*.78],.55*(bell(ax,.05,.018)*bell(y,1.692,.018)*ss(.02,.05,z)+bell(y,1.692,.012)*ss(.098,.112,z)))}
/* --- weights: rows of [bone, w] --- */
const trunkW=y=>{const a=ss(1.0,1.12,y),b=ss(1.17,1.34,y);return[['hips',1-a],['spine',a*(1-b)],['chest',a*b]]};
const legW=(x,y)=>{const s=x>0?'L':'R',t=ss(1.0,.84,y)*ss(-.0,.07,abs(x)+(.9-y)*.5),k=ss(.56,.44,y),f=ss(.15,.09,y);const m=.5+.5*ss(0,.035,abs(x)+max(0,.8-y)),o=x>0?'R':'L';return[['hips',1-t],['thigh'+s,t*(1-k)*m],['thigh'+o,t*(1-k)*(1-m)],['shin'+s,t*k*(1-f)],['foot'+s,t*k*f]]};
const armOf=(x,y)=>toArm(abs(x),y);
const shirtW=(x,y)=>{const s=x>0?'L':'R',ax=abs(x),u=(ax-SHX)*sa-(y-SHY)*ca,q=(ax-SHX)*ca+(y-SHY)*sa,a=ss(-.075,.075,u)*ss(-.13,-.06,q+u*.2);return[...trunkW(y).map(([b,w])=>[b,w*(1-a)]),['upperArm'+s,a]]};
const armW=(x,y)=>{const s=x>0?'L':'R',Y=armOf(x,y)[1],e=ss(1.225,1.115,Y),h=ss(.945,.9,Y);return[['upperArm'+s,1-e],['foreArm'+s,e*(1-h)],['hand'+s,e*h]]};
const headW=(x,y)=>{const a=ss(1.555,1.615,y),b=ss(1.47,1.53,y);return[['head',a],['neck',(1-a)*b],['chest',(1-a)*(1-b)]]};

const parts={},stats=[];let LOD='';
/* naive surface nets over a box; `arm` folds the arm back to the bind pose */
function solid(mat,f,box,h,wf,cf,{arm=false,ao=.05,relax=2}={}){
  const F=(x,y,z)=>f(abs(x),y,z),[x0,x1,y0,y1,z0,z1]=box,nx=Math.ceil((x1-x0)/h)+1,ny=Math.ceil((y1-y0)/h)+1,nz=Math.ceil((z1-z0)/h)+1,g=new Float32Array(nx*ny*nz),id=new Int32Array(nx*ny*nz).fill(-1),at=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[at(i,j,k)]=F(x0+i*h,y0+j*h,z0+k*h);
  const p=parts[mat+LOD]??={pos:[],nor:[],col:[],jo:[],we:[],ix:[]},base=p.pos.length/3;let n=0;
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let sx=0,sy=0,sz=0,c=0;const v=q=>g[at(i+(q&1),j+(q>>1&1),k+(q>>2))];
    for(let q=0;q<8;q++)for(const b of[1,2,4])if(!(q&b)){const a0=v(q),a1=v(q|b);if((a0<0)!==(a1<0)){const t=a0/(a0-a1);sx+=(q&1)+(b===1?t:0);sy+=(q>>1&1)+(b===2?t:0);sz+=(q>>2)+(b===4?t:0);c++}}
    if(!c)continue;let x=x0+(i+sx/c)*h,y=y0+(j+sy/c)*h,z=z0+(k+sz/c)*h;
    const e=.0022,grad=()=>{const a=F(x+e,y,z)-F(x-e,y,z),b=F(x,y+e,z)-F(x,y-e,z),c=F(x,y,z+e)-F(x,y,z-e),l=hypot(a,b,c)||1;return[a/l,b/l,c/l]};
    let N=grad();for(let r=0;r<2;r++){const d=F(x,y,z);if(abs(d)<h){x-=N[0]*d*.8;y-=N[1]*d*.8;z-=N[2]*d*.8}}N=grad();
    let oc=0;for(const s of[.25,.5,1]){const q=ao*s;oc+=max(0,q-F(x+N[0]*q,y+N[1]*q,z+N[2]*q))/q/3}const A=1-.75*cl(oc);
    const col=(cf?cf(x,y,z):W).map(v=>v*A),w=wf(x,y,z).filter(q=>q[1]>.004).sort((a,b)=>b[1]-a[1]).slice(0,4);while(w.length<4)w.push([w[0][0],0]);const sum=w.reduce((a,q)=>a+q[1],0);
    if(arm||mat==='Shirt'){const a=arm?1:w.filter(q=>q[0].startsWith('upperArm')).reduce((a,q)=>a+q[1],0)/sum;                        // rotate about the shoulder, back to the hanging arm
      if(a>0){const s=x>0?1:-1,t=AO*a,c=C_(t),q=S_(t),dx=x*s-SHX,dy=y-SHY;x=s*(SHX+dx*c+dy*q+(.23-SHX)*a);y=SHY-dx*q+dy*c;const nx=N[0]*s;N=[s*(nx*c+N[1]*q),-nx*q+N[1]*c,N[2]]}}
    p.pos.push(x,y,z);p.nor.push(...N);p.col.push(...col);(p.ex??=[]).push(mat==='Shirt'?w.filter(q=>q[0].startsWith('upperArm')).reduce((a,q)=>a+q[1],0)/sum:1);p.jo.push(...w.map(q=>idx[q[0]]));const wi=w.map(q=>Math.round(q[1]/sum*255));wi[0]+=255-wi.reduce((a,b)=>a+b);p.we.push(...wi);id[at(i,j,k)]=base+n++}
  const t0=p.ix.length;
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=g[at(i,j,k)]<0;
    const face=(b,o)=>{if((g[b]<0)===a)return;const q=o.map(([u,v,w])=>id[at(i-u,j-v,k-w)]);if(q.includes(-1))return;a?p.ix.push(q[0],q[1],q[2],q[0],q[2],q[3]):p.ix.push(q[0],q[2],q[1],q[0],q[3],q[2])};
    face(at(i+1,j,k),[[0,1,1],[0,0,1],[0,0,0],[0,1,0]]);face(at(i,j+1,k),[[1,0,1],[1,0,0],[0,0,0],[0,0,1]]);face(at(i,j,k+1),[[1,1,0],[0,1,0],[0,0,0],[1,0,0]])}
  /* even out the mesh: occlusion always, positions and normals where the shape has no fine features */
  const nb=Array.from({length:n},()=>new Set());for(let t=t0;t<p.ix.length;t+=3)for(let e=0;e<3;e++){const a=p.ix[t+e]-base,b=p.ix[t+(e+1)%3]-base;nb[a].add(b);nb[b].add(a)}
  const ease=(arr,w)=>{const c=arr.slice(base*3,(base+n)*3);for(let i=0;i<n;i++){const m=nb[i].size;if(m<3)continue;let x=0,y=0,z=0;for(const j of nb[i]){x+=c[j*3];y+=c[j*3+1];z+=c[j*3+2]}const o=(base+i)*3;arr[o]=mix(c[i*3],x/m,w);arr[o+1]=mix(c[i*3+1],y/m,w);arr[o+2]=mix(c[i*3+2],z/m,w)}};
  for(let r=0;r<4;r++)ease(p.col,.6);for(let r=0;r<relax;r++){ease(p.pos,.5);ease(p.nor,.5)}
  stats.push(mat+LOD+' '+(p.ix.length-t0)/3)}
/* smooth surfaces given by a formula: P(u,v) -> [point, normal]; u and v run from 0 to 1 */
function sheet(mat,nu,nv,P,wf,{closeU=true,closeV=true,col=W,shade=()=>1}={}){const p=parts[mat+LOD]??={pos:[],nor:[],col:[],jo:[],we:[],ix:[]},base=p.pos.length/3,q=LOD?1.8:1;nu=max(6,Math.round(nu/q));nv=max(4,Math.round(nv/q));const U=closeU?nu:nu+1,V=closeV?nv:nv+1;
  for(let i=0;i<U;i++)for(let j=0;j<V;j++){const[a,N]=P(i/nu,j/nv),l=hypot(...N)||1,A=shade(i/nu,j/nv),w=wf(...a).filter(q=>q[1]>.004).sort((a,b)=>b[1]-a[1]).slice(0,4);while(w.length<4)w.push([w[0][0],0]);const sum=w.reduce((a,q)=>a+q[1],0);
    p.pos.push(...a);p.nor.push(N[0]/l,N[1]/l,N[2]/l);p.col.push(...col.map(v=>v*A));(p.ex??=[]).push(mat==='Shirt'?w.filter(q=>q[0].startsWith('upperArm')).reduce((a,q)=>a+q[1],0)/sum:1);p.jo.push(...w.map(q=>idx[q[0]]));const wi=w.map(q=>Math.round(q[1]/sum*255));wi[0]+=255-wi.reduce((a,b)=>a+b);p.we.push(...wi)}
  const id=(i,j)=>base+(i%U)*V+j%V,g=(k,o)=>p.pos[k*3+o],t0=p.ix.length;let turn=0;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=id(i,j),b=id(i+1,j),c=id(i+1,j+1),d=id(i,j+1);p.ix.push(a,b,c,a,c,d);const e=[0,1,2].map(o=>g(b,o)-g(a,o)),f=[0,1,2].map(o=>g(d,o)-g(a,o));turn+=(e[1]*f[2]-e[2]*f[1])*p.nor[a*3]+(e[2]*f[0]-e[0]*f[2])*p.nor[a*3+1]+(e[0]*f[1]-e[1]*f[0])*p.nor[a*3+2]}
  if(turn<0)for(let t=t0;t<p.ix.length;t+=3){const v=p.ix[t+1];p.ix[t+1]=p.ix[t+2];p.ix[t+2]=v}
  stats.push(mat+LOD+' ~'+(p.ix.length-t0)/3)}
const sp=(v,e)=>Math.sign(v)*abs(v)**e;
/* flat band with rounded edges around an axis: C(angle) = [point, outward direction], hr thick, hv high */
const band=(mat,C,hr,hv,nu,nv,wf,o={})=>sheet(mat,nu,nv,(u,v)=>{const[c,d]=C(u*2*PI),f=v*2*PI,a=sp(C_(f),.6),b=sp(S_(f),.6),na=sp(a,2.33)/hr,nb=sp(b,2.33)/hv;return[[c[0]+d[0]*a*hr,c[1]+d[1]*a*hr+b*hv,c[2]+d[2]*a*hr],[d[0]*na,d[1]*na+nb,d[2]*na]]},wf,o);
/* round tube along a closed or open list of points, resampled at even spacing; R(point) = reference direction */
function tube(mat,pts,r,nu,nv,wf,closed,R){const L=[0],m=pts.length,at=i=>pts[closed?(i+m)%m:cl(i,0,m-1)];for(let i=1;i<=(closed?m:m-1);i++)L.push(L[i-1]+hypot(...at(i).map((v,o)=>v-at(i-1)[o])));const T=L[L.length-1];
  const P=s=>{s=closed?((s%T)+T)%T:cl(s,0,T);let a=0,b=L.length-1;while(b-a>1){const c=a+b>>1;L[c]<=s?a=c:b=c}const t=(s-L[a])/(L[b]-L[a]||1);return at(a).map((v,o)=>mix(v,at(b)[o],t))};
  sheet(mat,nu,nv,(u,v)=>{const c=P(u*T),e=T/nu*.8,a=P(u*T-e),b=P(u*T+e),t=b.map((q,o)=>q-a[o]),tl=hypot(...t),q=t.map(v=>v/tl);let n=R(c);const k=n[0]*q[0]+n[1]*q[1]+n[2]*q[2];n=n.map((v,o)=>v-q[o]*k);const l=hypot(...n);n=n.map(v=>v/l);const w=[q[1]*n[2]-q[2]*n[1],q[2]*n[0]-q[0]*n[2],q[0]*n[1]-q[1]*n[0]],x=C_(v*2*PI),y=S_(v*2*PI),N=n.map((v,o)=>v*x+w[o]*y);return[c.map((v,o)=>v+N[o]*r),N]},wf,{closeU:closed})}
const ray=(f,a=.02,b=.3)=>{for(let i=0;i<40;i++){const m=(a+b)/2;f(m)<0?a=m:b=m}return(a+b)/2};
const build=(q,sfx)=>{LOD=sfx;const H=()=>[['head',1]],foreW=x=>[['foreArm'+(x>0?'L':'R'),1]],SHI=.23-SHX;
solid('Skin',skinHead,[-.2,.2,1.46,1.87,-.14,.14],.0037*q,headW,faceCol,{ao:.03,relax:0});
solid('Hair',hair,[-.11,.11,1.63,1.88,-.14,.1],.0062*q,H,(x,y,z)=>mx3(HAIR,lin('#4a3222'),.5+.5*noise(x*120,y*20,z*80)),{ao:.02,relax:1});
const skinA=(x,y,z)=>{const Y=armOf(x,y)[1];return mx3(SKIN,[SKIN[0]*1.05,SKIN[1]*.86,SKIN[2]*.82],ss(.9,.84,Y)*.6)};
solid('Skin',(x,y,z)=>armSkin(...toArm(x,y),z),[-.66,.66,1.05,1.42,-.07,.07],.0078*q,armW,skinA,{arm:true,ao:.03});
for(const s of[1,-1])solid('Skin',(x,y,z)=>hand(...toArm(x,y),z),s>0?[.55,.77,1.0,1.21,-.06,.07]:[-.77,-.55,1.0,1.21,-.06,.07],.0034*min(q,2),armW,skinA,{arm:true,ao:.018,relax:0});
solid('Shoes',socks,[-.2,.2,.07,.26,-.07,.07],.012*q,legW,()=>lin('#f0ede6'));
solid('Shirt',shirt,[-.44,.44,1.03,1.57,-.18,.18],.0084*q,shirtW,null,{ao:.05,relax:3});
solid('Body',trousers,[-.23,.23,.07,1.09,-.17,.17],.0096*q,legW,()=>PANTS,{ao:.03,relax:3});
solid('Gerriko',(x,y,z)=>tail(x,y,z),[.02,.29,.69,1.08,-.04,.14],.0066*q,(x,y)=>{const t=ss(1,.78,y)*.7;return[['hips',1-t],['thighL',t]]},null,{ao:.02,relax:1});
solid('Shoes',shoe,[-.19,.19,-.01,.17,-.1,.25],.0062*q,(x,y,z)=>[['foot'+(x>0?'L':'R'),1]],(x,y,z)=>y<.036?SOLE:mx3(SHOE,LACE,ss(.075,.09,y)*ss(.03,.05,z)),{ao:.03,relax:1});
solid('Helmet',helmet,[-.12,.12,1.6,1.9,-.15,.15],.0044*q,H,null,{ao:.012,relax:2});
/* sash: four turns of cloth, slightly loose */
{const S=(t,v)=>{const w=v*2-1,y=1.052+w*.06-.010*S_(t*2+1),c=C_(t),s=S_(t),r=1/hypot(c/.176,s/.128),o=.0175*sqrt(max(0,1-abs(w)**5))-.004+.0026*S_(w*13+.5*S_(t*3))+.0022*S_(t*5+w*4)+.0012*S_(t*13-w*9);return[c*(r+o),y,s*(r+o)]};
 sheet('Gerriko',132,44,(u,v)=>{const t=u*2*PI,e=.002,vv=cl(v,e,1-e),a=S(t,vv),b=S(t+.01,vv),c=S(t,cl(vv+e,0,1)),A=b.map((q,i)=>q-a[i]),B=c.map((q,i)=>q-a[i]);let N=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];if(N[0]*a[0]+N[2]*a[2]<0)N=N.map(q=>-q);return[S(t,v),N]},(x,y)=>trunkW(y-.02),{closeV:false,shade:(u,v)=>.72+.28*sqrt(max(0,1-abs(v*2-1)**4))*(.88+.12*S_((v*2-1)*13+.5*S_(u*6*PI)+1.2))})}
/* ribbed collar, sleeve bands, wristbands, headband */
{const Y0=1.6,ax=y=>-.012-(1.6-y)*.0615,bodyF=(x,y,z)=>shirt(x,y,z),cache={},ring=t=>{const c=C_(t),s=S_(t);let a=1.42,b=1.585;for(let i=0;i<26;i++){const y=(a+b)/2,r=.079;(trunk(abs(c*r),y,ax(y)+s*r)-.013)<0?a=y:b=y}const y=(a+b)/2-.001;return[[c*.0745,y,ax(y)+s*.0745],[c*.94,.34,s*.94]]};
 band('Shirt',ring,.0042,.0085,96,14,(x,y)=>trunkW(y));}
for(const s of[1,-1]){band('Shirt',t=>[[s*(.2385+SHI+C_(t)*.0695),1.2705,S_(t)*.0695],[s*C_(t),0,S_(t)]],.0030,.0135,72,14,x=>[['upperArm'+(x>0?'L':'R'),1]]);
 band('Accent',t=>[[s*(.2608+SHI+C_(t)*.0318),.966,S_(t)*.0318],[s*C_(t),0,S_(t)]],.0052,.033,56,20,foreW)}
band('Accent',t=>{const c=S_(t),z=C_(t),y0=1.788,r=ray(r=>ell(c*r,y0-.12*(z*r-.018),z*r-.018,0,1.762,-.018,.087,.1065,.107));return[[c*r,y0-.12*(z*r-.018),z*r-.018],[c,.12,z]]},.0036,.0155,88,12,H);
/* helmet edging, chin strap, goggles */
{const out=(x,y,z)=>smin(ell(x,y,z,0,1.772,-.014,.0995,.108,.12),ell(abs(x),y,z,.082,1.722,-.012,.019,.044,.04),.02),pts=[];for(let i=0;i<400;i++){const t=i/400*2*PI,c=S_(t),z=C_(t),r=ray(r=>out(c*r,brimY(z*r-.014),z*r-.014));pts.push([c*r,brimY(z*r-.014)+.001,z*r-.014])}
 tube('Band',pts,.0040,150,9,H,true,c=>[c[0],0,c[2]+.014]);
 const st=new THREE.CatmullRomCurve3([[.086,1.712,.008],[.078,1.672,.014],[.064,1.638,.03],[.036,1.614,.054],[0,1.606,.066],[-.036,1.614,.054],[-.064,1.638,.03],[-.078,1.672,.014],[-.086,1.712,.008]].map(v=>new THREE.Vector3(...v))).getPoints(160).map(v=>{let q=[v.x,v.y,v.z];if(abs(v.x)<.083)for(let k=0;k<5;k++){const f=(x,y,z)=>skinHead(abs(x),y,z)-.0012,e=.001,d=f(...q),g=[f(q[0]+e,q[1],q[2])-f(q[0]-e,q[1],q[2]),f(q[0],q[1]+e,q[2])-f(q[0],q[1]-e,q[2]),f(q[0],q[1],q[2]+e)-f(q[0],q[1],q[2]-e)],l=hypot(...g)||1;q=q.map((v,i)=>v-g[i]/l*d*.7)}return q});
 for(let r=0;r<6;r++)for(let i=1;i<st.length-1;i++)st[i]=st[i].map((v,o)=>(st[i-1][o]+2*v+st[i+1][o])/4);
 tube('Strap',st,.0030,90,8,H,false,c=>[c[0],0,c[2]+.05]);
 const F=1.17,G=(f,o=0)=>{const x=S_(f),z=C_(f),r=1/hypot(x/(.0895+o),z/(.1055+o));return[x*r,z*r-.004]},loop=[];for(let i=0;i<1200;i++){const t=i/1200*2*PI,[x,z]=G(F*sp(C_(t),.75));loop.push([x,1.7215+gogY(abs(x))*sp(S_(t),.55),z])}
 tube('Frame',loop,.0027,190,10,H,true,c=>[c[0],0,c[2]+.004]);
 sheet('Frame',70,10,(u,v)=>{const f=F-.03+u*(2*PI-2*F+.06),[x,z]=G(f,.0012),a=sp(C_(v*2*PI),.6),b=sp(S_(v*2*PI),.6),n=[S_(f),C_(f)];return[[x+n[0]*a*.0016,1.7215+b*.0085,z+n[1]*a*.0016],[n[0]*sp(a,2.3)/.0016,sp(b,2.3)/.0085,n[1]*sp(a,2.3)/.0016]]},H,{closeU:false});
 sheet('Lens',48,12,(u,v)=>{const w=u*2-1,f=F*w*.99,[x,z]=G(f),k=sqrt(max(0,1-abs(w)**2.67))**.55;return[[x,1.7215+gogY(abs(x))*k*(v*2-1),z],[S_(f),0,C_(f)]]},H,{closeU:false,closeV:false});}
solid('Eyes',(x,y,z)=>ell(x,y,z,.0312,1.7215,.0725,.0145,.0135,.0145),[-.05,.05,1.705,1.738,.055,.09],.0022*q,H,()=>[1,1,1],{ao:.004,relax:0});
};
build(1,'');build(2.2,'_mid');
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
/* quantised attributes: positions are stored halved in 16 bits, and the inverse bind matrices scale them back */
const ibm=[];for(const n of names){const[,x,y,z]=J[n];ibm.push(2,0,0,0,0,2,0,0,0,0,2,0,-x,-y,-z,1);}
const skin=doc.createSkin('Skin').setSkeleton(nodes.hips).setInverseBindMatrices(acc(new Float32Array(ibm),'MAT4'));names.forEach(n=>skin.addJoint(nodes[n]));
let tris=0;const Q=(A,k,arr)=>Object.assign(new A(arr.length)).map((_,i)=>Math.round(arr[i]*k)),pad=(a,n,v=0)=>{const o=[];for(let i=0;i<a.length;i+=n)o.push(...a.slice(i,i+n),v);return o};
const ROUGH={Eyes:.06,Helmet:.22,Band:.35,Strap:.55,Frame:.3,Lens:.04,Shoes:.6,Skin:.52,Hair:.62,Body:.86,Shirt:.82,Gerriko:.7,Accent:.85};
/* walk each mesh neighbour by neighbour, so that successive vertices are close and compress well */
const walk=p=>{const n=p.pos.length/3,nb=Array.from({length:n},()=>[]),to=new Int32Array(n).fill(-1),from=[];for(let t=0;t<p.ix.length;t+=3)for(let e=0;e<3;e++)nb[p.ix[t+e]].push(p.ix[t+(e+1)%3]);
  for(let s=0;s<n;s++){if(to[s]>=0||!nb[s].length)continue;to[s]=from.length;from.push(s);for(let h=from.length-1;h<from.length;h++)for(const j of nb[from[h]])if(to[j]<0){to[j]=from.length;from.push(j)}}
  const re=(a,k)=>{const o=new Array(from.length*k);from.forEach((v,i)=>{for(let q=0;q<k;q++)o[i*k+q]=a[v*k+q]});return o};for(const[k,w]of[['pos',3],['nor',3],['col',3],['ex',1],['jo',4],['we',4]])p[k]=re(p[k],w);
  const T=[];for(let t=0;t<p.ix.length;t+=3){const a=[0,1,2].map(e=>to[p.ix[t+e]]),k=a.indexOf(min(...a));T.push([a[k],a[(k+1)%3],a[(k+2)%3]])}T.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);p.ix=T.flat()};
for(const m in parts){const p=parts[m];walk(p);tris+=p.ix.length/3;
  const mat=doc.createMaterial(m).setRoughnessFactor(ROUGH[m.replace(/_.*/,'')]).setMetallicFactor(0);
  const prim=doc.createPrimitive().setMaterial(mat).setIndices(acc(new Uint16Array(p.ix),'SCALAR'))
   .setAttribute('POSITION',acc(Q(Int16Array,16383.5,p.pos),'VEC3').setNormalized(true)).setAttribute('NORMAL',acc(Q(Int16Array,2047,p.nor).map(v=>v*16),'VEC3').setNormalized(true))
   .setAttribute('COLOR_0',acc(Q(Uint8Array,255,pad(p.col.map(v=>Math.sqrt(v)),3,1).map((v,i)=>i%4===3?p.ex[i>>2]:v)),'VEC4').setNormalized(true))
   .setAttribute('JOINTS_0',acc(new Uint8Array(p.jo),'VEC4')).setAttribute('WEIGHTS_0',acc(new Uint8Array(p.we),'VEC4').setNormalized(true));
  if(p.pos.length/3>65535)throw Error(m+' has too many vertices');
  rig.addChild(doc.createNode(m).setMesh(doc.createMesh(m).addPrimitive(prim)).setSkin(skin));}
const e=new THREE.Euler(),q=new THREE.Quaternion();
for(const c in clips){const{keys}=clips[c];const an=doc.createAnimation(c);const T=acc(new Float32Array(keys.map(k=>k[0])),'SCALAR');
  const add=(node,path,arr,type)=>{const s=doc.createAnimationSampler().setInput(T).setOutput(acc(new Float32Array(arr),type)).setInterpolation('LINEAR');an.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s));};
  for(const b of Object.keys(keys[0][1])){if(b==='hipsY'){add(nodes.hips,'translation',keys.flatMap(k=>[0,.96+k[1].hipsY,0]),'VEC3');continue;}
    add(nodes[b],'rotation',keys.flatMap(k=>{const v=k[1][b]||[0,0,0];q.setFromEuler(e.set(v[0]*D,v[1]*D,v[2]*D));return[q.x,q.y,q.z,q.w]}),'VEC4');}}
const glb=await new NodeIO().setVertexLayout('separate').writeBinary(doc);fs.writeFileSync('out/pilotari.glb',glb);
/* reversible filter before deflate: differences between neighbours, low and high bytes apart (undone in main.js) */
{const b=Buffer.from(glb),jl=b.readUInt32LE(12),J_=JSON.parse(b.subarray(20,20+jl)),o0=28+jl;for(const a of J_.accessors){const big=a.componentType===5122||a.componentType===5123;if(!big&&a.componentType!==5121)continue;const v=J_.bufferViews[a.bufferView];const k=a.type==='SCALAR'?3:4,n=a.count*(a.type==='SCALAR'?1:4);if((v.byteStride||n/a.count*(big?2:1))!==n/a.count*(big?2:1))throw Error('stride');
  const o=o0+(v.byteOffset||0)+(a.byteOffset||0),src=Buffer.from(b.subarray(o,o+n*(big?2:1)));
  for(let i=0;i<n;i++){const g=q=>q<0?0:big?src.readUInt16LE(q*2):src[q];let d=g(i)-g(i-k);const c=(i%k)*(n/k)+(i/k|0);if(big){d=(d<<16>>16);d=(d<<1^d>>15)&65535;b[o+c]=d&255;b[o+n+c]=d>>8}else{d=d<<24>>24;b[o+c]=(d<<1^d>>7)&255}}}
 fs.writeFileSync('out/pilotari.glb.z',zlib.deflateSync(b,{level:9}))}console.log(stats.join(', '));console.log('glb',glb.length,'tris',tris,'clips',Object.keys(clips).length);

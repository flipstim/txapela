/* ============================================================
   2. COURTS: textures painted on canvases, geometry merged per
   material, spot lights + fixtures. Everything is built in code.
   ============================================================ */
/* planar reflection shared by the polished floors and the puddles */
const MIRROR={tR:{value:null},mR:{value:new THREE.Matrix4()},on:{value:1}};
function polish(mat,k,wet,edge=99,dim=1){mat.onBeforeCompile=q=>{Object.assign(q.uniforms,{tR:MIRROR.tR,mR:MIRROR.mR,onR:MIRROR.on});
    q.vertexShader=q.vertexShader.replace('void main() {','uniform mat4 mR;varying vec4 vRf;varying float vRx;void main() {').replace('#include <project_vertex>','#include <project_vertex>\nvec4 rw=modelMatrix*vec4(transformed,1.);vRf=mR*rw;vRx=rw.x;');
    q.fragmentShader=q.fragmentShader.replace('void main() {','uniform sampler2D tR;uniform float onR;varying vec4 vRf;varying float vRx;void main() {').replace('#include <opaque_fragment>',`vec2 ru=vRf.xy/vRf.w*.5+.5;vec3 rc=vec3(0.);for(int i=-3;i<4;i++)rc+=texture2D(tR,ru+vec2(float(i)*.0006,float(i)*.0042)).rgb;
      float rk=${k.toFixed(3)}*onR*(vRx>${edge.toFixed(2)}?.35:1.);${wet?'rk*=1.-smoothstep(.12,.5,roughnessFactor);':''}outgoingLight*=vRx>${edge.toFixed(2)}?1.:${dim.toFixed(2)};outgoingLight+=min(rc/7.,vec3(1.1))*rk;\n#include <opaque_fragment>`)};
  mat.customProgramCacheKey=()=>'polish'+k+wet+edge+dim;return mat}
const T=THREE,rr=(a,b)=>a+(b-a)*Math.random(),pick=a=>a[Math.random()*a.length|0];
function canvasTex(w,h,paint,{srgb=true,rep}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});paint(x,w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.LinearSRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping}return t;
}
const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`};
function blotch(x,w,h,cols,n,r0,r1,a){for(let i=0;i<n;i++){const X=rr(0,w),Y=rr(0,h),r=rr(r0,r1),g=x.createRadialGradient(X,Y,0,X,Y,r),c=pick(cols);g.addColorStop(0,rgba(c,a));g.addColorStop(1,rgba(c,0));x.fillStyle=g;x.fillRect(X-r,Y-r,r*2,r*2)}}
function blotchIn(x,x0,w,h,cols){x.save();x.beginPath();x.rect(x0,0,w-x0,h);x.clip();blotch(x,w,h,cols,120,20,90,.3);x.restore()}
function speck(x,w,h,k){const d=x.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){const n=(Math.random()-.5)*k;p[i]+=n;p[i+1]+=n;p[i+2]+=n}x.putImageData(d,0,0)}
function cracks(x,w,h,n,col,len=60){x.strokeStyle=col;for(let i=0;i<n;i++){let X=rr(0,w),Y=rr(0,h),a=rr(0,6.3);x.lineWidth=rr(.6,1.8);x.beginPath();x.moveTo(X,Y);for(let k=0;k<len/6;k++){a+=rr(-.7,.7);X+=Math.cos(a)*7;Y+=Math.sin(a)*7;x.lineTo(X,Y)}x.stroke()}}
function streaks(x,w,h,n,col,a){for(let i=0;i<n;i++){const X=rr(0,w),l=rr(.15,.7)*h,W0=rr(3,20),g=x.createLinearGradient(0,0,0,l);g.addColorStop(0,rgba(col,a));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(X,0,W0,l)}}
function plaster(x,w,h,o){
  x.fillStyle=o.base;x.fillRect(0,0,w,h);blotch(x,w,h,o.tones,90,w*.03,w*.16,.16);
  if(o.stone){x.strokeStyle=rgba(o.joint,.35);x.lineWidth=2;const s=o.stone;for(let r=0,Y=0;Y<h;r++){const H0=s*rr(.8,1.15);let X=-rr(0,s);while(X<w){const w0=s*rr(1.1,2.3);if(Math.random()<.7){x.fillStyle=rgba(pick(o.tones),.35);x.fillRect(X+2,Y+2,w0-4,H0-4)}x.strokeRect(X,Y,w0,H0);X+=w0}Y+=H0}}
  streaks(x,w,h,o.wear*26,o.dirt,.13);const g=x.createLinearGradient(0,h*.62,0,h);g.addColorStop(0,rgba(o.dirt,0));g.addColorStop(1,rgba(o.dirt,.42));x.fillStyle=g;x.fillRect(0,h*.62,w,h*.38);
  for(let i=0;i<o.wear*10;i++){x.fillStyle=rgba(pick(o.patch),.28);x.beginPath();let X=rr(0,w),Y=rr(0,h),r=rr(8,46);for(let a=0;a<6.28;a+=.5)x.lineTo(X+Math.cos(a)*r*rr(.6,1.2),Y+Math.sin(a)*r*rr(.5,1));x.fill()}
  cracks(x,w,h,o.wear*8,rgba(o.dirt,.5),130);
  for(let i=0;i<(o.marks||0);i++){const X=w*(.5+(Math.random()+Math.random()-1)*.5),Y=h*rr(.28,.92);x.fillStyle=rgba(Math.random()<.5?'#2b2622':'#fff8e8',rr(.05,.17));x.beginPath();x.arc(X,Y,rr(2,5),0,7);x.fill()}
}
const PAL={
  village:{base:'#cdbfa6',tones:['#e4d7bd','#b7a88e','#a99e8d','#d8c2a0'],dirt:'#4e463d',patch:['#a7a093','#e6dcc6','#8f8678'],joint:'#6d6254',wear:1.2,marks:260,floor:'#77716a',ftones:['#8b8479','#5f5b57','#6a655f','#82796b'],line:'#e9e2d0',red:'#a8402f'},
  mouille:{base:'#a9a79f',tones:['#c3c0b5','#8b8b88','#7d8286','#b5aea0'],dirt:'#343a40',patch:['#7f8286','#c9c5b8','#666b70'],joint:'#565b60',wear:2,marks:200,floor:'#5d6064',ftones:['#6d7074','#484c52','#53575c','#74736f'],line:'#dcd8ca',red:'#9a3c30'},
  /* mur à gauche: painted hall, one colour from wall to frontis, lighter band above the line */
  gauche:{base:'#1e3678',tones:['#24408a','#1a2f69','#203a80','#294692'],dirt:'#101b3c',patch:['#1b306c','#27438c'],joint:'#14234e',wear:.25,marks:150,floor:'#4c5054',ftones:['#575b5f','#43474b','#494d51','#5e6266'],line:'#f3f2ea',red:'#f3f2ea',band:'#2f6fc4',contra:['#7d776e','#88827a','#706a62'],truss:'#64332a',chapa:'cadre',title:['TXAPELA','2026']},
  gauche2:{base:'#1a5a46',tones:['#206a53','#164e3d','#1c604b','#28745c'],dirt:'#0d2d23',patch:['#184f3e','#247059'],joint:'#123c2f',wear:.25,marks:150,floor:'#4a4e4c','ftones':['#555957','#414543','#474b49','#5c605e'],line:'#f3f2ea',red:'#f3f2ea',band:'#3a9a74',contra:['#797362','#857e6e','#6c6656'],truss:'#4a4f55',chapa:'cadre',title:['TXAPELA','FINALA']},
  /* jai alai: black wall and floor, frontis in dark stone blocks, red canvas around it, honey-coloured wood outside the line */
  jaialai:{base:'#23272a',tones:['#2b3033','#1d2123','#282d30','#31373a'],dirt:'#0f1112',patch:['#1f2325','#2e3437'],joint:'#15181a',wear:.4,marks:420,floor:'#121416',ftones:['#181b1d','#0d0f10','#121416','#1d2022'],line:'#f6f3ea',red:'#d23a2b',band:'#b5251d',contra:['#8d5424','#7e491d','#99602c'],planks:1,truss:'#9aa1a4',chapa:'toile',block:{base:'#3c4442',tones:['#4a5350','#323a38','#414a47','#56605c'],joint:'#1b201f'},title:['TXAPELA','JAI ALAI'],banner:['CESTA PUNTA','TXAPELA','EUSKAL PILOTA','JAI ALAI']},
  jaialai2:{base:'#1e2b28',tones:['#263531','#182421','#22302c','#2c3d38'],dirt:'#0c1311',patch:['#1b2724','#283833'],joint:'#121b19',wear:.3,marks:380,floor:'#101514',ftones:['#161c1b','#0b0f0e','#111615','#1b2221'],line:'#f6f3ea',red:'#e0a23a',band:'#b07a1f',contra:['#844c20','#77431a','#915828'],planks:1,truss:'#8d9496',chapa:'toile',block:{base:'#364540',tones:['#43544e','#2c3a35','#3a4a45','#50625b'],joint:'#18211e'},title:['TXAPELA','FINALA'],banner:['FINALA','TXAPELDUN','CESTA PUNTA','JAI ALAI']},
  /* trinquets: an old village one in lime plaster and timber, and a modern blue one */
  ancien:{base:'#cdbd9d',tones:['#e0d1b1','#b7a481','#c0aa86','#d8c6a2'],dirt:'#51402e',patch:['#a8967a','#e6dabd','#94836a'],joint:'#6b563d',wear:1.2,marks:340,floor:'#6e675d',ftones:['#7b7469','#5d574e','#665f56','#847c70'],line:'#f1e9d6',red:'#a5412d',band:'#8f7a58',truss:'#5b4330',chapa:'tole',roof:'#7c4a33',muret:'#b9a886',net:'#e9dcc0'},
  finale:{base:'#173f5a',tones:['#1d4b6a','#12344b','#194460','#235674'],dirt:'#0b2130',patch:['#153a53','#205070'],joint:'#0f2c40',wear:.25,marks:220,floor:'#3b3e42',ftones:['#45484c','#323539','#383b3f','#4c4f53'],line:'#f4f3ec',red:'#f4f3ec',band:'#14789c',truss:'#5d6468',chapa:'tole',roof:'#1f5f80',muret:'#1a4a67',net:'#d9e2e6',roofText:'TXAPELA   -   EUSKAL PILOTA   -   TXAPELA'},
};
function buildCourt(c){
  const P=PAL[c.id],tri=c.spec==='trinquet',ind=!!c.hall,gala=['finale','gauche2','jaialai2'].includes(c.id),grp=new T.Group(),FW=HW+3.3,Lf=L+(c.wb?0:3.3),Rf=c.wr?HW:FW,Lx=c.wl?-HW:-FW,ox=-HW-Lx;
  const own=[];const std=(o)=>{const m=new T.MeshStandardMaterial({roughness:.92,metalness:0,...o});own.push(m);return m};
  const wallT=canvasTex(1024,1024,(x,w,h)=>{plaster(x,w,h,P);speck(x,w,h,20)},{rep:1});
  const M={
    wall:std({map:wallT}),
    stone:std({map:canvasTex(512,512,(x,w,h)=>{plaster(x,w,h,{...P,base:tri?P.base:'#8f877b',stone:64,wear:1,marks:0});speck(x,w,h,26)},{rep:1})}),
    wood:std({map:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#5b4330';x.fillRect(0,0,w,h);for(let i=0;i<8;i++){x.fillStyle=rgba(pick(['#6d5139','#4a3626','#7a5c40']),.8);x.fillRect(0,i*32+1,w,30);x.strokeStyle='#2a1d13';x.strokeRect(-2,i*32,w+4,32)}for(let i=0;i<120;i++){x.strokeStyle=rgba('#2a1d13',.25);x.beginPath();const y=rr(0,h);x.moveTo(rr(0,w),y);x.lineTo(rr(0,w),y+rr(-2,2));x.stroke()}speck(x,w,h,18)},{rep:1}),roughness:.8}),
    truss:std({color:P.truss||'#5b4330',roughness:.7}),band:std({color:P.band||'#555'}),muret:std({color:P.muret||'#777'}),ledge:std({color:P.roof||'#666',roughness:.75}),paint:std({color:P.line,roughness:.7}),concrete:std({color:'#77736c'}),cut:std({color:'#2b2a2e'}),metal:std({color:'#9a8f82',metalness:.75,roughness:.42}),iron:std({color:'#34363c',metalness:.5,roughness:.6}),red:std({color:P.red}),line:std({color:P.line,roughness:.8}),
    roof:std({color:'#5e3a2e'}),white:std({color:'#8d8a86'}),dark:std({color:'#22242b'}),leaf:std({color:'#2c3a33'}),win:new T.MeshBasicMaterial({color:new T.Color('#ffb765').multiplyScalar(1.6)}),lamp:new T.MeshBasicMaterial({color:new T.Color('#ffe2b0').multiplyScalar(5)}),
  };own.push(M.win,M.lamp);
  const bins={};
  const add=(m,g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=5)=>{                       // world-space UVs, `s` metres per tile
    g=g.index?g.toNonIndexed():g;const e=new T.Euler(rx,ry,rz),q=new T.Quaternion().setFromEuler(e);g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(1,1,1)));
    const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),d=Math.abs(n.getZ(i));let u,v;if(b>=a&&b>=d){u=p.getX(i);v=p.getZ(i)}else if(a>=d){u=p.getZ(i);v=p.getY(i)}else{u=p.getX(i);v=p.getY(i)}uv[i*2]=u/s;uv[i*2+1]=v/s}
    g.setAttribute('uv',new T.BufferAttribute(uv,2));(bins[m]??=[]).push(g)};
  const box=(m,w,h,d,x,y,z,rx,ry,rz,s)=>add(m,new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz,s),cyl=(m,r0,r1,h,x,y,z,rx,ry,rz,n=10)=>add(m,new T.CylinderGeometry(r0,r1,h,n),x,y,z,rx,ry,rz);
  const big=(geo,mat)=>{const m=new T.Mesh(geo,mat);m.receiveShadow=true;m.castShadow=true;grp.add(m);return m};

  /* floor: painted with the falta / pasa lines */
  const fw=Rf-Lx,fz=Lf,pxm=48;
  let pud=null;                                                            // irregular puddles, shared by colour and roughness maps
  if(c.wet){pud=document.createElement('canvas');pud.width=512;pud.height=Math.round(512*fz/fw);const x=pud.getContext('2d'),u=512/fw;x.fillStyle='#161b24';for(let i=0;i<17;i++){let X=rr(0,fw),Y=rr(0,fz),a=rr(0,6.3);const R0=rr(.4,1.15);for(let k=0;k<7;k++){a+=rr(-.8,.8);X+=Math.cos(a)*R0*.55;Y+=Math.sin(a)*R0*.55;x.beginPath();x.ellipse(X*u,Y*u,R0*rr(.5,1.15)*u,R0*rr(.35,.8)*u,rr(0,3),0,7);x.fill()}}}
  const ftex=canvasTex(Math.round(fw*pxm),Math.round(fz*pxm),(x,w,h)=>{
    x.fillStyle=P.floor;x.fillRect(0,0,w,h);
    if(P.wood){const pw=.34*pxm;for(let X=0,i=0;X<w;X+=pw,i++){let Y=-rr(0,3)*pxm;while(Y<h){const l=rr(2.4,4.6)*pxm;x.fillStyle=rgba(pick(P.ftones),.6);x.fillRect(X+1,Y+1,pw-1.5,l-1.5);x.strokeStyle=rgba('#3a2918',.6);x.lineWidth=1.2;x.strokeRect(X,Y,pw,l);Y+=l}}blotch(x,w,h,['#5a4028','#b8946a'],40,30,120,.14)}
    else{blotch(x,w,h,P.ftones,150,20,150,.22);cracks(x,w,h,ind?(c.id==='ancien'?16:0):26,'rgba(30,30,32,.4)',200);x.strokeStyle=ind?'rgba(20,20,22,.22)':'rgba(30,30,32,.4)';x.lineWidth=2;for(let Y=3.5;Y<fz;Y+=3.5){x.beginPath();x.moveTo(0,Y*pxm);x.lineTo(w,Y*pxm);x.stroke()}x.beginPath();x.moveTo((HW+ox)*pxm,0);x.lineTo((HW+ox)*pxm,h);x.stroke();
      if(ind&&!c.wr){const X0=(W+ox)*pxm;x.fillStyle=P.contra[0];x.fillRect(X0,0,w-X0,h); // contracancha: boards or pale concrete
        if(P.planks)for(let X=X0;X<w;X+=8)for(let Y=-rr(0,90);Y<h;){const l=rr(70,150);x.fillStyle=rgba(pick(P.contra),.8);x.fillRect(X+.5,Y+.5,7.2,l-1);x.fillStyle='rgba(50,25,8,.35)';x.fillRect(X+7.4,Y,.8,l);Y+=l}
        else blotchIn(x,X0,w,h,P.contra)}
      if(!ind){for(let i=0;i<30;i++){x.fillStyle=rgba(pick(['#4b4a48','#9a9488']),.35);x.fillRect(rr(0,w),rr(0,h),rr(20,90),rr(20,90))}}}
    for(let i=0;i<70;i++){x.strokeStyle='rgba(25,22,20,.13)';x.lineWidth=rr(2,5);x.beginPath();const X=rr(0,w),Y=rr(0,h);x.arc(X,Y,rr(10,50),rr(0,6),rr(0,6)+.7);x.stroke()}
    const ln=(col,X,Y,W0,H0)=>{x.fillStyle=col;x.globalAlpha=.86;x.fillRect((X+ox)*pxm,Y*pxm,W0*pxm,H0*pxm);x.globalAlpha=1};
    if(ind){                                                               // halls: white lines only, a wide one along the contracancha
      ln(P.line,0,FALTA-.05,W,.1);ln(P.line,0,PASA-.05,W,.1);
      if(c.cuadro){for(let i=1;i*c.cuadro<.99;i++)if(i!==4&&i!==7)ln(P.line,0,L*c.cuadro*i-.03,i%3===1&&c.spec==='jaialai'?W:.9,.06);ln(P.line,W-.16,0,.2,L)}
      if(tri){ln(P.line,c.gal.w,L*.5-.04,W-c.gal.w,.08);ln(P.line,c.gal.w+(W-c.gal.w)/2-.04,L*.5,.08,L*.5)}}
    else{ln(P.line,0,FALTA-.05,W,.1);ln(P.red,0,PASA-.05,W,.1);ln(P.red,W-.06,0,.12,L);ln(P.red,-.06,0,.12,L);ln(P.red,0,L-.06,W,.12);ln(P.line,0,L*.5-.03,.6,.06)}
    if(pud){x.globalAlpha=.55;x.drawImage(pud,0,0,w,h);x.globalAlpha=1}
    if(c.wl){const g=x.createLinearGradient(0,0,2.2*pxm,0);g.addColorStop(0,'rgba(20,18,18,.34)');g.addColorStop(1,'rgba(20,18,18,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}
    if(Math.max(w,h)<2000)speck(x,w,h,22)});
  let rough=null;
  if(c.wet)rough=canvasTex(512,768,(x,w,h)=>{x.fillStyle='rgb(0,165,0)';x.fillRect(0,0,w,h);for(let i=0;i<200;i++){x.fillStyle=`rgba(0,${rr(130,230)|0},0,.2)`;x.beginPath();x.arc(rr(0,w),rr(0,h),rr(5,40),0,7);x.fill()}x.drawImage(pud,0,0,w,h);x.globalCompositeOperation='source-atop'},{srgb:false});
  const fg=new T.PlaneGeometry(fw,fz);fg.rotateX(-Math.PI/2);fg.translate(Lx+fw/2,0,fz/2);
  const shine=c.wet?.55:{jaialai:.5,gauche:.24}[c.spec]||(c.id==='finale'?.16:0),fm=std({map:ftex,roughnessMap:rough,roughness:c.wet?1:c.spec==='jaialai'?.72:ind&&shine?.62:.95});if(shine)polish(fm,shine,!!c.wet,c.wr||c.wet?99:HW,c.spec==='jaialai'?.5:1);
  big(fg,fm).layers.set(1);                                                // layer 1 is skipped by the mirror camera

  /* frontis */
  const TOP=c.top,x0=c.wl?-HW-.6:-HW,fr=new T.Shape();fr.moveTo(x0,0);fr.lineTo(HW+(tri?.5:0),0);fr.lineTo(HW+(tri?.5:0),TOP);
  if(c.ped){for(let i=0;i<=20;i++){const X=2.6-5.2*i/20;fr.lineTo(X,TOP+c.ped*Math.max(0,1-(X/2.6)**2))}}fr.lineTo(x0,TOP);fr.closePath();
  if(c.xilo){const X=c.xilo,h=new T.Path();h.moveTo(X.x0,X.y0);h.lineTo(X.x1,X.y0);h.lineTo(X.x1,X.y1);h.lineTo(X.x0,X.y1);h.closePath();fr.holes.push(h)}
  const hallFrontis=(x,X,Y)=>{const lw=12;x.fillStyle=P.line;x.globalAlpha=.92;x.fillRect(X(-HW),Y(TOP)-2,X(HW)-X(-HW),lw);if(!c.wr)x.fillRect(X(HW)-lw,Y(TOP),lw,Y(0)-Y(TOP));   // white frame around the playing area
    if(tri){for(const v of[-1.8,1.6])x.fillRect(X(v)-2,Y(3),4,Y(c.chapa)-Y(3));const q=c.xilo;x.lineWidth=9;x.strokeStyle=P.line;x.strokeRect(X(q.x0)-6,Y(q.y1)-6,X(q.x1)-X(q.x0)+12,Y(q.y0)-Y(q.y1)+12)}x.globalAlpha=1};
  const eg=new T.ExtrudeGeometry(fr,{depth:.8,bevelEnabled:false});eg.translate(0,0,-.8);
  {const p=eg.attributes.position,uv=eg.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+HW+.6)/(W+1.2),p.getY(i)/(TOP+1))}
  const ftx=canvasTex(1024,720,(x,w,h)=>{plaster(x,w,h,P.block?{...P,...P.block,stone:36,dirt:'#161a19'}:P);const X=v=>(v+HW+.6)/(W+1.2)*w,Y=v=>h-v/(TOP+1)*h;
    if(ind){hallFrontis(x,X,Y);speck(x,w,h,14);return}
    x.globalAlpha=.75;x.fillStyle=P.red;x.fillRect(0,Y(TOP-.3),w,5);x.fillStyle=P.line;for(const v of[-2.75,0,2.75])x.fillRect(X(v)-2,Y(3.2),4,Y(c.chapa)-Y(3.2));x.fillRect(X(-HW),Y(3.2),W/(W+1.2)*w,3);
    x.fillStyle=P.red;x.fillRect(X(-HW),Y(c.chapa+.12),w,7);
    if(c.xilo){const q=c.xilo;x.strokeStyle=P.red;x.lineWidth=11;x.strokeRect(X(q.x0)-7,Y(q.y1)-7,X(q.x1)-X(q.x0)+14,Y(q.y0)-Y(q.y1)+14)}
    // carved lauburu
    x.globalAlpha=.5;x.translate(X(0),Y(c.ped?TOP-.35:TOP-1.25));const s=30;x.fillStyle=rgba(P.dirt,.85);for(let k=0;k<4;k++){x.save();x.rotate(k*Math.PI/2);x.beginPath();x.moveTo(0,0);x.arc(0,-s/2,s/2,Math.PI/2,-Math.PI/2,true);x.arc(0,-s*.75,s/4,-Math.PI/2,Math.PI/2);x.arc(0,-s*.25,s/4,-Math.PI/2,Math.PI/2,true);x.fill();x.restore()}
    x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;speck(x,w,h,18)});
  big(eg,std({map:ftx}));
  if(P.chapa==='cadre'){                                                   // open white frame over a coloured skirting
    box('band',W,.42,.05,0,.21,.025);box('dark',W,c.chapa-.42,.03,0,(c.chapa+.42)/2,.015);for(const y of[.45,c.chapa-.04])box('paint',W,.08,.1,0,y,.05);for(let i=0;i<=11;i++)box('paint',.07,c.chapa-.42,.1,-HW+.04+i*(W-.08)/11,(c.chapa+.42)/2,.05)}
  else if(P.chapa==='toile'){box('band',W,c.chapa-.08,.05,0,(c.chapa-.08)/2,.025);box('paint',W,.09,.09,0,c.chapa-.04,.045)}
  else{box('metal',W,c.chapa,.05,0,c.chapa/2,.025);for(let i=0;i<12;i++)box('iron',.035,c.chapa,.065,-HW+.45+i*(W-.9)/11,c.chapa/2,.03);box('red',W,.07,.09,0,c.chapa,.045)}
  if(c.xilo){const X=c.xilo,cx=(X.x0+X.x1)/2,cy=(X.y0+X.y1)/2;box('dark',1.3,1.3,.05,cx,cy,-.79);}
  if(c.ped){box('stone',W+.3,.22,1,0,TOP+.02,-.4);for(let i=0;i<12;i++){const a=-2.5+5*i/11,sl=-2*c.ped*a/(2.6*2.6);box('stone',.5,.18,1,a,TOP+c.ped*(1-(a/2.6)**2)+.06,-.4,0,0,Math.atan(sl))}cyl('stone',.18,.24,.5,0,TOP+c.ped+.3,-.4);add('stone',new T.SphereGeometry(.26,10,8),0,TOP+c.ped+.72,-.4)}

  /* left wall */
  const HL=c.left||c.top;
  if(c.wl){
    const lg=new T.BoxGeometry(.6,HL,L);lg.translate(-HW-.3,HL/2,L/2);
    {const p=lg.attributes.position,uv=lg.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getZ(i)/L,p.getY(i)/HL)}
    const ltx=canvasTex(2048,768,(x,w,h)=>{plaster(x,w,h,{...P,marks:P.marks*.5});const X=z=>z/L*w,Y=y=>h-y/HL*h,mx=w/L,my=h/HL;
      /* text on this wall is drawn mirrored: it is read from the court side. `size` is the letter height in metres */
      const txt=(t,z,y,size,col,st='bold')=>{x.save();x.translate(X(z),Y(y));x.scale(-mx/my,1);x.font=`${st} ${size*my*1.38}px "Arial Narrow",Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillStyle=col;x.fillText(t,0,0);x.restore()};
      const bar=(z,y0,y1,wd,col)=>{x.fillStyle=col;x.fillRect(X(z-wd/2),Y(y1),wd*mx,Y(y0)-Y(y1))};
      if(!tri){for(let i=1;i*c.cuadro<.97;i++){const z=L*c.cuadro*i,big=i===4||i===7;
          if(c.spec==='gauche'){bar(z,0,big?2.7:1.15,big?.16:.12,P.line);if(big){bar(z,2.6,3.05,.5,P.line);txt(String(i),z,2.83,.3,P.base)}else txt(String(i),z,1.4,.26,P.line)}
          else if(big){bar(z,0,2.6,.09,P.red);x.fillStyle=P.red;x.beginPath();x.ellipse(X(z),Y(2.8),.3*mx,.3*my,0,0,7);x.fill();txt(String(i),z,2.79,.32,P.line);txt(i===4?'FALTA':'PASA',z+(i===4?-1.05:1),.5,.3,P.red)}
          else{x.fillStyle=P.line;x.beginPath();for(const[a,b]of[[-.27,1.25],[.27,1.25],[.27,.5],[0,.18],[-.27,.5]])x.lineTo(X(z+a),Y(b));x.fill();txt(String(i),z,.9,.36,'#16181a')}}  // arrow-shaped plates
        const z=L*(c.spec==='gauche'?.6:.58),y=HL*(c.spec==='gauche'?.62:.66);txt(P.title[0],z,y,c.spec==='gauche'?1:1.15,P.line,c.spec==='gauche'?'bold':'italic 900');txt(P.title[1],z,y-1.95,.55,P.line,c.spec==='gauche'?'bold':'italic 900');
        x.save();x.translate(X(z),Y(y-1.05));x.scale(mx,my);x.fillStyle=c.spec==='gauche'?P.line:P.red;x.beginPath();x.ellipse(0,0,.62,.2,-.12,0,7);x.fill();x.beginPath();x.ellipse(0,.16,.4,.1,0,0,7);x.fill();x.fillRect(-.03,-.36,.07,.22);x.restore()}   // the txapela
      else{const st=L*.24;x.globalAlpha=.9;for(const[a,b,y]of[[0,st,HL-.35],[st+.7,L,HL-1.6]]){x.fillStyle=P.line;x.fillRect(X(a),Y(y),X(b)-X(a),9)}x.strokeStyle=P.line;x.lineWidth=9;x.beginPath();x.moveTo(X(st),Y(HL-.35)+4);x.lineTo(X(st+.7),Y(HL-1.6)+4);x.stroke();x.globalAlpha=1}
      if(!tri){x.fillStyle=P.line;x.fillRect(0,0,w,.14*my)}
      speck(x,w,h,14)});
    big(lg,std({map:ltx,roughness:c.spec==='jaialai'?.55:.88}));
  }
  /* flat sign readable from the court; n is the axis it faces */
  const sign=(text,w0,h0,x,y,z,n,bg,fg,rz=0,size=.62)=>{const t=canvasTex(Math.min(2048,Math.round(w0*70)),Math.round(h0*70),(q,w,h)=>{q.fillStyle=bg;q.fillRect(0,0,w,h);
        for(let i=0;i<w0*1.6;i++){const X=rr(0,w),g=q.createLinearGradient(X-14,0,X+14,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,Math.random()<.5?'rgba(0,0,0,.16)':'rgba(255,255,255,.1)');g.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=g;q.fillRect(X-14,0,28,h)}   // folds of the canvas
        if(text){const a=Array.isArray(text)?text:[text];q.font=`italic 900 ${h*size}px "Arial Narrow",Arial,sans-serif`;q.textAlign='center';q.textBaseline='middle';q.fillStyle=fg;a.forEach((s,i)=>q.fillText(s,w*(i+.5)/a.length,h*.54,w/a.length*.88))}speck(q,w,h,10)});
      const g=new T.PlaneGeometry(w0,h0),m=new T.Mesh(g,std({map:t,roughness:.8}));if(n==='x')m.rotation.y=Math.PI/2;if(rz){m.rotation.order='ZYX';m.rotation.set(-Math.PI/2,0,0);m.rotation.set(0,0,0);const e=new T.Matrix4().makeBasis(new T.Vector3(0,0,-1),new T.Vector3(-Math.cos(rz),Math.sin(rz),0),new T.Vector3(Math.sin(rz),Math.cos(rz),0));m.quaternion.setFromRotationMatrix(e)}m.position.set(x,y,z);m.receiveShadow=true;grp.add(m);return m};
  if(ind){                                                                 // coloured band above the line, on both walls
    const bh=c.spec==='jaialai'?1.5:.95;box('band',.6,bh,L+.8,-HW-.3,HL+bh/2,L/2-.4);box('band',W+(tri?1.1:.6),bh,.8,tri?-.05:-.3,TOP+bh/2,-.4);
    if(P.banner){sign([...P.banner,...P.banner.slice(0,2)],L,bh,-HW+.012,HL+bh/2,L/2,'x',P.band,P.line);sign(P.banner[0],W,bh,0,TOP+bh/2,.012,'z',P.band,P.line)}
    if(!c.wr){box('concrete',FW-HW+.6,TOP+bh,.3,(FW+HW)/2+.3,(TOP+bh)/2,-.45);sign(null,FW-HW+.6,TOP+bh,(FW+HW)/2+.3,(TOP+bh)/2,-.28,'z',P.band,P.line)}   // canvas hung beside the frontis
  }
  if(c.tamb){const t=c.tamb,sh=new T.Shape();sh.moveTo(HW-t,0);sh.lineTo(HW,0);sh.lineTo(HW,-t);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:TOP,bevelEnabled:false});g.rotateX(-Math.PI/2);add('wall',g);box('paint',.06,TOP,.06,HW-t,TOP/2,.02)}
  if(c.gal){                                                               // gallery: low wall, posts, nets, sloping roof
    const q=c.gal,a=Math.atan((q.y1-q.y0)/q.w),n=9,len=hyp(q.w,q.y1-q.y0)+.05;
    box('muret',.16,q.wall,L,LX-.08,q.wall/2,L/2);box('paint',.2,.06,L,LX-.09,q.wall,L/2);
    for(let i=0;i<=n;i++)box(c.id==='ancien'?'truss':'iron',.11,q.y0-q.wall,.13,LX-.08,(q.y0+q.wall)/2,Math.min(L-.07,Math.max(.07,i*L/n)));
    box('ledge',len,.12,L,-HW+q.w/2,(q.y0+q.y1)/2-.06,L/2,0,0,-a);box('paint',.07,.15,L,LX-.03,q.y0-.06,L/2);
    if(P.roofText)sign(P.roofText,L*.8,len*.8,-HW+q.w/2+.02,(q.y0+q.y1)/2+.03,L*.5,'y',P.roof,P.line,a,.6);
    else for(let z=.3;z<L;z+=.42)box('ledge',len,.05,.09,-HW+q.w/2,(q.y0+q.y1)/2+.02,z,0,0,-a);                                                     // old tiles
    const nt=canvasTex(64,64,(x)=>{x.clearRect(0,0,64,64);x.strokeStyle=P.net;x.lineWidth=5;for(const i of[0,32,64]){x.beginPath();x.moveTo(i,0);x.lineTo(i,64);x.moveTo(0,i);x.lineTo(64,i);x.stroke()}},{rep:1});nt.repeat.set(L/.34,(q.y0-q.wall)/.34);
    const net=new T.Mesh(new T.PlaneGeometry(L,q.y0-q.wall),std({map:nt,transparent:true,alphaTest:.12,side:T.DoubleSide}));net.rotation.y=Math.PI/2;net.position.set(LX+.005,(q.y0+q.wall)/2,L/2);net.receiveShadow=true;grp.add(net);
  }

  const lamps=[],cones=[];
  const lamp=(x,y,z,tx,ty,tz,col,I,ang,pen=.55)=>lamps.push({p:[x,y,z],t:[tx,ty,tz],col,I,ang,pen});
  if(ind){ /* ---- halls: trinquet, mur à gauche, jai alai ---- */
    const ZB=[L*.205,L*.495,L*.81],tb=c.id==='ancien',top=HL+(c.spec==='jaialai'?1.5:.95);
    for(const z of ZB){if(tb){box('truss',4.3,.34,.3,-HW+1.9,HL-.15,z);box('truss',.22,1.9,.24,-HW+.75,HL-1.15,z,0,0,-.75);box('truss',.26,HL,.26,-HW-.02,HL/2,z)}  // old timber
      else{const n=5,l=4.4;box('truss',l+.3,.13,.13,-HW-.3+l/2,top-.1,z);box('truss',l+.4,.13,.13,-HW-.3+l/2,top+1.15,z,0,0,.12);for(let k=0;k<=n;k++){const x=-HW-.3+k*l/n;box('truss',.08,1.05+k*.1,.08,x,top+.45+k*.05,z);if(k<n)box('truss',.07,1.45,.07,x+l/n/2,top+.45+k*.05,z,0,0,k%2?.68:-.68)}}}      // steel lattice, sawn off by the cutaway
    if(!tb)for(const x of[-HW+.6,-HW+2.6])box('truss',.09,.09,L,x,top+1.2+(x+HW)*.1,L/2);
    if(tb)for(const z of[L*.35,L*.65]){box('win',.06,1.3,1.1,-HW+.01,HL-1.5,z);box('truss',.1,.08,1.2,-HW+.03,HL-1.5,z);box('truss',.1,1.4,.08,-HW+.03,HL-1.5,z)}
    if(c.wr){const PY=.95;box('muret',.18,PY,L+.2,HW+.09,PY/2,L/2);box('paint',.24,.07,L+.2,HW+.09,PY,L/2);                                         // right wall, cut down for the camera
      for(let z=0;z<=L+.01;z+=L/6){box(tb?'stone':'concrete',.42,1.25,.42,HW+.42,.62,z);box('cut',.44,.05,.44,HW+.42,1.27,z)}
      box('wood',4.4,.2,L+1,HW+2.4,.0,L/2);for(let r=0;r<2;r++)box('wood',.7,.42,L-1,HW+1.8+r*1.25,.2+r*-.02,L/2)}
    else{box('band',.14,.6,L,FW+.1,.3,L/2);box('paint',.18,.06,L,FW+.1,.62,L/2);for(let z=0;z<=L+.01;z+=L/8)box('iron',.1,1,.1,FW+.1,.5,z);for(let r=0;r<2;r++){box('concrete',1,.4+r*.3,L-1.5,FW+1.3+r*1.05,.2+r*.15,L/2);box('band',.5,.06,L-1.7,FW+1.4+r*1.05,.43+r*.3,L/2)}}
    box('wall',W+.6,.85,.6,-.2,.42,L+.3);box('paint',W+.6,.05,.6,-.2,.87,L+.3);
    box('dark',60,.1,60,0,-.12,L/2);
    const wm=tb?['#ffc98a','#ffbe78','#ffd6a4']:c.spec==='jaialai'?['#fff1d8','#ffeed0','#fff4e2']:['#f4f1e6','#f1eee2','#f7f5ee'],k={ancien:1,finale:1.12,gauche:1.12,gauche2:1.08,jaialai:1.3,jaialai2:1.25}[c.id];
    const q=k*((HL-1.05)/6.35)**2*(L>25?1.1:1);[470,440,430].forEach((I,i)=>lamp(-HW+3.9,HL-(tb?1.05:.35),ZB[i],i?-.3:-.9,i?0:.6,i?ZB[i]+.2:ZB[0]-1.6,wm[i],I*q,1.22,.4));
    for(const l of lamps){const[x,y,z]=l.p;if(tb){cyl('iron',.02,.02,.7,x,y+.5,z);add('iron',new T.ConeGeometry(.52,.36,16,1,true),x,y+.12,z);add('lamp',new T.SphereGeometry(.2,12,8),x,y,z)}
      else{for(const d of[-.8,.8])cyl('iron',.02,.02,1.4,x,y+.8,z+d);box('iron',.5,.09,2.3,x,y+.13,z);box('lamp',.44,.1,2.2,x,y+.03,z)}}                    // LED battens
  }else{ /* ---- fronton: village square ---- */
    box('stone',.35,.55,Lf,-FW-.1,.27,Lf/2);
    box('stone',.35,.55,Lf,FW+.1,.27,Lf/2);box('stone',FW*2,.55,.35,0,.27,Lf+.1);
    for(let i=0;i<9;i++){const x=-FW+1+i*2.2;box('stone',.55,i%2?1:1.35,.55,x,.5,Lf+1.1);box('cut',.56,.05,.56,x,i%2?1.02:1.2,Lf+1.1)}
    for(let r=0;r<2;r++)box('stone',1,.4+r*.3,Lf-3,FW+1.3+r*1.05,.2+r*.15,Lf/2);
    box('dark',90,.1,90,0,-.12,0);
    for(const[x,z]of[[-HW-2.5,6.2],[-HW-2.5,15.5]]){cyl('iron',.1,.14,11,-FW-.7,5.5,z,0,0,0);box('iron',1.6,.12,.12,-FW,10.4,z);box('iron',.5,.5,1.7,x,10.2,z,0,0,-.5);for(const q of[-.5,0,.5])add('lamp',new T.SphereGeometry(.2,10,8),x+.17,10,z+q)}
    {const x=HW+3.4,z=1.4;cyl('iron',.1,.14,11,x+.5,5.5,z-1.2);box('iron',1.7,.5,.5,x,10.2,z,.5,0,0);for(const q of[-.5,0,.5])add('lamp',new T.SphereGeometry(.2,10,8),x+q,10,z+.16)}
    const w=c.wet?['#ffe6bd','#ffd9a4','#dfe6f0']:['#ffd29a','#ffc88a','#ffdcae'];
    lamp(-HW-2.3,10,6.2,.6,.8,2.4,w[0],1080,.98,.45);lamp(-HW-2.3,10,15.5,.4,0,13,w[1],1020,.98,.45);lamp(HW+3.4,10,1.6,-1.4,0,8.6,w[2],720,.85);
    const house=(x,z,w0,d,h,ry)=>{const g0=(m,W0,H0,D0,a,b,e,rz=0,rx=0)=>{const cs=Math.cos(ry),sn=Math.sin(ry);box(m,W0,H0,D0,x+a*cs+e*sn,b,z-a*sn+e*cs,rx,ry,rz)};
      g0('white',w0,h,d,0,h/2,0);const rl=w0*.62;g0('roof',rl,.22,d+1,-w0*.27,h+w0*.12,0,.46);g0('roof',rl,.22,d+1,w0*.27,h+w0*.12,0,-.46);for(let i=0;i<4;i++)g0('red',.16,h*.55,.08,-w0*.42+i*w0*.28,h*.72,d/2+.03);g0('red',w0,.16,.08,0,h*.46,d/2+.03);
      for(let i=0;i<3;i++)for(let j=0;j<2;j++)g0(Math.random()<.6?'win':'dark',.7,.9,.06,-w0*.28+i*w0*.28,h*.24+j*h*.42,d/2+.05)};
    house(-9,-13,8,6,5.5,.1);house(1.5,-15,9,6,6.2,-.05);house(12,-11,7.5,6,5,-.25);house(20,-5,7,6,5,-.6);house(-19,-2,7,7,5.4,1.35);house(-19.5,10,8,7,5.8,1.6);house(-18.5,22,7,7,5,1.75);house(9,-22,8,6,7,0);
    box('white',3,13,3,-15,6.5,-14);box('stone',3.4,.4,3.4,-15,13,-14);add('roof',new T.ConeGeometry(2.4,3,4),-15,14.7,-14,0,.78,0);
    for(const[x,z]of[[-9.5,4],[-9.6,12.5],[-9.4,20.5],[7.5,-5.5],[14.5,-1.5],[-3.5,-7]]){const X=x<-9?x-2.6:x;cyl('wood',.16,.26,3.4,X,1.7,z);for(let i=0;i<5;i++)add('leaf',new T.SphereGeometry(rr(.7,1.15),7,6),X+rr(-.9,.9),3.6+rr(-.3,1),z+rr(-.9,.9))}
  }
  for(const m in bins){const g=T.mergeGeometries(bins[m]);const q=new T.Mesh(g,M[m]);q.receiveShadow=true;q.castShadow=!['lamp','win','dark'].includes(m);if(m==='dark')q.layers.set(1);if(m==='iron')q.castShadow=false;grp.add(q);bins[m].forEach(x=>x.dispose())}

  /* light shafts + halos, kept small so nothing hazes the court */
  const coneM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:new T.Color('#ffd9a0')},k:{value:c.id==='ancien'?.085:ind?.035:.06}},vertexShader:'varying float v;varying vec3 n,e;void main(){v=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float k;varying float v;varying vec3 n,e;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*k*pow(max(v,0.),2.2)*f*f,1.);}'});own.push(coneM);
  const haloT=canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);const w=!ind||c.id==='ancien'?['255,225,170','255,200,130','255,190,110']:['240,244,255','205,218,245','170,190,235'];g.addColorStop(0,`rgba(${w[0]},1)`);g.addColorStop(.25,`rgba(${w[1]},.32)`);g.addColorStop(1,`rgba(${w[2]},0)`);x.fillStyle=g;x.fillRect(0,0,64,64)});
  const haloM=new T.MeshBasicMaterial({map:haloT,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:c.id==='ancien'||!ind?.75:.4});own.push(haloM);const halos=[];
  for(const l of lamps){const a=new T.Vector3(...l.p),b=new T.Vector3(...l.t),d=b.clone().sub(a),len=5.2,g=new T.ConeGeometry(Math.tan(l.ang*.62)*len,len,28,1,true);g.translate(0,-len/2,0);const m=new T.Mesh(g,coneM);m.position.copy(a);m.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),d.normalize());grp.add(m);
    const h=new T.Mesh(new T.PlaneGeometry(2.6,2.6),haloM);h.position.copy(a);grp.add(h);halos.push(h)}
  /* ghost of the cut-away walls: flares only where the ball touches it */
  if(c.wb){const gm=o=>{const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{h:{value:new T.Vector3(0,0,0)},a:{value:0}},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 h;uniform float a;varying vec3 w;void main(){float d=distance(w,h);float g=smoothstep(2.4,0.,d)*a;vec2 q=abs(fract((w.xy+w.zz)*vec2(1.4))-.5);float l=step(.44,max(q.x,q.y));gl_FragColor=vec4(.95,.86,.68,g*(.16+.4*l));}'});own.push(m);const q=new T.Mesh(o,m);grp.add(q);return m};
    const a=new T.PlaneGeometry(L,HL-.9);a.rotateY(Math.PI/2);a.translate(HW,HL/2+.45,L/2);const b=new T.PlaneGeometry(W,HL-.8);b.translate(0,HL/2+.4,L);grp.userData.ghost={errebot:gm(b)};if(c.wr)grp.userData.ghost.parea=gm(a)}

  /* crowd */
  const seats=[];if(c.wr){for(let r=0;r<2;r++)for(let z=1;z<L-1;z+=.78)if(Math.random()<(gala?.95:.55))seats.push([HW+1.75+r*1.25+rr(-.08,.08),r*-.02+.42,z+rr(-.15,.15)])}
  else for(let r=0;r<2;r++)for(let z=1.6;z<Lf-1.4;z+=.85)if(Math.random()<(c.wet?.4:gala?.95:.72))seats.push([FW+1.25+r*1.05+rr(-.1,.1),.4+r*.3,z+rr(-.18,.18)]);
  if(c.gal)for(let z=1.2;z<L-1;z+=.95)if(Math.random()<(gala?.8:.6))seats.push([-HW+.62,.3,z+rr(-.2,.2),1]);   // spectators behind the nets
  const body=new T.CylinderGeometry(.17,.27,.62,8);body.translate(0,.34,0);const lap=new T.BoxGeometry(.5,.2,.42);lap.translate(-.2,.1,0);const bg=T.mergeGeometries([body.toNonIndexed(),lap.toNonIndexed()]);
  const paint=(g,h)=>{g=g.toNonIndexed();const k=new T.Color(h),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
  const hd=new T.SphereGeometry(.145,9,8);hd.translate(0,.8,0);const be=new T.CylinderGeometry(.13,.21,.09,10);be.translate(.02,.92,0);const hg=T.mergeGeometries([paint(hd,'#b98a68'),paint(be,'#1b1a1d')]);
  const cb=new T.InstancedMesh(bg,std({}),Math.max(1,seats.length)),ch=new T.InstancedMesh(hg,std({vertexColors:true}),Math.max(1,seats.length));cb.count=ch.count=seats.length;cb.castShadow=true;
  const cc=['#5a6270','#7a5a4a','#8c8574','#3f4650','#93483a','#4c5f7d','#a59b86','#5d5148'];seats.forEach((s,i)=>cb.setColorAt(i,new T.Color(pick(cc))));cb.frustumCulled=ch.frustumCulled=false;grp.add(cb,ch);
  /* rain */
  if(c.wet){const n=420,p=[],s=[];for(let i=0;i<n;i++){const x=rr(-10,14),y=rr(0,12),z=rr(-4,26);p.push(x,y,z,x,y,z);s.push(0,1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('e',new T.Float32BufferAttribute(s,1));
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:'attribute float e;uniform float t;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*17.,12.)+e*.55;p.x+=e*.05;a=e;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.62,.7,.82,.05+.2*a);}'});own.push(m);const q=new T.LineSegments(g,m);q.frustumCulled=false;grp.add(q);grp.userData.rain=m}
  Object.assign(grp.userData,{lamps,halos,seats,cb,ch,mirror:!!shine,hemi:ind?[c.id==='ancien'?'#7d8496':'#8b95a6','#4c463e',c.spec==='jaialai'?2:c.id==='ancien'?1.4:1.85]:c.wet?['#6e84a4','#2c3038',1.15]:['#8291b8','#40383a',1.3],moon:ind?.35:c.wet?.8:.95,
    dispose(){grp.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose()});for(const m of own){for(const k in m)if(m[k]?.isTexture)m[k].dispose();m.dispose()}haloT.dispose();grp.removeFromParent()}});
  return grp;
}

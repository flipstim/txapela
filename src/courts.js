/* ============================================================
   2. COURTS: textures painted on canvases, geometry merged per
   material, spot lights + fixtures. Everything is built in code.
   ============================================================ */
const T=THREE,rr=(a,b)=>a+(b-a)*Math.random(),pick=a=>a[Math.random()*a.length|0];
function canvasTex(w,h,paint,{srgb=true,rep}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});paint(x,w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.LinearSRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping}return t;
}
const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`};
function blotch(x,w,h,cols,n,r0,r1,a){for(let i=0;i<n;i++){const X=rr(0,w),Y=rr(0,h),r=rr(r0,r1),g=x.createRadialGradient(X,Y,0,X,Y,r),c=pick(cols);g.addColorStop(0,rgba(c,a));g.addColorStop(1,rgba(c,0));x.fillStyle=g;x.fillRect(X-r,Y-r,r*2,r*2)}}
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
  ancien:{base:'#d3c3a2',tones:['#e6d8b8','#bda985','#c6ad85','#ddcaa4'],dirt:'#51402e',patch:['#a8967a','#ece0c4','#94836a'],joint:'#6b563d',wear:1.5,marks:340,floor:'#6d5138',ftones:['#7f6044','#584029','#644a31','#8b6b4b'],line:'#efe6d0',red:'#a5412d',wood:1},
  finale:{base:'#55605a',tones:['#66726a','#454f4a','#4d5852','#6e7a70'],dirt:'#1d2321',patch:['#3f4844','#75806f','#38403c'],joint:'#2a302d',wear:.5,marks:300,floor:'#4f5250',ftones:['#5c5f5c','#424644','#4a4e4c','#646661'],line:'#f4efdf',red:'#b8432f'},
};
const FW=HW+3.3;
function buildCourt(c){
  const P=PAL[c.id],tri=c.type==='trinquet',grp=new T.Group(),Lf=L+(tri?0:3.3),Rf=tri?HW:FW;
  const own=[];const std=(o)=>{const m=new T.MeshStandardMaterial({roughness:.92,metalness:0,...o});own.push(m);return m};
  const wallT=canvasTex(1024,1024,(x,w,h)=>{plaster(x,w,h,P);speck(x,w,h,20)},{rep:1});
  const M={
    wall:std({map:wallT}),
    stone:std({map:canvasTex(512,512,(x,w,h)=>{plaster(x,w,h,{...P,base:tri?P.base:'#8f877b',stone:64,wear:1,marks:0});speck(x,w,h,26)},{rep:1})}),
    wood:std({map:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#5b4330';x.fillRect(0,0,w,h);for(let i=0;i<8;i++){x.fillStyle=rgba(pick(['#6d5139','#4a3626','#7a5c40']),.8);x.fillRect(0,i*32+1,w,30);x.strokeStyle='#2a1d13';x.strokeRect(-2,i*32,w+4,32)}for(let i=0;i<120;i++){x.strokeStyle=rgba('#2a1d13',.25);x.beginPath();const y=rr(0,h);x.moveTo(rr(0,w),y);x.lineTo(rr(0,w),y+rr(-2,2));x.stroke()}speck(x,w,h,18)},{rep:1}),roughness:.8}),
    cut:std({color:'#2b2a2e'}),metal:std({color:'#9a8f82',metalness:.75,roughness:.42}),iron:std({color:'#34363c',metalness:.5,roughness:.6}),red:std({color:P.red}),line:std({color:P.line,roughness:.8}),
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
  const fw=Rf+HW,fz=Lf,pxm=48;
  let pud=null;                                                            // irregular puddles, shared by colour and roughness maps
  if(c.wet){pud=document.createElement('canvas');pud.width=512;pud.height=Math.round(512*fz/fw);const x=pud.getContext('2d'),u=512/fw;x.fillStyle='#161b24';for(let i=0;i<17;i++){let X=rr(0,fw),Y=rr(0,fz),a=rr(0,6.3);const R0=rr(.4,1.15);for(let k=0;k<7;k++){a+=rr(-.8,.8);X+=Math.cos(a)*R0*.55;Y+=Math.sin(a)*R0*.55;x.beginPath();x.ellipse(X*u,Y*u,R0*rr(.5,1.15)*u,R0*rr(.35,.8)*u,rr(0,3),0,7);x.fill()}}}
  const ftex=canvasTex(Math.round(fw*pxm),Math.round(fz*pxm),(x,w,h)=>{
    x.fillStyle=P.floor;x.fillRect(0,0,w,h);
    if(P.wood){const pw=.34*pxm;for(let X=0,i=0;X<w;X+=pw,i++){let Y=-rr(0,3)*pxm;while(Y<h){const l=rr(2.4,4.6)*pxm;x.fillStyle=rgba(pick(P.ftones),.6);x.fillRect(X+1,Y+1,pw-1.5,l-1.5);x.strokeStyle=rgba('#3a2918',.6);x.lineWidth=1.2;x.strokeRect(X,Y,pw,l);Y+=l}}blotch(x,w,h,['#5a4028','#b8946a'],40,30,120,.14)}
    else{blotch(x,w,h,P.ftones,150,20,150,.22);cracks(x,w,h,c.id==='finale'?6:26,'rgba(30,30,32,.4)',200);x.strokeStyle='rgba(30,30,32,.4)';x.lineWidth=2;for(let Y=3.5;Y<fz;Y+=3.5){x.beginPath();x.moveTo(0,Y*pxm);x.lineTo(w,Y*pxm);x.stroke()}x.beginPath();x.moveTo(HW*pxm,0);x.lineTo(HW*pxm,h);x.stroke();
      if(!tri){for(let i=0;i<30;i++){x.fillStyle=rgba(pick(['#4b4a48','#9a9488']),.35);x.fillRect(rr(0,w),rr(0,h),rr(20,90),rr(20,90))}}}
    for(let i=0;i<70;i++){x.strokeStyle='rgba(25,22,20,.13)';x.lineWidth=rr(2,5);x.beginPath();const X=rr(0,w),Y=rr(0,h);x.arc(X,Y,rr(10,50),rr(0,6),rr(0,6)+.7);x.stroke()}
    const ln=(col,X,Y,W0,H0)=>{x.fillStyle=col;x.globalAlpha=.86;x.fillRect(X*pxm,Y*pxm,W0*pxm,H0*pxm);x.globalAlpha=1};
    ln(P.line,0,FALTA-.05,W,.1);ln(P.red,0,PASA-.05,W,.1);if(!tri){ln(P.red,W-.06,0,.12,L);ln(P.red,0,L-.06,W,.12)}else ln(P.line,W-.12,0,.08,L);
    ln(P.line,0,L*.5-.03,.6,.06);
    if(pud){x.globalAlpha=.55;x.drawImage(pud,0,0,w,h);x.globalAlpha=1}
    const g=x.createLinearGradient(0,0,2.2*pxm,0);g.addColorStop(0,'rgba(20,18,18,.34)');g.addColorStop(1,'rgba(20,18,18,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
    if(Math.max(w,h)<2000)speck(x,w,h,22)});
  let rough=null;
  if(c.wet)rough=canvasTex(512,768,(x,w,h)=>{x.fillStyle='rgb(0,165,0)';x.fillRect(0,0,w,h);for(let i=0;i<200;i++){x.fillStyle=`rgba(0,${rr(130,230)|0},0,.2)`;x.beginPath();x.arc(rr(0,w),rr(0,h),rr(5,40),0,7);x.fill()}x.drawImage(pud,0,0,w,h);x.globalCompositeOperation='source-atop'},{srgb:false});
  const fg=new T.PlaneGeometry(fw,fz);fg.rotateX(-Math.PI/2);fg.translate(-HW+fw/2,0,fz/2);
  big(fg,std({map:ftex,roughnessMap:rough,roughness:c.wet?1:c.id==='finale'?.55:P.wood?.62:.95}));

  /* frontis */
  const TOP=c.top,fr=new T.Shape();fr.moveTo(-HW-.6,0);fr.lineTo(HW+(tri?.5:0),0);fr.lineTo(HW+(tri?.5:0),TOP);
  if(!tri){for(let i=0;i<=20;i++){const X=2.6-5.2*i/20;fr.lineTo(X,TOP+c.ped*Math.max(0,1-(X/2.6)**2))}}fr.lineTo(-HW-.6,TOP);fr.closePath();
  if(c.xilo){const X=c.xilo,h=new T.Path();h.moveTo(X.x0,X.y0);h.lineTo(X.x1,X.y0);h.lineTo(X.x1,X.y1);h.lineTo(X.x0,X.y1);h.closePath();fr.holes.push(h)}
  const eg=new T.ExtrudeGeometry(fr,{depth:.8,bevelEnabled:false});eg.translate(0,0,-.8);
  {const p=eg.attributes.position,uv=eg.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+HW+.6)/(W+1.2),p.getY(i)/(TOP+1))}
  const ftx=canvasTex(1024,720,(x,w,h)=>{plaster(x,w,h,P);const X=v=>(v+HW+.6)/(W+1.2)*w,Y=v=>h-v/(TOP+1)*h;
    x.globalAlpha=.75;x.fillStyle=P.red;x.fillRect(0,Y(TOP-.3),w,5);x.fillStyle=P.line;for(const v of[-2.75,0,2.75])x.fillRect(X(v)-2,Y(3.2),4,Y(c.chapa)-Y(3.2));x.fillRect(X(-HW),Y(3.2),W/(W+1.2)*w,3);
    x.fillStyle=P.red;x.fillRect(X(-HW),Y(c.chapa+.12),w,7);
    if(c.xilo){const q=c.xilo;x.strokeStyle=P.red;x.lineWidth=11;x.strokeRect(X(q.x0)-7,Y(q.y1)-7,X(q.x1)-X(q.x0)+14,Y(q.y0)-Y(q.y1)+14)}
    // carved lauburu
    x.globalAlpha=.5;x.translate(X(0),Y(tri?TOP-1.25:TOP-.35));const s=30;x.fillStyle=rgba(P.dirt,.85);for(let k=0;k<4;k++){x.save();x.rotate(k*Math.PI/2);x.beginPath();x.moveTo(0,0);x.arc(0,-s/2,s/2,Math.PI/2,-Math.PI/2,true);x.arc(0,-s*.75,s/4,-Math.PI/2,Math.PI/2);x.arc(0,-s*.25,s/4,-Math.PI/2,Math.PI/2,true);x.fill();x.restore()}
    x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;speck(x,w,h,18)});
  big(eg,std({map:ftx}));
  box('metal',W,c.chapa,.05,0,c.chapa/2,.025);for(let i=0;i<12;i++)box('iron',.035,c.chapa,.065,-HW+.45+i*.92,c.chapa/2,.03);box('red',W,.07,.09,0,c.chapa,.045);
  if(c.xilo){const X=c.xilo,cx=(X.x0+X.x1)/2,cy=(X.y0+X.y1)/2;box('dark',1.3,1.3,.05,cx,cy,-.79);}
  if(!tri){box('stone',W+1,.22,1,-.3,TOP+.02,-.4);for(let i=0;i<12;i++){const a=-2.5+5*i/11,sl=-2*c.ped*a/(2.6*2.6);box('stone',.5,.18,1,a,TOP+c.ped*(1-(a/2.6)**2)+.06,-.4,0,0,Math.atan(sl))}cyl('stone',.18,.24,.5,0,TOP+c.ped+.3,-.4);add('stone',new T.SphereGeometry(.26,10,8),0,TOP+c.ped+.72,-.4)}
  else box('cut',W+1.4,.16,.84,-.05,TOP+.06,-.4);

  /* left wall */
  const HL=c.left,ls=new T.Shape();ls.moveTo(0,0);ls.lineTo(L,0);ls.lineTo(L,tri?HL:HL-1.2);if(!tri){ls.lineTo(L*.72,HL-1.2);ls.lineTo(L*.62,HL)}ls.lineTo(0,HL);ls.closePath();
  const lg=new T.ExtrudeGeometry(ls,{depth:.6,bevelEnabled:false});lg.rotateY(-Math.PI/2);lg.translate(-HW,0,0); // shape x -> world z
  {const p=lg.attributes.position,uv=lg.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getZ(i)/L,p.getY(i)/HL)}
  const ltx=canvasTex(1536,512,(x,w,h)=>{plaster(x,w,h,{...P,marks:P.marks*.5});const X=z=>z/L*w,Y=y=>h-y/HL*h;x.globalAlpha=.8;
    for(let i=1;i<=9;i++){const z=L*i/10;x.fillStyle=i===3?P.line:i===7?P.red:rgba(P.line,.6);x.fillRect(X(i===7?PASA:z)-3,Y(i===3||i===7?4.2:1.7),i===3||i===7?7:4,Y(0)-Y(i===3||i===7?4.2:1.5))}
    x.fillStyle=P.red;x.fillRect(0,Y(tri?HL-.35:HL-.3),w,4);x.globalAlpha=1;speck(x,w,h,18)});
  big(lg,std({map:ltx}));
  if(c.frisoi){box('wood',c.frisoi.d,.16,L,-HW+c.frisoi.d/2,c.frisoi.y,L/2);for(let z=1;z<L;z+=1.9)box('wood',.2,.32,.12,-HW+.1,c.frisoi.y-.22,z,0,0,0)}

  const lamps=[],cones=[];
  const lamp=(x,y,z,tx,ty,tz,col,I,ang,pen=.55)=>lamps.push({p:[x,y,z],t:[tx,ty,tz],col,I,ang,pen});
  if(tri){ /* ---- trinquet ---- */
    box('cut',.62,.14,L,-HW-.3,HL+.07,L/2);
    for(const z of[4.3,10.4,17]){box('wood',4.3,.34,.3,-HW+1.9,HL-.35,z);box('wood',.22,1.9,.24,-HW+.75,HL-1.35,z,0,0,-.75);box('wood',.26,HL,.26,-HW-.02,HL/2,z)} // half beams, sawn off by the cutaway
    for(const z of[6.8,13.6]){box('win',.06,1.3,1.1,-HW+.01,HL-1.5,z);box('wood',.1,.08,1.2,-HW+.03,HL-1.5,z);box('wood',.1,1.4,.08,-HW+.03,HL-1.5,z)}
    const PY=.95;box('wood',.18,PY,L+.2,HW+.09,PY/2,L/2);box('red',.24,.07,L+.2,HW+.09,PY,L/2);                     // parea, cut down for the camera
    for(let z=0;z<=L+.01;z+=L/6){box('stone',.42,1.25,.42,HW+.42,.62,z);box('cut',.44,.05,.44,HW+.42,1.27,z)}
    box('wood',4.4,.2,L+1,HW+2.4,.0,L/2);for(let r=0;r<2;r++)box('wood',.7,.42,L-1,HW+1.8+r*1.25,.2+r*-.02,L/2);
    box('stone',W+.6,.85,.6,-.2,.42,L+.3);box('cut',W+.6,.05,.6,-.2,.87,L+.3);
    box('dark',60,.1,60,0,-.12,L/2);
    const wm=c.id==='ancien'?['#ffc27a','#ffb66a','#ffd29a']:['#fff0d2','#ffe9c4','#fff4de'],k=c.id==='ancien'?1:1.22;
    lamp(-HW+3.9,HL-1.05,4.3,-.7,0,3.3,wm[0],470*k,1.2,.4);lamp(-HW+3.9,HL-1.05,10.4,-.3,0,10.6,wm[1],440*k,1.2,.4);lamp(-HW+3.9,HL-1.05,17,-.3,0,17.2,wm[2],430*k,1.2,.4);
    for(const l of lamps){const[x,y,z]=l.p;cyl('iron',.02,.02,.5,x,y+.45,z);add('iron',new T.ConeGeometry(.52,.36,16,1,true),x,y+.12,z);add('lamp',new T.SphereGeometry(.2,12,8),x,y,z)}
    if(c.id==='finale'){for(let i=0;i<9;i++){box('red',.05,.5,1.2,-HW+.03,HL-.55,1.4+i*2.25);}}
  }else{ /* ---- fronton: village square ---- */
    box('stone',.62,.2,L*.66,-HW-.3,HL+.05,L*.31);box('stone',.62,.2,L*.3,-HW-.3,HL-1.15,L*.86);
    for(const z of[2,8,14,20])box('stone',.9,HL-1.6,.8,-HW-1,(HL-1.6)/2,z);
    box('stone',.35,.55,Lf,FW+.1,.27,Lf/2);box('stone',FW+HW,.55,.35,(FW-HW)/2,.27,Lf+.1);
    for(let i=0;i<7;i++){const x=-HW+1+i*2.1;box('stone',.55,i%2?1:1.35,.55,x,.5,Lf+1.1);box('cut',.56,.05,.56,x,i%2?1.02:1.2,Lf+1.1)}
    for(let r=0;r<2;r++)box('stone',1,.4+r*.3,Lf-3,FW+1.3+r*1.05,.2+r*.15,Lf/2);
    box('dark',90,.1,90,0,-.12,0);
    for(const[x,z]of[[-HW+1.1,6.2],[-HW+1.1,15.5]]){cyl('iron',.1,.14,11,-HW-1,5.5,z,0,0,0);box('iron',2.4,.12,.12,-HW+.1,10.4,z);box('iron',.5,.5,1.7,x,10.2,z,0,0,-.5);for(const q of[-.5,0,.5])add('lamp',new T.SphereGeometry(.2,10,8),x+.17,10,z+q)}
    {const x=HW+3.4,z=1.4;cyl('iron',.1,.14,11,x+.5,5.5,z-1.2);box('iron',1.7,.5,.5,x,10.2,z,.5,0,0);for(const q of[-.5,0,.5])add('lamp',new T.SphereGeometry(.2,10,8),x+q,10,z+.16)}
    const w=c.wet?['#ffe6bd','#ffd9a4','#dfe6f0']:['#ffd29a','#ffc88a','#ffdcae'];
    lamp(-HW+1.3,10,6.2,1.2,1,2.4,w[0],820,1,.45);lamp(-HW+1.3,10,15.5,1.2,0,13.4,w[1],800,.98,.45);lamp(HW+3.4,10,1.6,-1.4,0,8.6,w[2],640,.8);
    const house=(x,z,w0,d,h,ry)=>{const g0=(m,W0,H0,D0,a,b,e,rz=0,rx=0)=>{const cs=Math.cos(ry),sn=Math.sin(ry);box(m,W0,H0,D0,x+a*cs+e*sn,b,z-a*sn+e*cs,rx,ry,rz)};
      g0('white',w0,h,d,0,h/2,0);const rl=w0*.62;g0('roof',rl,.22,d+1,-w0*.27,h+w0*.12,0,.46);g0('roof',rl,.22,d+1,w0*.27,h+w0*.12,0,-.46);for(let i=0;i<4;i++)g0('red',.16,h*.55,.08,-w0*.42+i*w0*.28,h*.72,d/2+.03);g0('red',w0,.16,.08,0,h*.46,d/2+.03);
      for(let i=0;i<3;i++)for(let j=0;j<2;j++)g0(Math.random()<.6?'win':'dark',.7,.9,.06,-w0*.28+i*w0*.28,h*.24+j*h*.42,d/2+.05)};
    house(-9,-13,8,6,5.5,.1);house(1.5,-15,9,6,6.2,-.05);house(12,-11,7.5,6,5,-.25);house(20,-5,7,6,5,-.6);house(-17,-2,7,7,5.4,1.35);house(-17.5,10,8,7,5.8,1.6);house(-16,22,7,7,5,1.75);house(9,-22,8,6,7,0);
    box('white',3,13,3,-15,6.5,-14);box('stone',3.4,.4,3.4,-15,13,-14);add('roof',new T.ConeGeometry(2.4,3,4),-15,14.7,-14,0,.78,0);
    for(const[x,z]of[[-9.5,4],[-9.6,12.5],[-9.4,20.5],[7.5,-5.5],[14.5,-1.5],[-3.5,-7]]){cyl('wood',.16,.26,3.4,x,1.7,z);for(let i=0;i<5;i++)add('leaf',new T.SphereGeometry(rr(.7,1.15),7,6),x+rr(-.9,.9),3.6+rr(-.3,1),z+rr(-.9,.9))}
  }
  for(const m in bins){const g=T.mergeGeometries(bins[m]);const q=new T.Mesh(g,M[m]);q.receiveShadow=true;q.castShadow=!['lamp','win','dark'].includes(m);if(m==='iron'&&tri)q.castShadow=false;if(m==='iron'&&!tri)q.castShadow=false;grp.add(q);bins[m].forEach(x=>x.dispose())}

  /* light shafts + halos, kept small so nothing hazes the court */
  const coneM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:new T.Color('#ffd9a0')},k:{value:tri?.085:.06}},vertexShader:'varying float v;varying vec3 n,e;void main(){v=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float k;varying float v;varying vec3 n,e;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*k*pow(max(v,0.),2.2)*f*f,1.);}'});own.push(coneM);
  const haloT=canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,225,170,1)');g.addColorStop(.25,'rgba(255,200,130,.32)');g.addColorStop(1,'rgba(255,190,110,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
  const haloM=new T.MeshBasicMaterial({map:haloT,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75});own.push(haloM);const halos=[];
  for(const l of lamps){const a=new T.Vector3(...l.p),b=new T.Vector3(...l.t),d=b.clone().sub(a),len=5.2,g=new T.ConeGeometry(Math.tan(l.ang*.62)*len,len,28,1,true);g.translate(0,-len/2,0);const m=new T.Mesh(g,coneM);m.position.copy(a);m.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),d.normalize());grp.add(m);
    const h=new T.Mesh(new T.PlaneGeometry(2.6,2.6),haloM);h.position.copy(a);grp.add(h);halos.push(h)}
  /* ghost of the cut-away walls: flares only where the ball touches it */
  if(tri){const gm=o=>{const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{h:{value:new T.Vector3(0,0,0)},a:{value:0}},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 h;uniform float a;varying vec3 w;void main(){float d=distance(w,h);float g=smoothstep(2.4,0.,d)*a;vec2 q=abs(fract((w.xy+w.zz)*vec2(1.4))-.5);float l=step(.44,max(q.x,q.y));gl_FragColor=vec4(.95,.86,.68,g*(.16+.4*l));}'});own.push(m);const q=new T.Mesh(o,m);grp.add(q);return m};
    const a=new T.PlaneGeometry(L,HL-.9);a.rotateY(Math.PI/2);a.translate(HW,HL/2+.45,L/2);const b=new T.PlaneGeometry(W,HL-.8);b.translate(0,HL/2+.4,L);grp.userData.ghost={parea:gm(a),errebot:gm(b)}}

  /* crowd */
  const seats=[];if(tri){for(let r=0;r<2;r++)for(let z=1;z<L-1;z+=.78)if(Math.random()<(c.id==='finale'?.95:.55))seats.push([HW+1.75+r*1.25+rr(-.08,.08),r*-.02+.42,z+rr(-.15,.15)])}
  else for(let r=0;r<2;r++)for(let z=1.6;z<Lf-1.4;z+=.85)if(Math.random()<(c.wet?.4:.72))seats.push([FW+1.25+r*1.05+rr(-.1,.1),.4+r*.3,z+rr(-.18,.18)]);
  const body=new T.CylinderGeometry(.17,.27,.62,8);body.translate(0,.34,0);const lap=new T.BoxGeometry(.5,.2,.42);lap.translate(-.2,.1,0);const bg=T.mergeGeometries([body.toNonIndexed(),lap.toNonIndexed()]);
  const paint=(g,h)=>{g=g.toNonIndexed();const k=new T.Color(h),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
  const hd=new T.SphereGeometry(.145,9,8);hd.translate(0,.8,0);const be=new T.CylinderGeometry(.13,.21,.09,10);be.translate(.02,.92,0);const hg=T.mergeGeometries([paint(hd,'#b98a68'),paint(be,'#1b1a1d')]);
  const cb=new T.InstancedMesh(bg,std({}),Math.max(1,seats.length)),ch=new T.InstancedMesh(hg,std({vertexColors:true}),Math.max(1,seats.length));cb.count=ch.count=seats.length;cb.castShadow=true;
  const cc=['#5a6270','#7a5a4a','#8c8574','#3f4650','#93483a','#4c5f7d','#a59b86','#5d5148'];seats.forEach((s,i)=>cb.setColorAt(i,new T.Color(pick(cc))));cb.frustumCulled=ch.frustumCulled=false;grp.add(cb,ch);
  /* rain */
  if(c.wet){const n=420,p=[],s=[];for(let i=0;i<n;i++){const x=rr(-10,14),y=rr(0,12),z=rr(-4,26);p.push(x,y,z,x,y,z);s.push(0,1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('e',new T.Float32BufferAttribute(s,1));
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:'attribute float e;uniform float t;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*17.,12.)+e*.55;p.x+=e*.05;a=e;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.62,.7,.82,.05+.2*a);}'});own.push(m);const q=new T.LineSegments(g,m);q.frustumCulled=false;grp.add(q);grp.userData.rain=m}
  Object.assign(grp.userData,{lamps,halos,seats,cb,ch,hemi:tri?[c.id==='finale'?'#5d6b7c':'#7d8496','#4c4034',c.id==='finale'?1.5:1.35]:c.wet?['#6e84a4','#2c3038',1.15]:['#8291b8','#40383a',1.3],moon:tri?.35:c.wet?.8:.95,
    dispose(){grp.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose()});for(const m of own){for(const k in m)if(m[k]?.isTexture)m[k].dispose();m.dispose()}haloT.dispose();grp.removeFromParent()}});
  return grp;
}

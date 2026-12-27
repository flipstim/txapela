/* ============================================================
   3. COURTS: textures painted on canvases, geometry merged per
   material, spot lights + fixtures. Everything is built in code.
   ============================================================ */
const rr=(a,b)=>a+(b-a)*Math.random(),pick=a=>a[Math.random()*a.length|0];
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
  village:{base:'#e3dac7',tones:['#f1ead9','#d3c7b0','#c6bba6','#ebdfc8'],dirt:'#5b5145',patch:['#c9c0ae','#f3ecdc','#b3a994'],joint:'#8a7e6b',wear:1.1,marks:260,floor:'#7d776d',ftones:['#928a7e','#666159','#716b61','#8a8275'],line:'#f4eedf',red:'#a31c1c'},
  mouille:{base:'#b9b7ad',tones:['#d2cfc3','#9a9b95','#878d89','#c4beb0'],dirt:'#353c3a',patch:['#8b908d','#d5d1c4','#6f7672'],joint:'#5c625e',wear:1.8,marks:200,floor:'#5c625f',ftones:['#6c726f','#474e4b','#525956','#73726c'],line:'#e6e2d4',red:'#a02420'},
  /* mur à gauche: painted hall, one colour from wall to frontis, lighter band above the line */
  gauche:{base:'#1e3f8c',tones:['#25499c','#19357a','#214292','#2b52a6'],dirt:'#101f48',patch:['#1b397f','#284d9e'],joint:'#142a5c',wear:.25,marks:150,floor:'#50534f',ftones:['#5c5f5b','#464945','#4d504c','#62655f'],line:'#f6f2e6',red:'#f6f2e6',band:'#2f6fc4',contra:['#8c857a','#97907f','#7e776b'],truss:'#8c1c1c',chapa:'cadre',title:['TXAPELA','2026']},
  gauche2:{base:'#15306e',tones:['#1b3a7e','#11285e','#183474','#214388'],dirt:'#0b1838',patch:['#132c65','#1e3e82'],joint:'#0e2150',wear:.25,marks:150,floor:'#50534f',ftones:['#5c5f5b','#464945','#4d504c','#62655f'],line:'#f6f2e6',red:'#f6f2e6',band:'#a81f20',contra:['#8c857a','#97907f','#7e776b'],truss:'#c9c2b2',chapa:'cadre',title:['TXAPELA','FINALA']},
  /* jai alai: black wall and floor, frontis in dark stone blocks, red canvas around it, honey-coloured wood outside the line */
  jaialai:{base:'#23272a',tones:['#2b3033','#1d2123','#282d30','#31373a'],dirt:'#0f1112',patch:['#1f2325','#2e3437'],joint:'#15181a',wear:.4,marks:420,floor:'#121416',ftones:['#181b1d','#0d0f10','#121416','#1d2022'],line:'#f6f3ea',red:'#c92a22',band:'#a81f20',contra:['#8d5424','#7e491d','#99602c'],planks:1,truss:'#9aa1a4',chapa:'toile',block:{base:'#3c4442',tones:['#4a5350','#323a38','#414a47','#56605c'],joint:'#1b201f'},title:['TXAPELA','JAI ALAI'],banner:['CESTA PUNTA','TXAPELA','EUSKAL PILOTA','JAI ALAI']},
  jaialai2:{base:'#0f3a26',tones:['#15462f','#0b2f1e','#113f29','#1a5036'],dirt:'#061a10',patch:['#0d3322','#174a32'],joint:'#092516',wear:.3,marks:380,floor:'#111714',ftones:['#171e1a','#0c100e','#121815','#1c2420'],line:'#f6f3ea',red:'#d2322a',band:'#a81f20',contra:['#844c20','#77431a','#915828'],planks:1,truss:'#8d9496',chapa:'toile',block:{base:'#26533c',tones:['#306248','#1d442f','#2a5a42','#3b6f53'],joint:'#10291b'},title:['TXAPELA','FINALA'],banner:['FINALA','TXAPELDUN','CESTA PUNTA','JAI ALAI']},
  /* trinquets: an old village one in lime plaster and timber, and a modern blue one */
  ancien:{base:'#eee9dc',tones:['#f7f3e8','#dcd5c5','#e2dccd','#f2ede0'],dirt:'#6a6254',patch:['#cfc8b8','#f8f4ea','#c2baa9'],joint:'#8d8472',wear:.7,marks:260,floor:'#4d4e49',ftones:['#595a54','#42433f','#484944','#61615b'],line:'#f7f3e8',red:'#a81c1c',band:'#8f1a1a',truss:'#8a1a19',chapa:'tole',roof:'#a5402c',muret:'#f0ebde',net:'#f3ead6'},
  finale:{base:'#0d5536',tones:['#13613f','#0a482d','#105a39','#196c48'],dirt:'#062a1a',patch:['#0c4c30','#166743'],joint:'#08371f',wear:.25,marks:220,floor:'#4c4d48',ftones:['#575852','#42433f','#494a45','#5e5f58'],line:'#f6f2e6',red:'#f6f2e6',band:'#a81f20',truss:'#c9c2b2',chapa:'tole',roof:'#a11d1e',muret:'#e9e2d2',net:'#f3ead6',roofText:'TXAPELA   -   EUSKAL PILOTA   -   TXAPELA'},
};
function buildCourt(c){
  const P=PAL[c.id],tri=c.spec==='trinquet',ind=!!c.hall,gala=['finale','gauche2','jaialai2'].includes(c.id),grp=new T.Group(),FW=HW+3.3,Lf=L+(c.wb?0:3.3),Rf=c.wr?HW:FW,Lx=c.wl?-HW:-FW,ox=-HW-Lx;
  const own=[];const std=(o,q={})=>{const m=new T.MeshStandardMaterial({roughness:.92,metalness:0,...o});own.push(m);return surface(m,q)},dusk=!ind&&!c.wet;
  const wallT=canvasTex(1024,1024,(x,w,h)=>{plaster(x,w,h,P);speck(x,w,h,20)},{rep:1});
  const M={
    wall:std({map:wallT},{s:.7,n:.55,a:.2}),
    stone:std({map:canvasTex(512,512,(x,w,h)=>{plaster(x,w,h,{...P,base:tri?P.base:'#8f877b',stone:64,wear:1,marks:0});speck(x,w,h,26)},{rep:1}),roughness:.86},{s:1.1,n:1.1,a:.34}),
    wood:std({map:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#5b4330';x.fillRect(0,0,w,h);for(let i=0;i<8;i++){x.fillStyle=rgba(pick(['#6d5139','#4a3626','#7a5c40']),.8);x.fillRect(0,i*32+1,w,30);x.strokeStyle='#2a1d13';x.strokeRect(-2,i*32,w+4,32)}for(let i=0;i<120;i++){x.strokeStyle=rgba('#2a1d13',.25);x.beginPath();const y=rr(0,h);x.moveTo(rr(0,w),y);x.lineTo(rr(0,w),y+rr(-2,2));x.stroke()}speck(x,w,h,18)},{rep:1}),roughness:.68},{s:2.2,n:.5,r:.4,a:.25}),
    truss:std({color:P.truss||'#5b4330',roughness:.55,metalness:c.id==='ancien'?0:.35},{s:2}),band:std({color:P.band||'#555'}),muret:std({color:P.muret||'#777'}),ledge:std({color:P.roof||'#666',roughness:.75}),paint:std({color:P.line,roughness:.7}),concrete:std({color:'#77736c'},{s:.8,n:.8,a:.35}),cut:std({color:'#2b2a2e'}),metal:std({color:'#a89c8e',metalness:.9,roughness:.36},{s:2,r:.6,n:.5}),iron:std({color:'#34363c',metalness:.7,roughness:.45},{s:2}),red:std({color:P.red}),line:std({color:P.line,roughness:.8}),
    roof:std({color:'#b9b4ae',roughness:.82,map:canvasTex(512,512,(x,w,h)=>{x.fillStyle='#4a2418';x.fillRect(0,0,w,h);for(let r=0;r<16;r++)for(let i=-1;i<17;i++){const X=i*32+(r%2)*16,Y=r*32;x.fillStyle=pick(['#8e4a2f','#7c3e28','#a05a3a','#6e3826','#94523a']);x.beginPath();x.roundRect(X+1,Y-6,30,36,[0,0,14,14]);x.fill();const g=x.createLinearGradient(X,0,X+32,0);g.addColorStop(0,'rgba(0,0,0,.35)');g.addColorStop(.4,'rgba(255,220,190,.12)');g.addColorStop(1,'rgba(0,0,0,.4)');x.fillStyle=g;x.fill()}speck(x,w,h,20)},{rep:1})},{s:1.4,n:.8,a:.4}),
    green:std({color:'#0d6b3f'}),flag:std({side:T.DoubleSide,roughness:.8,map:canvasTex(560,400,(x,w,h)=>{x.fillStyle='#d52b1e';x.fillRect(0,0,w,h);x.strokeStyle='#009b48';x.lineWidth=34;x.beginPath();x.moveTo(0,0);x.lineTo(w,h);x.moveTo(w,0);x.lineTo(0,h);x.stroke();x.fillStyle='#ffffff';x.fillRect(w/2-17,0,34,h);x.fillRect(0,h/2-17,w,34);speck(x,w,h,8)})},{s:3,n:.3,a:.12}),
    white:std({color:'#f1ece0',roughness:.9},{s:.6,n:.5,a:.22}),dark:std({color:'#15171b',roughness:.5},{s:.6,n:.3,r:.5,a:.4}),shell:std({color:'#302d29',roughness:.8},{s:.5,n:.5,a:.5}),pane:std({color:'#10141c',roughness:.08,metalness:.4}),
    ground:std({roughness:c.wet?.5:.95,color:c.wet?'#5a5f66':'#b8b0a2',map:canvasTex(1024,1024,(x,w,h)=>{x.fillStyle='#8a8272';x.fillRect(0,0,w,h);for(let r=0;r<40;r++)for(let i=-1;i<34;i++){const X=i*31+(r%2)*15+rr(-2,2),Y=r*25.6+rr(-1,1);x.fillStyle=pick(['#7d776b','#8f8778','#6f6a60','#9a917f','#857a68']);x.beginPath();x.roundRect(X+1.5,Y+1.5,28,22.6,7);x.fill()}blotch(x,w,h,['#4f6a34','#5d7a3c','#43592e'],70,40,210,.5);speck(x,w,h,30)},{rep:1})},{s:.8,n:.9,r:.6,a:.4}),
    win:new T.MeshBasicMaterial({color:new T.Color('#ffb765').multiplyScalar(dusk?1.5:2.4)}),sky2:new T.MeshBasicMaterial({color:new T.Color('#b9c0b4').multiplyScalar(.09)}),lamp:new T.MeshBasicMaterial({color:new T.Color(ind&&c.id!=='ancien'?'#f3f6ff':c.id==='ancien'?'#ffedd0':'#ffd9a0').multiplyScalar(dusk?9:20)}),
  };own.push(M.win,M.sky2,M.lamp);
  const bins={};
  const add=(m,g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=5)=>{                       // world-space UVs, `s` metres per tile
    g=g.index?g.toNonIndexed():g;const e=new T.Euler(rx,ry,rz),q=new T.Quaternion().setFromEuler(e);g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(1,1,1)));
    const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),d=Math.abs(n.getZ(i));let u,v;if(b>=a&&b>=d){u=p.getX(i);v=p.getZ(i)}else if(a>=d){u=p.getZ(i);v=p.getY(i)}else{u=p.getX(i);v=p.getY(i)}uv[i*2]=u/s;uv[i*2+1]=v/s}
    g.setAttribute('uv',new T.BufferAttribute(uv,2));(bins[m]??=[]).push(g)};
  const box=(m,w,h,d,x,y,z,rx,ry,rz,s)=>add(m,new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz,s),cyl=(m,r0,r1,h,x,y,z,rx,ry,rz,n=10)=>add(m,new T.CylinderGeometry(r0,r1,h,n),x,y,z,rx,ry,rz);
  const big=(geo,mat)=>{const m=new T.Mesh(geo,mat);m.receiveShadow=true;m.castShadow=true;grp.add(m);return m};

  /* floor: painted with the falta / pasa lines */
  const fw=Rf-Lx,fz=Lf,pxm=Math.min(84,2300/Lf);
  let pud=null;                                                            // irregular puddles, shared by colour and roughness maps
  if(c.wet){pud=document.createElement('canvas');pud.width=512;pud.height=Math.round(512*fz/fw);const x=pud.getContext('2d'),u=512/fw;x.filter='blur(2.5px)';x.fillStyle='#161b24';for(let i=0;i<17;i++){let X=rr(0,fw),Y=rr(0,fz),a=rr(0,6.3);const R0=rr(.4,1.15);for(let k=0;k<7;k++){a+=rr(-.8,.8);X+=Math.cos(a)*R0*.55;Y+=Math.sin(a)*R0*.55;x.beginPath();x.ellipse(X*u,Y*u,R0*rr(.5,1.15)*u,R0*rr(.35,.8)*u,rr(0,3),0,7);x.fill()}}}
  const ftex=canvasTex(Math.round(fw*pxm),Math.round(fz*pxm),(x,w,h)=>{
    x.fillStyle=P.floor;x.fillRect(0,0,w,h);
    if(P.wood){const pw=.34*pxm;for(let X=0,i=0;X<w;X+=pw,i++){let Y=-rr(0,3)*pxm;while(Y<h){const l=rr(2.4,4.6)*pxm;x.fillStyle=rgba(pick(P.ftones),.6);x.fillRect(X+1,Y+1,pw-1.5,l-1.5);x.strokeStyle=rgba('#3a2918',.6);x.lineWidth=1.2;x.strokeRect(X,Y,pw,l);Y+=l}}blotch(x,w,h,['#5a4028','#b8946a'],40,30,120,.14)}
    else{blotch(x,w,h,P.ftones,150,20,150,c.id==='ancien'?.16:.22);cracks(x,w,h,ind?(c.id==='ancien'?5:0):26,'rgba(30,30,32,.4)',200);x.strokeStyle=ind?'rgba(20,20,22,.22)':'rgba(30,30,32,.4)';x.lineWidth=2;for(let Y=3.5;Y<fz;Y+=3.5){x.beginPath();x.moveTo(0,Y*pxm);x.lineTo(w,Y*pxm);x.stroke()}x.beginPath();x.moveTo((HW+ox)*pxm,0);x.lineTo((HW+ox)*pxm,h);x.stroke();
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
    speck(x,w,h,14)});
  let rough=null;
  if(c.wet)rough=canvasTex(512,768,(x,w,h)=>{x.fillStyle='rgb(0,165,0)';x.fillRect(0,0,w,h);for(let i=0;i<200;i++){x.fillStyle=`rgba(0,${rr(130,230)|0},0,.2)`;x.beginPath();x.arc(rr(0,w),rr(0,h),rr(5,40),0,7);x.fill()}x.drawImage(pud,0,0,w,h);x.globalCompositeOperation='source-atop'},{srgb:false});
  const fg=new T.PlaneGeometry(fw,fz);fg.rotateX(-Math.PI/2);fg.translate(Lx+fw/2,0,fz/2);
  const shine=c.wet?.95:{jaialai:.62,gauche:.4}[c.spec]||(c.id==='finale'?.34:c.id==='ancien'?.3:0),fm=std({map:ftex,roughnessMap:rough,roughness:c.wet?1:{jaialai:.3,gauche:.42}[c.spec]||(c.id==='finale'?.44:ind?.46:.9)},{s:ind?.5:.8,n:ind?.09:.6,r:ind?.34:.3,a:ind?.12:.26,mirror:shine?{k:shine,wet:!!c.wet,edge:c.wr||c.wet?99:HW,dim:1}:null});
  big(fg,fm).layers.set(1);                                                // layer 1 is skipped by the mirror camera

  /* frontis */
  const TOP=c.top,x0=c.wl?-HW-.6:-HW,fr=new T.Shape();fr.moveTo(x0,0);fr.lineTo(HW+(tri?.5:0),0);fr.lineTo(HW+(tri?.5:0),TOP);
  if(c.ped){for(let i=0;i<=20;i++){const X=2.6-5.2*i/20;fr.lineTo(X,TOP+c.ped*Math.max(0,1-(X/2.6)**2))}}fr.lineTo(x0,TOP);fr.closePath();
  if(c.xilo){const X=c.xilo,h=new T.Path();h.moveTo(X.x0,X.y0);h.lineTo(X.x1,X.y0);h.lineTo(X.x1,X.y1);h.lineTo(X.x0,X.y1);h.closePath();fr.holes.push(h)}
  const hallFrontis=(x,X,Y)=>{const lw=12;x.fillStyle=P.line;x.globalAlpha=.92;x.fillRect(X(-HW),Y(TOP)-2,X(HW)-X(-HW),lw);if(!c.wr)x.fillRect(X(HW)-lw,Y(TOP),lw,Y(0)-Y(TOP));   // white frame around the playing area
    if(tri){for(const v of[-1.8,1.6])x.fillRect(X(v)-2,Y(3),4,Y(c.chapa)-Y(3));const q=c.xilo;x.lineWidth=9;x.strokeStyle=P.line;x.strokeRect(X(q.x0)-6,Y(q.y1)-6,X(q.x1)-X(q.x0)+12,Y(q.y0)-Y(q.y1)+12)}x.globalAlpha=1};
  const eg=new T.ExtrudeGeometry(fr,{depth:.8,bevelEnabled:false});eg.translate(0,0,-.8);
  {const p=eg.attributes.position,uv=eg.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+HW+.6)/(W+1.2),p.getY(i)/(TOP+1))}
  const ftx=canvasTex(1536,1080,(x,w,h)=>{plaster(x,w,h,P.block?{...P,...P.block,stone:54,dirt:'#161a19'}:P);const X=v=>(v+HW+.6)/(W+1.2)*w,Y=v=>h-v/(TOP+1)*h;
    if(ind){hallFrontis(x,X,Y);speck(x,w,h,14);return}
    x.globalAlpha=.75;x.fillStyle=P.red;x.fillRect(0,Y(TOP-.3),w,5);x.fillStyle=P.line;for(const v of[-2.75,0,2.75])x.fillRect(X(v)-2,Y(3.2),4,Y(c.chapa)-Y(3.2));x.fillRect(X(-HW),Y(3.2),W/(W+1.2)*w,3);
    x.fillStyle=P.red;x.fillRect(X(-HW),Y(c.chapa+.12),w,7);
    if(c.xilo){const q=c.xilo;x.strokeStyle=P.red;x.lineWidth=11;x.strokeRect(X(q.x0)-7,Y(q.y1)-7,X(q.x1)-X(q.x0)+14,Y(q.y0)-Y(q.y1)+14)}
    // carved lauburu
    x.globalAlpha=.5;x.translate(X(0),Y(c.ped?TOP-.35:TOP-1.25));const s=30;x.fillStyle=rgba(P.dirt,.85);for(let k=0;k<4;k++){x.save();x.rotate(k*Math.PI/2);x.beginPath();x.moveTo(0,0);x.arc(0,-s/2,s/2,Math.PI/2,-Math.PI/2,true);x.arc(0,-s*.75,s/4,-Math.PI/2,Math.PI/2);x.arc(0,-s*.25,s/4,-Math.PI/2,Math.PI/2,true);x.fill();x.restore()}
    x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;speck(x,w,h,18)});
  big(eg,std({map:ftx,bumpMap:P.block||!ind?ftx:null,bumpScale:P.block?.05:.02,roughness:P.block?.7:ind?.7:.88},{s:.7,n:.5,a:.18}));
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
    big(lg,std({map:ltx,roughness:c.spec==='jaialai'?.5:tri?.85:.6},{s:.6,n:ind&&c.id!=='ancien'?.22:.5,r:.35,a:.14}));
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
    if(tb)for(const z of[L*.35,L*.65]){box('win',.06,1.3,1.1,-HW+.01,HL-1.5,z);box('truss',.1,.08,1.2,-HW+.03,HL-1.5,z);box('truss',.1,1.4,.08,-HW+.03,HL-1.5,z);for(const q of[-1,1])box('green',.09,1.5,.62,-HW+.05,HL-1.5,z+q*.92)}
    if(tb){const m=new T.Mesh(new T.PlaneGeometry(2.3,1.64),M.flag);m.rotation.y=Math.PI/2;m.position.set(-HW+.03,HL-1.45,L*.1);m.receiveShadow=true;grp.add(m);sign(['EUSKAL PILOTA','TRINKETA'],L*.62,c.gal.wall*.62,LX+.012,c.gal.wall*.5,L*.5,'x',P.muret,P.red)}
    if(c.wr){const PY=.95;box('muret',.18,PY,L+.2,HW+.09,PY/2,L/2);box('paint',.24,.07,L+.2,HW+.09,PY,L/2);                                         // right wall, cut down for the camera
      for(let z=0;z<=L+.01;z+=L/6){box(tb?'red':'concrete',.42,1.25,.42,HW+.42,.62,z);box('cut',.44,.05,.44,HW+.42,1.27,z)}
      box('wood',7,.2,L+1,HW+3.7,.0,L/2);for(let r=0;r<4;r++){box('wood',.7,.42+r*.24,L-1,HW+1.8+r*1.25,(.42+r*.24)/2,L/2);box('wood',.6,.1+r*.24,L-1,HW+2.45+r*1.25,(.1+r*.24)/2,L/2)}}
    else{box('band',.14,.6,L,FW+.1,.3,L/2);box('paint',.18,.06,L,FW+.1,.62,L/2);for(let z=0;z<=L+.01;z+=L/8)box('iron',.1,1,.1,FW+.1,.5,z);for(let r=0;r<6;r++){box('concrete',1.05,.4+r*.3,L-1.5,FW+1.3+r*1.05,.2+r*.15,L/2);for(let z=1.2;z<L-1;z+=.62){box('band',.42,.05,.5,FW+1.4+r*1.05,.46+r*.3,z);box('band',.06,.34,.5,FW+1.64+r*1.05,.62+r*.3,z)}}}
    box('wall',W+.6,.85,.6,-.2,.42,L+.3);box('paint',W+.6,.05,.6,-.2,.87,L+.3);
    /* the hall around the court: far wall, frontis side, glazed strip, columns and gangways, all kept in the shade */
    {const H0=17,x=-HW-1.5,zf=-1.6;box('shell',.4,H0,L+44,x,H0/2,L/2+18);box('shell',60,H0,.4,x+30,H0/2,zf);box('dark',74,.1,L+52,x+36.8,-.12,L/2+22);
      for(let z=-1;z<L+36;z+=4.6){box('truss',.35,H0,.5,x+.35,H0/2,z);box('sky2',.05,1.5,3.4,x+.22,13.2,z+2.3)}
      for(let k=x+4;k<x+58;k+=4.6){box('truss',.5,H0,.35,k,H0/2,zf+.35);box('sky2',3.4,1.5,.05,k+2.3,13.2,zf+.22)}
      for(let z=L+1.6,r=0;r<5;r++){box('concrete',12,.34*(r+1),1,-HW+6,.17*(r+1),z+1.4+r);for(let i=0;i<20;i++)if(i!==9&&i!==10)box(tb?'wood':'band',.46,.34,.08,-HW+.5+i*.58,.34*(r+1)+.36,z+1.78+r);for(let i=0;i<20;i++)if(i!==9&&i!==10)box(tb?'wood':'band',.46,.06,.42,-HW+.5+i*.58,.34*(r+1)+.2,z+1.5+r)}}
    /* the ikurrina, hung above the left wall and beside the frontis */
    {const fl=(x,y,z,ry)=>{const m=new T.Mesh(new T.PlaneGeometry(3.6,2.57),M.flag);m.position.set(x,y,z);m.rotation.y=ry;m.receiveShadow=true;grp.add(m)};M.flag.emissive.set('#ffffff');M.flag.emissiveMap=M.flag.map;M.flag.emissiveIntensity=.12;fl(FW+2.6,7.6,-1.3,0)}
    const wm=tb?['#fff0da','#ffecd2','#fff3e2']:c.spec==='jaialai'?['#fff1d8','#ffeed0','#fff4e2']:['#f4f1e6','#f1eee2','#f7f5ee'],k={ancien:1.12,finale:1.12,gauche:1.12,gauche2:1.08,jaialai:1.3,jaialai2:1.25}[c.id];
    const q=k*((HL-1.05)/6.35)**2*(L>25?1.1:1);[470,440,430].forEach((I,i)=>lamp(-HW+3.9,HL-(tb?1.05:.35),ZB[i],i?-.3:-.9,i?0:.6,i?ZB[i]+.2:ZB[0]-1.6,wm[i],I*q,1.22,.4));
    for(const l of lamps){const[x,y,z]=l.p;if(tb){cyl('iron',.02,.02,.7,x,y+.5,z);add('iron',new T.ConeGeometry(.52,.36,16,1,true),x,y+.12,z);add('lamp',new T.SphereGeometry(.2,12,8),x,y,z)}
      else{for(const d of[-.8,.8])cyl('iron',.02,.02,1.4,x,y+.8,z+d);box('iron',.5,.09,2.3,x,y+.13,z);box('lamp',.44,.1,2.2,x,y+.03,z)}}                    // LED battens
  }else{ /* ---- fronton: village square ---- */
    box('stone',.35,.55,Lf,-FW-.1,.27,Lf/2);
    box('stone',.35,.55,Lf,FW+.1,.27,Lf/2);box('stone',FW*2,.55,.35,0,.27,Lf+.1);
    for(let i=0;i<9;i++){const x=-FW+1+i*2.2;box('stone',.55,i%2?1:1.35,.55,x,.5,Lf+1.1);box('cut',.56,.05,.56,x,i%2?1.02:1.2,Lf+1.1)}
    for(let r=0;r<4;r++)box('stone',1.05,.4+r*.3,Lf-3,FW+1.3+r*1.05,.2+r*.15,Lf/2);
    box('ground',340,.1,340,0,-.12,0,0,0,0,7);
    for(const[x,z]of[[-HW-2.5,6.2],[-HW-2.5,15.5]]){cyl('iron',.1,.14,11,-FW-.7,5.5,z,0,0,0);box('iron',1.6,.12,.12,-FW,10.4,z);box('iron',.5,.5,1.7,x,10.2,z,0,0,-.5);for(const q of[-.5,0,.5])add('lamp',new T.SphereGeometry(.2,10,8),x+.17,10,z+q)}
    {const x=HW+3.4,z=1.4;cyl('iron',.1,.14,11,x+.5,5.5,z-1.2);box('iron',1.7,.5,.5,x,10.2,z,.5,0,0);for(const q of[-.5,0,.5])add('lamp',new T.SphereGeometry(.2,10,8),x+q,10,z+.16)}
    const w=c.wet?['#ffe6bd','#ffd9a4','#dfe6f0']:['#ffd29a','#ffc88a','#ffdcae'];
    if(dusk){const d=[-.80,.47,.37],D=70;lamps.push({p:[d[0]*D,d[1]*D,10+d[2]*D],t:[0,0,10],col:'#ffd6ac',I:15*D*D,ang:.34,pen:.05,near:30,far:120,fixed:1});lamp(-HW-2.3,10,6.2,.6,.8,2.4,w[0],330,.98,.45);lamp(HW+3.4,10,1.6,-1.4,0,8.6,w[2],260,.85)}
    else{lamp(-HW-2.3,10,6.2,.6,.8,2.4,w[0],1250,.98,.45);lamp(-HW-2.3,10,15.5,.4,0,13,w[1],1180,.98,.45);lamp(HW+3.4,10,1.6,-1.4,0,8.6,w[2],820,.85)}
    const flag=(x,y,z,w,h,ry)=>{cyl('iron',.05,.07,y+h*.6,x,(y+h*.6)/2,z);const g=new T.PlaneGeometry(w,h,28,10),q=g.attributes.position;for(let i=0;i<q.count;i++){const a=q.getX(i)/w+.5;q.setZ(i,Math.sin(a*8+q.getY(i)*.6)*.2*a);q.setX(i,q.getX(i)+w/2);q.setY(i,q.getY(i)-a*a*.25)}g.computeVertexNormals();const m=new T.Mesh(g,M.flag);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;grp.add(m)};
    const house=(x,z,w0,d,h,ry,jn='red')=>{const g0=(m,W0,H0,D0,a,b,e,rz=0,rx=0)=>{const cs=Math.cos(ry),sn=Math.sin(ry);box(m,W0,H0,D0,x+a*cs+e*sn,b,z-a*sn+e*cs,rx,ry,rz)};
      g0('white',w0,h,d,0,h/2,0);for(const q of[-1,1])for(let y=.3;y<h-.2;y+=.62)g0('stone',.34+.14*(Math.round(y/.62)%2),.46,.14,q*(w0/2-.2),y,d/2+.02);g0('stone',1.3,2.3,.1,0,1.15,d/2+.03);g0(jn,.95,2.05,.06,0,1.02,d/2+.1);const rl=w0*.62;g0('roof',rl,.22,d+1,-w0*.27,h+w0*.12,0,.46);g0('roof',rl,.22,d+1,w0*.27,h+w0*.12,0,-.46);for(let i=0;i<4;i++)g0(jn,.16,h*.55,.08,-w0*.42+i*w0*.28,h*.72,d/2+.03);g0(jn,w0,.16,.08,0,h*.46,d/2+.03);g0(jn,w0,.16,.08,0,h*.97,d/2+.03);
      for(let i=0;i<3;i++)for(let j=0;j<2;j++)if(i!==1||j){const a=-w0*.28+i*w0*.28,b=h*.24+j*h*.42;g0(Math.random()<.5?'win':'pane',.7,1,.04,a,b,d/2+.05);g0('paint',.05,1,.07,a,b,d/2+.06);g0('paint',.7,.05,.07,a,b,d/2+.06);for(const q of[-1,1])g0(jn,.36,1.08,.07,a+q*.56,b,d/2+.07)}};
    flag(-HW-2.2,5.6,3.4,2.5,1.8,.5);flag(HW+1.6,5.4,-1.2,2.5,1.8,.35);house(-9,-13,8,6,5.5,.1);house(1.5,-15,9,6,6.2,-.05,'green');house(12,-11,7.5,6,5,-.25);house(20,-5,7,6,5,-.6,'green');house(-19,-2,7,7,5.4,1.35);house(-19.5,10,8,7,5.8,1.6,'green');house(-18.5,22,7,7,5,1.75);house(9,-22,8,6,7,0);
    box('white',3,13,3,-15,6.5,-14);box('stone',3.4,.4,3.4,-15,13,-14);add('roof',new T.ConeGeometry(2.4,3,4),-15,14.7,-14,0,.78,0);
    /* plane trees: cards of leaves on rounded crowns, with outward normals so they shade as one mass */
    const lt=canvasTex(128,128,(x)=>{x.clearRect(0,0,128,128);for(let i=0;i<26;i++){x.save();x.translate(rr(18,110),rr(18,110));x.rotate(rr(0,6.3));const g=rr(.75,1.25);x.fillStyle=`rgb(${74*g|0},${96*g|0},${44*g|0})`;x.beginPath();x.moveTo(0,-13);x.quadraticCurveTo(12,-3,0,14);x.quadraticCurveTo(-12,-3,0,-13);x.fill();x.restore()}}),lp=[],ln=[],lu=[],lc=[],li=[],v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
    for(const[x,z]of[[-9.5,4],[-9.6,12.5],[-9.4,20.5],[7.5,-5.5],[14.5,-1.5],[-3.5,-7],[-13,28],[3,-9.5]]){const X=x<-9?x-2.6:x,H0=rr(3.2,3.9);cyl('wood',.15,.27,H0,X,H0/2,z,rr(-.04,.04),0,rr(-.04,.04));for(let i=0;i<4;i++)cyl('wood',.05,.1,1.9,X+Math.cos(i*1.6)*.55,H0+.6,z+Math.sin(i*1.6)*.55,Math.sin(i*1.6)*.7,0,-Math.cos(i*1.6)*.7);
      for(let q=0;q<9;q++){const cx=X+rr(-1.35,1.35),cy=H0+rr(.7,2.5),cz=z+rr(-1.35,1.35),R0=rr(.75,1.15);for(let i=0;i<74;i++){v.set(rr(-1,1),rr(-1,1),rr(-1,1)).normalize();const r=R0*rr(.55,1.02),s0=rr(.2,.36);a.set(rr(-1,1),rr(-1,1),rr(-1,1)).cross(v).normalize();b.crossVectors(v,a).addScaledVector(v,rr(-.7,.7)).normalize();const n=lp.length/3,sh=.35+.65*Math.max(0,.5+.5*v.y)*(r/R0);
          for(const[p,t]of[[-1,-1],[1,-1],[1,1],[-1,1]]){lp.push(cx+v.x*r+(a.x*p+b.x*t)*s0,cy+v.y*r*.8+(a.y*p+b.y*t)*s0,cz+v.z*r+(a.z*p+b.z*t)*s0);ln.push(v.x,v.y,v.z);lu.push(p*.5+.5,t*.5+.5);lc.push(sh,sh,sh*.9)}li.push(n,n+1,n+2,n,n+2,n+3)}}}
    const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));lg.setAttribute('normal',new T.Float32BufferAttribute(ln,3));lg.setAttribute('uv',new T.Float32BufferAttribute(lu,2));lg.setAttribute('color',new T.Float32BufferAttribute(lc,3));lg.setIndex(li);
    const lm=new T.Mesh(lg,std({map:lt,alphaTest:.45,vertexColors:true,side:T.DoubleSide,roughness:.75,color:c.wet?'#8a97a6':'#ffffff'},{s:1,n:0,a:.4}));lm.castShadow=lm.receiveShadow=true;grp.add(lm);
  }
  for(const m in bins){const g=T.mergeGeometries(bins[m]);const q=new T.Mesh(g,M[m]);q.receiveShadow=true;q.castShadow=!['lamp','win','dark','shell','sky2','pane','ground'].includes(m);if(m==='dark'||m==='ground')q.layers.set(1);if(m==='iron')q.castShadow=false;grp.add(q);bins[m].forEach(x=>x.dispose())}

  /* light shafts + halos, kept small so nothing hazes the court */
  const coneM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:new T.Color('#ffd9a0')},k:{value:ind?.035:.06}},vertexShader:'varying float v;varying vec3 n,e;void main(){v=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float k;varying float v;varying vec3 n,e;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*k*pow(max(v,0.),2.2)*f*f,1.);}'});own.push(coneM);
  const haloT=canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);const w=!ind||c.id==='ancien'?['255,225,170','255,200,130','255,190,110']:['240,244,255','205,218,245','170,190,235'];g.addColorStop(0,`rgba(${w[0]},1)`);g.addColorStop(.25,`rgba(${w[1]},.32)`);g.addColorStop(1,`rgba(${w[2]},0)`);x.fillStyle=g;x.fillRect(0,0,64,64)});
  const haloM=new T.MeshBasicMaterial({map:haloT,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.22});own.push(haloM);const halos=[];
  for(const l of lamps){const a=new T.Vector3(...l.p),b=new T.Vector3(...l.t),d=b.clone().sub(a),len=5.2,g=new T.ConeGeometry(Math.tan(l.ang*.62)*len,len,28,1,true);g.translate(0,-len/2,0);const m=new T.Mesh(g,coneM);m.position.copy(a);m.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),d.normalize());m.visible=false;cones.push(m);if(l.fixed)continue;grp.add(m);
    const h=new T.Mesh(new T.PlaneGeometry(3.4,3.4),haloM);h.position.copy(a);grp.add(h);halos.push(h);h.layers.set(1)}
  /* ghost of the cut-away walls: flares only where the ball touches it */
  if(c.wb){const gm=o=>{const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{h:{value:new T.Vector3(0,0,0)},a:{value:0}},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 h;uniform float a;varying vec3 w;void main(){float d=distance(w,h);float g=smoothstep(2.4,0.,d)*a;vec2 q=abs(fract((w.xy+w.zz)*vec2(1.4))-.5);float l=step(.44,max(q.x,q.y));gl_FragColor=vec4(.95,.86,.68,g*(.16+.4*l));}'});own.push(m);const q=new T.Mesh(o,m);grp.add(q);return m};
    const a=new T.PlaneGeometry(L,HL-.9);a.rotateY(Math.PI/2);a.translate(HW,HL/2+.45,L/2);const b=new T.PlaneGeometry(W,HL-.8);b.translate(0,HL/2+.4,L);grp.userData.ghost={errebot:gm(b)};if(c.wr)grp.userData.ghost.parea=gm(a)}

  /* crowd */
  const seats=[];if(c.wr){for(let r=0;r<4;r++)for(let z=1;z<L-1;z+=.66)if(Math.random()<(gala?.95:.55))seats.push([HW+1.75+r*1.25+rr(-.08,.08),r*.24+.42,z+rr(-.15,.15)])}
  else for(let r=0;r<(ind?6:4);r++)for(let z=1.6;z<Lf-1.4;z+=.66)if(Math.random()<(c.wet?.32:gala?.94:.72))seats.push([FW+1.25+r*1.05+rr(-.1,.1),.4+r*.3,z+rr(-.18,.18)]);
  if(ind)for(let r=0;r<5;r++)for(let i=0;i<20;i++)if(i!==9&&i!==10&&Math.random()<(gala?.93:.7))seats.push([-HW+.5+i*.58+rr(-.04,.04),.34*(r+1)+.24,L+3.05+r,-.5]);
  if(c.gal)for(let z=1.2;z<L-1;z+=.95)if(Math.random()<(gala?.8:.6))seats.push([-HW+.62,.3,z+rr(-.2,.2),1]);   // spectators behind the nets
  /* one seated spectator, facing the court: clothes take the colour of the instance, the rest is painted */
  const paint=(g,h)=>{g=g.index?g.toNonIndexed():g;const k=new T.Color(h),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
  const limb=(p,q,r0,r1,h)=>{const a=new T.Vector3(...p),b=new T.Vector3(...q),d=b.clone().sub(a),g=new T.CylinderGeometry(r1,r0,d.length(),8,1);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return paint(g,h)},orb=(x,y,z,a,b,d,h,n=10)=>{const g=new T.SphereGeometry(1,n,8);g.scale(a,b,d);g.translate(x,y,z);return paint(g,h)};
  const PN0='#8f8a80',SK='#c08a66',bg=T.mergeGeometries([orb(.0,.33,0,.125,.24,.165,'#fff',12),orb(-.01,.47,0,.1,.12,.205,'#fff',12),orb(.02,.1,0,.14,.12,.17,PN0),...[-1,1].flatMap(k=>[limb([-.01,.5,.19*k],[-.08,.26,.235*k],.056,.05,'#fff'),limb([-.08,.26,.235*k],[-.3,.17,.12*k],.047,.038,'#eee'),limb([0,.09,.09*k],[-.4,.1,.11*k],.082,.066,PN0),limb([-.4,.1,.11*k],[-.38,-.3,.11*k],.062,.05,PN0),orb(-.43,-.32,.11*k,.11,.045,.05,'#1c1a19',8)])]);
  const hg=T.mergeGeometries([limb([0,.5,0],[-.012,.66,0],.052,.05,SK),orb(-.012,.592,0,.085,.034,.082,'#b51f20',12),orb(-.082,.555,0,.03,.045,.04,'#b51f20',8),orb(-.022,.735,0,.092,.115,.078,SK,12),orb(-.115,.725,0,.018,.022,.014,SK,6),orb(0,.772,0,.096,.092,.084,'#2a1d15',12),orb(-.31,.165,.1,.045,.032,.034,SK,6),orb(-.31,.165,-.1,.045,.032,.034,SK,6),orb(.0,.845,0,.135,.035,.13,'#17161a',14)]);
  const cb=new T.InstancedMesh(bg,std({vertexColors:true,roughness:.85},{s:3}),Math.max(1,seats.length)),ch=new T.InstancedMesh(hg,std({vertexColors:true,roughness:.6},{s:3}),Math.max(1,seats.length));cb.count=ch.count=seats.length;cb.castShadow=cb.receiveShadow=ch.receiveShadow=true;
  const cc=['#d9d3c6','#e4dfd3','#cfc8b9','#ded8cb','#e4dfd3','#d4cdbe','#a3231f','#0f6b41','#4a4640','#d9d3c6'];seats.forEach((s,i)=>cb.setColorAt(i,new T.Color(pick(cc))));cb.frustumCulled=ch.frustumCulled=false;grp.add(cb,ch);
  /* rain */
  if(c.wet){const n=1500,p=[],s=[];for(let i=0;i<n;i++){const x=rr(-10,14),y=rr(0,12),z=rr(-4,26);p.push(x,y,z,x,y,z);s.push(0,1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('e',new T.Float32BufferAttribute(s,1));
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:'attribute float e;uniform float t;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*17.,12.)+e*.55;p.x+=e*.05;a=e;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.8,.88,1.,.03+.16*a);}'});own.push(m);const q=new T.LineSegments(g,m);q.frustumCulled=false;grp.add(q);grp.userData.rain=m}
  /* sky, haze, reflections and colour grade of each court */
  const skyO=dusk?{top:['#3f7cc0',1.0],mid:['#a9c4dc',1.0],hor:['#f3dcc0',1.15],sun:['#ffbf85',1.1],dir:[-.80,.25,-.55],night:0}:{top:['#0c1626',.5],mid:['#1d2c44',.55],hor:['#4a5468',.6],sun:['#8fa6c8',.16],dir:[-.5,.6,-.6],night:1};
  let sky=null;if(!ind){sky=skyMat(skyO);own.push(sky);const m=new T.Mesh(new T.SphereGeometry(100,48,24),sky);m.frustumCulled=false;m.renderOrder=-1;m.position.y=-2;grp.add(m)}
  const LOOK={village:{ex:.9,air:.00007,con:.36,sat:1.14,sh:[.93,1,1.05],hi:[1.01,1,.97],vig:.45},mouille:{ex:.95,air:.0012,con:.42,sat:1.04,sh:[.92,1.0,1.06],hi:[1.05,1.01,.94],vig:.6},
    gauche:{ex:.95,air:.0005,con:.36,sat:1.1,sh:[.92,1.0,1.06],hi:[1.04,1.01,.94]},gauche2:{ex:.95,air:.0006,con:.38,sat:1.1,sh:[.92,1.0,1.06],hi:[1.06,1.01,.92]},
    jaialai:{ex:.94,air:.0007,con:.42,sat:1.12,sh:[.92,1.0,1.06],hi:[1.08,1,.9],vig:.62},jaialai2:{ex:.94,air:.0008,con:.42,sat:1.12,sh:[.92,1.0,1.06],hi:[1.1,1.01,.86],vig:.62},
    ancien:{ex:.86,air:.0007,con:.38,sat:1.14,sh:[.93,1.0,1.05],hi:[1.02,1,.97],vig:.55},finale:{ex:.95,air:.0007,con:.38,sat:1.1,sh:[.92,1.0,1.06],hi:[1.07,1.01,.9]}}[c.id];
  Object.assign(grp.userData,{lamps,halos,cones,seats,cb,ch,sky,look:LOOK,mirror:!!shine,envI:dusk?1.0:c.wet?.9:c.id==='ancien'?.72:.62,fog:dusk?['#b9c2c0',.0030]:c.wet?['#1b2536',.013]:['#0a0c11',.006],env:ind?{floor:P.floor,wall:P.base,lamp:c.id==='ancien'?'#fff0d8':'#fff4e0',lk:c.id==='ancien'?22:26}:{sky,floor:dusk?'#8a7460':'#20242c',fk:dusk?.5:.4},
    hemi:ind?[c.id==='ancien'?'#c6cbd0':'#a7b3c8','#4c463e',c.id==='ancien'?.7:.42]:c.wet?['#6e84a4','#2c3038',.35]:['#a9c0dc','#6f6a4c',.45],moon:ind?.14:c.wet?.7:.0,
    dispose(){grp.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose()});for(const m of own){for(const k in m)if(m[k]?.isTexture)m[k].dispose();m.dispose()}haloT.dispose();grp.removeFromParent()}});
  return grp;
}

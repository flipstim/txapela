/* ============================================================
   2. IMAGE: surface detail, environment lighting, and the film
   pipeline (occlusion, light in the air, lens, bloom, grade).
   ============================================================ */
const T=THREE;
/* one tiling texture feeds every material: slope of a height field in rg, the height in b, a second noise in a */
const DETAIL=(()=>{const n=256,h=new Float32Array(n*n),g=new Float32Array(n*n);
  const layer=(out,f,a,seed)=>{const r=new Float32Array(f*f);let s=seed;for(let i=0;i<r.length;i++){s=(s*16807+7)%2147483647;r[i]=s/2147483647-.5}
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=u|0,j=v|0,a0=u-i,b0=v-j,p=a0*a0*(3-2*a0),q=b0*b0*(3-2*b0),i1=(i+1)%f,j1=(j+1)%f;out[y*n+x]+=a*((r[j*f+i]*(1-p)+r[j*f+i1]*p)*(1-q)+(r[j1*f+i]*(1-p)+r[j1*f+i1]*p)*q)}};
  let a=1;for(const f of[4,8,16,32,64,128]){layer(h,f,a,f*77+1);layer(g,f,a,f*131+5);a*=.62}
  const d=new Uint8Array(n*n*4),c=v=>Math.max(0,Math.min(255,Math.round(128+v)));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const o=(y*n+x)*4,p=(X,Y)=>h[(Y+n)%n*n+(X+n)%n];d[o]=c((p(x+1,y)-p(x-1,y))*330);d[o+1]=c((p(x,y+1)-p(x,y-1))*330);d[o+2]=c(p(x,y)*150);d[o+3]=c(g[y*n+x]*150)}
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t})();
/* planar reflection shared by the polished floors and the puddles; the blur follows the roughness of the floor */
const MIRROR={tR:{value:null},mR:{value:new T.Matrix4()},on:{value:1},t:{value:0}};
/* close-up detail of the pilotari, painted per pixel in the bind pose (metres), so it stays sharp at any distance.
   P = position, dC = colour, dR = roughness, dB = relief height whose slope bends the normal */
const PAINT_LIB=`float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
  float aa(float d,float w){float e=max(fwidth(d),1e-5);return clamp((w-abs(d))/e+.5,0.,1.)*min(1.,2.*w/e);}            // antialiased line of half width w around d=0
  float stitch(float d,float along,float w){float a=along*230.;return aa(d,w)*mix(smoothstep(.12,.3,abs(fract(a)-.5)*2.),.8,smoothstep(.2,.6,fwidth(a)));}
  float rib(float x){return sin(x)*(1.-smoothstep(.8,2.2,fwidth(x)));}
  float fine(float f){return 1.-smoothstep(.25,.7,f);}
  vec2 grid(vec3 P,vec3 N){vec3 a=abs(N);return a.y>.75?P.xz:a.x>a.z?P.zy:P.xy;}`;
const PAINT={
  Skin:`float ax=abs(P.x);vec2 g=grid(P,vWn);float px_=fwidth(P.y)+fwidth(P.x);
    float pore=nn(g*1500.)*.6+nn(g*3100.)*.4;dB+=(pore-.5)*.00022*fine(px_*1500.);dC*=1.+(nn(g*70.)-.5)*.16+(pore-.5)*.12*fine(px_*1500.);dC=mix(dC,dC*vec3(1.1,.8,.74),smoothstep(.55,.8,nn(g*28.+4.))*.35);dR+=(pore-.5)*.18;
    if(P.y>1.58){float f=smoothstep(.03,.06,P.z);
      /* lips */ float my=P.y-1.6572+.35*ax*ax*20.*.05,cup=.0022*exp(-pow((ax-.006)/.004,2.))-.0016*exp(-pow(ax/.0025,2.));float up_=.0074*(1.-pow(ax/.0262,2.))+cup,lo_=.0092*(1.-pow(ax/.0235,2.));
      float lip=f*(my>0.?smoothstep(0.,.0016,up_-my):smoothstep(0.,.002,lo_+my))*step(ax,.0262);dC=mix(dC,vec3(.36,.115,.09)*(.85+.3*nn(vec2(P.x*900.,P.y*90.))),lip*.72);dR-=lip*.16;dC*=1.-.8*f*aa(my,.0007)*step(ax,.0255);dB+=lip*.0004*nn(vec2(P.x*1100.,P.y*120.));
      /* brows and lashes: strokes that follow the arch */ float by=1.7455+.055*(ax-.011)-2.1*pow(max(ax-.03,0.),2.)*12.,bt=(ax-.0105)/.0405,bw=.0044*(1.-bt*.55);float st=nn(vec2(ax*1500.+(P.y-by)*900.,(P.y-by)*160.));
      float br=f*step(0.,bt)*step(bt,1.)*smoothstep(1.,.35,abs(P.y-by)/bw)*smoothstep(0.,.12,bt)*smoothstep(1.,.8,bt);dC=mix(dC,hairC*.55,br*smoothstep(.2,.62,st+.18));dB+=br*st*.0008;
      float ey=(ax-.0312)/.0152,lid=1.7225+.0066*(1.-ey*ey);dC=mix(dC,vec3(.022,.012,.009),f*step(abs(ey),1.)*smoothstep(.0021,.0006,abs(P.y-lid)));dC*=1.-.3*f*exp(-pow((P.y-1.7115)/.004,2.))*step(abs(ey),1.1);
      /* beard shadow: thousands of short hairs */ float bz=smoothstep(1.674,1.652,P.y+ (ax<.03?0.:-.018))*smoothstep(-.02,.01,P.z)*smoothstep(1.592,1.612,P.y)+f*smoothstep(.007,.003,abs(P.y-1.6725))*step(ax,.03)*.8;bz*=1.-lip;
      float sb=smoothstep(.52,.75,nn(g*vec2(1900.,1300.)));dC=mix(dC,dC*vec3(.6,.6,.64),clamp(bz,0.,1.)*beard*.55);dC=mix(dC,hairC*.7,clamp(bz,0.,1.)*beard*sb*.6*fine(px_*1300.));dB+=bz*beard*sb*.00025;
      /* nostrils, folds */ dC*=1.-.85*f*smoothstep(.0042,.0022,length(vec2(ax-.0068,(P.y-1.6815)*1.4)))*step(.09,P.z);dC*=1.-.16*f*aa(ax-.021-(1.684-P.y)*.62,.0016)*step(1.655,P.y)*step(P.y,1.686);
      dC*=1.-.10*f*(aa(P.y-1.768-.004*cos(P.x*60.),.0006)+aa(P.y-1.776-.004*cos(P.x*52.),.0006))*step(ax,.04);dR-=.1*f*smoothstep(.02,.0,ax)*step(1.68,P.y);}
    else if(P.y<1.24){/* forearm hair, veins, knuckles, nails */float s=smoothstep(.6,.8,nn(vec2(g.x*900.+g.y*260.,g.y*120.)));dC=mix(dC,hairC,s*.26*smoothstep(.9,.98,P.y)*step(P.y,1.2)*fine(px_*700.));
      dC=mix(dC,dC*vec3(1.12,.84,.78),smoothstep(.93,.86,P.y)*.4);}`,
  Eyes:`vec2 e=vec2(abs(P.x)-.0308,P.y-1.7205);float r=length(e),t=atan(e.y,e.x);dC=vec3(.72,.68,.64)*(1.-.45*smoothstep(.006,.014,abs(e.x)))*(1.-.5*smoothstep(.001,.006,e.y));dC=mix(dC,vec3(.62,.2,.16),smoothstep(.72,.8,nn(vec2(t*9.,r*900.)))*smoothstep(.009,.014,r)*.4);
    float ir=smoothstep(.0074,.0068,r);vec3 ic=mix(irisC*1.5,irisC*.55,smoothstep(.002,.007,r))*(.7+.6*nn(vec2(t*14.,r*260.)));ic*=smoothstep(.0076,.0056,r)*.8+.2;dC=mix(dC,ic,ir);dC*=1.-.97*smoothstep(.0031,.0026,r);dR=.05;`,
  Shirt:`vec2 g=grid(P,vWn);float px_=length(fwidth(g)),wv=sin(g.x*3900.)*sin(g.y*3900.);dB+=wv*.00010*fine(px_*620.);dC*=1.+wv*.05*fine(px_*620.);dC*=1.+(nn(g*38.)-.5)*.08;
    float ax=abs(P.x),slv=smoothstep(.55,.75,vColor.a)*step(P.y,1.40),ph=atan(P.z,P.x);
    /* cuffs and collar in the colours of the team, twin needle stitching */
    float cuff=slv*smoothstep(1.2858,1.2850,P.y);dC=mix(dC,teamC*(.92+.08*rib(P.y*2600.)),cuff);float ht=slv*(stitch(P.y-1.3045,ph*.06+P.z,.0007)+stitch(P.y-1.3085,ph*.06+P.z,.0007));dB-=slv*aa(P.y-1.3,.0011)*.0010;
    vec3 q0=P-vec3(0.,1.6,-.012),qd=vec3(0.,-.13,-.008);float t0=clamp(dot(q0,qd)/dot(qd,qd),0.,1.),cd=length(q0-qd*t0)-mix(.073,.07,t0);float col=smoothstep(.0098,.0090,cd)*step(1.40,P.y)*(1.-slv);col=max(col,step(0.,P.z)*smoothstep(.0145,.0137,ax)*step(1.353,P.y)*step(P.y,1.53));dC=mix(dC,teamC*(.92+.08*rib(ph*300.)),col);ht+=stitch(cd-.0135,ph*.09,.0007)*step(1.40,P.y)*(1.-slv);
    /* shoulder and side seams, placket with buttons, chest pocket */
    float sh=aa(P.z+.012,.0009)*step(1.44,P.y)*step(ax,.2),sd=aa(P.z,.0009)*step(P.y,1.36)*(1.-slv)*step(.12,ax),arm=step(vColor.a,.9)*aa(ax-.183-(1.46-P.y)*.05,.0010)*step(1.32,P.y)*step(P.y,1.51);dB-=(sh+sd+arm)*.0012;dC*=1.-.24*(sh+sd+arm);ht+=step(vColor.a,.9)*stitch(ax-.178-(1.46-P.y)*.05,P.y,.0006)*step(1.32,P.y)*step(P.y,1.5);
    if(P.z>.02){float pl=step(1.352,P.y)*step(P.y,1.49);dB-=pl*aa(ax-.0135,.0010)*.0010;dC*=1.-.2*pl*aa(ax-.0135,.0010);ht+=pl*stitch(ax-.0112,P.y,.0006);for(int i=0;i<3;i++){float d=length(vec2(P.x,P.y-1.372-float(i)*.038));float b=smoothstep(.0052,.0047,d);dC=mix(dC,vec3(.78,.75,.68)*(1.-.75*smoothstep(.0011,.0007,min(length(vec2(ax-.0014,abs(P.y-1.372-float(i)*.038)-.0014)),1.))),b);dR=mix(dR,.25,b);dB+=b*.0012;dC*=1.-.35*aa(d-.0056,.0009);}}
    dC=mix(dC,dC*.72,ht);dB-=ht*.0005;`,
  Body:`vec2 g=grid(P,vWn);float px_=length(fwidth(g)),tw=sin((g.x+g.y)*2600.);dB+=tw*.00011*fine(px_*520.);dC*=1.+tw*.05*fine(px_*520.);dC*=1.+(nn(g*30.)-.5)*.10;float ax=abs(P.x),lx=ax-.108;
    float out_=aa(P.z+.002,.0010)*step(.0,lx)*step(P.y,1.0),in_=aa(P.z+.002,.0010)*step(lx,0.)*step(P.y,.82);dB-=(out_+in_)*.0012;dC*=1.-.26*(out_+in_);float st=(stitch(P.z-.004,P.y,.0006)+stitch(P.z-.0075,P.y,.0006))*step(0.,lx)*step(P.y,1.);
    float pk=aa(P.z-.03-(P.y-.93)*.62,.0010)*step(.105,ax)*step(.895,P.y)*step(P.y,.99);dC*=1.-.5*pk;dB-=pk*.0016;
    if(P.z<-.02){vec2 b=vec2(ax-.083,P.y-.925);float bx=max(abs(b.x)-.036,abs(b.y)-.04+.012*abs(b.x)/.036*step(b.y,0.));dC*=1.-.22*aa(bx,.0009);dB-=aa(bx,.0009)*.0010;st+=stitch(bx+.004,b.x+b.y,.0006)*step(bx,0.);}
    st+=stitch(P.y-.128,atan(P.z,lx)*.06,.0006);float gr=smoothstep(.62,.8,nn(g*24.+9.))*smoothstep(.62,.4,P.y)*.22;dC=mix(dC,dC*vec3(.72,.66,.58),gr);dC*=1.-.28*st;dB-=st*.0005;`,
  Gerriko:`vec2 g=grid(P,vWn);float px_=length(fwidth(g)),wv=sin(g.x*2300.)*.5+sin(g.y*3300.)*.5;dB+=wv*.00016*fine(px_*600.);dC*=1.+wv*.14*fine(px_*600.);dC*=1.+(nn(vec2(g.x*20.,g.y*240.))-.5)*.35;if(P.y<.752&&P.x>.12){float s=rib((P.z+P.x)*620.);dC*=.6+.4*smoothstep(-.3,.3,s);dB+=s*.0008;}dC=mix(dC,vec3(.85,.78,.6),step(.12,P.x)*(aa(P.y-.775,.0025)+aa(P.y-.785,.0012))*.8);`,
  Shoes:`vec2 g=grid(P,vWn);float px_=length(fwidth(g)),wv=sin(g.x*2100.)*sin(g.y*2100.);float ax=abs(P.x)-.11;
    if(P.y>.118){dB+=sin(atan(P.z,ax)*46.)*.0004;dC*=.94+.06*rib(atan(P.z,ax)*46.);dC=mix(dC,teamC,aa(P.y-.185,.004)+aa(P.y-.2,.004));}
    else if(P.y<.036){dC=vec3(.8,.79,.75);dB+=sin((P.x+P.z)*900.)*.0004*step(P.y,.03);dC=mix(dC,teamC,aa(P.y-.024,.0028));dC*=1.-.5*aa(P.y-.0355,.0011);dC=mix(dC,vec3(.42,.2,.09),step(P.y,.009));}
    else{dB+=wv*.00012*fine(px_*340.);float side=step(.022,abs(ax));for(int i=0;i<3;i++){float q=P.z-.052+float(i)*.021-(P.y-.05)*.55;dC=mix(dC,teamC,side*aa(q,.0052)*step(P.y,.092)*step(.036,P.y));dB-=side*aa(abs(q)-.0056,.0007)*.0006;}
      float toe=aa(length(vec2(ax*1.15,P.z-.105))-.052,.0010);dB-=toe*.0010;dC*=1.-.25*toe;dC=mix(dC,dC*vec3(.75,.7,.62),smoothstep(.55,.8,nn(g*46.))*.25);}`,
  Accent:`vec2 g=grid(P,vWn);float px_=length(fwidth(g));dC*=.86+.22*nn(g*1500.)*fine(px_*900.);dC*=.93+.07*rib(P.y<1.4?P.y*900.:P.y*1100.);`,
  Hair:`float a=atan(P.x,P.z+.02),s=nn(vec2(a*210.+nn(P.xy*30.)*6.,P.y*46.)),s2=nn(vec2(a*560.,P.y*90.));dC*=.45+.9*s+.4*(s2-.5);dB+=(s+s2*.5)*.0016;dR=.42+.25*s2;`,
  Helmet:`float ax=abs(P.x),brimL=1.778-.086*smoothstep(.062,-.02,P.z)-.02*smoothstep(-.03,-.1,P.z);vec2 g=grid(P,vWn);dC=mix(dC,vec3(.012),smoothstep(.96,.93,length(vec3(P.x/.0995,(P.y-1.772)/.108,(P.z+.014)/.12)))*step(1.775,P.y));dR+=(nn(g*60.)-.5)*.12;float scr=smoothstep(.80,.84,nn(vec2(g.x*60.+g.y*420.,g.y*36.-g.x*20.)));dC=mix(dC,dC*1.2+.01,scr*.1);dR+=scr*.06;dC=mix(dC,accC,smoothstep(.0165,.0157,ax)*step(brimL+.006,P.y));
    if(P.z<-.02&&ax<.075){}float sd=step(.06,ax)*step(abs(P.z+.012),.05)*step(1.755,P.y)*step(P.y,1.80);if(sd>0.){vec2 b=vec2(P.z*sign(P.x)*-1.-.012*sign(P.x),P.y-1.777);float l=1.;for(int i=0;i<4;i++){float a=float(i)*1.5708;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*b;l=min(l,length(q-vec2(.0048,.0088))-.0056);}dC=mix(dC,vec3(.93),smoothstep(.0006,-.0002,l));}`,
  Band:`dR+=.02;`,Strap:`vec2 g=grid(P,vWn);dB+=sin(g.x*2000.+g.y*2000.)*.0002;`,Lens:``};
/* surface(material, options): close-up relief, gloss and tone variation in metres, on any material, without UVs.
   s = tiles per metre, n = relief, r = roughness variation, a = tone variation; mirror = {k, wet, edge, dim}; skin = {cloth, back, paint, team, hair, iris, beard} */
function surface(mat,o={}){const{s=.9,n=.35,r=.25,a=.16,mirror=null,skin=null}=o,f=v=>v.toFixed(4);
  mat.onBeforeCompile=q=>{Object.assign(q.uniforms,{dT:{value:DETAIL}},mirror?{tR:MIRROR.tR,mR:MIRROR.mR,onR:MIRROR.on,tmR:MIRROR.t}:{},skin?.back?{tNum:{value:skin.back}}:{},skin?.paint?{teamC:{value:skin.team},accC:{value:skin.acc},hairC:{value:skin.hair},irisC:{value:skin.iris},beard:{value:skin.beard}}:{});
    q.vertexShader=q.vertexShader.replace('void main() {',(mirror?'uniform mat4 mR;varying vec4 vRf;':'')+'varying vec3 vWp,vWn;void main() {')
      .replace('#include <project_vertex>',`#include <project_vertex>\n`+(skin?'vWp=position*2.;vWn=normal;':`vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nwq=modelMatrix*wq;vWp=wq.xyz;vWn=mat3(modelMatrix)*objectNormal;`)+(mirror?'vRf=mR*wq;':''));
    if(skin)q.vertexShader=q.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb*=vColor.rgb;');          // baked colours are stored as square roots
    let F=q.fragmentShader.replace('void main() {',(mirror?'uniform sampler2D tR;uniform float onR,tmR;varying vec4 vRf;':'')+(skin?.back?'uniform sampler2D tNum;':'')+(skin?.paint?'uniform vec3 teamC,accC,hairC,irisC;uniform float beard;'+PAINT_LIB:'')+'uniform sampler2D dT;varying vec3 vWp,vWn;void main() {')
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec3 dA=abs(vWn);bool dY=dA.y>=dA.x&&dA.y>=dA.z,dX=!dY&&dA.x>dA.z;vec2 dU=dY?vWp.xz:dX?vWp.zy:vWp.xy;
        vec4 d1=texture2D(dT,dU*${f(s)}),d2=texture2D(dT,dU*${f(s*.21)}+.37);
        diffuseColor.rgb*=1.+((d1.b-.5)*.7+(d2.b-.5)*1.3)*${f(a)};`
        +(skin?.paint?`float dB=0.,dR=roughness;{vec3 P=vWp,dC=diffuseColor.rgb;${PAINT[skin.paint]}diffuseColor.rgb=max(dC,0.);}`:'')
        +(skin?.back?`{vec2 nu=vec2(.5-vWp.x/.3,(vWp.y-1.2)/.27);bool bk=vWn.z<-.1&&vWp.z<0.;if(bk&&nu.x>0.&&nu.x<1.&&nu.y>0.&&nu.y<1.){vec4 nc=texture2D(tNum,vec2(nu.x,nu.y*.5+.5));diffuseColor.rgb=mix(diffuseColor.rgb,nc.rgb*.85,nc.a);}
          nu=vec2((vWp.x-.045)/.07,(vWp.y-1.355)/.07);if(vWn.z>.1&&vWp.z>0.&&nu.x>0.&&nu.x<1.&&nu.y>0.&&nu.y<1.){vec4 nc=texture2D(tNum,vec2(nu.x*.5,nu.y*.5));diffuseColor.rgb=mix(diffuseColor.rgb,nc.rgb*.9,nc.a);dB+=nc.a*.0006;}}`:''))
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${skin?.paint?'roughnessFactor=dR;':''}roughnessFactor=clamp(roughnessFactor+((d1.a-.5)*.6+(d2.a-.5)*1.2)*${f(r)},.045,1.);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {vec2 dG=(d1.xy-.502)*${f(n)}*2.+(d2.xy-.502)*${f(n)};${mirror?.wet?'dG*=smoothstep(.12,.5,roughnessFactor);':''}
        vec3 dW=dY?vec3(dG.x,0.,dG.y):dX?vec3(0.,dG.y,dG.x):vec3(dG,0.);${skin?`{vec3 w3=pow(abs(normalize(vWn)),vec3(4.));w3/=w3.x+w3.y+w3.z;vec2 gx=texture2D(dT,vWp.zy*${f(s)}).xy-.502,gy=texture2D(dT,vWp.xz*${f(s)}).xy-.502,gz=texture2D(dT,vWp.xy*${f(s)}).xy-.502;dW=(vec3(0.,gx.y,gx.x)*w3.x+vec3(gy.x,0.,gy.y)*w3.y+vec3(gz,0.)*w3.z)*${f(n*3)};${skin.paint==='Shirt'||skin.paint==='Body'?`vec2 cw=texture2D(dT,vec2(vWp.x+vWp.z+vWp.y*.5,vWp.y*.55)*1.15).xy-.502,cv=texture2D(dT,vec2(vWp.x-vWp.z-vWp.y*.4,vWp.y*.5)*2.3+.3).xy-.502;dW+=vec3(cw.x,cw.y*.55,cw.x*.6)*1.5+vec3(cv.x,cv.y*.5,-cv.x*.6)*.7;`:''}}normal=normalize(normal-dW*.6);`:'normal=normalize(normal-mat3(viewMatrix)*dW);'}}`);
    if(skin&&!skin.cloth)F=F.replace('#include <opaque_fragment>',`{float w=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=diffuseColor.rgb*vec3(1.1,.42,.26)*w*.28*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse);}\n#include <opaque_fragment>`);
    if(mirror){const{k,wet,edge=99,dim=1}=mirror;F=F.replace('#include <opaque_fragment>',`{
        vec3 gN=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)),vV=normalize(vViewPosition);vec2 ds=(normal-gN).xy*.05;
        ${wet?`for(int i=0;i<2;i++){vec2 c=vWp.xz*1.7+float(i)*17.3,id=floor(c);float h=fract(sin(dot(id,vec2(12.98,78.2)))*43758.5),ph=fract(tmR*.9+h);vec2 q=fract(c)-.5-(vec2(h,fract(h*31.7))-.5)*.4;float l=length(q);ds+=q/max(l,.01)*sin((l-ph*.45)*46.)*exp(-abs(l-ph*.45)*26.)*(1.-ph)*.006;}`:''}
        vec2 ru=vRf.xy/vRf.w*.5+.5+ds;float ro=roughnessFactor,lod=clamp(ro*${wet?'3.':'5.2'}-.6,0.,5.);vec3 rc=vec3(0.);
        for(int i=-2;i<3;i++)rc+=min(textureLod(tR,ru+vec2(0.,float(i)*.0075*ro),lod).rgb,vec3(6.));
        float fr=.42+1.25*pow(1.-saturate(dot(gN,vV)),2.),rk=${f(k)}*onR*fr*(vWp.x>${f(edge)}?.35:1.);${wet?'rk*=1.-smoothstep(.1,.5,ro)*.93;':''}
        outgoingLight*=vWp.x>${f(edge)}?1.:${f(dim)};outgoingLight+=rc/5.*rk;}\n#include <opaque_fragment>`)}
    q.fragmentShader=F};
  mat.customProgramCacheKey=()=>'surf'+[s,n,r,a,mirror&&Object.values(mirror),skin&&[skin.cloth,!!skin.back,skin.paint]].join();return mat}

/* small lit room rendered once per court: gives every material something real to reflect */
function envMap(renderer,o){const s=new T.Scene(),own=[],M=(c,k=1)=>{const m=new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide});own.push(m);return m},B=(w,h,d,x,y,z,m)=>{const g=new T.BoxGeometry(w,h,d);own.push(g);const q=new T.Mesh(g,m);q.position.set(x,y,z);s.add(q)};
  if(o.sky){const g=new T.SphereGeometry(40,32,16);own.push(g);s.add(new T.Mesh(g,o.sky));B(80,.2,80,0,-3,0,M(o.floor,o.fk||.5))}
  else{B(24,.2,34,0,-2.5,0,M(o.floor,.45));B(24,.2,34,0,12,0,M('#0b0c0f',.5));B(.2,16,34,-9,4,0,M(o.wall,.5));B(.2,16,34,12,4,0,M('#15161a',.6));B(24,16,.2,0,4,-13,M(o.wall,.42));B(24,16,.2,0,4,15,M('#101116',.6));
    for(const z of[-8,0,8])for(const x of[-4,3])B(1.6,.1,3.4,x,9.5,z,M(o.lamp,o.lk||26))}
  const p=new T.PMREMGenerator(renderer),rt=p.fromScene(s,.025,.1,90);p.dispose();own.forEach(x=>x.dispose());return rt}

/* sky of the open-air courts: dusk or a wet night, with clouds and the line of the Pyrenees */
const SKYF=`uniform vec3 cT,cM,cH,cS,sD;uniform float night,t;varying vec3 vd;
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*n2(p);p=p*2.03+7.1;a*=.5;}return r;}
  void main(){vec3 d=normalize(vd);float y=max(d.y,0.),sun=max(dot(d,normalize(sD)),0.);
    vec3 c=mix(cH,cM,smoothstep(0.,.22,y));c=mix(c,cT,smoothstep(.15,.7,y));c+=cS*(pow(sun,6.)*.35+pow(sun,60.)*1.2+smoothstep(.9994,.9998,sun)*40.*(1.-night));
    vec2 q=d.xz/(y+.12)*1.1;float k=smoothstep(.48,.78,fb(q*vec2(.8,1.5)+t*.004+3.));vec3 kc=mix(cT*.55+cM*.35,cS*1.1+cH*.6,pow(sun,3.)*.8+.18)*mix(1.,.5,night);c=mix(c,kc,k*.8*smoothstep(.02,.16,y));
    float a=atan(d.x,d.z);if(night>.5)c+=step(.9975,h2(floor(d.xz/(y+.3)*170.)))*(1.-k)*smoothstep(.1,.4,y)*.5;
    for(int i=0;i<3;i++){float fi=float(i),m=.115-.035*fi+.07*(fb(vec2(a*(2.2+fi*1.7)+fi*9.,fi))-.5)+.018*fb(vec2(a*19.,fi));vec3 mc=mix(mix(cH*.7,cT*.45,.35),mix(vec3(.10,.19,.07),vec3(.045,.10,.035),fb(vec2(a*30.,d.y*60.))),(1.-night)*(.25+fi*.33));if(night>.5)mc=mix(cH*.75,cT*.22,.32+fi*.3);c=mix(c,mc*mix(1.,.6,night),smoothstep(m+.0025,m-.0025,d.y));}
    gl_FragColor=vec4(c,1.);}`;
function skyMat(o){const c=v=>({value:new T.Color(v[0]).multiplyScalar(v[1])});return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{cT:c(o.top),cM:c(o.mid),cH:c(o.hor),cS:c(o.sun),sD:{value:new T.Vector3(...o.dir)},night:{value:o.night},t:{value:0}},vertexShader:'varying vec3 vd;void main(){vd=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:SKYF})}

/* ---------- film pipeline ---------- */
function createFilm(renderer,scene,spots){
  const VS='varying vec2 vu;void main(){vu=uv;gl_Position=vec4(position.xy,0.,1.);}',HF=T.HalfFloatType;
  const S=(fs,u,defs)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,defines:defs||{},vertexShader:VS,fragmentShader:'precision highp float;varying vec2 vu;\n'+fs});
  const pS=new T.Scene(),pC=new T.PerspectiveCamera(),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;pS.add(quad);
  const pass=(m,to)=>{quad.material=m;renderer.setRenderTarget(to);renderer.render(pS,pC)};
  const U={tZ:{value:null},near:{value:1},far:{value:100},iP:{value:new T.Matrix4()},iV:{value:new T.Matrix4()},P:{value:new T.Matrix4()},time:{value:0}};
  const Z='uniform sampler2D tZ;uniform float near,far;float dist(vec2 u){float z=texture2D(tZ,u).r*2.-1.;return 2.*near*far/(far+near-z*(far-near));}\n';
  const pos='uniform mat4 iP;vec3 vpos(vec2 u){float z=texture2D(tZ,u).r;vec4 p=iP*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}\n';
  const IGN='float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
  /* occlusion in alpha, light scattered by dusty air in rgb; both at half size */
  const aux=S(Z+pos+IGN+`uniform mat4 iV,P;uniform vec2 res;uniform float time,dens,aoK;uniform vec3 lp[3],ld[3],lc[3];uniform vec2 la[3];uniform mat4 lm[3];uniform sampler2DShadow s0,s1,s2;
    float lit(int i,vec3 w){vec4 q=lm[i]*vec4(w,1.);vec3 c=q.xyz/q.w;if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.))))return 0.;c.z-=.0006;return i==0?texture(s0,c):i==1?texture(s1,c):texture(s2,c);}
    void main(){vec3 p=vpos(vu);float n=ign(gl_FragCoord.xy);
      vec2 e=1./res;vec3 r=vpos(vu+vec2(e.x,0.))-p,l=p-vpos(vu-vec2(e.x,0.)),u=vpos(vu+vec2(0.,e.y))-p,d=p-vpos(vu-vec2(0.,e.y));
      vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));float occ=0.;
      const int AN=12;for(int i=0;i<AN;i++){float fi=(float(i)+n)/float(AN),a=(float(i)*2.39996+n*6.2832);float R=mix(.06,1.05,fi*fi);vec2 o=vec2(cos(a),sin(a))*R*P[1][1]*.5/-p.z*vec2(res.y/res.x,1.);
        vec3 v=vpos(vu+o)-p;float q=length(v);occ+=max(0.,dot(N,v/max(q,1e-4))-.17)*smoothstep(1.5,.25,q);}
      float ao=pow(clamp(1.-occ/float(AN)*2.1*aoK,0.,1.),1.35);
      vec3 V=vec3(0.);
      #ifdef VOL
      vec3 o=iV[3].xyz,w=(iV*vec4(p,1.)).xyz,rd=w-o;float L=length(rd);rd/=L;
      /* march only through the slab of air above the court */
      float a0=(11.5-o.y)/min(rd.y,-1e-3),t0=max(0.,rd.y<0.?a0:0.),t1=min(L,140.);const int VN=18;float st=(t1-t0)/float(VN);
      if(st>0.)for(int i=0;i<VN;i++){vec3 x=o+rd*(t0+(float(i)+n)*st);float dn=dens*(.75+.5*sin(x.x*.7+time*.23+sin(x.z*.5+time*.17)*2.)*sin(x.y*.9-time*.2));
        for(int k=0;k<3;k++){vec3 q=x-lp[k];float D=dot(q,q),c=dot(q,ld[k])/sqrt(D),s=smoothstep(la[k].x,la[k].y,c);if(s>0.){float g=.35,mu=dot(rd,-normalize(q));float ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);V+=lc[k]*s/max(D,1.)*ph*dn*st*lit(k,x);}}}
      #endif
      gl_FragColor=vec4(V,ao);}`,{...U,res:{value:new T.Vector2()},dens:{value:0},aoK:{value:1},lp:{value:[0,1,2].map(()=>new T.Vector3())},ld:{value:[0,1,2].map(()=>new T.Vector3())},lc:{value:[0,1,2].map(()=>new T.Color())},la:{value:[0,1,2].map(()=>new T.Vector2())},lm:{value:spots.map(s=>s.shadow.matrix)},s0:{value:null},s1:{value:null},s2:{value:null}},{VOL:1});
  const blur=S(Z+`uniform sampler2D tA;uniform vec2 dir;void main(){float z=dist(vu),w=.2;vec4 s=texture2D(tA,vu)*w;for(int i=1;i<4;i++)for(int k=0;k<2;k++){vec2 o=vu+dir*(float(i)*1.4)*(k==0?1.:-1.);float q=(.2-.04*float(i))*exp(-abs(dist(o)-z)*3.);s+=texture2D(tA,o)*q;w+=q;}gl_FragColor=s/w;}`,{tZ:U.tZ,near:U.near,far:U.far,tA:{value:null},dir:{value:new T.Vector2()}});
  /* join the half-size buffers, then the lens: circle of confusion from the real depth */
  const lens=S(Z+IGN+`uniform sampler2D tD,tA;uniform vec2 res;uniform float fd,ap,mx,dz;
    vec3 col(vec2 u){vec3 c=texture2D(tD,u).rgb;vec4 a=texture2D(tA,u);float l=max(c.r,max(c.g,c.b));return min(c*mix(a.a,1.,smoothstep(1.2,4.,l))+a.rgb,vec3(40.));}
    float coc(float z){return clamp(max(abs(z-fd)-dz,0.)/z*ap,0.,mx);}
    void main(){vec3 c=col(vu);
      #ifdef DOF
      float z=dist(vu),r0=coc(z),m=max(r0,min(mx,max(coc(dist(vu+vec2(0.,.02))),coc(dist(vu-vec2(0.,.02))))));
      if(m*res.y>.8){float w=1.;float n=ign(gl_FragCoord.xy)*6.2832;for(int i=0;i<DOF;i++){float fi=(float(i)+.5)/float(DOF),a=float(i)*2.39996+n,q=sqrt(fi)*m;vec2 v=vu+vec2(cos(a)*res.y/res.x,sin(a))*q;float zs=dist(v),rs=coc(zs);
          float k=smoothstep(q-.0008,q+.0004,zs<z?rs:min(rs,r0));if(zs<z-.3)k*=smoothstep(.003,.0085,rs);vec3 s=col(v);k*=1.+min(dot(s,vec3(.33)),6.)*.35;c+=s*k;w+=k;}c/=w;}
      #endif
      gl_FragColor=vec4(c,1.);}`,{tZ:U.tZ,near:U.near,far:U.far,tD:{value:null},tA:{value:null},res:{value:new T.Vector2()},fd:{value:50},dz:{value:1},ap:{value:.02},mx:{value:.012}},{DOF:44});
  const down=S(`uniform sampler2D tD;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);float w=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 s=texture2D(tD,vu+vec2(x,y)*px*1.0).rgb;float l=max(s.r,max(s.g,s.b));if(th>0.)s*=smoothstep(th,th*3.,l);float k=(2.-abs(float(x)))*(2.-abs(float(y)))/(th>0.?1.+l*.3:1.);c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`,{tD:{value:null},px:{value:new T.Vector2()},th:{value:0}});
  const up=S(`uniform sampler2D tD,tU;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture2D(tU,vu+vec2(x,y)*px).rgb*(2.-abs(float(x)))*(2.-abs(float(y)))/16.;gl_FragColor=vec4(texture2D(tD,vu).rgb+c*k,1.);}`,{tD:{value:null},tU:{value:null},px:{value:new T.Vector2()},k:{value:1}});
  const streak=S(`uniform sampler2D tD;uniform float px;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-14;i<15;i++){float k=exp(-abs(float(i))*.16);vec3 s=texture2D(tD,vu+vec2(float(i)*px,0.)).rgb;c+=max(s-1.4,0.)*k;w+=k;}gl_FragColor=vec4(c/w*vec3(.55,.75,1.15),1.);}`,{tD:{value:null},px:{value:0}});
  const fin=S(`uniform sampler2D tD,tB,tS;uniform vec2 res,out_;uniform float ex,ca_,time,wipe,bars,con,sat,vig,bk,sh;uniform vec3 lift,gain,shc,hic;
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    /* ACES fit by Stephen Hill */
    vec3 film(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
    void main(){vec2 q=vu-.5;float r2=dot(q,q);vec2 ca=q*r2*(.0045+ca_);
      vec3 c=vec3(texture2D(tD,vu+ca).r,texture2D(tD,vu).g,texture2D(tD,vu-ca).b);
      vec2 e=1./res;vec3 b4=texture2D(tD,vu+vec2(e.x,0.)).rgb+texture2D(tD,vu-vec2(e.x,0.)).rgb+texture2D(tD,vu+vec2(0.,e.y)).rgb+texture2D(tD,vu-vec2(0.,e.y)).rgb;
      vec3 dt=c-b4*.25;c=max(c+clamp(dt*sh,-.12*(c+.02),.12*(c+.02)),0.);
      c+=texture2D(tB,vu).rgb*bk+texture2D(tS,vu).rgb*.09;
      c*=ex*(1.-smoothstep(.12,.75,r2*1.35)*vig);c=film(c*gain+lift);
      float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=mix(c*shc,c*hic,smoothstep(.04,.62,l));
      c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),con);
      if(wipe>0.){float w=(vu.x*res.x/res.y+vu.y)*.5,ed=wipe*2.5-.25;c*=wipe>=1.?0.:smoothstep(0.,.22,w-ed);}
      c*=step(bars*.5,vu.y)*step(bars*.5,1.-vu.y);gl_FragColor=vec4(c,1.);}`,
    {tD:{value:null},tB:{value:null},tS:{value:null},res:{value:new T.Vector2()},out_:{value:new T.Vector2()},ex:{value:1},ca_:{value:0},time:U.time,wipe:{value:0},bars:{value:0},con:{value:.3},sat:{value:1.05},vig:{value:.55},bk:{value:.05},sh:{value:.35},lift:{value:new T.Vector3()},gain:{value:new T.Vector3(1,1,1)},shc:{value:new T.Vector3(1,1,1)},hic:{value:new T.Vector3(1,1,1)}});
  /* last pass: smooths the contours that the lens left hard (search along the edge, after FXAA by T. Lottes), then film grain */
  const edge=S(`uniform sampler2D tD;uniform vec2 px;uniform float time;float L(vec2 u){return dot(texture2D(tD,u).rgb,vec3(.299,.587,.114));}
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    vec3 smoothed(){float m=L(vu),n=L(vu+vec2(0.,px.y)),s=L(vu-vec2(0.,px.y)),e=L(vu+vec2(px.x,0.)),w=L(vu-vec2(px.x,0.)),hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w))),rg=hi-lo;vec3 c=texture2D(tD,vu).rgb;if(rg<max(.035,hi*.09))return c;
      float ne=L(vu+px),sw=L(vu-px),nw=L(vu+vec2(-px.x,px.y)),se=L(vu+vec2(px.x,-px.y));
      bool hz=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e)>=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s);
      float a=hz?s:w,b=hz?n:e,ga=abs(a-m),gb=abs(b-m),st=hz?px.y:px.x,gs=.25*max(ga,gb),av;if(ga>=gb){st=-st;av=.5*(a+m);}else av=.5*(b+m);
      vec2 p=vu,o=hz?vec2(px.x,0.):vec2(0.,px.y);if(hz)p.y+=st*.5;else p.x+=st*.5;vec2 p1=p-o,p2=p+o;float l1=0.,l2=0.;bool d1=false,d2=false;float k=1.;
      for(int i=0;i<10;i++){if(!d1)l1=L(p1)-av;if(!d2)l2=L(p2)-av;d1=d1||abs(l1)>=gs;d2=d2||abs(l2)>=gs;if(d1&&d2)break;k=i>3?2.:1.;if(!d1)p1-=o*k;if(!d2)p2+=o*k;}
      float t1=hz?vu.x-p1.x:vu.y-p1.y,t2=hz?p2.x-vu.x:p2.y-vu.y,le=t1<t2?l1:l2;float off=((m-av<0.)!=(le<0.))?.5-min(t1,t2)/(t1+t2):0.;
      float sb=clamp(abs((2.*(n+s+e+w)+ne+nw+se+sw)/12.-m)/rg,0.,1.);sb=smoothstep(0.,1.,sb);off=max(off,sb*sb*.6);vec2 u=vu;if(hz)u.y+=off*st;else u.x+=off*st;return texture2D(tD,u).rgb;}
    void main(){vec3 c=smoothed();float l=dot(c,vec3(.3,.6,.1)),g=hash(gl_FragCoord.xy+fract(time)*917.)+hash(gl_FragCoord.xy*1.31+fract(time*1.7)*533.)-1.;gl_FragColor=vec4(c+g*.019*(1.-.6*l)*step(.002,l),1.);}`,{tD:{value:null},px:{value:new T.Vector2()},time:U.time});
  /* motion blur: the real screen speed of each pixel, from the movement of the camera and from the speed of the pilotari it belongs to (the ball is stretched by its own shape) */
  const mblur=S(IGN+`uniform sampler2D tZ,tD;uniform mat4 iP,iV,VP,pVP;uniform vec2 res;uniform float sh,cs;uniform vec4 pl[4];
    void main(){float z=texture2D(tZ,vu).r;vec4 q=iP*vec4(vec3(vu,z)*2.-1.,1.);vec3 w=(iV*vec4(q.xyz/q.w,1.)).xyz,m=vec3(0.);
      for(int i=0;i<4;i++){vec2 d=w.xz-pl[i].xy;if(w.y>.05&&w.y<2.4&&dot(d,d)<.6)m=vec3(pl[i].z,0.,pl[i].w);}
      vec4 a=VP*vec4(w,1.),b=pVP*vec4(w,1.),c=VP*vec4(w-m*sh,1.);vec2 v=((a.xy/a.w-b.xy/b.w)*cs+(a.xy/a.w-c.xy/c.w))*.5;
      float l=length(v*vec2(res.x/res.y,1.));v*=min(1.,.022/max(l,1e-5));vec3 s=texture2D(tD,vu).rgb;
      if(l*res.y>1.){float n=ign(gl_FragCoord.xy)-.5,k=1.;for(int i=0;i<MB;i++){vec2 u=vu+v*((float(i)+.5+n)/float(MB)-.5);s+=min(texture2D(tD,u).rgb,vec3(20.));k+=1.;}s/=k;}
      gl_FragColor=vec4(s,1.);}`,{tZ:U.tZ,tD:{value:null},iP:U.iP,iV:U.iV,VP:{value:new T.Matrix4()},pVP:{value:new T.Matrix4()},res:{value:new T.Vector2()},sh:{value:0},cs:{value:0},pl:{value:[0,1,2,3].map(()=>new T.Vector4())}},{MB:10});
  const blurOn={k:0,cut:true,dt:1/60};
  let R={},w=1,h=1,q=0;const kill=()=>{for(const k in R){const v=R[k];for(const t of Array.isArray(v)?v:[v]){t.depthTexture?.dispose();t.dispose()}}R={}};
  const mk=(a,b,o={})=>new T.WebGLRenderTarget(Math.max(1,a|0),Math.max(1,b|0),{type:HF,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o});
  const F={fin,lens,aux,U,mblur,blurOn,get size(){return[w,h]},get main(){return R.main},get mirror(){return R.mirror},
    resize(W,H,quality){kill();w=W;h=H;q=quality;const dt=new T.DepthTexture(W,H,T.UnsignedIntType);
      R.main=mk(W,H,{depthTexture:dt,samples:4});R.lens=mk(W,H,{depthBuffer:false});R.mb=mk(W,H,{depthBuffer:false});mblur.uniforms.res.value.set(W,H);if(quality<3)mblur.defines.MB=[10,8,6][quality];mblur.needsUpdate=true;R.ldr=mk(W,H,{depthBuffer:false,type:T.UnsignedByteType});edge.uniforms.px.value.set(1/W,1/H);R.mirror=mk(W*.6,H*.6,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,samples:q<1?4:0});
      const k=q<1?2:3;R.a=mk(W/k,H/k,{depthBuffer:false});R.b=mk(W/k,H/k,{depthBuffer:false});R.dn=[];R.up=[];let a=W,b=H;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);R.dn.push(mk(a,b,{depthBuffer:false}));if(i<5)R.up.push(mk(a,b,{depthBuffer:false}))}R.st=mk(W>>2,H>>3,{depthBuffer:false});
      MIRROR.tR.value=R.mirror.texture;U.tZ.value=dt;aux.uniforms.res.value.set(R.a.width,R.a.height);lens.uniforms.res.value.set(W,H);fin.uniforms.res.value.set(W,H);
      const vol=q<2,dof=[44,24,14,12][q];if(!!aux.defines.VOL!==vol||(lens.defines.DOF||0)!==dof){if(vol)aux.defines.VOL=1;else delete aux.defines.VOL;if(dof)lens.defines.DOF=dof;else delete lens.defines.DOF;aux.needsUpdate=lens.needsUpdate=true}},
    look(o){const f=fin.uniforms;f.ex.value=o.ex??1;f.con.value=o.con??.3;f.sat.value=o.sat??1.05;f.vig.value=o.vig??.55;f.lift.value.set(...(o.lift||[0,0,0]));f.gain.value.set(...(o.gain||[1,1,1]));f.shc.value.set(...(o.sh||[1,1,1]));f.hic.value.set(...(o.hi||[1,1,1]));aux.uniforms.dens.value=o.air??.01;aux.uniforms.aoK.value=o.ao??1},
    draw(cam,time){U.near.value=cam.near;U.far.value=cam.far;U.iP.value.copy(cam.projectionMatrixInverse);U.P.value.copy(cam.projectionMatrix);U.iV.value.copy(cam.matrixWorld);U.time.value=time;const x=aux.uniforms;
      if(aux.defines.VOL)spots.forEach((s,i)=>{x.lp.value[i].copy(s.position);x.ld.value[i].copy(s.target.position).sub(s.position).normalize();x.lc.value[i].copy(s.color).multiplyScalar(s.intensity);x.la.value[i].set(Math.cos(s.angle),Math.cos(s.angle*(1-s.penumbra)));x['s'+i].value=s.shadow.map?.depthTexture||null});
      pass(aux,R.a);for(const[a,b,dx,dy]of[[R.a,R.b,1,0],[R.b,R.a,0,1]]){blur.uniforms.tA.value=a.texture;blur.uniforms.dir.value.set(dx/R.a.width,dy/R.a.height);pass(blur,b)}
      lens.uniforms.tD.value=R.main.texture;lens.uniforms.tA.value=R.a.texture;pass(lens,R.lens);
      let shot=R.lens;{const u=mblur.uniforms,b=blurOn;u.VP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);if(b.cut){u.pVP.value.copy(u.VP.value);b.cut=false}
        if(q<3&&b.k>.02&&b.dt>0){u.sh.value=.011*b.k;u.cs.value=Math.min(1,.011/b.dt)*b.k;u.tD.value=shot.texture;pass(mblur,R.mb);shot=R.mb}
        if(b.dt>0)u.pVP.value.copy(u.VP.value)}
      let src=shot;for(let i=0;i<6;i++){down.uniforms.tD.value=src.texture;down.uniforms.px.value.set(1/src.width,1/src.height);down.uniforms.th.value=i?0:.9;pass(down,R.dn[i]);src=R.dn[i]}
      for(let i=4;i>=0;i--){up.uniforms.tD.value=R.dn[i].texture;up.uniforms.tU.value=src.texture;up.uniforms.px.value.set(1/src.width,1/src.height);pass(up,R.up[i]);src=R.up[i]}
      streak.uniforms.tD.value=R.dn[1].texture;streak.uniforms.px.value=.011;pass(streak,R.st);
      fin.uniforms.tD.value=shot.texture;fin.uniforms.tB.value=R.up[0].texture;fin.uniforms.tS.value=R.st.texture;pass(fin,R.ldr);edge.uniforms.tD.value=R.ldr.texture;pass(edge,null)}};
  return F}

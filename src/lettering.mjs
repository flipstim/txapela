// Title lettering drawn for the game: Basque-style capitals with flared strokes and a barred A. Returns one SVG path per letter.
const f=v=>Math.round(v*10)/10;
function stroke(x0,y0,x1,y1,w=15,flare=1.75,flare2=flare){ // waisted stroke, wide at both ends
  const l=Math.hypot(x1-x0,y1-y0),ux=(x1-x0)/l,uy=(y1-y0)/l,nx=-uy,ny=ux,a=w*flare/2,b=w*flare2/2,m=w/2*.62,mx=(x0+x1)/2,my=(y0+y1)/2,d=2.2;
  const P=(x,y)=>`${f(x)} ${f(y)}`;
  return`M${P(x0+nx*a,y0+ny*a)}Q${P(mx+nx*m,my+ny*m)} ${P(x1+nx*b,y1+ny*b)}Q${P(x1-ux*d,y1-uy*d)} ${P(x1-nx*b,y1-ny*b)}Q${P(mx-nx*m,my-ny*m)} ${P(x0-nx*a,y0-ny*a)}Q${P(x0+ux*d,y0+uy*d)} ${P(x0+nx*a,y0+ny*a)}Z`}
const bowl=()=>'M14 0C62 -4 74 12 74 30C74 50 58 62 20 60L20 49C46 50 54 42 54 30C54 18 46 11 20 12Z';
export const GLYPH={
  T:[78,[stroke(4,8,74,8,14,1.7),stroke(39,6,39,100,19,1.6,1.75)]],
  X:[78,[stroke(12,2,66,99,18,1.55),stroke(66,2,12,99,12,1.7)]],
  A:[84,[stroke(14,5,70,5,9,1.75),stroke(40,6,12,100,12,1.35,1.95),stroke(44,6,72,100,19,1.25,1.65),stroke(24,65,62,65,9,1.35)]],
  P:[72,[stroke(17,1,17,100,19,1.5,1.75),bowl()]],
  E:[64,[stroke(16,1,16,100,19,1.5),stroke(12,8,60,8,12,1.35,2),stroke(12,50,50,50,10,1.2,2),stroke(12,92,62,92,12,1.35,2.1)]],
  L:[60,[stroke(16,1,16,100,19,1.7,1.4),stroke(12,92,60,92,12,1.35,2.2)]],
};
export function titleSvg(word,gap=17){let x=0,out='';[...word].forEach((c,i)=>{const[w,p]=GLYPH[c];out+=`<g class="l" style="--i:${i}"><g transform="translate(${x} 0)">${p.map(d=>`<path d="${d}"/>`).join('')}</g></g>`;x+=w+gap});
  return`<svg viewBox="-14 -12 ${x-gap+28} 126" role="img" aria-label="${word}"><defs><linearGradient id="au" gradientUnits="userSpaceOnUse" x1="0" y1="-4" x2="0" y2="104"><stop offset="0" stop-color="#fff3d2"/><stop offset=".42" stop-color="#f0bd62"/><stop offset=".55" stop-color="#b87626"/><stop offset="1" stop-color="#f6d58f"/></linearGradient></defs><g fill="url(#au)">${out}</g></svg>`}

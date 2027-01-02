// Assembles the single-file game: out/ holds the intermediate files, src/txapela.html is the one that is served.
import fs from 'node:fs';
import {titleSvg} from './lettering.mjs';
const r=f=>fs.readFileSync(f,'utf8'),b64=f=>fs.readFileSync(f).toString('base64');
const game=['src/sim.js','src/flow.js','src/drill.js','src/gfx.js','src/courts.js','src/hud.js','src/audio.js'].map(r).join('\n')+'\nconst G=createGame({seed:(Date.now()/60000|0)%2147483647});\n'+r('src/feel.js')+'\n'+r('src/main.js');
// Each copy of the title gets its own gradient ids: a gradient inside a hidden page cannot paint a visible one.
let copies=0;const title=()=>{const n=++copies;return titleSvg('TXAPELA').replace(/id="([^"]+)"/g,(m,a)=>`id="${a}${n}"`).replace(/url\(#([^)]+)\)/g,(m,a)=>`url(#${a}${n})`)};
// Release known at build time: shown in the About page when GitHub cannot be reached.
const version=JSON.parse(r('.release-please-manifest.json'))['.'];
const parts={I18N:()=>r('src/i18n.js'),VERSION:()=>version,TITLE:title,FONTRC:()=>b64('assets/roboto-cond.woff2'),FONTCZ:()=>b64('assets/cinzel-caps.woff2'),STILL:()=>b64('assets/opening.jpg'),FILM:()=>b64('assets/opening.mp4'),GLB:()=>b64('out/pilotari.glb.z'),THREE:()=>r('out/three.js'),GAME:()=>game};
let out=r('src/shell.html');for(const k in parts)out=out.replaceAll(`/*${k}*/`,parts[k]);
out=out.replace(/[ \t]+$/gm,'').trimEnd()+'\n';
fs.writeFileSync('src/txapela.html',out);console.log('src/txapela.html',(out.length/1e6).toFixed(2)+' MB');

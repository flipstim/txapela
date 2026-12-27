// Assembles the single-file game: out/ holds the intermediate files, src/txapela.html is the one that is served.
import fs from 'node:fs';
import {titleSvg} from './lettering.mjs';
const r=f=>fs.readFileSync(f,'utf8'),b64=f=>fs.readFileSync(f).toString('base64');
const game=['src/sim.js','src/gfx.js','src/courts.js','src/hud.js','src/audio.js'].map(r).join('\n')+'\nconst G=createGame({seed:(Date.now()/60000|0)%2147483647});\n'+r('src/main.js');
const parts={TITLE:()=>titleSvg('TXAPELA'),FONT:()=>b64('assets/cinzel-sub.woff2'),FONTRC:()=>b64('assets/roboto-cond.woff2'),FONTCZ:()=>b64('assets/cinzel-caps.woff2'),STILL:()=>b64('assets/opening.jpg'),FILM:()=>b64('assets/opening.mp4'),GLB:()=>b64('out/pilotari.glb.z'),THREE:()=>r('out/three.js'),GAME:()=>game};
let out=r('src/shell.html');for(const k in parts)out=out.replaceAll(`/*${k}*/`,parts[k]);
out=out.replace(/[ \t]+$/gm,'').trimEnd()+'\n';
fs.writeFileSync('src/txapela.html',out);console.log('src/txapela.html',(out.length/1e6).toFixed(2)+' MB');

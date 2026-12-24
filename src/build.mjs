import fs from 'node:fs';const r=f=>fs.readFileSync(f,'utf8');
const game=['src/sim.js','src/courts.js','src/hud.js','src/audio.js'].map(r).join('\n')+'\nconst G=createGame({seed:(Date.now()/60000|0)%2147483647});\n'+r('src/main.js');
fs.writeFileSync('out/game.js',"'use strict';"+game);
const out=r('src/shell.html').replace('/*GLB*/',()=>fs.readFileSync('out/pilotari.glb').toString('base64')).replace('/*THREE*/',()=>r('out/three.js')).replace('/*GAME*/',()=>game);
fs.writeFileSync('out/txapela.html',out);console.log((out.length/1e6).toFixed(2)+' MB');

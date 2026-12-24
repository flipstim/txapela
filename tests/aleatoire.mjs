import fs from 'node:fs';
const createGame=new Function(fs.readFileSync('src/sim.js','utf8')+';return createGame')();let fails={},steps=0;
for(let s=1;s<=40;s++){let r=s*7919;const R=n=>(r=r*16807%2147483647)%n;const G=createGame({seed:s}),g=G.g;
 for(let i=0;i<60*120;i++){steps++;try{if(R(25)===0){const a=R(9);if(a===0)G.takeOver();else if(g.mode==='player'||a===1){a<4?G.press():a<6?G.release():a===6?G.lunge():a===7?G.swap():(g.nextStyle=R(4))}}if(R(20)===0&&g.mode==='player'){G.input.mx=R(3)-1;G.input.mz=R(3)-1}G.step(1/60);
  const v=[...g.players.flatMap(p=>[p.x,p.z,p.yaw]),...(g.ball?[g.ball.x,g.ball.y,g.ball.z]:[])];if(!v.every(Number.isFinite))throw Error('NaN')}catch(e){const k=e.message+(e.stack.split('\n')[1]||'');fails[k]=(fails[k]||0)+1;break}}}
console.log('steps',steps,'fails',fails);

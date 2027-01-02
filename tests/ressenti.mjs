// Ressenti : force des effets liée à l'énergie, multiplicateur, mise gagnée ou perdue, élan, commandes gardées en mémoire, chutes.
import fs from 'node:fs';
const r=f=>fs.readFileSync('src/'+f+'.js','utf8');
const {createGame,createFlow,energy,freezeOf,pushOf,vary,fresh}=new Function(r('sim')+r('flow')+';return{createGame,createFlow,energy,freezeOf,pushOf,vary,fresh}')();
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.error('KO',m)}};
for(const f of[energy,v=>freezeOf(energy(v)),v=>pushOf(energy(v))])for(let v=1;v<35;v++)ok(f(v)>=f(v-1),'effet non croissant');
ok(Math.abs(energy(20)/energy(10)-4)<1e-9,'énergie cinétique : vitesse double, énergie quadruple');ok(freezeOf(2)<.1,'arrêt sur image trop long');
{const s=new Set();let p;for(let i=0;i<200;i++){const v=fresh([1,2,3],'t');ok(v!==p,'répétition');p=v;s.add(vary(1,.1).toFixed(4))}ok(s.size>150,'pas de variation')}
// le score de style ne change jamais la partie
const run=flow=>{const G=createGame({seed:9});if(flow){const f=createFlow(G);f.on(()=>{});G.f=f}const o=[];for(let i=0;i<60*200;i++){G.step(1/60);G.f?.update(1/60);if(i%600===0)o.push(G.g.score.join('-'),G.g.ball?.x.toFixed(5))}return o.join()};ok(run(false)===run(true),'le style modifie la partie');
{const G=createGame({seed:1}),f=createFlow(G),p=G.g.players[0],hit=(q,o={})=>G.emit('strike',{human:true,p,quality:q,speed:24,risk:.1,power:.5,...o});G.takeOver();
 hit(.95);const a=f.pot;ok(f.mult===2&&a>0,'première frappe parfaite');hit(.95,{risk:.38});ok(f.pot-a>a,'le risque doit rapporter plus');for(let i=0;i<6;i++)hit(.95);ok(f.mult===5,'multiplicateur maximal');
 const pot=f.pot;G.emit('point',{team:0,why:'winner'});ok(f.total===Math.round(pot*1.5/5)*5&&f.pot===0,'mise encaissée');const t=f.total;hit(.95);G.emit('point',{team:1,why:'out'});ok(f.total===t&&f.pot===0&&f.mult<5,'mise perdue')}
// élan : départ vif, vitesse qui se construit, glissade à l'arrêt
{const G=createGame({seed:3}),g=G.g;for(let i=0;i<240;i++)G.step(1/60);G.takeOver();const p=g.players[g.hero];g.phase='point';g.fell=true;const go=(x,n)=>{const o=[];for(let i=0;i<n;i++){g.phase='point';g.phaseT=0;G.touch();G.input.mx=0;G.input.mz=x;G.step(1/60);o.push(Math.hypot(p.vx,p.vz))}return o};p.x=0;p.z=4;p.vx=p.vz=p.mom=0;
 const a=go(1,60);ok(a[5]>a[59]*.6,'départ trop mou '+a[5].toFixed(2));ok(a[59]>a[15]*1.02,'pas d\'élan');const z=p.z,b=go(0,30);ok(p.z-z>.12&&p.z-z<.7,'glissade '+(p.z-z).toFixed(2));ok(b[29]<.01,'ne s\'arrête pas');console.log('0,1 s :',a[5].toFixed(1),'- lancé :',a[59].toFixed(1),'m/s - glissade',(p.z-z).toFixed(2),'m')}
// un appui un peu trop tôt n'est pas perdu
{const G=createGame({seed:3}),g=G.g;for(let i=0;i<240;i++)G.step(1/60);G.takeOver();const p=g.players[g.hero];p.charge=-1;p.swing={t:.3,side:1,human:true,hit:true};G.press();ok(p.charge<0,'charge pendant un geste');for(let i=0;i<12;i++){G.touch();G.step(1/60)}ok(p.charge>=0||p.swing,'appui oublié')}
// chutes : seulement quand le point est fini, et tout le monde se relève
{let n=0,early=0;for(let s=1;s<=12;s++){const G=createGame({seed:s}),g=G.g;G.on((e)=>{if(e==='fall'){n++;if(g.phase==='rally'&&g.ball?.live)early++}});for(let i=0;i<60*300;i++)G.step(1/60);ok(g.watchdogs===0,'blocage')}console.log('chutes en 60 min :',n);ok(n>0,'aucune chute');ok(!early,'chute pendant un échange')}
console.log('anomalies',bad);process.exit(bad?1:0);

// Langues : chaque texte affiché existe en espagnol, en anglais et en basque.
import fs from 'node:fs';
const r=f=>fs.readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
const TX=new Function('document','localStorage','navigator',r('i18n.js')+';return TX')({documentElement:{},querySelectorAll:()=>[]},{getItem:()=>null,setItem(){}},{languages:['en-GB']});
let bad=0;const ko=m=>{bad++;console.error('KO',m)};
if(TX.lang!=='en')ko('langue du navigateur ignorée');
// identiques dans toutes les langues
const SAME=new Set(['JAI ALAI','CANCHA JAI ALAI','PALETA','15 - 15 - 10','←','↑','↓','→','TAB','H','STICK','STICK : BOUGER ET VISER']);
const seen=new Set([...r('shell.html').matchAll(/data-[tia]="([^"]+)"/g)].map(m=>m[1].toUpperCase()));
for(const m of r('sim.js').matchAll(/name:'([^']+)'/g))seen.add(m[1]);
for(const m of r('flow.js').matchAll(/\?'([A-ZÉ ]{3,})'/g))seen.add(m[1]);
for(const m of r('drill.js').matchAll(/(?:title:|[?:,(] ?)'([A-ZÀ-Ý][A-ZÀ-Ý ?!:,.-]{3,})'/g))seen.add(m[1]);
for(const k of seen)if(!TX.D[k]&&!SAME.has(k))ko('sans traduction : '+k);
for(const[k,v]of Object.entries(TX.D))if(v.length!==3||v.some(x=>!x))ko('incomplet : '+k);
for(const[l,s]of[['es','SET 2'],['en','SET 2'],['eu','2. SETA'],['fr','MANCHE 2']]){TX.set(l);if(TX.t('MANCHE 2')!==s)ko(l+' : '+TX.t('MANCHE 2'))}
console.log(seen.size+' textes vérifiés');process.exit(bad?1:0);

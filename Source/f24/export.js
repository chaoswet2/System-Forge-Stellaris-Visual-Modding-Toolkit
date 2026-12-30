function newBody(b){
 initLife(b);b.host??=0;b.anomaly??='';b.mods??=[];b.style??='';b.site??='';b.natural??=false;b.keepDeposits??=false;
 return initOres(b)
}
function upgrade(s){
 addAstro(s);s.suns.forEach(initOres);s.megas??=[];s.starMods??=[];for(let b of s.bodies){newBody(b);b.moons.forEach(newBody)}return s
}
const labels={resources:'Resource types',pairs:'Stellar combinations',anomalies:'Anomalies',stars:'Star classes',classes:'Planet classes',mods:'Planet modifiers',deposits:'Deposits and features',styles:'landscapes',sites:'Archaeological sites',megas:'Megastructures',effects:'Scripted effects'};
function lookup(k,id){if(k==='classes'){const w=ownKind('worlds').find(x=>gameKey(x)===id);if(w)return {s:[],tag:w.settle==='yes'?'Colonizable':'Project'}}if(k==='deposits'){const x=featureById(id);if(x)return featureMeta(x)}const extra=localDef(k,id);if(extra)return extra;const d=authored(k,id);if(d)return {s:[],tag:k==='sites'?'Custom · '+d.chapters.length+' chapters':k==='mods'?'Custom planet modifier':'Custom · Level '+d.level,stats:d.stats?.map(r=>r.key+' '+statValue(r))};return Object.hasOwn(db[k],id)?db[k][id]:{s:[]}}
function sourceForID(k,id){if(k==='classes'&&ownKind('worlds').some(x=>gameKey(x)===id))return 'This project';if(k==='deposits'&&featureById(id))return 'This project';const found=localDef(k,id);if(found)return found.source;if(authored(k,id))return 'This project';return lookup(k,id).s.map(i=>providers[i]).join(' · ')||'Local or custom'}
function used(selected=systems){
 let groups=new Map();
 function mark(k,id){
  let a=lookup(k,id).s;if(authored(k,id)||!id||a.includes(0))return;
  let from=a.length?sourceForID(k,id):'Check source manually';
  if(!groups.has(from))groups.set(from,new Set());groups.get(from).add(id);
 }
 for(let s of selected){
  for(let {v} of bodyList(s)){
   for(const a of v.customOre)mark('resources',a.key);
   for(const id of deposits(v))mark('deposits',id)
  }
  mark(countS(s)>1?'pairs':'stars',s.star);for(const sun of stellar(s))if(sun.anomaly!=='none')mark('anomalies',sun.anomaly);for(let z of s.megas)mark('megas',z.id);for(let m of s.starMods)mark('mods',m.id);
  for(let b of s.bodies.flatMap(b=>[b,...b.moons])){
   if(b.anomaly!=='none')mark('anomalies',b.anomaly);mark('classes',b.cls);mark('styles',b.style);mark('sites',b.site);
   for(let id of deposits(b))mark('deposits',id);
   for(let m of b.mods)mark('mods',m.id)
  }
 }
 for(const site of tales.sites)for(const t of site.chapters)for(const r of t.rewards){
  if(r.kind==='modifier')mark('mods',r.id);
  if(r.kind==='deposit')mark('deposits',r.id)
 }
 for(const a of creations.anomalies)for(const t of a.choices){if(t.mod)mark('mods',t.mod);if(t.deposit)mark('deposits',t.deposit)}
 return [...groups].map(([n,ids])=>n+'  —  '+[...ids].join(', ')).join('\n')
}
function modLines(mods){return mods.map(m=>'add_modifier = { modifier = '+m.id+' days = '+m.days+(m.mult!==1?' multiplier = '+m.mult:'')+' }')}
function applyBody(b){
 let a=[];
 if(b.style)a.push(b.style+' = yes');

 a.push(...oreLines(b),...lifeLines(b));
 a.push(...modLines(b.mods));
 if(b.site)a.push('create_archaeological_site = '+b.site);
 return a
}
function validMods(list,checkID,who){
 if(!Array.isArray(list))throw Error('Missing modifier list.');
 const seen=new Set();
 for(const m of list){
  checkID('mods',m.id);
  if(seen.has(m.id))throw Error(who+' has duplicate '+m.id);seen.add(m.id);
  if(!Number.isInteger(m.days)||m.days!==-1&&(m.days<1||m.days>2147483647)||!Number.isFinite(m.mult)||m.mult<=0||m.mult>10000)throw Error('Check duration and multiplier on '+who+'. Use −1 for permanent or a positive day count.')
 }
}
function checkExtras(b,checkID,warn){
 validateLife(b,warn);checkOre(b,warn);validMods(b.mods,checkID,b.name);
 if(b.style){
  const v=lookup('styles',b.style);if(v.base!==b.cls)throw Error('Choose a matching landscape or clear the style for '+b.name);
  if(b.mods.some(m=>m.id===v.mod))throw Error('Remove the duplicate style modifier '+v.mod);
 }
 if(b.site){checkID('sites',b.site);warn.add('Scripted dig sites may require special events, DLC or flags.')}
}
function checkStation(s,checkID,warn){
 for(let v of stellar(s)){for(let d of deposits(v))checkID('deposits',d);checkOre(v,warn)}
 validMods(s.starMods,checkID,s.name);
 for(const z of s.megas){
  checkID('megas',z.id);
  if(!Number.isInteger(z.angle)||z.angle<0||z.angle>359||!Number.isInteger(z.radius)||z.radius<0||z.radius>999)throw Error('Check megastructure radius and angle in '+s.name);
  warn.add('Megastructures use unowned system placement. Stages that require a host, owner or events may not work.')
 }
}

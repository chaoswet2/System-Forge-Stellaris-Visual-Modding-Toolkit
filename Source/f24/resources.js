const ores=db.resources;
let orbitalIDs=Object.keys(db.deposits).filter(id=>db.deposits[id].station);
function initOres(v){
 v.deposit??='';v.customOre??=[];v.keepDeposits??=false;
 return v
}
function resourceName(k){
 const names={energy:'Energy credits',minerals:'Minerals',sr_zro:'Zro'};
 return Object.hasOwn(names,k)?names[k]:k.replace(/^sr_/,'').replaceAll('_',' ').replace(/\b[a-z]/g,c=>c.toUpperCase())
}
function roundYield(n){return Math.round(n*1000)/1000}
function yieldText(values){return Object.entries(values).map(([k,v])=>'+'+roundYield(v)+' '+resourceName(k)).join('  ·  ')}
function orbital(id){const e=lookup('deposits',id);return e.station?e:null}
function stationName(st){return st==='mining'?'Mining station':'Research station'}
function defaultStation(k){
 const a=orbitalIDs.map(orbital).filter(v=>v.yields[k]);
 if(a.length)return a.some(v=>v.station==='mining')&&a.filter(v=>v.station==='mining').length>=a.length/2?'mining':'research';
 return 'mining'
}
function oreID(m){return 'd_shcos_forge_'+m.station+'_'+m.key+'_'+String(m.amount).replace('.','p')}
function oreEntries(v){
 const a=[];
 deposits(v).forEach((id,i)=>{const d=orbital(id);if(d)a.push({id,i,station:d.station,yields:d.yields,custom:false})});
 v.customOre.forEach((m,i)=>a.push({id:oreID(m),i,station:m.station,yields:{[m.key]:m.amount},custom:true}));
 return a;
}
function stationSet(v){return new Set(oreEntries(v).map(e=>e.station))}
function bodyList(s){
 const a=s.suns.slice(0,countS(s)).map((v,i)=>({v,label:v.name||s.name+' '+comps[i],path:'s'+i}));
 s.bodies.forEach((v,i)=>{a.push({v,label:v.name,path:String(i)});v.moons.forEach((m,j)=>a.push({v:m,label:v.name+' / '+m.name,path:i+','+j}))});
 return a
}
function totals(s){
 const values={},rows=[];let mining=0,research=0;
 for(const {v,label,path} of bodyList(s)){
  const stations=stationSet(v);if(stations.has('mining'))mining++;if(stations.has('research'))research++;
  for(const entry of oreEntries(v)){
   rows.push({...entry,label,path});
   for(const [k,n] of Object.entries(entry.yields))values[k]=roundYield((values[k]||0)+n);
  }
 }
 return {values,rows,mining,research}
}
function checkOre(v,warn){
 if(!Array.isArray(v.customOre)||typeof v.deposit!=='string')throw Error('Invalid deposit list.');
 const seen=new Set();
 for(const m of v.customOre){
  if(typeof m.key!=='string'||!oreKeys().includes(m.key)||!['mining','research'].includes(m.station)||!Number.isFinite(m.amount)||m.amount<=0||m.amount>99999||roundYield(m.amount)!==m.amount)throw Error('Check resource type and amount (0.001–99,999).');
  if(seen.has(m.key))throw Error('Combine identical custom resources into a single amount.');seen.add(m.key)
 }
 if(!oreEntries(v).length)return;
 if(stationSet(v).size>1)warn.add('Mixed mining and research requirements on one body. Separate the deposits before playing.');
 if(v.cls&&lookup('classes',v.cls).tag==='Colonizable')warn.add('A colonizable world has orbital output. Move it to an uninhabitable body if you want a station.');
}
function addOre(v,entry){
 let current=stationSet(v);
 if(current.size&&!current.has(entry.station))throw Error('This body uses a '+stationName([...current][0]).toLowerCase()+'. Remove its current orbital deposits first or choose another body.');
 if(entry.id&&deposits(v).includes(entry.id))throw Error('This deposit is already assigned. Use a larger amount or a different preset.');
 if(entry.key&&v.customOre.some(m=>m.key===entry.key))throw Error('This custom resource already exists here. Remove its old amount first.');
 if(!deposits(v).length&&!v.customOre.length&&lookup('classes',v.cls).tag!=='Colonizable')v.keepDeposits=false;
 if(entry.id)v.deposit=[...deposits(v),entry.id].join(', ');
 else v.customOre.push({...entry});
}
function addPreset(v,id){
 const pick=orbital(id);if(!pick)throw Error('Choose an orbital deposit.');addOre(v,{id,station:pick.station})
}
function matchPreset(key,n,st){
 const ids=orbitalIDs.filter(id=>{const a=orbital(id);return a.s.includes(0)&&a.station===st&&Object.keys(a.yields).length===1&&a.yields[key]===n&&/^d_(energy|minerals|alloys|physics|engineering|society|food|trade_value|rare_crystals|exotic_gases|volatile_motes|zro_deposit|dark_matter_deposit|living_metal_deposit)_\d+$/.test(id)});
 return ids[0]||''
}
function amountOre(v,key,amount,station){
 if(!oreKeys().includes(key)||!['mining','research'].includes(station)||!Number.isFinite(amount)||amount<=0||amount>99999||roundYield(amount)!==amount)throw Error('Enter 0.001–99,999 with up to three decimal places.');
 const id=matchPreset(key,amount,station);
 if(id)addPreset(v,id);else addOre(v,{key,amount,station})
}
function oreLines(v){
 const a=[...deposits(v),...v.customOre.map(oreID)];
 return [...(a.length&&!v.keepDeposits?['clear_deposits = yes']:[]),...a.map(id=>'add_deposit = '+id)]
}
function customDefs(loc,selected=systems){
 const created=new Map();
 for(const s of selected)for(const {v} of bodyList(s))for(const m of v.customOre){
  const id=oreID(m);loc[id]=resourceName(m.key)+' ('+m.amount+')';
  loc[id+'_desc']=stationName(m.station)+' • '+m.amount+' '+resourceName(m.key);
  const icon=m.station==='mining'?'d_mining_station':'d_engineering_research';
  created.set(id,[id+' = {','    icon = '+icon,'    resources = {','        category = orbital_'+m.station+'_deposits','        produces = { '+m.key+' = '+m.amount+' }','    }','    station = shipclass_'+m.station+'_station','    is_for_colonizable = no','    potential = { always = no }','    drop_weight = { weight = 0 }','}'].join('\n'))
 }
 return [...created.values()].join('\n\n')
}
function generateOre(s,mode,seed){
 if(!mode||mode==='off')return;
 let state=17;
 for(const ch of seed+':'+s.key)state=(Math.imul(state,31)+ch.charCodeAt(0))>>>0;
 const r=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(r()*a.length)];
 const rich=mode==='rich',rare=['d_rare_crystals_1','d_volatile_motes_1','d_exotic_gases_1','d_dark_matter_deposit_1'];
 s.suns.slice(0,countS(s)).forEach((sun,i)=>{if(!sun.anomaly&&(i===0||r()<.4))addPreset(sun,'d_energy_'+(1+Math.floor(r()*(rich?8:4))))});
 for(const b of s.bodies.flatMap(p=>[p,...p.moons])){
  if(!['pc_barren','pc_barren_cold','pc_molten','pc_gas_giant','pc_frozen','pc_toxic','pc_asteroid'].includes(b.cls)||b.anomaly||r()>(rich?.68:.33))continue;
  const k=b.cls==='pc_gas_giant'?pick(['physics','energy']):pick(['minerals','minerals','minerals','energy','engineering','society']);
  const id=r()<(rich?.17:.045)?pick(rare):'d_'+k+'_'+(1+Math.floor(r()*(rich?7:4)));
  addPreset(b,id);
 }
}

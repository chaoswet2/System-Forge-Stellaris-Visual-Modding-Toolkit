const symbolNames={relic:'Relics',special:'Special projects',component:'Components',army:'Armies',government:'Governments',persona:'AI personalities',crisis:'Crisis paths',family:'Species classes',portrait:'Portraits',namelist:'Namelists',policy:'Policies',edict:'Edicts',decision:'Decisions',situation:'Situations',mega:'Megastructures',stock:'Strategic resources',trigger:'Scripted triggers',variable:'Runtime variables',constant:'Scripted constants · @',scriptValue:'Script values',building:'Buildings',district:'Districts',perk:'Ascension perks',origin:'Origins',civic:'Civics',auth:'Authorities',ethic:'Ethics',countryFlag:'Country flags',planetFlag:'Planet flags',systemFlag:'Star flags',globalFlag:'Global flags',effect:'Scripted effects',trait:'Traits',tech:'Technologies',tradition:'Traditions',job:'Jobs'};
const symFolders={relics:'relic',special_projects:'special',component_templates:'component',armies:'army',governments:'government',personalities:'persona',crisis_paths:'crisis',species_classes:'family',name_lists:'namelist',policies:'policy',edicts:'edict',decisions:'decision',situations:'situation',megastructures:'mega',strategic_resources:'stock',scripted_triggers:'trigger',script_values:'scriptValue',buildings:'building',districts:'district',ascension_perks:'perk','governments/civics':'civic','governments/authorities':'auth',ethics:'ethic',scripted_effects:'effect',traits:'trait',technology:'tech',traditions:'tradition',pop_jobs:'job'};
const symbols=()=>tales.symbols??[];
const symID=x=>typeof x==='string'&&x.length<=150&&/^[A-Za-z_][A-Za-z0-9_]*$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
const symNum=x=>typeof x==='string'&&/^-?(?:\d{1,15}(?:\.\d{1,8})?|\.\d{1,8})$/.test(x);
function checkSymbols(rows){
 if(!Array.isArray(rows)||rows.some(r=>!r||!Object.hasOwn(symbolNames,r.type)||!symID(r.id)||typeof r.source!=='string'||typeof r.file!=='string'||!Array.isArray(r.requires)||!Array.isArray(r.params)||!r.requires.every(symID)||!r.params.every(symID)||r.type==='constant'&&!symNum(r.number)))throw Error('Invalid scanned definition. Scan the source folder again.')
}
let lastIndex,grouped;
function records(kind){
 if(!tales.symbols)return [];
 if(lastIndex!==tales.symbols){
  lastIndex=tales.symbols;grouped=new Map();
  for(const row of lastIndex){if(!grouped.has(row.type))grouped.set(row.type,[]);grouped.get(row.type).push(row)}
 }
 return grouped.get(kind)||[]
}
function knownResources(){return [...new Set([...prizeTypes,...projectResources(),...records('stock').map(r=>r.id)])]}
function oreKeys(){return [...new Set([...Object.keys(ores),...projectResources(),...records('stock').map(r=>r.id)])]}
function symbolNote(r){
 return [r.file,r.requires?.length?'Declared technologies · '+r.requires.join(', '):'',r.params?.length?'Arguments · '+r.params.join(', '):'',r.number!==undefined?'Value · '+r.number:''].filter(Boolean).join(' · ')
}
async function scanSymbols(files){
 const fresh=new Map(),sourcesRead=new Set();
 for(const f of files){
  const path=(f.webkitRelativePath||f.name).replaceAll('\\','/');
  const match=path.match(/(?:^|\/)(common(?: [^/]+)?|events)\/(.+\.txt)$/i);
  if(!match)continue;
  const source=path.split('/')[0],file=match[2],dir=file.slice(0,file.lastIndexOf('/')).toLowerCase();
  const kind=match[1].toLowerCase()==='events'?null:symFolders[dir]||symFolders[dir.split('/')[0]];
  sourcesRead.add(source);
  const add=(type,id,more={})=>{
   if(!symID(id))return;
   const key=JSON.stringify([source,type,id]),old=fresh.get(key);
   if(old&&(!more.requires?.length&&!more.params?.length&&more.number===undefined))return;
   fresh.set(key,{type,id,source,file:match[1]+'/'+file,params:[],requires:[],...more})
  };
  const raw=await f.text();
  const t=(raw.match(/"(?:[^"\\]|\\.)*"|#[^\r\n]*|[{}=]|[^\s{}="#]+/g)||[]).filter(s=>!s.startsWith('#'));
  const word=x=>x?.startsWith('"')?x.slice(1,-1):x;
  let depth=0,def=null;
  for(let i=0;i<t.length;i++){
   const k=t[i],v=word(t[i+2]);
   if(k==='{'){depth++;continue}
   if(k==='}'){
    depth=Math.max(0,depth-1);
    if(!depth&&def){add(def.type,def.id,{requires:[...def.needs],params:[...def.args]});def=null}
    continue
   }
   if(def&&['trigger','effect','scriptValue'].includes(def.type)&&k.includes('$'))for(const m of k.matchAll(/\$([a-zA-Z_]\w*)\$/g))if(symID(m[1]))def.args.add(m[1]);
   if(t[i+1]!=='=')continue;
   if(dir==='portrait_sets'&&k==='portraits'&&v==='{')for(let j=i+3;j<t.length&&t[j]!=='}';j++)add('portrait',word(t[j]));
   if(depth===0&&kind&&t[i+2]==='{'&&symID(word(k)))def={type:kind,id:word(k),needs:new Set(),args:new Set()};
   if(!depth&&dir==='scripted_variables'&&k.startsWith('@')&&symNum(v))add('constant',k.slice(1),{number:v});
   if(def&&depth===1){
    if(k==='key'&&['special','component'].includes(def.type)&&symID(v))def.id=v;
    if(k==='is_origin'&&v==='yes'&&kind==='civic')def.type='origin';
    if(k==='prerequisites'&&t[i+2]==='{')for(let j=i+3;j<t.length&&!['{','}','='].includes(t[j]);j++)if(symID(word(t[j])))def.needs.add(word(t[j]))
   }
   if(k.endsWith('_flag')){
    const flag=k.match(/^(?:set_|has_|remove_)(?:timed_)?(country|planet|star|global)_flag$/);
    if(flag)add(flag[1]==='star'?'systemFlag':flag[1]+'Flag',v==='{'&&t[i+3]==='flag'?word(t[i+5]):v)
   }
   if(k.endsWith('_variable')){
    if(v==='{'&&/^(?:check|set|change|subtract|multiply|divide|modulo|round|export_trigger_value_to)_variable$/.test(k)){
     for(let j=i+3;j<Math.min(t.length,i+22)&&!['{','}'].includes(t[j]);j++)if(t[j]==='which'&&t[j+1]==='='){add('variable',word(t[j+2]));break}
    }else if(['clear_variable','is_variable_set','has_variable'].includes(k))add('variable',v)
   }
   if(k==='is_variable_set')add('variable',v)
  }
 }
 const list=[...symbols().filter(r=>!sourcesRead.has(r.source)),...fresh.values()];
 checkSymbols(list);
 return {list,n:fresh.size}
}
const modGates={mega:['Owns megastructure · exact stage','mega'],stock:['Resource stockpile','stock'],variable:['Compare a variable','variable'],trigger:['Run a scripted trigger','trigger'],building:['Owns a planet with building','building'],district:['Owns a planet with district','district'],tradition:['Has tradition','tradition']};
const compareOps=['>=','>','=','<','<='];
const contexts={country:['Empire',''],planet:['Any owned planet','any_owned_planet'],capital:['Capital planet','capital_scope'],mega:['Any owned megastructure','any_owned_megastructure'],system:['Any system within borders','any_system_within_border']};
const hasAmount=r=>['stock','variable'].includes(r.type);
const hasScope19=r=>['variable','trigger'].includes(r.type);
function validTerm(v){
 return symNum(v)||typeof v==='string'&&((v.startsWith('@')&&symID(v.slice(1)))||(v.startsWith('value:')&&symID(v.slice(6))))
}
function parseArgs19(r){
 const pairs=new Map();
 if(typeof r.args!=='string'||r.args.length>1500)throw Error('Check trigger arguments.');
 for(const item of r.args.split(',').map(s=>s.trim()).filter(Boolean)){
  const [name,val,...rest]=item.split('=').map(x=>x.trim());
  if(rest.length||!symID(name)||pairs.has(name)||!(symID(val)||validTerm(val)))throw Error('Use distinct arguments like TYPE = dyson_sphere_5, COUNT = 1.');
  pairs.set(name,val)
 }
 return pairs
}
function validateModRule(r){
 if(!symID(r.value))throw Error('Select or enter a script ID.');
 if(hasScope19(r)&&!Object.hasOwn(contexts,r.scope))throw Error('Choose a scope.');
 if(hasAmount(r)&&(!compareOps.includes(r.op)||!validTerm(r.amount)))throw Error('Enter a number, @constant or value:script_value.');
 if(r.type==='trigger'){
  const pairs=parseArgs19(r),defs=records('trigger').filter(x=>x.id===r.value);
  if(defs.length===1){
   const missing=defs[0].params.filter(x=>!pairs.has(x));
   if(missing.length)throw Error('Supply trigger arguments for '+missing.join(', ')+'.')
  }
 }
}
function modClause(r){
 validateModRule(r);const id=r.value;
 if(r.type==='mega')return 'any_owned_megastructure = { is_megastructure_type = '+id+' }';
 if(r.type==='stock')return 'has_resource = { type = '+id+' amount '+r.op+' '+r.amount+' }';
 if(r.type==='tradition')return 'has_tradition = '+id;
 if(['building','district'].includes(r.type))return 'any_owned_planet = { has_'+r.type+' = '+id+' }';
 const scope=contexts[r.scope][1];
 let clause;
 if(r.type==='variable')clause='check_variable = { which = '+id+' value '+r.op+' '+r.amount+' }';
 else{
  const args=[...parseArgs19(r)].map(([k,v])=>k+' = '+v).join(' ');
  clause=id+' = '+(args?'{ '+args+' }':'yes')
 }
 return scope?scope+' = { '+clause+' }':clause
}

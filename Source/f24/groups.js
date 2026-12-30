// Interface keys are game identifiers. Build the two lists from resource and formatting rules.
function resourceBases24(){
 const common='volatile_motes exotic_gases rare_crystals sr_living_metal sr_zro sr_dark_matter nanites';
 const formatting=[['','default'],['_NEG_DEC_TOTAL_POS','total_balance >= 0 balance < 0 stored >= 1000 stored < 10000'],['_NEG_DEC','balance < 0 stored >= 1000 stored < 10000'],['_NEG_TOTAL_POS','total_balance >= 0 balance < 0'],['_NEG','balance < 0'],['_MAX_DEC','max > 0 stored >= max total_stored >= 1000 total_stored < 10000'],['_MAX','max > 0 stored >= max'],['_DEC','stored >= 1000 stored < 10000']];
 const rules=formatting.map(([name,expr])=>'    "RESOURCE_GROUP_DEFAULT'+name+'" = '+(name?'{ '+expr+' }':expr)).join('\n');
 return {
  topbar:['tb_others_group = {','  category = { name = "RARE_RESOURCES"','    resources = { '+common+' }','    onclick = market','  }','  category = { name = "EXCEPTIONAL_MATERIALS"','    resources = { minor_artifacts astral_threads entropy_crystals }','    onclick = discoveries show_only_if_owned = yes additional_element_height = 25','  }','  localization = {',rules,'  }','  desc = "concept_strategic_resources_tooltip" minimum_height = 175','}',''].join('\n'),
  sectors:'sectors_others_group = {\n  resources = { '+common+' trade }\n  localization = { "RESOURCE_GROUP_BALANCE_ONLY" = default "RESOURCE_GROUP_BALANCE_ONLY_NEG" = { balance < 0 } }\n}\n'
 }
}
const vanillaGroups22=resourceBases24();
function autoResources(){return ownKind('resources').filter(d=>d.display!=='external')}
function groupLists22(raw,kind){
 const sets={rare:[],special:[],sector:[]};
 const t=raw.replace(/#[^\n\r]*/g,'').match(/"[^"]*"|[{}=]|[^\s{}=]+/g)||[];
 let cat='',depth=0;
 for(let i=0;i<t.length;i++){
  if(t[i]==='{')depth++;
  if(t[i]==='}'){depth--;if(depth<2)cat=''}
  if(t[i]==='name'&&t[i+1]==='=')cat=(t[i+2]||'').replaceAll('"','');
  if(t[i]!=='resources'||t[i+1]!=='='||t[i+2]!=='{')continue;
  const list=kind==='sectors'?sets.sector:cat==='RARE_RESOURCES'?sets.rare:cat==='EXCEPTIONAL_MATERIALS'?sets.special:null;
  if(list)for(let j=i+3;j<t.length&&t[j]!=='}';j++){const id=t[j].replaceAll('"','');if(symID(id))list.push(id)}
 }
 return sets
}
async function scanGroups(files){
 let n=0;
 for(const f of files){
  const path=(f.webkitRelativePath||f.name).replaceAll('\\','/');
  const m=path.match(/(?:^|\/)resource_groups\/(topbar|sectors)_other_resource_groups\.txt$/i);
  if(!m)continue;
  const sets=groupLists22(await f.text(),m[1].toLowerCase());
  if(!Object.values(sets).some(x=>x.length))continue;
  tales.groupLists22=[...(tales.groupLists22||[]).filter(x=>x.path!==path),{path,sets}];n++
 }
 return n
}
function exportGroups(out,root){
 const ids=autoResources().map(gameKey);if(!ids.length)return;
 const base=groupLists22(vanillaGroups22.topbar,'topbar');
 base.sector=groupLists22(vanillaGroups22.sectors,'sectors').sector;
 const extras={rare:new Set(),sector:new Set(),special:new Set()};
 for(const row of tales.groupLists22||[])for(const k of Object.keys(extras))for(const id of row.sets[k]){
  if(!symID(id))throw Error('Invalid scanned resource ID. Rescan the resource group.');
  if(!base[k].includes(id)&&!projectResources().includes(id))extras[k].add(id)
 }
 for(const id of ids){extras.rare.add(id);extras.sector.add(id)}
 for(const k of ['topbar','sectors']){
  let index=0;
  out[root+'interface/resource_groups/'+k+'_other_resource_groups.txt']=vanillaGroups22[k].replace(/(resources\s*=\s*\{)([^}]*)(\})/g,(all,start,body,end)=>{
   const key=k==='sectors'?'sector':index++?'special':'rare';
   const pad=k==='sectors'?'\t\t':'\t\t\t';
   return start+body.trimEnd()+[...extras[key]].map(id=>'\n'+pad+id).join('')+'\n'+pad.slice(1)+end
  })
 }
}
function exportResourceIcon(out,root,d){
 const id=gameKey(d),dir='gfx/interface/icons/resources/'+id;
 const art=d.icon&&uploads().find(x=>x.key===d.icon),src=art&&artPixels(art);
 const palette=[[255,169,44],[83,225,199],[145,176,255],[226,143,248],[248,111,86]];
 const tint=palette[ownKind('resources').indexOf(d)%palette.length];
 for(const size of [32,64]){
  const data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const off=(y*size+x)*4;
   if(src){
    const i=4*(Math.floor(y*art.h/size)*art.w+Math.floor(x*art.w/size));
    data.set(src.subarray(i,i+4),off);continue
   }
   const u=(x+.5)/size*2-1,v=(y+.5)/size*2-1,a=Math.abs(u),b=Math.abs(v),edge=Math.max(a/.78,(a*.68+b)/.94);
   if(edge>1)continue;
   const face=a<.39&&b<.48-a*.46;
   const light=edge>.91?.28:face?1.04-.33*u-.24*v:v<-.47*a?1.28:u<0?.93:.62;
   const shine=face?Math.max(0,.35-u-v)*75:edge>.82?45:0;
   data.set([...tint.map(c=>Math.min(255,c*light+shine)),255],off)
  }
  if(size===32){
   const gray=data.slice();
   for(let i=0;i<gray.length;i+=4)gray[i]=gray[i+1]=gray[i+2]=Math.round(data[i]*.299+data[i+1]*.587+data[i+2]*.114);
   out[root+dir+'_grey.dds']=makeDDS({w:size,h:size,pixels:encodeArt(gray)});
   const badge=makeDDS({w:size,h:size,pixels:encodeArt(data)});
   for(const name of ['resource_'+id+'_mult',...['cost_mult','produces_mult','produces_add','upkeep_mult','upkeep_add','logistics_mult','cost_add'].map(s=>id+'_'+s)])out[root+'gfx/interface/icons/modifiers/mod_'+name+'.dds']=badge
  }
  out[root+dir+(size===32?'':'_large')+'.dds']=makeDDS({w:size,h:size,pixels:encodeArt(data)})
 }
 out[root+'interface/'+id+'.gfx']='spriteTypes = {\n'+[['text_',''],['resource_','_large']].map(([prefix,suffix])=>'    spriteType = { name = "GFX_'+prefix+id+suffix+'" texturefile = "'+dir+suffix+'.dds" }').join('\n')+'\n}\n'
}

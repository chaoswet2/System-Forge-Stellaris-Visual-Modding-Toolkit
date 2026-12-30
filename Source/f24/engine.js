let original=data.pins, stars=data.map.solar_systems, allowed=new Set(data.eligible);
let pins=original.map(x=>({...x})), current=0;
function optionsFor(r,ix){
 const taken=new Set(pins.filter((p,j)=>j!==ix).map(p=>p.id));
 return data.eligible.filter(i=>data.reg[i]===r&&!taken.has(i));
}
function choose(ids,old){
 const next=ids.filter(i=>i!==old);
 return next.length?next[Math.floor(Math.random()*next.length)]:old;
}
function validate(){
 if(new Set(pins.map(p=>p.id)).size!==pins.length)throw Error('Two landmarks use one star.');
 if(new Set(pins.map(p=>p.key)).size!==pins.length)throw Error('Duplicate initializer.');
 pins.forEach((p,j)=>{
  if(data.reg[p.id]!==p.region||(!p.fixed&&!allowed.has(p.id))||(p.fixed&&p.id!==original[j].id)||!/^[a-zA-Z_][a-zA-Z_0-9]*$/.test(p.key))throw Error('Invalid slot or key.');
 });
}
function project(){
 validate();const doc=JSON.parse(JSON.stringify(data.map));
 pins.forEach(p=>{const s=doc.solar_systems[p.id];s.name=p.name;s.initializer=p.key;});
 return JSON.stringify(doc);
}
function scenario(){
 validate();
 const index=new Map(pins.map(p=>[p.id,p]));
 let count=0,applied=0;
 const result=data.txt.replace(/^([ \t]*system = \{ id = "(\d+)" .*)$/gm,(line,_,n)=>{
  const i=+n,p=index.get(i),flag='set_star_flag = shcos_region_'+data.keys[data.reg[i]];
  count++;
  if(p){
   if(/initializer|spawn_weight|effect =/.test(line))throw Error('Occupied position '+i);
   applied++;
   const prefix=line.slice(0,line.indexOf('}',line.indexOf('position ='))+1);
   return prefix+' name = "'+p.name+'" initializer = '+p.key+' effect = { set_star_flag = painted_galaxy_custom_initializer '+flag+' } }';
  }
  if(line.includes('effect = {'))return line.replace('effect = {','effect = { '+flag+' ');
  return line.trimEnd().slice(0,-1)+'effect = { '+flag+' } }';
 });
 if(count!==2500||applied!==pins.length)throw Error('Could not locate all systems.');
 return result;
}

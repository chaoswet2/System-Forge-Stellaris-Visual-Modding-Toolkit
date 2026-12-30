const artRoles={resources:['Strategic resource icon','interface/icons/resources/',32,32,'Resources'],
 event:['Event illustration','event_pictures/',450,150,'Events, anomalies, origins and dig sites'],
 sprite:['GUI sprite','interface/',0,0,'GUI icons and buttons'],
 texture:['Texture only','textures/',0,0,'Standalone DDS for a custom script or model'],
 tech:['Technology icon','interface/icons/technologies/',52,52,'Technology'],
 buildings:['Building icon','interface/icons/buildings/',98,98,'Buildings'],
 jobs:['Job icon','interface/icons/jobs/',32,32,'Jobs'],
 districts:['District icon','interface/icons/districts/',64,64,'Districts'],
 traits:['Species trait icon','interface/icons/traits/',29,29,'Species traits'],
 civics:['Civic icon','interface/icons/governments/civics/',38,38,'Civics'],
 origins:['Origin icon','interface/icons/origins/',52,52,'Origins'],
 mods:['Planet modifier icon','interface/icons/planet_modifiers/',52,52,'Planet modifiers']
};
const uploads=()=>tales.art??[];
function artInfo(a){
 const [title,dir,w,h,use]=artRoles[a.role],base=a.key,path='gfx/'+dir+base+'.dds';
 const sprite=a.role==='event'?'GFX_evt_'+base:a.role==='sprite'?'GFX_'+base:'';
 const ref=a.role==='event'?base:sprite||(['resources','tech','buildings','districts','jobs'].includes(a.role)?base:path);
 return {title,use,path,sprite,ref}
}
function artMedia(){
 return uploads().flatMap(a=>{
  const {path,sprite}=artInfo(a),source='Project artwork';
  return [{type:'texture',id:path,source},...sprite?[{type:'sprite',id:sprite,path,source}]:[]]
 })
}
function artSize(w,h){if(![w,h].every(x=>Number.isInteger(x)&&x>0&&x<=4096)||w*h>4194304)throw Error('Use dimensions up to 4096 per side and 4,194,304 total pixels.')}
function checkArt(list=uploads()){
 if(!Array.isArray(list))throw Error('Invalid artwork library.');
 let size=0;const keys=new Set();
 for(const a of list){
  if(!a||!Object.hasOwn(artRoles,a.role)||typeof a.key!=='string'||!/^sfart_[a-z0-9_]{1,100}$/.test(a.key)||keys.has(a.key))throw Error('Invalid or duplicate artwork ID.');
  keys.add(a.key);artSize(a.w,a.h);
  const bytes=a.w*a.h*4;size+=bytes;
  if(size>67108864)throw Error('Project artwork exceeds 64 MiB uncompressed. Reduce the size of your textures.');
  if(typeof a.pixels!=='string'||a.pixels.length!==4*Math.ceil(bytes/3)||!/^[a-zA-Z0-9+/]+={0,2}$/.test(a.pixels)||a.pixels.length*3/4-(a.pixels.endsWith('==')?2:a.pixels.endsWith('=')?1:0)!==bytes)throw Error('Bad pixel data for '+a.key)
 }
}
function encodeArt(bytes){
 let s='';for(let i=0;i<bytes.length;i+=24576)s+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));return s
}
function artPixels(a){
 const data=new Uint8Array(a.w*a.h*4);
 for(let i=0;i<a.pixels.length;i+=32768){
  const block=atob(a.pixels.slice(i,i+32768));for(let j=0;j<block.length;j++)data[i*3/4+j]=block.charCodeAt(j)
 }
 return data
}
function makeDDS(a){
 const result=new Uint8Array(128+a.w*a.h*4),v=new DataView(result.buffer);
 [0x20534444,124,0x100f,a.h,a.w,a.w*4,0,1,...Array(11).fill(0),32,65,0,32,0xff0000,0xff00,0xff,0xff000000,0x1000].forEach((x,i)=>v.setUint32(4*i,x,true));
 const p=artPixels(a);
 for(let i=0;i<p.length;i+=4){result[i+128]=p[i+2];result[i+129]=p[i+1];result[i+130]=p[i];result[i+131]=p[i+3]}
 return result
}
function addArtwork(out,root){
 checkArt();const fields=[];
 for(const a of uploads()){
  const {path,sprite}=artInfo(a);
  out[root+path]=makeDDS(a);
  if(sprite)fields.push('    spriteType = {\n        name = "'+sprite+'"\n        texturefile = "'+path+'"\n'+(a.role==='event'?'        masking_texture = "gfx/interface/situation_log/event_mask.dds"\n        alwaystransparent = yes\n':'')+'    }')
 }
 if(fields.length)out[root+'interface/'+designPrefix()+'_artwork.gfx']='spriteTypes = {\n'+fields.join('\n')+'\n}\n'
}
function artTargets(role){
 const list=[],add=(d,prop,name)=>list.push({d,prop,name});
 if(role==='event'){
  for(const [name,arr] of [['Event',tales.events],['Dig site',tales.sites],['Anomaly',creations.anomalies],['Situation',ownKind('situations')],['Origin',designs().filter(x=>x.kind==='origins')]])for(const d of arr)add(d,'pic',name+' · '+d.name)
 }else if(role==='sprite'){
  for(const p of designs().filter(x=>x.kind==='panels'))p.items.forEach((d,i)=>{if(d.type!=='label')add(d,'sprite',p.name+' · '+(i+1)+' · '+d.text)})
 }else if(role!=='texture')for(const d of role==='mods'?creations.mods:designs().filter(x=>x.kind===role))add(d,'icon',d.name);
 return list
}
function artUses(a){
 const info=artInfo(a),used=artTargets(a.role).filter(t=>t.d[t.prop]===info.ref);
 if(a.role==='event')used.push(...artTargets('sprite').filter(t=>t.d.sprite===info.sprite));
 return used
}
function commitArt(a,previous,target){
 const next=previous?uploads().map(x=>x===previous?a:x):[...uploads(),a];
 if(previous&&!uploads().includes(previous))throw Error('Select this artwork again.');
 checkArt(next);
 const {path,sprite,ref}=artInfo(a);
 if((tales.media||[]).some(x=>x.id===path||x.path===path||sprite&&x.id===sprite))throw Error('This asset conflicts with a scanned mod. Use a different name.');
 const old=tales.art,prior=target?.d[target.prop];tales.art=next;
 try{if(target)target.d[target.prop]=ref;checkAll()}catch(e){tales.art=old;if(target)target.d[target.prop]=prior;throw e}
}
// Decode the top level of a 2D texture. Imported assets are normalized to BGRA8 on export.
function readDDS(buffer){
 const v=new DataView(buffer),get=i=>v.getUint32(i,true);
 if(v.byteLength<128||get(0)!==0x20534444||get(4)!==124||get(76)!==32||get(112)&0x20fe00)throw Error('Choose a single 2D DDS texture.');
 const w=get(16),h=get(12);artSize(w,h);
 const bytes=new Uint8Array(buffer),rgba=new Uint8ClampedArray(w*h*4);
 const code=get(84),block=code===0x31545844?8:[0x33545844,0x35545844].includes(code)?16:0;
 if(!block){
  if(code||get(88)!==32||![0xff,0xff0000].includes(get(92))||get(96)!==0xff00||get(100)!==(get(92)^0xff00ff)||bytes.length<128+rgba.length)throw Error('Supported DDS formats are DXT1, DXT3, DXT5 and 32-bit RGBA or BGRA. Try PNG for other formats.');
  const r=get(92)===255?0:2;
  for(let i=0;i<rgba.length;i+=4){rgba[i]=bytes[128+i+r];rgba[i+1]=bytes[129+i];rgba[i+2]=bytes[130+i-r];rgba[i+3]=get(104)?bytes[131+i]:255}
 }else{
  let offset=128;
  if(bytes.length<128+Math.ceil(w/4)*Math.ceil(h/4)*block)throw Error('Truncated DDS texture.');
  const rgb=n=>[(n>>11)*255/31,((n>>5)&63)*255/63,(n&31)*255/31];
  for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4,offset+=block){
   const b=offset+block-8,l=v.getUint16(b,true),r=v.getUint16(b+2,true),c=[rgb(l),rgb(r)],four=block===16||l>r;
   const mix=t=>c[0].map((n,i)=>n*(1-t)+c[1][i]*t);
   c.push(mix(four?1/3:.5),four?mix(2/3):[0,0,0]);
   const alpha=[bytes[offset],bytes[offset+1]],steps=alpha[0]>alpha[1]?7:5;
   for(let t=1;t<steps;t++)alpha.push(((steps-t)*alpha[0]+t*alpha[1])/steps);
   alpha.push(0,255);
   for(let i=0;i<16;i++){
    const col=x+i%4,row=y+(i>>2);if(col>=w||row>=h)continue;
    const k=(get(b+4)>>(2*i))&3,p=4*(row*w+col);
    rgba.set(c[k],p);
    rgba[p+3]=block===8?(!four&&k===3?0:255):code===0x33545844?((bytes[offset+(i>>1)]>>((i%2)*4))&15)*17:alpha[(v.getUint16(offset+2+((3*i)>>3),true)>>((i*3)%8))&7]
   }
  }
 }
 return {w,h,rgba}
}

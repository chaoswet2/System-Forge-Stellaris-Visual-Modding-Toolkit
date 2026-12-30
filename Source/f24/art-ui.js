function pixelCanvas(w,h,bytes){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h);img.data.set(bytes);ctx.putImageData(img,0,0);return canvas
}
const artThumbs=new WeakMap();
function thumb17(a){
 if(!artThumbs.has(a)){
  const c=document.createElement('canvas'),s=Math.min(1,420/a.w,200/a.h);
  c.width=Math.max(1,Math.round(a.w*s));c.height=Math.max(1,Math.round(a.h*s));
  c.getContext('2d').drawImage(pixelCanvas(a.w,a.h,artPixels(a)),0,0,c.width,c.height);
  artThumbs.set(a,c.toDataURL())
 }
 return artThumbs.get(a)
}
function previewArt(ref,role){
 const a=uploads().find(x=>x.role===role&&artInfo(x).ref===ref);
 return a?'<img class="sfthumb" src="'+thumb17(a)+'" alt="'+esc(a.key)+'">':''
}
function attachArt(id,role){
 if(!uploads().some(x=>x.role===role))return;
 const control=$(id),box=document.createElement('div');control.after(box);
 const update=()=>box.innerHTML=previewArt(control.value,role);control.addEventListener('change',update);update()
}
function artDeskHTML(){
 return '<div class="shelfBox"><div class="row"><div><div class="eyebrow">Project artwork · '+uploads().length+' · '+(uploads().reduce((s,a)=>s+a.w*a.h*4,0)/1048576).toFixed(1)+' / 64 MiB'+'</div><h2>Upload graphics</h2></div>'+sButton('newArt','＋ Add artwork','main')+'</div><p>Choose PNG, JPEG, WebP or DDS. Forge creates the texture, sets up sprite definitions when needed and includes your art in the mod ZIP. Save the project to keep it.</p><div class="assetLibrary">'+uploads().map((a,i)=>{
  const info=artInfo(a),used=artUses(a);
  return '<article><div class="tile17">'+previewArt(info.ref,a.role)+'</div><strong>'+info.title+' · '+a.w+' × '+a.h+'</strong><code>'+esc(info.sprite||info.ref)+'</code><small>'+esc(info.path)+'</small><p>'+esc(used.length?'Used by '+used.map(x=>x.name).join(', '):info.use)+'</p><div class="tools">'+sButton('artEdit'+i,'Assign or replace','lib')+sButton('artDelete'+i,'Remove','danger')+'</div></article>'
 }).join('')+'</div></div>'
}
function wireArtDesk(){
 $('newArt').onclick=()=>openArt();
 uploads().forEach((a,i)=>{
  $('artEdit'+i).onclick=()=>openArt(a);
  $('artDelete'+i).onclick=safe(()=>{
   if(artUses(a).length)throw Error('Change the artwork on '+artUses(a).map(x=>x.name).join(', ')+' first.');
   if(confirm('Remove '+a.key+' from this project?')){tales.art=uploads().filter(x=>x!==a);reflectProject();graphicsDesk()}
  })
 })
}
async function loadArtwork(file){
 if(file.size>33554432)throw Error('Choose a file up to 32 MiB.');
 if(/\.dds$/i.test(file.name)){
  const {w,h,rgba}=readDDS(await file.arrayBuffer());return pixelCanvas(w,h,rgba)
 }
 if(!/\.(png|jpe?g|webp)$/i.test(file.name))throw Error('Choose a PNG, JPEG, WebP or DDS file.');
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();
  if(img.naturalWidth*img.naturalHeight>33554432)throw Error('Choose a source image under 32 megapixels.');
  return img
 }finally{URL.revokeObjectURL(url)}
}
function drawArtwork(c,image,w,h,mode){
 artSize(w,h);c.width=w;c.height=h;
 if(!image)return;
 const x=image.naturalWidth||image.width,y=image.naturalHeight||image.height;
 const scale=(mode==='cover'?Math.max:Math.min)(w/x,h/y),dw=mode==='stretch'?w:x*scale,dh=mode==='stretch'?h:y*scale;
 const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh)
}
function openArt(previous=null){
 studioKind='art';draft={changed:false};draftStart=JSON.stringify(draft);
 let image=previous?pixelCanvas(previous.w,previous.h,artPixels(previous)):null,seq=0,targets=[];
 const role=previous?.role||'event';
 const h='<div class="artLayout"><div><label for="artFile">'+(previous?'Replace image · optional':'Source image')+'</label><input id="artFile" type="file" accept=".png,.jpg,.jpeg,.webp,.dds"><label for="artType">Use as</label><select id="artType" '+(previous?'disabled':'')+'>'+options(Object.entries(artRoles).map(([v,r])=>[v,r[0]]),role)+'</select><label for="artName">Asset name</label><input id="artName" placeholder="Ethanum depths" value="'+esc(previous?.key||'')+'" '+(previous?'disabled':'')+'><label for="artAssign">Assign to · optional</label><select id="artAssign"></select><p id="artHint"></p></div><div><div class="tile17"><img id="emptyArt18" alt="Choose artwork to preview" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 360 150%22%3E%3Cpath fill=%22%230e2030%22 d=%22M0 0h360v150H0z%22/%3E%3Ccircle cx=%22180%22 cy=%2275%22 r=%2235%22 fill=%22%233b7888%22/%3E%3Cellipse cx=%22180%22 cy=%2275%22 rx=%2275%22 ry=%2214%22 fill=%22none%22 stroke=%22%238ee8d7%22 stroke-width=%224%22 transform=%22rotate(-24 180 75)%22/%3E%3C/svg%3E"><canvas hidden id="artCanvas" aria-label="Output preview"></canvas></div><p id="artSize"></p><label for="artFit">Image fitting</label><select id="artFit">'+options([['contain','Fit · transparent edges'],['cover','Fill · crop edges'],['stretch','Stretch']],role==='event'?'cover':'contain')+'</select><div class="grid"><div><label for="artW">Width · px</label><input type="number" min="1" max="4096" id="artW"></div><div><label for="artH">Height · px</label><input type="number" min="1" max="4096" id="artH"></div></div><div class="tools">'+sButton('artDefault','Suggested size')+sButton('artNative','Original size')+'</div></div></div><div class="shelfBox"><div class="eyebrow">Mod files · DDS with alpha</div><pre id="artPath" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></div>';
 studioScreen(previous?'Manage artwork':'New artwork',h,sButton('artCancel','Cancel')+sButton('artSave',previous?'Save changes':'Add to project','main'));
 const canvas=$('artCanvas'),fileInput=$('artFile'),type=$('artType'),name=$('artName'),fit=$('artFit'),W=$('artW'),H=$('artH'),assign=$('artAssign');
 type.value=role;
 const native=()=>[image?.naturalWidth||image?.width||256,image?.naturalHeight||image?.height||256];
 const info=()=>({role:type.value,key:previous?.key||'sfart_'+designPrefix()+'_'+folderFrom(name.value||'image'),w:Number(W.value),h:Number(H.value)});
 function preview(){
  const a=info(),{path,sprite,ref}=artInfo(a);
  $('artPath').textContent=path+(!sprite&&ref!==path?'\nIcon ID · '+ref:'')+(sprite?'\ninterface/'+designPrefix()+'_artwork.gfx\n'+sprite:'');
  $('artSize').textContent=image?native().join(' × ')+' source → '+a.w+' × '+a.h+' output':'Choose an image to preview it.';
  $('artSave').disabled=true;canvas.hidden=!image;$('emptyArt18').hidden=!!image;
  try{drawArtwork(canvas,image,a.w,a.h,fit.value);studioError();$('artSave').disabled=!image||!(name.value||"").trim()}catch(e){studioError(e.message)}
 }
 function resize(original=false){
  const [, ,w,h]=artRoles[type.value];[W.value,H.value]=original||!w?native():[w,h];preview()
 }
 function refreshType(){
  const k=type.value;targets=artTargets(k);
  assign.innerHTML=options([['',previous?'Keep current links':'Save to artwork library'],...targets.map((x,i)=>[String(i),x.name])],'');
  assign.disabled=!targets.length;
  $('artHint').textContent=artRoles[k][4]+'. '+(k==='texture'?'Use the texture path below in your script.':targets.length?'Selecting a target replaces its current graphic when you save.':'Save now and select the artwork when creating a design.');
  fit.value=k==='event'?'cover':'contain';resize(!!previous)
 }
 for(const c of [name,W,H])c.oninput=()=>{draft.changed=true;preview()};
 fit.onchange=()=>{draft.changed=true;preview()};type.onchange=refreshType;assign.onchange=()=>draft.changed=true;
 $('artNative').onclick=()=>resize(true);$('artDefault').onclick=()=>resize();
 fileInput.onchange=async()=>{
  const f=fileInput.files[0];if(!f)return;
  const n=++seq;image=null;preview();studioError('Reading image…');
  try{
   const next=await loadArtwork(f);if(n!==seq||$('artFile')!==fileInput||!$('studio').open)return;
   image=next;draft.changed=true;if(!(name.value||"").trim())name.value=f.name.replace(/\.[^.]*$/,'');
   if(previous)preview();else resize()
  }catch(e){if(n===seq&&$('artFile')===fileInput)studioError(e.message||'Cannot read this image.')}
 };
 $('artCancel').onclick=closeStudio;
 $('artSave').onclick=studioTry(()=>{
  if(!image||!(name.value||"").trim())throw Error('Choose a file and an asset name.');
  const a=info();artSize(a.w,a.h);
  if(!previous&&uploads().some(x=>x.key===a.key))throw Error('This asset name is taken. Rename it or replace the existing image.');
  const target=assign.value===''?null:targets[Number(assign.value)];
  if(target&&target.d[target.prop]!==artInfo(a).ref&&!confirm('Assign this image to '+target.name+'? Its current graphic will be replaced.'))return;
  a.pixels=previous&&!fileInput.files.length&&previous.w===a.w&&previous.h===a.h?previous.pixels:encodeArt(canvas.getContext('2d').getImageData(0,0,a.w,a.h).data);
  commitArt(a,previous,target);draft=null;$('studio').close();reflectProject();showShelf();forgeStatus('Saved '+a.key+(target?' on '+target.name:'')+'. Use Save project to keep your images.')
 });
 refreshType()
}

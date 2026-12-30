// SPDX-License-Identifier: GPL-3.0-only
function resetTabs24(k){
 const tab=$('tab'+k[0].toUpperCase()+k.slice(1));if(!tab?.hidden)return;
 $('findEditor24').value='';$('category24').value='';filterTabs24()
}
function filterTabs24(){
 const group=$('category24').value,query=$('findEditor24').value.toLowerCase().trim();
 const sets={places:'systems galaxy worlds features megas components',story:'events sites anomalies situations projects relics crises hazards mods',empire:'species traits names leaders ethics authorities governments personalities origins civics armies',economy:'policies edicts decisions buildings districts jobs resources tech trees perks',files:'files24 links24 graphics panels validate visual'};
 for(const k of ['systems','galaxy',...Object.keys(deskNames)]){
  const button=$('tab'+k[0].toUpperCase()+k.slice(1));
  button.hidden=!!(group&&!sets[group].split(' ').includes(k)||query&&!(button.textContent+' '+k).toLowerCase().includes(query))
 }
}
$('category24').onchange=filterTabs24;$('findEditor24').oninput=filterTabs24;
$('review24').onclick=()=>openDesk('validate');
var filePick24=0,logRows24=[],fileQuery24='';
function filesDesk24(){
 const rows=tales.imported24?.files||[],box=$('forgeShelf');
 box.innerHTML='<div class="shelfBox"><div class="row"><h2>'+(rows.length?esc(tales.imported24.title)+' · '+rows.length+' files':'Edit an existing mod')+'</h2>'+sButton('importFolder24',rows.length?'Open another mod':'Choose mod folder','main')+'</div><input hidden type="file" id="tree24" multiple webkitdirectory><p>Choose an unpacked mod folder, not a Workshop library. Work locally on an independent copy. Save project retains imported files. Export mod ZIP writes the edited copy with a new launcher descriptor.</p><small>96 MiB maximum. UTF-8 scripts support direct editing. Other files pass through unchanged. Hidden files, executables and development caches are skipped. Dependencies and launcher metadata use the project settings. Review the file list before sharing.</small></div>'+(rows.length?'<div class="split24"><div class="shelfBox"><label>Find a file or definition<input id="filter24" type="search" placeholder="e.g. district_mining"></label><div id="list24" class="list24"></div></div><div class="shelfBox" id="source24"></div></div>':'');
 $('importFolder24').onclick=()=>$('tree24').click();
 $('tree24').onchange=safe(async e=>{
  const files=Array.from(e.target.files);if(!files.length)return;
  if(hasWork()&&!confirm('Open this folder as a new project? Save current work first or use Undo to return.'))return;
  record20();forgeStatus('Reading an editable copy…');await import24(files);filePick24=0;fileQuery24='';record20();refreshWorkspace('files24');forgeStatus('Opened a copy. The original folder is unchanged.')
 });
 if(!rows.length)return;
 const draw=()=>{
  const results=rows.map((r,i)=>i).filter(i=>!fileQuery24||rows[i].path.toLowerCase().includes(fileQuery24)||rows[i].text?.toLowerCase().includes(fileQuery24));
  $('list24').innerHTML='<p>'+results.length+' matches'+(results.length>300?' · showing first 300':'')+'</p>'+results.slice(0,300).map(i=>sButton('src24'+i,rows[i].path,i===filePick24?'lib':'')).join('');
  for(const i of results.slice(0,300))$('src24'+i).onclick=()=>{filePick24=i;draw();sourceDesk24(rows[i])}
 };
 $('filter24').value=fileQuery24;$('filter24').oninput=e=>{fileQuery24=e.target.value.toLowerCase();draw()};
 if(!rows[filePick24])filePick24=0;draw();sourceDesk24(rows[filePick24])
}
function sourceDesk24(r){
 const root=$('source24');root.innerHTML='<h3>'+esc(r.path)+'</h3>';
 if(r.text===undefined){root.innerHTML+='<p>Binary or non-UTF-8 file. Preserved in the exported copy.</p>';return}
 if(r.path.toLowerCase()==='descriptor.mod')root.innerHTML+='<p>Change name and version in Project settings. Manage dependencies under Dependencies. The Workshop ID is omitted from the copy.</p>';
 root.innerHTML+='<small>Edits are recorded automatically. Use Undo to revert. Existing definitions stay in this source file. Visual editors create additional definitions.</small><details id="simple24"><summary>Quick edit · numbers and switches</summary><div id="scalar24"></div></details><div class="row"><span id="check24"></span>'+sButton('renameFile24','Rename file')+'</div><textarea class="code24" id="text24" aria-label="File contents" spellcheck="false"></textarea>';
 const area=$('text24'),bom=r.text.startsWith('\uFEFF')?'\uFEFF':'',nl=r.text.includes('\r\n')?'\r\n':'\n';
 area.value=r.text.slice(bom.length);
 const state=()=>{$('check24').textContent= !/\.(txt|gfx|gui|asset)$/i.test(r.path)?'UTF-8':balanced(r.text)?'Braces and quotes match':'Check braces or quotes'};
 const update=()=>{r.text=bom+area.value.replace(/\r?\n/g,nl);state()};
 area.oninput=()=>{update();$('simple24').open=false};
 area.onchange=()=>{record20();state()};
 $('simple24').ontoggle=()=>{
  if(!$('simple24').open)return;
  const rows=[...area.value.matchAll(/^([ \t]*)([\w.@:-]+)[ \t]*=[ \t]*(yes|no|-?\d+(?:\.\d+)?)(?=[ \t]*(?:#.*)?$)/gm)].slice(0,100);
  $('scalar24').innerHTML=rows.length?'<p>First 100 standalone values. Select a line number to inspect its context.</p>'+rows.map((m,i)=>'<div class="row">'+sButton('line24'+i,'Line '+area.value.slice(0,m.index).split('\n').length)+'<label>'+esc(m[2])+'<input id="val24'+i+'" value="'+esc(m[3])+'"></label></div>').join(''):'<p>Use the source editor below for nested or inline fields.</p>';
  rows.forEach((m,i)=>{
   const at=m.index+m[0].length-m[3].length;
   $('line24'+i).onclick=()=>{area.focus();area.setSelectionRange(at,at+m[3].length);area.scrollTop=Math.max(0,(area.value.slice(0,at).split('\n').length-4)*22)};
   $('val24'+i).onchange=e=>{
    const v=e.target.value.trim();if(!(/^(yes|no)$/.test(m[3])?/^(yes|no)$/:/^-?\d+(?:\.\d+)?$/).test(v)){e.target.value=m[3];return forgeStatus('Keep the original type, either yes/no or a number.',true)}
    area.value=area.value.slice(0,at)+v+area.value.slice(at+m[3].length);update();record20();$('simple24').ontoggle()
   }
  })
 };
 $('renameFile24').onclick=safe(()=>{const path=prompt('New relative path. Other references are not rewritten.',r.path);if(!path||path===r.path)return;if([r.path,path].some(x=>x.toLowerCase()==='descriptor.mod')||tales.imported24.files.some(x=>x.path.toLowerCase()===path.toLowerCase()))throw Error('Choose a different file path.');r.path=path24(path);record20();filesDesk24()});
 state()
}
function depsDesk24(){
 const rows=hints24(),conflicts=conflicts24(),game=tales.scans24?.find(x=>x.mode==='game');
 $('forgeShelf').innerHTML='<div class="shelfBox"><div class="row"><h2>Sources & dependencies</h2>'+sButton('scanGame24','Scan game folder')+sButton('scanMod24','Scan mod folder','main')+'</div><input id="game24" type="file" webkitdirectory multiple hidden><p>Choose the Stellaris installation to index vanilla content or the folder of a mod you depend on. Game files stay local. Scanning does not copy a mod into the export.</p><small>'+esc(game?game.paths.length+' vanilla file paths indexed':'Built-in reference index active')+'</small><label>Required mods · one exact launcher name per line<textarea id="depText24" placeholder="Add a required mod">'+esc((tales.deps24||[]).join('\n'))+'</textarea></label><p>Only names listed here go into both full export descriptors. Suggestions use ID matches and can miss dynamic references.</p></div><div class="shelfBox"><h3>Scanned mods</h3>'+rows.map((s,i)=>'<div class="row"><div><b>'+esc(s.name)+'</b><p>'+esc(s.used.length?'Possible matches · '+s.used.slice(0,6).join(', '):'No exact references detected')+'</p></div>'+sButton('require24'+i,'Add dependency')+'</div>').join('')+'</div><div class="shelfBox"><h3>'+conflicts.length+' possible file or ID conflicts</h3><p>Overrides can be intentional. Check load order before publishing.</p><pre class="raw24">'+esc(conflicts.slice(0,300).join('\n'))+'</pre></div>';
 $('forgeShelf').innerHTML+='<div class="shelfBox"><h3>Empire designer · ethic buttons</h3><p>Choose interface/customize_species_editors.gui from Stellaris 4.6. System Forge adds up to four buttons in the corners. The project and full mod include a copy of this layout. Check permissions before sharing and avoid other mods that replace the same file.</p><input type="file" id="layout241" accept=".gui"><p>'+(tales.ethicLayout241?'Layout attached':'No separate layout attached')+'</p>'+sButton('remove241','Detach layout')+'</div>';
 $('layout241').onchange=safe(async e=>{const f=e.target.files[0];if(!f)return;if(f.name.toLowerCase()!=='customize_species_editors.gui'||f.size>3000000)throw Error('Choose the Stellaris empire designer file.');const text=await f.text();layout241(text,[]);tales.ethicLayout241=text;record20();depsDesk24();forgeStatus('Ethics layout attached.')});
 $('remove241').onclick=()=>{delete tales.ethicLayout241;record20();depsDesk24()};
 $('scanGame24').onclick=()=>$('game24').click();$('scanMod24').onclick=()=>$('folder').click();
 $('game24').onchange=safe(async e=>{
  const files=Array.from(e.target.files).filter(f=>/^(common|interface|events|gfx)\//i.test(rel24(f))&&/\.(txt|gfx|dds|gui)$/i.test(f.name));
  if(!files.some(f=>/^common\/planet_classes\//i.test(rel24(f))))throw Error('Choose the installation folder containing common/planet_classes.');
  forgeStatus('Indexing the game files…');const note=await ingest(files,'game');catalog();record20();depsDesk24();forgeStatus(note)
 });
 const set=()=>{tales.deps24=[...new Set($('depText24').value.split(/\r?\n/).map(cleanName24).filter(Boolean))]};
 $('depText24').oninput=set;
 rows.forEach((s,i)=>$('require24'+i).onclick=()=>{set();if(!tales.deps24.includes(s.name))tales.deps24.push(s.name);record20();depsDesk24()})
}
function logBox24(){
 const root=$('forgeShelf'),box=document.createElement('section');
 if(!root.prepend)return;
 box.className='shelfBox';root.prepend(box);
 box.innerHTML='<div class="row"><h2>Game log</h2>'+sButton('loadLog24','Open error.log or debug.log','main')+sButton('clearLog24','Clear')+'</div><p>Logs stay in memory and are excluded from project files. Matches are suggestions.</p><input hidden id="logIn24" type="file" accept=".log,.txt" multiple><div id="logResult24"></div>';
 const draw=()=>{
  const rows=log24(logRows24.join('\n')),linked=rows.filter(x=>x.link||x.file>=0);
  $('logResult24').innerHTML='<small>'+linked.length+' project matches · '+rows.length+' unique messages · up to 200 shown</small>'+rows.slice(0,200).map(({line,tip,link,file,n},i)=>'<details><summary>'+esc((link?link[2].name:file>=0?'Imported file':'Other')+' · '+tip+(n>1?' ×'+n:''))+'</summary><pre class="raw24">'+esc(line)+'</pre>'+(link||file>=0?sButton('jump24'+i,'Open related item'):'')+'</details>').join('');
  rows.slice(0,200).forEach(({link,file},i)=>{
   if(link||file>=0)$('jump24'+i).onclick=()=>{
    if(!link){filePick24=file;return openDesk('files24')}
    const [,k,d]=link;if(k==='systems'){idx=systems.indexOf(d);selection=[]}openDesk(k);
    if(editors[k])editDesign(k,d);else if(['events','sites'].includes(k))startTale(k,d);else if(['mods','anomalies'].includes(k))startCreation(k,d)
   }
  })
 };
 $('loadLog24').onclick=()=>$('logIn24').click();$('clearLog24').onclick=()=>{logRows24=[];draw()};
 $('logIn24').onchange=safe(async e=>{const files=Array.from(e.target.files);if(files.reduce((a,f)=>a+f.size,0)>16000000)throw Error('Choose logs smaller than 16 MB combined.');logRows24=await Promise.all(files.map(f=>f.text()));e.target.value='';draw()});draw()
}

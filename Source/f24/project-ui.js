let projectAction='new',linkFolder=true;
function hasWork(){return systems.length||symbols().length||contentCount()||!data.loose||sources.length||projectInfo?.title!=='Untitled project'}
function reflectProject(){
 const title=projectTitle();
 document.title=title+' · System Forge 0.25.1';
 $('projectLabel').textContent=title;
 $('projectMeta').textContent=[projectInfo?.author,projectInfo?'v'+projectInfo.version:'Legacy project',data.loose?'No map':data.ext?'Imported galaxy':'Bundled galaxy',systems.length+' systems',contentCount()+' definitions'].filter(Boolean).join(' · ');
 $('emptyLabel').textContent=hasWork()?'Add your first system':'Start a new project';
 $('emptyHint').textContent=hasWork()?'Use any editor tab. Traits, civics, origins and stories can be built without a galaxy.':'Choose your own title and start with a blank workspace, import your Paint a Galaxy map, or use the bundled map.';
 $('firstProject').hidden=!!hasWork();$('firstOpen').hidden=!!hasWork();$('createFirst').className=hasWork()?'main':'';
 $('detachMap').hidden=!!data.loose;
 $('mapOptions').hidden=!!data.loose;
 $('export').textContent='Export mod ZIP'
}
function previewProject(){
 const k=$('folderID').value.trim(),base=$('baseMode').value;
 $('baseHint').textContent=base==='import'?'After creating the project, choose your map JSON and scenario TXT together in Galaxy.':base==='bundled'?'Includes the 2,500-star map with Sol. Your project title appears in the galaxy menu.':'Start with an empty system library. Story mods work without a map. Attach one later under Galaxy.';
 $('fileList').textContent=k?'Project    '+k+'_project.json\nMod ZIP    '+k+'.zip\nLauncher   '+k+'.mod    →    mod/'+k+'/':'Enter a name to preview filenames.';
 $('projectError').textContent=''
}
function syncFolder(){
 const name=$('projectTitle').value.trim();
 $('folderID').value=name?folderFrom(name):'';previewProject()
}
function projectForm(action){
 projectAction=action;
 const orig=projectInfo||metaFor(projectTitle()),m=action==='new'?metaFor(''):clone(orig);
 if(action==='copy'){
  m.title=m.title.slice(0,74)+' Copy';m.folder=folderFrom(orig.folder.slice(0,34)+'_copy');
  if(m.scenario)m.scenario=m.scenario.slice(0,84)+' Copy'
 }
 $('dialogTitle').textContent=({new:'New project',edit:'Project settings',copy:'Save an independent copy'})[action];
 $('commitProject').textContent=({new:'Create project',edit:'Apply settings',copy:'Save and open copy'})[action];
 $('baseChoice').hidden=action!=='new';$('baseMode').value='empty';
 $('saveBefore').hidden=action==='edit'||!hasWork();
 $('projectTitle').value=m.title;$('projectVersion').value=m.version;$('projectAuthor').value=m.author;$('folderID').value=m.folder;$('projectDescription').value=m.description;$('scenarioName').value=m.scenario;
 linkFolder=action!=='edit'||!projectInfo||!hasWork();
 previewProject();$('projectDialog').showModal();$('projectTitle').focus()
}
function formMeta(){
 return verifyMeta({title:$('projectTitle').value.trim(),version:$('projectVersion').value.trim(),author:$('projectAuthor').value.trim(),description:$('projectDescription').value.trim(),scenario:$('scenarioName').value.trim(),folder:$('folderID').value.trim()})
}
function refreshWorkspace(view='systems'){
 clearPending();draft=null;regionPick=0;targetSun=0;selection=[];fitChart();catalog();render();openDesk(view);reflectProject()
}
function takeProject(){
 try{
  const m=formMeta(),action=projectAction,base=$('baseMode').value,old=projectInfo;
  if(action==='copy'&&old?.folder===m.folder)throw Error('Choose a different folder ID to keep the two mods separate.');
  if(action==='new'){
   if(hasWork()&&!confirm('Replace the current workspace? Save your project first if you need to keep unsaved changes.'))return;
   resetDesigns(m,base==='bundled')
  }else{
   if(action==='copy')checkAll();
   reviseMetadata(m);
   if(action==='copy'){
    try{download(m.folder+'_project.json',saved())}catch(e){if(old)reviseMetadata(old);else projectInfo=old;throw e}
   }
  }
  $('projectDialog').close();
  if(typeof record20==='function')record20();if(action==='new')refreshWorkspace(base==='import'?'galaxy':'systems');
  else{reflectProject();render();if(workView==='galaxy')atlasUI();else showShelf()}
  forgeStatus(action==='copy'?'Saved the copy and switched to '+m.title+'.':action==='new'&&base==='import'?'Select Import Paint a Galaxy to attach your own map.':'Editing '+m.title+'. Use Save project to keep your changes.')
 }catch(e){$('projectError').textContent=e.message}
}
function saveProjectFile(){download(projectFile('Forge_project.json','_project.json'),saved());forgeStatus('Project saved. Open the JSON to continue editing.')}
function wireProjects(){
 $('newProject').onclick=$('firstProject').onclick=()=>projectForm('new');
 $('settings').onclick=()=>projectForm('edit');$('forkProject').onclick=()=>projectForm('copy');
 $('baseMode').onchange=previewProject;$('projectTitle').oninput=()=>linkFolder?syncFolder():previewProject();
 $('folderID').oninput=()=>{linkFolder=false;previewProject()};$('makeFolder').onclick=()=>{linkFolder=true;syncFolder()};
 $('cancelProject').onclick=()=>$('projectDialog').close();$('commitProject').onclick=takeProject;
 $('saveBefore').onclick=()=>{try{saveProjectFile();$('projectError').textContent='Current project saved.'}catch(e){$('projectError').textContent=e.message}};
 $('createFirst').onclick=()=>$('add').onclick();$('genFirst').onclick=generatorUI;
 $('firstOpen').onclick=()=>$('load').click();$('galFirst').onclick=()=>openDesk('galaxy');
 $('detachMap').onclick=()=>{if(!confirm('Remove this map and region assignments? All editable systems, events and other definitions will stay.'))return;
  if(!projectInfo)projectInfo=metaFor(projectTitle());detachAtlas();refreshWorkspace('galaxy');forgeStatus('Map detached. Your designs are still in Systems.')};
 $('save').onclick=safe(saveProjectFile);
 $('releaseMod').onclick=safe(()=>{
  if(!approve())return;
  const files=outputs(),release=Object.fromEntries(Object.entries(files).filter(([p])=>!p.startsWith('Editor/')&&(p.includes('/')||p.endsWith('.mod'))));
  download(projectFile('Forge_share.zip','_share.zip'),zip(release));
  forgeStatus('Exported the mod files without your project backup. Save project separately to keep editing.')
 });
 $('export').onclick=safe(()=>{
  if(!approve())return;
  const files=outputs();download(projectFile(data.ext?'Forge_Galaxy.zip':'System_Forge.zip','.zip'),zip(files));
  forgeStatus('Exported '+projectTitle()+'. Extract the mod folder and .mod file together. '+(data.loose?'No map is included.':playerSeat()?'Select '+playerSeat().name+' and start on '+scenarioTitle()+' at star #'+stars[playerSeat().id].id+'.':'Choose the scenario in a new game.'))
 });
 resetDesigns(metaFor());refreshWorkspace()
}
wireStarts();wireProjects();

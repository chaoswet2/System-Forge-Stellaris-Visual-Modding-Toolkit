// SPDX-License-Identifier: GPL-3.0-only
const paths25={
 all:['All editors',['systems','galaxy','worlds','species','names','resources','features','jobs','buildings','districts','tech','components','megas','armies','events','visual','mods','sites','anomalies','situations','projects','relics','traits','leaders','ethics','authorities','governments','civics','origins','personalities','trees','perks','edicts','policies','decisions','hazards','crises','graphics','panels','files24','links24','validate']],
 gun:['Build the Amber Lance',['resources','tech','components','validate']],
 story:['Tell a survey story',['mods','events','visual','sites','anomalies','systems','validate']],
 economy:['Build a production chain',['resources','features','jobs','tech','buildings','districts','validate']],
 empire:['Design an empire',['systems','traits','civics','origins','trees','validate']]
};
const examples25={resources:'Create a strategic resource named Ocean Amber. Use the fallback icon for this exercise.',tech:'Create Amber Optics as a tier 1 physics technology. Leave prerequisites empty and save.',components:'Choose Amber Optics as the required technology. Both names should now appear in their selectors.',validate:'Fix any errors. Save the project, export the mod ZIP, then check the ship designer after researching Amber Optics. Confirm the price and monthly upkeep.'};
let course25='all',done25=[],resume25=null;
try{
 const progress=JSON.parse(localStorage.getItem('forge_lessons25'));
 if(Array.isArray(progress?.done))done25=Object.keys(lessons25).filter(k=>progress.done.includes(k));
 if(Object.hasOwn(paths25,progress?.course)&&paths25[progress.course][1].includes(progress.key))resume25=progress
}catch{}
function lessonCard25(k){
 const [title,...steps]=lessons25[k];
 return '<details class="choice" open><summary>Tutorial · '+esc(title)+'</summary>'+(course25==='gun'?'<p class="step25">'+esc(examples25[k])+'</p>':'')+'<ol>'+steps.slice(0,3).map(t=>'<li>'+esc(t.replaceAll('**',''))+'</li>').join('')+'</ol></details>'
}
function showLesson25(k){
 if(!Object.hasOwn(lessons25,k))return;
 if(!paths25[course25][1].includes(k))course25='all';
 const keys=paths25[course25][1],i=keys.indexOf(k),n=keys.filter(x=>done25.includes(x)).length;
 const [title,...steps]=lessons25[k],fmt=t=>t.split('**').map((v,i)=>i%2?'<strong>'+esc(v)+'</strong>':esc(v)).join('');
 const panel=$('tour25'),prior=resume25;
 panel.hidden=false;
 panel.innerHTML='<div class="row"><strong class="step25">Tutorial · '+n+' of '+keys.length+' completed</strong>'+sButton('hide25','Close tutorial')+'</div><progress max="'+keys.length+'" value="'+n+'"></progress><div class="grid"><div><label for="path25">Learning path</label><select id="path25">'+options(Object.entries(paths25).map(([v,[s]])=>[v,s]),course25)+'</select></div><div><label for="lesson25">Jump to editor</label><select id="lesson25">'+options(keys.map((v,j)=>[v,(done25.includes(v)?'✓ ':'')+(j+1)+' · '+(deskNames[v]||friendly(v))]),k)+'</select></div></div><h3>'+esc(title)+'</h3>'+(course25==='gun'?'<p class="step25">'+esc(examples25[k])+'</p>':'')+'<ol>'+steps.slice(0,3).map(t=>'<li>'+fmt(t)+'</li>').join('')+'</ol><p>'+fmt(steps[3])+'</p><div class="tools">'+(i?sButton('back25','← Back'):'')+sButton('mark25',done25.includes(k)?'✓ Completed · undo':'Mark complete','lib')+(i<keys.length-1?sButton('next25','Next lesson →','main'):'')+(prior&&(prior.key!==k||prior.course!==course25)?sButton('resume25','Resume '+lessons25[prior.key][0]):'')+'</div>'+(n===keys.length?'<p class="step25">Path complete. Save your project before closing the editor.</p>':'');
 function persist(){
  resume25={key:workView,course:course25,done:done25};
  try{localStorage.setItem('forge_lessons25',JSON.stringify(resume25))}catch{}
 }
 function go(key){openDesk(key);persist();showLesson25(key);panel.scrollIntoView?.({block:'start'})}
 $('hide25').onclick=()=>panel.hidden=true;
 $('lesson25').onchange=e=>go(e.target.value);
 $('path25').onchange=e=>{course25=e.target.value;go(paths25[course25][1][0])};
 if(i)$('back25').onclick=()=>go(keys[i-1]);
 if(i<keys.length-1)$('next25').onclick=()=>go(keys[i+1]);
 if(prior&&(prior.key!==k||prior.course!==course25))$('resume25').onclick=()=>{course25=prior.course;go(prior.key)};
 $('mark25').onclick=()=>{done25=done25.includes(k)?done25.filter(v=>v!==k):[...done25,k];persist();showLesson25(k)}
}
$('learn25').onclick=()=>{showLesson25(workView);$('tour25').scrollIntoView?.({block:'start'})};

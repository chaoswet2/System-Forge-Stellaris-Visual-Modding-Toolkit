// Initializer flags identify the exact bodies, even when empire creation renames them.
function revealAtStart(s,v){
 return !!(v.anomaly&&v.anomaly!=='none'&&!v.startWorld&&isStart(s))
}
function arrivalFlag(id){return 'sf_discovery_'+id}
function arrivals(s){
 return isStart(s)?bodyList(s).filter(({v})=>revealAtStart(s,v)):[]
}
function arrivalText(s){
 const rows=arrivals(s);
 return rows.length?'Discovered at game start · '+rows.map(r=>r.label).join(', ')+'. Send a science ship to investigate.':'Assigned anomalies appear immediately for the starting empire. Research still requires a science ship.'
}
function arrivalFiles(selected=systems){
 const active=selected.filter(s=>arrivals(s).length);
 if(!active.length)return {};
 const ids=[...new Set(active.flatMap(s=>arrivals(s).map(({v})=>v.anomaly)))];
 const script=['namespace = sfarrival','','country_event = {','    id = sfarrival.1','    hide_window = yes','    is_triggered_only = yes','    trigger = {','        exists = capital_scope','        capital_scope.solar_system = {','            OR = {',
 ...active.map(s=>'                has_star_flag = '+s.key+'_system'),
 '            }','        }','    }','    immediate = {','        capital_scope.solar_system = {','            every_system_planet = {'];
 for(const id of ids){
  const flag=arrivalFlag(id);
  script.push('                if = {','                    limit = { has_planet_flag = '+flag+' }',
   '                    prevent_anomaly = no','                    if = {','                        limit = { has_anomaly = no }',
   '                        add_anomaly = { category = '+id+' target = root }',
   '                    }','                    remove_planet_flag = '+flag,'                }')
 }
 script.push('            }','        }','    }','}','');
 return {'common/on_actions/shcos_forge_discovery_start.txt':'on_game_start_country = {\n    events = { sfarrival.1 }\n}\n',
 'events/shcos_forge_discoveries.txt':script.join('\n')}
}
function addArrivals(out,root,selected){
 const rows=[];
 for(const s of selected){
  const home=startingWorld(s);if(!home)continue;
  const ids=[...new Set(deposits(home).filter(id=>featureById(id)?.mode==='surface'))];
  if(!ids.length)continue;
  rows.push('        if = {','            limit = { solar_system = { has_star_flag = '+s.key+'_system } }');
  for(const id of ids)rows.push('            if = { limit = { NOT = { has_deposit = '+id+' } } add_deposit = '+id+' }');
  rows.push('        }')
 }
 if(rows.length){
  const ns=designPrefix()+'_home_features';
  out[root+'common/on_actions/'+ns+'.txt']='on_game_start_country = { events = { '+ns+'.1 } }\n';
  out[root+'events/'+ns+'.txt']=['namespace = '+ns,'country_event = {','    id = '+ns+'.1','    hide_window = yes','    is_triggered_only = yes','    trigger = { exists = capital_scope }','    immediate = { capital_scope = {',...rows,'    } }','}',''].join('\n')
 }
 for(const [key,value] of Object.entries(arrivalFiles(selected)))out[root+key]=value
}

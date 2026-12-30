// SPDX-License-Identifier: GPL-3.0-only
let zoom25=1;
function tools25(items,links,tech){
 return '<section class="choice"><div class="tools">'+sButton('auto25','Auto arrange')+sButton('shrink25','− Zoom')+sButton('grow25','＋ Zoom')+'<strong id="zoom25">'+Math.round(zoom25*100)+'%</strong></div><p id="hint25" role="status">Drag ↕ to move a card. Tap ＋ on the source, then tap a destination card. Tap a card alone to edit.</p>'+
 (links.length?'<details><summary>'+links.length+' connections · inspect or remove</summary>'+links.map(([a,b,n],j)=>'<div class="row"><span>'+esc(items[a].name+' → '+items[b].name+(tech?'':' · '+items[a].choices[n].text))+'</span>'+sButton('pick25x'+j,'Select link')+'</div>').join('')+'</details>':'')+'</section>'
}
function handles25(pos){
 return pos.map(([x,y],i)=>'<div class="pin25" id="pin25x'+i+'" style="left:'+(x+192)+'px;top:'+y+'px"><button id="move25x'+i+'" title="Drag card or use arrow keys" aria-label="Move card '+(i+1)+'">↕</button><button id="port25x'+i+'" title="Connect from here" aria-label="Connect from card '+(i+1)+'">＋</button></div>').join('')
}
function board25(items,ids,pos,links,tech){
 const board=$('board25'),view=$('view25');
 const zoom=delta=>{zoom25=Math.min(1.6,Math.max(.4,Math.round((zoom25+delta)*10)/10));board.style.zoom=zoom25;$('zoom25').textContent=Math.round(zoom25*100)+'%'};
 zoom(0);$('shrink25').onclick=()=>zoom(-.2);$('grow25').onclick=()=>zoom(.2);
 $('auto25').onclick=()=>{if(tales.layout25)delete tales.layout25[chartMode20];record20();visual20()};
 links.forEach(([a,b,n],j)=>$('pick25x'+j).onclick=()=>{from20=a;to20=b;choice20=n||0;visual20();$('unlink20').focus?.()});
 function place(i,x,y){
  x=Math.max(0,Math.min(50000,Math.round(x)));y=Math.max(0,Math.min(50000,Math.round(y)));
  pos[i]=[x,y];
  for(const [el,w] of [[$('node20'+i),0],[$('pin25x'+i),192]]){el.style.left=x+w+'px';el.style.top=y+'px'}
  const svg=board.querySelector?.('svg');
  if(svg)for(const [p,size] of [['width',x+275],['height',y+115]])if(parseFloat(board.style[p])<size){board.style[p]=size+'px';svg.setAttribute(p,size)}
  links.forEach(([a,b],j)=>{
   if(i!==a&&i!==b)return;
   const [sx,sy]=pos[a],[tx,ty]=pos[b];
   $('edge25x'+j).setAttribute('d','M'+(sx+192)+' '+(sy+28)+' C '+(sx+270)+' '+(sy+28)+' '+(tx-58)+' '+(ty+28)+' '+(tx-6)+' '+(ty+28))
  })
 }
 function save(i){
  tales.layout25??={};tales.layout25[chartMode20]??={};
  tales.layout25[chartMode20][ids[i]]=pos[i].slice();record20()
 }
 let armed=false;
 items.forEach((d,i)=>{
  const move=$('move25x'+i),node=$('node20'+i),edit=node.onclick;
  move.onkeydown=e=>{const step={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];if(step){e.preventDefault();place(i,pos[i][0]+step[0],pos[i][1]+step[1]);save(i)}};
  move.onpointerdown=e=>{
   e.preventDefault();move.setPointerCapture(e.pointerId);
   const [x,y]=pos[i],left=view.scrollLeft,top=view.scrollTop;
   move.onpointermove=p=>place(i,x+(p.clientX-e.clientX+view.scrollLeft-left)/zoom25,y+(p.clientY-e.clientY+view.scrollTop-top)/zoom25);
   move.onlostpointercapture=()=>{move.onpointermove=null;save(i)}
  };
  $('port25x'+i).onclick=()=>{
   if(items.length<2){$('hint25').textContent='Add a second entry to connect these cards.';return}
   if(armed&&from20===i){visual20();return}
   if(from20!==i)choice20=0;
   armed=true;from20=i;$('from20').value=i;
   items.forEach((_,j)=>$('node20'+j).style.borderColor=i===j?'#70e1c4':'#33536b');
   if(!tech){
    $('choice20').innerHTML=options(d.choices.map((c,n)=>[n,c.text]),choice20);
    $('choice20').onchange=e=>{choice20=+e.target.value;note()}
   }
   function note(){$('hint25').textContent=d.name+(tech?'':' · '+d.choices[choice20].text)+' → Tap a destination, or tap the same ＋ to cancel.'}
   note()
  };
  node.onclick=()=>{if(!armed)return edit();if(i===from20)return visual20();to20=i;$('to20').value=i;return $('link20').onclick()}
 })
}
function tradition25(d,handlers){
 let pick=0;
 const xy=d.shape==='tree_12_11'?[[2,0],[1,1],[3,1],[.5,2],[1.5,2],[3,2],[2,3]]:[[2,0],[1,1],[1,2],[3,1],[3,2],[3,3],[2,4]];
 const height=xy[6][1]*74+65;
 let paths='';
 for(let i=1;i<=5;i++){
  const [x,y]=xy[i],[a,b]=xy[shapes[d.shape][i-1]];
  paths+='<line x1="'+a*165+'" y1="'+(b*74+26)+'" x2="'+x*165+'" y2="'+(y*74+26)+'"/>'
 }
 for(let i=1;i<=5;i++)if(!shapes[d.shape].includes(i))paths+='<line stroke-dasharray="4 4" x1="'+xy[i][0]*165+'" y1="'+(xy[i][1]*74+26)+'" x2="330" y2="'+(height-39)+'"/>';
 handlers.push(()=>d.nodes.forEach((_,i)=>{
  const el=$('tree25x'+i);
  el.onclick=()=>{
   if(!i||i===6)return $('n'+i+'xname').focus();
   if(!pick){pick=i;el.setAttribute('aria-pressed','true');return}
   if(i===pick){pick=0;el.setAttribute('aria-pressed','false');return}
   ;[d.nodes[pick],d.nodes[i]]=[d.nodes[i],d.nodes[pick]];drawDesign()
  }
 }));
 return '<h3>Tradition layout</h3><p>Tap two traditions to swap their names, descriptions and effects. The first and last cards are fixed. Dashed lines lead to the finisher.</p><div style="overflow:auto"><div class="chart20" style="width:660px;height:'+height+'px"><svg width="660" height="'+height+'" stroke="#63c7b2" stroke-width="2">'+paths+'</svg>'+xy.map(([x,y],i)=>'<button type="button" class="branch25" id="tree25x'+i+'" style="left:'+(x*165-76)+'px;top:'+y*74+'px">'+esc(d.nodes[i].name)+'</button>').join('')+'</div></div>'
}

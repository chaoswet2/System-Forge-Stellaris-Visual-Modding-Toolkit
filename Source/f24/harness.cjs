const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
let html=fs.readFileSync((process.env.FORGE_OUT||'/mnt/data')+'/System_Forge_0.25.1.html','utf8'),dom={};
function element(){return {set innerHTML(s){this.markup=s;for(let m of s.matchAll(/ id="([a-zA-Z0-9_]+)"/g))dom[m[1]]=element()},get innerHTML(){return this.markup},children:[],replaceChildren(...args){this.children=args;this.value=args.find(x=>x.chosen)?.id||''},setAttribute(){},click(){},append(...a){this.children.push(...a)},appendChild(a){this.children.push(a)},remove(){},querySelectorAll(){return []},style:{},showModal(){this.open=true},close(){this.open=false},focus(){}}}
for(let m of html.split('<script>')[0].matchAll(/ id="([a-zA-Z0-9]+)"/g))dom[m[1]]=element()
const document={getElementById(id){return dom[id]},createElement:element,createTextNode:v=>v,body:element()};
let last;
let ctx=vm.createContext({TextDecoder,atob,btoa,document,Option:function(t,id,def,ch){this.id=id;this.chosen=ch},confirm:()=>true,Blob,TextEncoder,URL:{createObjectURL(blob){last=blob},revokeObjectURL(){}},setTimeout(){}});
const run=s=>vm.runInContext(s,ctx);run(html.split('<script>')[1].split('</script>')[0]);

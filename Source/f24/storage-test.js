(async()=>{
 const items=new Map();
 ctx.indexedDB={open(){const req={result:{close(){},transaction(){const tx={objectStore(){return {getAll(){const r={result:[...items.values()]};queueMicrotask(()=>r.onsuccess());return r},put(x){items.set(x.stamp,x)},delete(id){items.delete(id)},getAllKeys(){const r={result:[...items.keys()]};queueMicrotask(()=>r.onsuccess());return r}}}};setImmediate(()=>tx.oncomplete());return tx}}};queueMicrotask(()=>req.onsuccess());return req}};
 for(let i=0;i<10;i++)await run("storage20({stamp:"+i+",title:'Record',text:saved()})");
 assert.equal(items.size,8);assert.equal((await run('storage20()'))[0].stamp,9);
 run("resetDesigns(metaFor('Backup Test'));refreshWorkspace();record20()");
 await run('backup20()');assert.equal(items.size,8);
 run("resetDesigns(metaFor('Next Project'));refreshWorkspace();record20()");
 await run("recovery20()");await dom.rb0.onclick();assert.equal(run("projectTitle()"),'Backup Test');await dom.undo20.onclick();assert.equal(run("projectTitle()"),'Next Project');
 delete ctx.indexedDB;await run('backup20()');assert(dom.autos20.textContent.includes('unavailable'));
 console.log('PASS simulated backup storage rotation, recovery, undo and blocked-storage warning')
})().catch(err=>{console.error(err);process.exit(1)})

const assert=require('node:assert'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app/app.js'),'utf8');
const start=source.indexOf('function navigate(code){'),end=source.indexOf("document.addEventListener('keydown'",start);
assert(start>=0&&end>start,'navigate() must exist');
const context={activeRow:1,shelves:[{},{id:'filmoteca'},{id:'coleccion-x'}],
 document:{activeElement:{dataset:{row:'1',index:'2'}}},events:[],current:null,
 $:id=>({hidden:true,querySelectorAll:()=>[],querySelector:()=>null}),
 focusCard:(row,index)=>context.events.push(['focus',row,index]),
 moveRow:delta=>context.events.push(['row',delta])};
vm.createContext(context);vm.runInContext(source.slice(start,end),context);
context.navigate(39);assert.deepEqual(context.events.pop(),['focus',1,3]);
context.navigate(37);assert.deepEqual(context.events.pop(),['focus',1,1]);
context.navigate(40);assert.deepEqual(context.events.pop(),['row',1]);
context.navigate(38);assert.deepEqual(context.events.pop(),['row',-1]);
assert(!/\[['"](?:movies|favorites|specials|travel|fear)['"]/.test(source),'Collection rows must not be keyed to baked-in collection names');
console.log('OK: directional remote collection navigation works with arbitrary collection IDs.');

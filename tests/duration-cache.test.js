const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app/app.js'),'utf8');
const begin=source.indexOf('if(state.durationCacheVersion'),end=source.indexOf('\nfunction persist()',begin);
assert(begin>=0&&end>begin);
const state={last:{season:7,id:302},positions:{'7/302':42},durations:{'7/302':1200}};
const c={state};vm.createContext(c);vm.runInContext(source.slice(begin,end),c);
assert.equal(Object.keys(state.durations).length,0);assert.equal(state.positions['7/302'],42);assert.equal(state.last.id,302);
state.durations['7/302']=1250;vm.runInContext(source.slice(begin,end),c);assert.equal(state.durations['7/302'],1250);
console.log('OK: corrected media resolution invalidates old durations once and preserves playback progress.');

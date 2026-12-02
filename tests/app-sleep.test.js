const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('two hours are scoped to a single foreground visit', () => {
  const script = fs.readFileSync(require.resolve('../app/app.js'), 'utf8');
  const source = script.slice(script.indexOf('var sleepDeadlineTimer;'),script.indexOf("$('sleep').onclick"));
  const events = {}, calls = [], timers = new Map();
  let next = 0;
  const listen = (key, fn) => { events[key] = fn; };
  const doc = {hidden:false, addEventListener:listen};
  vm.runInNewContext(source, {
    document:doc, window:{addEventListener:listen},
    setTimeout(fn, delay){assert.equal(delay,7200000);timers.set(++next,fn); return next;},
    clearTimeout(id){timers.delete(id);}, hbExec(cmd){calls.push(cmd);}
  });
  assert.equal(timers.size,1);
  doc.hidden=true; events.visibilitychange(); assert.equal(timers.size,0);
  doc.hidden=false; events.visibilitychange(); events.pageshow(); assert.equal(timers.size,1);
  events.pagehide(); assert.equal(timers.size,0);
  events.pageshow(); const expire=[...timers.values()][0];
  doc.hidden=true; expire(); assert.equal(calls.length,0);
  doc.hidden=false; events.visibilitychange(); [...timers.values()].at(-1)();
  assert.match(calls[0],/getForegroundAppInfo.*com\[\.\]shinchaneros\[\.\]tv.*&&.*power\/powerOff/);
});

const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('./planner.js');
const seed=P.seed(new Date(2026,11,2,12));
test('sample schedule uses only fictional team labels and survives storage',()=>{
  assert.equal(seed.length,12);
  assert.deepEqual(P.decode(P.encode(seed)),seed);
  assert.ok(seed.every(t=>P.TEAM.includes(t.assignee)));
  assert.deepEqual(P.decode(P.encode([])),[]);
});
test('invalid dates, reversed ranges and priorities are rejected',()=>{
  for(const value of ['2026-02-29','2026-13-01','2026-12-00','not-a-date','2026-01-01T00:00:00Z'])assert.equal(P.parseDate(value),null);
  assert.ok(P.parseDate('2028-02-29'));
  assert.throws(()=>P.normalize({...seed[0],start:'2026-12-02',due:'2026-12-01'}),/Due date/);
  assert.throws(()=>P.normalize({...seed[0],priority:0}),/Priority/);
  assert.throws(()=>P.normalize({...seed[0],priority:1.5}),/Priority/);
  assert.throws(()=>P.normalize({...seed[0],title:'   '}),/task name/);
});
test('calendar and month overlap cover cross-year and leap-day builds',()=>{
  const task={...seed[0],start:'2026-12-30',due:'2027-01-03'};
  assert.equal(P.inMonth(task,2026,11),true);
  assert.equal(P.inMonth(task,2027,0),true);
  assert.equal(P.inMonth(task,2027,1),false);
  const feb=P.calendarDays(2028,1);
  assert.equal(feb[0].getDay(),1);
  assert.equal(feb.at(-1).getDay(),0);
  assert.equal(feb.length%7,0);
  assert.ok(feb.some(d=>P.iso(d)==='2028-02-29'));
  assert.equal(new Set(feb.map(P.iso)).size,feb.length);
});
test('combined filters and priority sorting select the intended builds',()=>{
  const result=P.filter(seed,{year:2026,month:11,search:'aURoRa',assignee:'Alex Morgan',status:'At risk'});
  assert.equal(result.length,1);
  assert.equal(result[0].title,'Aurora pilot assembly');
  const sorted=P.filter(seed,{year:2026,month:11,sort:'priority'});
  assert.equal(sorted[0].priority,1);
  assert.equal(sorted.at(-1).priority,8);
  assert.equal(P.filter(seed,{year:2027,month:0}).length,0);
});
test('bad storage never silently becomes a valid schedule',()=>{
  assert.throws(()=>P.decode('{bad json'));
  assert.throws(()=>P.decode(JSON.stringify({version:2,tasks:[]})));
  assert.throws(()=>P.decode(JSON.stringify({version:1,tasks:[seed[0],seed[0]]})),/duplicate/);
  assert.throws(()=>P.decode(JSON.stringify({version:1,tasks:[{...seed[0],status:'unknown'}]})));
});

"use strict";
const assert=require("node:assert/strict");
const ws=require("./assets/workspace");
const day=require("./assets/day");
const make=(x={})=>({day:1,energy:6,tier:0,done:0,money:300,tourDone:false,...x});
const read=(s,id,view)=>ws.summary(s,view).options.find(x=>x.id===id);

// Old saves and the default route are unaffected, including when never opening this menu.
const old=make({day:3,done:0,money:1730,repo:[{name:"Таймер"}],calendar:{clock:705}});
const snapshot=structuredClone(old);
assert.equal(ws.summary(old).id,"home");
assert.equal(ws.duration(old,"code",75,705),75);
assert.equal(ws.duration(old,"manual",120,705),120);
assert.equal(ws.record(old,"manual",120,705),0);
assert.deepEqual(Object.fromEntries(Object.entries(old).filter(([k])=>k!=="workspace")),snapshot);
assert.equal(read(old,"library").unlocked,false);
assert.equal(read(old,"cowork").unlocked,false);
assert.equal(ws.choose(old,"home").ok,false);
assert.equal(ws.choose(old,"__proto__").ok,false);
assert.equal(ws.choose(old,"constructor").ok,false);
assert.equal(ws.choose({...old,day:4},"library",{clock:600}).ok,false);
const reopened=make({day:3,tourDone:true});
ws.init(reopened);
reopened.tourDone=false;reopened.day++;
assert.equal(read(reopened,"library",{clock:600}).unlocked,true);


// The free library unlocks at day 4 once the tutorial is complete; reopening the tutorial does not revoke it.
const l=make({day:4,tourDone:true,done:1,money:3000});
assert.equal(read(l,"library",{clock:599}).reason,"Сегодня открывается в 10:00.");
l.tourDone=false;
assert.equal(read(l,"library",{clock:600}).unlocked,true);
const visit=ws.choose(l,"library",{clock:600,weather:"snow"});
assert.equal(visit.ok,true);
assert.equal(visit.travel,30);
assert.equal(l.money,3000);
assert.equal(ws.summary(l,{clock:600}).activeId,"home");
assert.equal(ws.summary(l,{clock:630}).activeId,"library");
assert.equal(ws.summary(l,{clock:630}).activeLabel,"Библиотека");
assert.equal(ws.choose(l,"cowork",{clock:630}).ok,false);
assert.equal(ws.choose(l,"library",{clock:630}).ok,false);
assert.equal(ws.duration(l,"code",75,630),75);
assert.equal(ws.duration(l,"qa",45,630),45);
assert.equal(ws.duration(l,"career:learn",75,630),50);
assert.equal(ws.duration(l,"career:learn",75,630),50); // View/hint does not spend a pass.
assert.equal(ws.record(l,"career:learn",75,630),25);
assert.equal(ws.duration(l,"manual",120,680),100);
assert.equal(ws.record(l,"manual",120,680),20);
assert.equal(ws.record(l,"manual",120,780),0);
assert.equal(ws.summary(l,{clock:786}).savedMinutes,45);
assert.equal(ws.summary(l,{clock:786}).totalSaved,45);
assert.equal(ws.summary(l,{clock:786}).visits.library,1);
assert.equal(ws.summary(l,{clock:786}).remaining,0);
assert.equal(ws.summary(l,{clock:1140}).activeId,"home");
assert.equal(ws.summary(l,{clock:1140}).locked,true);
assert.equal(ws.choose(l,"cowork",{clock:1140}).ok,false);
const resumed=JSON.parse(JSON.stringify(l));
assert.deepEqual(ws.summary(resumed,{clock:900}),ws.summary(l,{clock:900}));
resumed.day++;
ws.next(resumed);
assert.equal(ws.summary(resumed).id,"home");
assert.equal(ws.summary(resumed).locked,false);
assert.equal(ws.summary(resumed).savedMinutes,0);
assert.equal(ws.summary(resumed).totalSaved,45);
assert.equal(ws.summary(resumed).visits.library,1);
assert.equal(ws.summary(resumed).visits.cowork,0);
assert.equal(ws.summary(resumed).options.find(x=>x.id==="library").discounts,2);

// Weekend and hours constraints: no purchase or extra choice on failed checks.
const w=make({day:6,tourDone:true,money:1000,done:1});
assert.equal(read(w,"library",{clock:620}).opens,"11:00");
assert.equal(read(w,"library",{clock:998}).closes,"17:00");
assert.equal(ws.choose(w,"library",{clock:998}).ok,false);
w.day++;
assert.equal(read(w,"library",{clock:700}).reason,"В воскресенье библиотека закрыта.");
assert.equal(read(w,"cowork",{clock:530}).opens,"09:00");
assert.equal(ws.choose(w,"cowork",{clock:530}).ok,false);
assert.equal(ws.choose(w,"cowork",{clock:1180}).ok,false);
assert.equal(w.money,1000);
assert.equal(ws.choose(w,"cowork",{clock:1600}).ok,false);
assert.equal(ws.summary(w).locked,false);
assert.equal(ws.summary(w).visits.cowork,0);

// Coworking is gated by a delivered client job and real in-game wallet, not reputation or envelopes.
const p=make({day:8,tourDone:true,rep:9999,money:1000,budget:{rent:5400,emergency:10000}});
assert.equal(ws.choose(p,"cowork",{clock:480}).ok,false);
p.done=1;p.money=449;
assert.equal(ws.choose(p,"cowork",{clock:480}).ok,false);
assert.equal(p.money,449);
assert.equal(p.budget.emergency,10000);
p.money=450;
const c=ws.choose(p,"cowork",{clock:480,weather:"rain"});
assert.equal(c.ok,true);assert.equal(c.travel,45);assert.equal(c.cost,450);
assert.equal(p.money,0);
assert.equal(ws.choose(p,"cowork",{clock:525}).ok,false);
assert.equal(p.money,0);
assert.equal(ws.duration(p,"code",75,524),75);
assert.equal(ws.duration(p,"code",75,525),50);
assert.equal(ws.duration(p,"qa",45,525),25);
assert.equal(ws.duration(p,"biz:support",75,525),60);
assert.equal(ws.duration(p,"ship",30,525),30);
assert.equal(ws.duration(p,"career:learn",75,525),75);
assert.equal(ws.duration(p,"code",75,1271),75); // Won't get a pass for a task that ends after closing.
assert.equal(ws.duration(p,"code",75,1270),50);
assert.equal(ws.record(p,"code",75,1270),25);
assert.equal(ws.record(p,"manual",120,1070),35);
assert.equal(ws.record(p,"biz:support",75,1200),15);
assert.equal(ws.record(p,"qa",45,1270),0);
assert.equal(ws.summary(p,{clock:1200}).savedMinutes,75);
assert.equal(ws.summary(p,{clock:1320}).activeId,"home");
assert.equal(ws.summary(p,{clock:1320}).id,"cowork");
p.day++;
assert.equal(ws.summary(p).id,"home"); // Self-heals even without an explicit next hook.
assert.equal(ws.summary(p).visits.cowork,1);
assert.equal(ws.summary(p).totalSaved,75);
assert.equal(ws.summary(p).remaining,0);

// Integrated clock pattern: read after travel, consume one pass only after time and action succeed.
const run=make({day:9,tourDone:true,done:2,money:900});
const v=ws.choose(run,"cowork",day.summary(run));
assert.equal(v.ok,true);
assert.equal(day.elapse(run,v.label,v.travel).ok,true);
const dayBefore=day.summary(run);
const adjusted=ws.duration(run,"manual",120,dayBefore.clock);
assert.equal(adjusted,85);
assert.equal(day.elapse(run,"Ручная разработка",adjusted).ok,true);
assert.equal(ws.record(run,"manual",120,dayBefore.clock),35);
assert.equal(day.summary(run).clock,480+v.travel+85);
assert.equal(run.money,450);
assert.equal(run.energy,6); // Only clock is discounted; actual work handlers still pay energy/AI limits.

// Corrupt fields cannot confer an extra day or access via object prototype names.
const corrupted=make({day:8,workspace:{ownerDay:1,id:"cowork",used:-5,arrival:360,visits:{cowork:-2},totalSaved:"500"}});
assert.equal(ws.summary(corrupted).activeId,"home");
assert.equal(ws.summary(corrupted).visits.cowork,0);
assert.equal(ws.summary(corrupted).totalSaved,0);
assert.equal(ws.duration(corrupted,"constructor",80,700),80);
console.log("workspace: migration, schedules, routes, wallet, passes and rollover passed");

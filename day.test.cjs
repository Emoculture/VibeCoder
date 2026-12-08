"use strict";
const D=require("./assets/day.js"), assert=require("node:assert/strict");
const fresh=x=>Object.assign({day:1,energy:6,tier:0,money:300,life:{fatigue:0}},x||{});
function dawn(s,alarm){if(alarm)D.routine(s,"alarm:"+alarm);s.day++;s.energy=6+(s.tier||0);return D.next(s);}

// Migrate without replaying old days or charging a single ruble; repeat init/save is stable.
const old=fresh({day:34,energy:2,money:7400,tier:1,life:{fatigue:3},project:{name:"CRM"}});
D.init(old);assert.equal(D.summary(old).clock,480);assert.equal(old.calendar.ownerDay,34);
assert.equal(old.money,7400);assert.deepEqual(old.project,{name:"CRM"});assert.equal(old.life.fatigue,3);assert.equal(old.energy,2);
assert.deepEqual(D.summary(old),D.summary(JSON.parse(JSON.stringify(old))));
assert.equal(D.next(old),"");assert.equal(old.calendar.history.length,0);

const s=fresh();
const first=D.summary(s);assert.equal(first.time,"08:00");assert.equal(first.weekday,"понедельник");assert.equal(first.date,"5 января");
assert.equal(first.phase,"morning");assert.equal(D.check(s,"tab:work").cost,0);
for(const id of ["code","code","code","qa","ship"])assert(D.spend(s,id).ok);
assert.equal(D.summary(s).time,"13:00");assert.equal(s.calendar.entries.at(-1).label,"Выпуск");
assert.equal(D.check(s,"shift:1").cost,480);assert(D.spend(s,"shift:1").ok);assert.equal(D.summary(s).time,"21:00");
s.energy=1;assert(D.routine(s,"overtime").ok);assert.equal(s.energy,3);assert.equal(s.life.fatigue,1);
assert(!D.routine(s,"overtime").ok);assert(D.spend(s,"manual").ok);assert.equal(D.summary(s).phase,"night");
assert(D.spend(s,"manual").ok);assert.equal(D.summary(s).time,"01:20");assert.equal(D.summary(s).date,"6 января");assert.equal(D.summary(s).weekday,"вторник");
const before=s.calendar.clock;
assert(!D.check(s,"manual").ok);assert(!D.spend(s,"manual").ok);assert.equal(s.calendar.clock,before);
assert(D.routine(s,"alarm:early").ok);assert(!D.routine(s,"alarm:__proto__").ok);
assert(D.summary(s).plannedPenalty>0);
const rise=dawn(s);assert.match(rise,/недосыпа/);assert.equal(s.calendar.clock,360);assert(s.energy>=3&&s.energy<6);assert(s.calendar.sleepDebt>0);
assert.deepEqual(s.calendar.entries,[]);assert.equal(s.calendar.history.length,1);
const same=s.energy;assert.equal(D.next(s),"");assert.equal(s.energy,same);

// A day spent recovering genuinely reduces sleep debt. A per-day ritual cannot farm resources.
s.energy=1;s.life.fatigue=3;
let m=D.routine(s,"meal");assert(m.ok);assert.equal(s.energy,2);assert.equal(s.money,300);assert(!D.routine(s,"meal").ok);
assert(D.routine(s,"walk").ok);assert.equal(s.energy,3);assert.equal(s.life.fatigue,1);assert(!D.routine(s,"walk").ok);
assert(!D.routine(s,"overtime").ok);assert(!D.routine(s,"invent").ok);
let debt=s.calendar.sleepDebt;dawn(s,"late");assert(s.calendar.sleepDebt<debt);assert.equal(D.summary(s).time,"10:00");
assert(!s.calendar.ate&&!s.calendar.walked&&!s.calendar.pushed);

// All evenings retain an exit even at zero cash, debt and energy; no rollover until deliberate sleep.
const p=fresh({energy:0,money:0,life:{fatigue:10}});
D.init(p);p.calendar.clock=1620;p.calendar.sleepDebt=960;p.calendar.ate=p.calendar.walked=p.calendar.pushed=true;
assert.equal(D.summary(p).minutesLeft,0);assert(!D.check(p,"code").ok);assert(D.check(p,"next").ok);
assert(D.spend(p,"tab:studio").ok);assert.equal(p.day,1);dawn(p);assert(p.energy>=3);assert.equal(p.money,0);
assert.equal(p.day,2);assert.equal(D.summary(p).clock,480);

// Time cost for each additional career/product flow; guesses or typo variants are free (no accidental charging).
for(const [id,n] of [["biz:support",75],["biz:interview",60],["career:buy",45],["career:learn",75],["retain:work",90],["beta:start",75],["beta:resolve",105],["maintain:10",120],["incident:patch",90],["ship",30],["unknown",0]])
 assert.equal(D.check(fresh(),id).cost,n);
const weather=new Set(),temp=[];
for(let day=1;day<=365;day++){
 const dayS=fresh({day}),a=D.summary(dayS),b=D.summary(fresh({day}));assert.deepEqual(a,b);weather.add(a.weather);temp.push(a.temperature);
 if(day<365){const t=D.summary(fresh({day:day+1}));assert.equal(a.forecast,t.weatherLabel+", "+(t.temperature>0?"+":"")+t.temperature+"°");}
}
assert.equal(weather.size,4);assert(Math.min(...temp)<0);assert(Math.max(...temp)>20);
const week=fresh();
for(let i=1;i<=21;i++){assert(D.spend(week,"code").ok);if(i%2===0){week.energy=3;assert(D.routine(week,"walk").ok);}dawn(week);}
const report=D.summary(week).weekReport;assert.equal(report.fromDay,15);assert.equal(report.toDay,21);assert.equal(report.days,7);assert.equal(report.walks,3);
assert.equal(report.workHours,8.8);assert.equal(week.calendar.history.length,14);
assert.equal(D.duration(30),"30 мин");assert.equal(D.clockText(1455),"00:15");
// Day costs and low-income/late play combined for many simulated weeks cannot alter wallet or invalidate clock.
const sim=fresh();for(let i=0;i<100;i++){sim.energy=0;D.routine(sim,"meal");D.routine(sim,"walk");D.spend(sim,"shift:"+i%3);for(let n=0;n<16;n++){const q=D.check(sim,"code");if(!q.ok)break;D.spend(sim,"code");}dawn(sim,["early","normal","late"][i%3]);assert(sim.energy>=3&&sim.energy<=6);assert(sim.calendar.sleepDebt>=0&&sim.calendar.sleepDebt<=960);assert(sim.calendar.clock>=360&&sim.calendar.clock<=600);assert.equal(sim.money,300);}
console.log("Passed: legacy-save migration, tutorial schedule, overnight work, alarm/debt/recovery, food and walks, weekly diary, forecast continuity, max clock guard, 100 simulated days, no wallet/deadlock regression.");

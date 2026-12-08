'use strict';
const assert=require('node:assert/strict'), V=require('./assets/skills.js');
const fresh=()=>({day:1,energy:6,rep:17,money:605,project:{name:'<img onerror=alert(1)>'}});
const track=(s,id)=>V.summary(s).tracks.find(t=>t.id===id);
{
 const s=fresh(),summary=V.summary(s);assert.equal(summary.tracks.length,4);assert(!JSON.stringify(summary).includes('onerror'));
 assert.equal(s.rep,17);assert.equal(s.money,605);assert.equal(V.study(s,'__proto__').ok,false);assert.equal(V.practice(s,'constructor'),0);
 const a=V.study(s,'code');assert.deepEqual([a.ok,a.minutes,s.energy,s.day],[true,75,5,1]);assert.equal(a.exercise,'Разобрать чужую функцию по строкам');assert(V.summary(s).studiedToday);
 assert.equal(V.study(s,'qa').ok,false);assert.equal(s.energy,5);s.day=2;assert(!V.summary(s).studiedToday);
 assert.equal(V.study(s,'code').ok,false);assert.equal(s.energy,5);assert.equal(V.practice(s,'code'),3);assert.equal(V.practice(s,'code'),1);assert.equal(V.practice(s,'code'),0);
 assert.equal(track(s,'code').cases,2);s.day++;V.practice(s,'code');assert(track(s,'code').canStudy);
 s.energy=0;assert(!V.study(s,'code').ok);s.energy=1;assert(V.study(s,'code').ok);assert.equal(s.energy,0);
 const copy=JSON.parse(JSON.stringify(s));assert.deepEqual(V.summary(copy),V.summary(s));assert.deepEqual(V.perks(copy),V.perks(s));
}
{
 const s=fresh();for(let i=0;i<20;i++){s.day+=1;s.energy=6;V.study(s,'product');} // textbooks alone don't confer a real benefit
 assert.equal(track(s,'product').xp,3);assert.equal(V.perks(s).launchQuality,0);
 for(let i=0;i<7;i++){s.day++;V.practice(s,'clients');}
 assert.deepEqual(V.perks(s),{codeProgress:0,qaFixes:0,launchQuality:0,invoiceDaysOff:1});
 const roles=['code','qa','product','clients'];for(let d=0;d<1500;d++){
  s.day++;s.energy=6;for(const id of roles){for(let j=0;j<4;j++)V.practice(s,id);}V.study(s,roles[d%4]);
 }
 for(const row of V.summary(s).tracks){assert.equal(row.level,3);assert.equal(row.xp,32);assert.equal(row.cases,12);assert.equal(row.completed,3);assert.equal(row.nextXp,null);assert(!row.canStudy);assert(row.perkActive);}
 assert.deepEqual(V.perks(s),{codeProgress:1,qaFixes:1,launchQuality:1,invoiceDaysOff:1});assert.equal(s.money,605);assert.equal(s.rep,17);
 assert.ok(JSON.stringify(s.skills).length<600,'save size must stay bounded across years');
}
{
 const s=fresh();s.skills={tracks:{code:{xp:1e10,cases:-2,lessons:'2',practiceDay:NaN,dailyCount:Infinity},qa:null,product:[]}};
 const r=track(s,'code');assert.equal(r.xp,32);assert.equal(r.cases,0);assert.equal(r.level,0);assert.equal(r.completed,0);
 V.practice(s,'code');assert.equal(track(s,'code').cases,1);assert.equal(V.perks(s).codeProgress,0);
 const preserved=s.project;s.skills=[];V.init(s);assert.equal(s.project,preserved);assert.equal(V.summary(s).tracks.length,4);
}
console.log('Skills OK: migration, clock/energy contract, gate/unlock, anti-grind, distinct perks, JSON round-trip, 1500-day balance');
